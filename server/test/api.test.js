import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { loadSchemas } from '../src/schemas.js';
import { createAuthIndexes } from '../src/auth.js';

const ORIGIN = 'http://app.test';
const config = { isProduction: false, sessionSecret: 'test-secret', appUrl: ORIGIN };

// No lugar do Google: a "credencial" é um JSON com a identidade e o nonce que o Google assinaria.
const fakeGoogle = {
  async verify(credential, expectedNonce) {
    const data = JSON.parse(credential);
    if (data.nonce !== expectedNonce) throw new Error('nonce');
    return { subject: data.sub, email: data.email, name: data.name };
  },
};
const googleCredential = (sub, email, nonce, name = 'Pessoa') => JSON.stringify({ sub, email, name, nonce });

let mongod;
let app;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('test'));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await mongoose.connection.db.dropDatabase();
  await createAuthIndexes();
  app = createApp({ config, schemas: loadSchemas(), identity: fakeGoogle });
});

// Faz o fluxo completo do navegador e devolve um "navegador" logado.
async function signIn(sub, email, name) {
  const browser = request.agent(app);
  const challenge = await browser.get('/api/auth/challenge').expect(200);
  await browser
    .post('/api/auth/google')
    .set('Origin', ORIGIN)
    .set('X-CSRF-Token', challenge.body.csrfToken)
    .send({ credential: googleCredential(sub, email, challenge.body.nonce, name) })
    .expect(200);
  const session = await browser.get('/api/auth/session').expect(200);
  const csrf = session.body.csrfToken;
  // Atalhos para requisições que alteram dados, já com Origin e CSRF.
  const mutate = (method, url) => browser[method](url).set('Origin', ORIGIN).set('X-CSRF-Token', csrf);
  return { browser, user: session.body.user, csrf, post: (u) => mutate('post', u), put: (u) => mutate('put', u), del: (u) => mutate('delete', u) };
}

describe('login com Google', () => {
  it('primeira pessoa vira admin, as seguintes são usuárias comuns', async () => {
    const ana = await signIn('g-1', 'Ana@Empresa.com', 'Ana');
    const bia = await signIn('g-2', 'bia@empresa.com', 'Bia');
    expect(ana.user).toMatchObject({ email: 'ana@empresa.com', role: 'admin', full_name: 'Ana' });
    expect(bia.user.role).toBe('user');
    expect(ana.user.google_subject).toBeUndefined();
  });

  it('mesma conta Google entra de novo no mesmo usuário', async () => {
    const a = await signIn('g-1', 'ana@x.com');
    const b = await signIn('g-1', 'ana@x.com');
    expect(b.user.id).toBe(a.user.id);
  });

  it('recusa nonce errado, desafio reaproveitado e falta de CSRF', async () => {
    const browser = request.agent(app);
    const { body } = await browser.get('/api/auth/challenge').expect(200);
    // Sem CSRF
    await browser.post('/api/auth/google').set('Origin', ORIGIN).send({ credential: googleCredential('g', 'a@x.com', body.nonce) }).expect(403);
    // Origem diferente
    await browser.post('/api/auth/google').set('Origin', 'http://malicioso.test').set('X-CSRF-Token', body.csrfToken).send({ credential: googleCredential('g', 'a@x.com', body.nonce) }).expect(403);
    // Nonce errado: o desafio é consumido mesmo assim
    await browser.post('/api/auth/google').set('Origin', ORIGIN).set('X-CSRF-Token', body.csrfToken).send({ credential: googleCredential('g', 'a@x.com', 'outro') }).expect(401);
    await browser.post('/api/auth/google').set('Origin', ORIGIN).set('X-CSRF-Token', body.csrfToken).send({ credential: googleCredential('g', 'a@x.com', body.nonce) }).expect(401);
  });

  it('sem sessão não acessa nada; logout encerra a sessão no servidor', async () => {
    await request(app).get('/api/auth/session').expect(401);
    const s = await signIn('g-1', 'a@x.com');
    await s.post('/api/auth/logout').expect(200);
    await s.browser.get('/api/auth/me').expect(401);
  });

  it('alteração sem CSRF é recusada mesmo com sessão válida', async () => {
    const s = await signIn('g-1', 'a@x.com');
    await s.browser.post('/api/entities/Equipe').set('Origin', ORIGIN).send({ nome: 'X' }).expect(403);
    await s.post('/api/entities/Equipe').send({ nome: 'X' }).expect(201);
  });

  it('e-mail já ligado a outra conta Google é recusado', async () => {
    await signIn('g-1', 'a@x.com');
    const browser = request.agent(app);
    const { body } = await browser.get('/api/auth/challenge');
    await browser.post('/api/auth/google').set('Origin', ORIGIN).set('X-CSRF-Token', body.csrfToken).send({ credential: googleCredential('g-2', 'a@x.com', body.nonce) }).expect(409);
  });
});

describe('convite', () => {
  it('admin libera um e-mail com papel; a pessoa entra com Google e recebe o papel', async () => {
    const admin = await signIn('g-admin', 'admin@x.com');
    await admin.post('/api/users/invite').send({ email: 'Novo@x.com', role: 'admin' }).expect(201);
    const novo = await signIn('g-novo', 'novo@x.com', 'Novo');
    expect(novo.user).toMatchObject({ email: 'novo@x.com', role: 'admin', full_name: 'Novo' });
  });

  it('usuário comum não pode convidar nem listar usuários', async () => {
    await signIn('g-admin', 'admin@x.com');
    const comum = await signIn('g-c', 'comum@x.com');
    await comum.post('/api/users/invite').send({ email: 'z@x.com' }).expect(403);
    await comum.browser.get('/api/entities/User').expect(403);
  });
});

describe('entidades', () => {
  let s;
  beforeEach(async () => {
    s = await signIn('g-pmo', 'pmo@x.com');
  });

  it('cria, lista, filtra, atualiza e apaga', async () => {
    const created = await s.post('/api/entities/Projeto').send({ nome: 'ERP', codigo: 'PRJ-1', unidade: 'TI' }).expect(201);
    expect(created.body).toMatchObject({ nome: 'ERP', farol: 'cinza', status: 'Backlog', created_by: 'pmo@x.com' });
    const id = created.body.id;

    await s.post('/api/entities/Projeto').send({ nome: 'CRM', codigo: 'PRJ-2', unidade: 'TI' }).expect(201);
    const list = await s.browser.get('/api/entities/Projeto').expect(200);
    expect(list.body.map((p) => p.nome)).toEqual(['ERP', 'CRM']);

    const sorted = await s.browser.get('/api/entities/Projeto?sort=-codigo&limit=1').expect(200);
    expect(sorted.body.map((p) => p.nome)).toEqual(['CRM']);

    const filtered = await s.browser.get('/api/entities/Projeto').query({ q: JSON.stringify({ codigo: 'PRJ-1' }) }).expect(200);
    expect(filtered.body).toHaveLength(1);

    const updated = await s.put(`/api/entities/Projeto/${id}`).send({ farol: 'verde', id: 'ignorado' }).expect(200);
    expect(updated.body).toMatchObject({ id, farol: 'verde', nome: 'ERP' });

    await s.del(`/api/entities/Projeto/${id}`).expect(200);
    await s.browser.get(`/api/entities/Projeto/${id}`).expect(404);
  });

  it('valida obrigatórios, enums e entidade desconhecida', async () => {
    await s.post('/api/entities/DiarioBordo').send({ texto: 'sem projeto' }).expect(400);
    await s.post('/api/entities/Projeto').send({ farol: 'roxo' }).expect(400);
    await s.browser.get('/api/entities/Inexistente').expect(404);
  });

  it('recusa operadores do MongoDB no filtro e no corpo', async () => {
    await s.browser.get('/api/entities/Projeto').query({ q: JSON.stringify({ nome: { $ne: null } }) }).expect(400);
    await s.post('/api/entities/Projeto').send({ $where: 'x' }).expect(400);
  });

  it('admin atualiza papel de usuário pela entidade User', async () => {
    const other = await signIn('g-outro', 'outro@x.com');
    const users = await s.browser.get('/api/entities/User').expect(200);
    const target = users.body.find((u) => u.email === 'outro@x.com');
    await s.put(`/api/entities/User/${target.id}`).send({ role: 'admin', google_subject: 'x' }).expect(200);
    const me = await other.browser.get('/api/auth/me').expect(200);
    expect(me.body.role).toBe('admin');
  });
});

describe('site em produção', () => {
  it('entrega o index.html nas rotas do app e mantém 404 em JSON na API', async () => {
    const { mkdtempSync, writeFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const dir = mkdtempSync(join(tmpdir(), 'pmo-dist-'));
    writeFileSync(join(dir, 'index.html'), '<!doctype html><title>PMO</title>');
    const prodApp = createApp({ config: { ...config, staticDir: dir }, schemas: loadSchemas(), identity: fakeGoogle });
    const page = await request(prodApp).get('/login').expect(200);
    expect(page.text).toContain('<title>PMO</title>');
    expect(page.headers['content-security-policy']).toContain('https://accounts.google.com/gsi/client');
    await request(prodApp).get('/api/nao-existe').expect(404).expect('Content-Type', /json/);
  });
});

describe('anexos', () => {
  const binario = (res, cb) => { const partes = []; res.on('data', (c) => partes.push(c)); res.on('end', () => cb(null, Buffer.concat(partes))); };
  const conteudo = Buffer.from('%PDF-1.4 relatório de teste ✓');

  async function cenario() {
    const admin = await signIn('g-admin', 'admin@x.com');
    const docs = await signIn('g-docs', 'docs@x.com');
    const equipe = await signIn('g-eq', 'equipe@x.com');
    const fora = await signIn('g-fora', 'fora@x.com');
    const { body: projeto } = await admin
      .post('/api/entities/Projeto')
      .send({ nome: 'ERP', codigo: 'PRJ-1', unidade: 'TI', docAcessos: ['Docs@x.com'], equipe: ['equipe@x.com'] })
      .expect(201);
    const enviar = (quem, tipo, nome = 'relatório final.pdf', extra = '') =>
      quem.post(`/api/anexos?projeto_id=${projeto.id}&tipo=${tipo}&nome=${encodeURIComponent(nome)}${extra}`).set('Content-Type', 'application/pdf');
    return { admin, docs, equipe, fora, projeto, enviar };
  }

  it('envia, baixa o mesmo conteúdo como download e remove', async () => {
    const { admin, enviar } = await cenario();
    const { body: anexo } = await enviar(admin, 'documento').send(conteudo).expect(201);
    expect(anexo).toMatchObject({ tipo: 'documento', nome: 'relatório final.pdf', tamanho: conteudo.length, created_by: 'admin@x.com' });
    expect(anexo.arquivo_id).toBeTruthy();

    const baixado = await admin.browser.get(`/api/anexos/${anexo.id}/arquivo`).buffer(true).parse(binario).expect(200);
    expect(Buffer.compare(baixado.body, conteudo)).toBe(0);
    expect(baixado.headers['content-disposition']).toContain('attachment');
    expect(baixado.headers['content-disposition']).toContain("filename*=UTF-8''relat%C3%B3rio%20final.pdf");
    expect(baixado.headers['content-security-policy']).toContain('sandbox');

    const lista = await admin.browser.get('/api/entities/Anexo').expect(200);
    expect(lista.body).toHaveLength(1);

    await admin.del(`/api/anexos/${anexo.id}`).expect(200);
    await admin.browser.get(`/api/anexos/${anexo.id}/arquivo`).expect(404);
    expect((await admin.browser.get('/api/entities/Anexo')).body).toHaveLength(0);
  });

  it('documentos seguem o acesso à aba Documentos; só admin remove', async () => {
    const { admin, docs, equipe, enviar } = await cenario();
    await enviar(equipe, 'documento').send(conteudo).expect(403);
    const { body: anexo } = await enviar(docs, 'documento').send(conteudo).expect(201);
    await docs.browser.get(`/api/anexos/${anexo.id}/arquivo`).expect(200);
    await equipe.browser.get(`/api/anexos/${anexo.id}/arquivo`).expect(403);
    await docs.del(`/api/anexos/${anexo.id}`).expect(403);
    await admin.del(`/api/anexos/${anexo.id}`).expect(200);
  });

  it('cronograma segue a visibilidade do projeto e substitui o anterior', async () => {
    const { admin, equipe, fora, enviar } = await cenario();
    await enviar(fora, 'cronograma', 'crono.xlsx').send(conteudo).expect(403);
    const { body: primeiro } = await enviar(equipe, 'cronograma', 'crono.xlsx', '&importado=1&qtdAtividades=9').send(conteudo).expect(201);
    expect(primeiro).toMatchObject({ importado: true, qtdAtividades: 9 });
    const { body: segundo } = await enviar(equipe, 'cronograma', 'crono-v2.xlsx').send(conteudo).expect(201);
    const lista = (await admin.browser.get('/api/entities/Anexo')).body;
    expect(lista.map((a) => a.id)).toEqual([segundo.id]);
    await admin.browser.get(`/api/anexos/${primeiro.id}/arquivo`).expect(404);
    await fora.browser.get(`/api/anexos/${segundo.id}/arquivo`).expect(403);
  });

  it('recusa arquivo grande demais, vazio, sem CSRF e escrita pela rota genérica', async () => {
    app = createApp({ config: { ...config, anexoMaxBytes: 16 }, schemas: loadSchemas(), identity: fakeGoogle });
    const { admin, projeto, enviar } = await cenario();
    await enviar(admin, 'documento').send(Buffer.alloc(64, 1)).expect(413);
    await enviar(admin, 'documento').send(Buffer.alloc(0)).expect(400);
    await admin.browser.post(`/api/anexos?projeto_id=${projeto.id}&tipo=documento&nome=a.pdf`).set('Origin', ORIGIN).send(Buffer.from('x')).expect(403);
    await admin.post('/api/entities/Anexo').send({ projeto_id: projeto.id, tipo: 'documento', nome: 'x' }).expect(405);
    expect((await admin.browser.get('/api/entities/Anexo')).body).toHaveLength(0);
  });
});
