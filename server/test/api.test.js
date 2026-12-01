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

// Faz o fluxo completo do navegador e devolve um "navegador" logado. Com { cadastrado: true },
// a pessoa já existe como usuária comum antes de entrar, como quem foi convidada ou aprovada.
async function signIn(sub, email, name, { cadastrado = false } = {}) {
  if (cadastrado) {
    const now = new Date();
    await mongoose.connection.collection('users').updateOne(
      { email: email.toLowerCase() },
      { $setOnInsert: { email: email.toLowerCase(), role: 'user', full_name: '', created_date: now, updated_date: now } },
      { upsert: true },
    );
  }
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
  it('primeira pessoa vira admin; as seguintes, sem convite, entram como visitantes', async () => {
    const ana = await signIn('g-1', 'Ana@Empresa.com', 'Ana');
    const bia = await signIn('g-2', 'bia@empresa.com', 'Bia');
    expect(ana.user).toMatchObject({ email: 'ana@empresa.com', role: 'admin', full_name: 'Ana' });
    expect(bia.user.role).toBe('visitante');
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

  it('o convite guarda o nome; a lista mostra quem ainda não entrou', async () => {
    const admin = await signIn('g-admin', 'admin@x.com');
    await admin.post('/api/users/invite').send({ email: 'nova@x.com', role: 'user', nome: 'Nova Pessoa' }).expect(201);
    const lista = async () => (await admin.browser.get('/api/entities/User').expect(200)).body;
    expect((await lista()).find((u) => u.email === 'nova@x.com')).toMatchObject({ full_name: 'Nova Pessoa', entrou: false });
    expect((await lista()).find((u) => u.email === 'admin@x.com').entrou).toBe(true);
    await signIn('g-nova', 'nova@x.com', 'Nome do Google');
    expect((await lista()).find((u) => u.email === 'nova@x.com')).toMatchObject({ full_name: 'Nova Pessoa', entrou: true });
  });

  it('ninguém muda o próprio papel, e o último administrador não é rebaixado', async () => {
    const admin = await signIn('g-admin', 'admin@x.com');
    const outro = await signIn('g-outro', 'outro@x.com', 'Outro', { cadastrado: true });
    const lista = (await admin.browser.get('/api/entities/User').expect(200)).body;
    const eu = lista.find((u) => u.email === 'admin@x.com');
    const ele = lista.find((u) => u.email === 'outro@x.com');
    await admin.put(`/api/entities/User/${eu.id}`).send({ role: 'user' }).expect(400);
    await admin.put(`/api/entities/User/${eu.id}`).send({ role: 'admin', full_name: 'Admin' }).expect(200);
    await admin.put(`/api/entities/User/${ele.id}`).send({ role: 'admin' }).expect(200);
    // Com dois administradores, um pode rebaixar o outro; o que sobra não pode ser rebaixado por ninguém.
    await outro.put(`/api/entities/User/${eu.id}`).send({ role: 'user' }).expect(200);
    await outro.put(`/api/entities/User/${ele.id}`).send({ role: 'user' }).expect(400);
  });

  it('usuário comum não pode convidar nem listar usuários', async () => {
    await signIn('g-admin', 'admin@x.com');
    const comum = await signIn('g-c', 'comum@x.com', 'Comum', { cadastrado: true });
    await comum.post('/api/users/invite').send({ email: 'z@x.com' }).expect(403);
    await comum.browser.get('/api/entities/User').expect(403);
  });
});

describe('visitantes e bloqueio', () => {
  async function comProjeto() {
    const admin = await signIn('g-admin', 'admin@x.com', 'Admin');
    const { body: projeto } = await admin.post('/api/entities/Projeto').send({ nome: 'ERP', codigo: 'PRJ-1', unidade: 'TI' }).expect(201);
    return { admin, projeto };
  }

  it('visitante lê tudo e não grava nada, menos o próprio pedido de acesso', async () => {
    const { projeto } = await comProjeto();
    const visitante = await signIn('g-v', 'visitante@x.com', 'Visitante');
    expect(visitante.user.role).toBe('visitante');
    const { body: lista } = await visitante.browser.get('/api/entities/Projeto').expect(200);
    expect(lista.map((p) => p.nome)).toEqual(['ERP']);
    const recusa = await visitante.post('/api/entities/DiarioBordo').send({ projeto_id: projeto.id, texto: 'x' }).expect(403);
    expect(recusa.body.error || recusa.body.message || recusa.text).toMatch(/Modo visitante/);
    await visitante.post('/api/entities/Projeto').send({ nome: 'Novo' }).expect(403);
    await visitante.put(`/api/entities/Projeto/${projeto.id}`).send({ nome: 'Outro' }).expect(403);
    await visitante.del(`/api/entities/Projeto/${projeto.id}`).expect(403);
    await visitante.post(`/api/anexos?projeto_id=${projeto.id}&tipo=documento&nome=a.pdf`).set('Content-Type', 'application/pdf').send(Buffer.from('%PDF')).expect(403);
    await visitante.post('/api/entities/solicitacoesAcesso').send({ email: 'visitante@x.com', nome: 'Visitante', aprovado: false, bloqueado: false }).expect(201);
  });

  it('convidado pela administração, o visitante vira usuário comum', async () => {
    const { admin } = await comProjeto();
    const visitante = await signIn('g-v', 'visitante@x.com', 'Visitante');
    await admin.post('/api/users/invite').send({ email: 'visitante@x.com', role: 'user' }).expect(201);
    const { body: me } = await visitante.browser.get('/api/auth/me').expect(200);
    expect(me.role).toBe('user');
  });

  it('bloqueado não lê nem grava, mas ainda vê a própria sessão', async () => {
    const { admin } = await comProjeto();
    const pessoa = await signIn('g-b', 'bloqueada@x.com', 'Bloqueada', { cadastrado: true });
    await pessoa.browser.get('/api/entities/Projeto').expect(200);
    await admin.post('/api/entities/solicitacoesAcesso').send({ email: 'Bloqueada@x.com', aprovado: false, bloqueado: true }).expect(201);
    const recusa = await pessoa.browser.get('/api/entities/Projeto').expect(403);
    expect(recusa.text).toMatch(/bloqueado/);
    await pessoa.browser.get('/api/anexos/qualquer').expect(403);
    const { body: me } = await pessoa.browser.get('/api/auth/me').expect(200);
    expect(me.bloqueado).toBe(true);
    const { body: sessao } = await pessoa.browser.get('/api/auth/session').expect(200);
    expect(sessao.user.bloqueado).toBe(true);
    const { body: adminMe } = await admin.browser.get('/api/auth/me').expect(200);
    expect(adminMe.bloqueado).toBe(false);
  });

  it('pedidos de acesso: cada pessoa lê só o próprio; a administração lê todos', async () => {
    const { admin } = await comProjeto();
    const ana = await signIn('g-ana', 'ana@x.com', 'Ana');
    const bia = await signIn('g-bia', 'bia@x.com', 'Bia');
    const { body: daAna } = await ana.post('/api/entities/solicitacoesAcesso').send({ email: 'ana@x.com', aprovado: false, bloqueado: false }).expect(201);
    await bia.post('/api/entities/solicitacoesAcesso').send({ email: 'bia@x.com', aprovado: false, bloqueado: false }).expect(201);
    const { body: vistosPelaAna } = await ana.browser.get('/api/entities/solicitacoesAcesso').expect(200);
    expect(vistosPelaAna.map((s) => s.email)).toEqual(['ana@x.com']);
    await bia.browser.get(`/api/entities/solicitacoesAcesso/${daAna.id}`).expect(404);
    const { body: todos } = await admin.browser.get('/api/entities/solicitacoesAcesso').expect(200);
    expect(todos).toHaveLength(2);
  });

  it('visitante não pede acesso já marcado como recusado', async () => {
    await comProjeto();
    const ana = await signIn('g-ana2', 'ana2@x.com', 'Ana');
    await ana.post('/api/entities/solicitacoesAcesso').send({ email: 'ana2@x.com', recusado: true }).expect(403);
    await ana.post('/api/entities/solicitacoesAcesso').send({ email: 'ana2@x.com', nome: 'Ana' }).expect(201);
  });

  it('a administração pode tornar alguém visitante', async () => {
    const { admin } = await comProjeto();
    const pessoa = await signIn('g-p', 'pessoa@x.com', 'Pessoa', { cadastrado: true });
    const { body: usuarios } = await admin.browser.get('/api/entities/User').expect(200);
    const alvo = usuarios.find((u) => u.email === 'pessoa@x.com');
    await admin.put(`/api/entities/User/${alvo.id}`).send({ role: 'visitante' }).expect(200);
    await pessoa.post('/api/entities/Projeto').send({ nome: 'x' }).expect(403);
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

  it('o código do projeto é único, sem diferença de maiúsculas nem espaços', async () => {
    const { body: um } = await s.post('/api/entities/Projeto').send({ unidade: 'TI', nome: 'A', codigo: 'PRJ-TI-2026-01' }).expect(201);
    const { body: outro } = await s.post('/api/entities/Projeto').send({ unidade: 'TI', nome: 'B', codigo: 'PRJ-TI-2026-02' }).expect(201);
    await s.post('/api/entities/Projeto').send({ unidade: 'TI', nome: 'C', codigo: ' prj-ti-2026-01 ' }).expect(409);
    await s.put(`/api/entities/Projeto/${outro.id}`).send({ codigo: 'PRJ-TI-2026-01' }).expect(409);
    await s.put(`/api/entities/Projeto/${um.id}`).send({ codigo: 'PRJ-TI-2026-01', nome: 'A2' }).expect(200);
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
    // O Gantt é desenhado pelo próprio app: nenhum script de CDN é liberado.
    expect(page.headers['content-security-policy']).not.toContain('cdnjs');
    await request(prodApp).get('/api/nao-existe').expect(404).expect('Content-Type', /json/);
  });
});

describe('anexos', () => {
  const binario = (res, cb) => { const partes = []; res.on('data', (c) => partes.push(c)); res.on('end', () => cb(null, Buffer.concat(partes))); };
  const conteudo = Buffer.from('%PDF-1.4 relatório de teste ✓');

  async function cenario() {
    const admin = await signIn('g-admin', 'admin@x.com');
    const docs = await signIn('g-docs', 'docs@x.com', 'Docs', { cadastrado: true });
    const equipe = await signIn('g-eq', 'equipe@x.com', 'Equipe', { cadastrado: true });
    const fora = await signIn('g-fora', 'fora@x.com', 'Fora', { cadastrado: true });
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

describe('permissões de gravação', () => {
  async function cenario() {
    const admin = await signIn('g-admin', 'admin@x.com');
    const membro = await signIn('g-membro', 'membro@x.com', 'Membro', { cadastrado: true });
    const time = await signIn('g-time', 'time@x.com', 'Time', { cadastrado: true });
    const fora = await signIn('g-fora', 'fora@x.com', 'Fora', { cadastrado: true });
    const { body: equipe } = await admin.post('/api/entities/Equipe').send({ nome: 'Squad TI' }).expect(201);
    await admin.post('/api/entities/EquipeMembro').send({ equipe_id: equipe.id, email: 'time@x.com' }).expect(201);
    const { body: projeto } = await admin
      .post('/api/entities/Projeto')
      .send({ nome: 'ERP', codigo: 'PRJ-1', unidade: 'TI', equipe_id: equipe.id })
      .expect(201);
    // Como a tela faz: a equipe do projeto fica em EquipeProjeto, não no próprio projeto.
    await admin.post('/api/entities/EquipeProjeto').send({ projeto_id: projeto.id, email: 'Membro@x.com' }).expect(201);
    return { admin, membro, time, fora, projeto };
  }

  it('só admin cria, altera ou apaga projetos, custos, equipes e configuração', async () => {
    const { membro, projeto } = await cenario();
    await membro.put(`/api/entities/Projeto/${projeto.id}`).send({ faseAtual: 'Execução' }).expect(403);
    await membro.post('/api/entities/Projeto').send({ nome: 'Outro', codigo: 'PRJ-2', unidade: 'TI' }).expect(403);
    await membro.del(`/api/entities/Projeto/${projeto.id}`).expect(403);
    await membro.post('/api/entities/CustoOI').send({ projeto_id: projeto.id, tipoCusto: 'OI' }).expect(403);
    await membro.post('/api/entities/EquipeProjeto').send({ projeto_id: projeto.id, email: 'fora@x.com' }).expect(403);
    await membro.post('/api/entities/Configuracao').send({ nomeOrganizacao: 'X' }).expect(403);
    await membro.post('/api/entities/Projeto/bulk').send([{ nome: 'Lote', codigo: 'PRJ-3', unidade: 'TI' }]).expect(403);
    const { body } = await membro.browser.get(`/api/entities/Projeto/${projeto.id}`).expect(200);
    expect(body.faseAtual).toBeUndefined();
  });

  it('quem vê o projeto edita cronograma e riscos dele; quem não vê, não', async () => {
    const { membro, time, fora, projeto } = await cenario();
    const { body: risco } = await membro.post('/api/entities/Risco').send({ projeto_id: projeto.id, descricao: 'Atraso' }).expect(201);
    await time.put(`/api/entities/Risco/${risco.id}`).send({ descricao: 'Atraso do fornecedor' }).expect(200);
    await fora.put(`/api/entities/Risco/${risco.id}`).send({ descricao: 'x' }).expect(403);
    await fora.del(`/api/entities/Risco/${risco.id}`).expect(403);
    await fora.post('/api/entities/CronogramaAtividade').send({ projeto_id: projeto.id, nome: 'Kickoff' }).expect(403);
    await membro.del(`/api/entities/Risco/${risco.id}`).expect(200);
  });

  it('não deixa levar um registro para um projeto que a pessoa não vê', async () => {
    const { admin, membro, projeto } = await cenario();
    const { body: outro } = await admin.post('/api/entities/Projeto').send({ nome: 'Sigiloso', codigo: 'PRJ-9', unidade: 'TI' }).expect(201);
    await membro.post('/api/entities/Risco').send({ projeto_id: outro.id, descricao: 'x' }).expect(403);
    const { body: risco } = await membro.post('/api/entities/Risco').send({ projeto_id: projeto.id, descricao: 'x' }).expect(201);
    await membro.put(`/api/entities/Risco/${risco.id}`).send({ projeto_id: outro.id }).expect(403);
  });

  it('diário de bordo: a equipe registra; só quem registrou ou o admin edita e apaga', async () => {
    const { admin, membro, time, fora, projeto } = await cenario();
    const { body: nota } = await membro
      .post('/api/entities/DiarioBordo')
      .send({ projeto_id: projeto.id, texto: 'Reunião feita', autor: 'Membro', autor_email: 'membro@x.com', classificacao: 'Decisão', data: '20/11/2026' })
      .expect(201);
    expect(nota).toMatchObject({ classificacao: 'Decisão', data: '20/11/2026', created_by: 'membro@x.com' });
    await fora.post('/api/entities/DiarioBordo').send({ projeto_id: projeto.id, texto: 'x' }).expect(403);

    await time.put(`/api/entities/DiarioBordo/${nota.id}`).send({ texto: 'Outra coisa' }).expect(403);
    await time.del(`/api/entities/DiarioBordo/${nota.id}`).expect(403);
    const { body: editada } = await membro.put(`/api/entities/DiarioBordo/${nota.id}`).send({ texto: 'Reunião feita com o fornecedor', classificacao: 'Comercial' }).expect(200);
    expect(editada).toMatchObject({ texto: 'Reunião feita com o fornecedor', classificacao: 'Comercial' });
    await admin.put(`/api/entities/DiarioBordo/${nota.id}`).send({ classificacao: 'Técnica' }).expect(200);
    await membro.del(`/api/entities/DiarioBordo/${nota.id}`).expect(200);

    const { body: doTime } = await time.post('/api/entities/DiarioBordo').send({ projeto_id: projeto.id, texto: 'Teste' }).expect(201);
    await admin.del(`/api/entities/DiarioBordo/${doTime.id}`).expect(200);
  });

  it('diário de bordo: ninguém registra com o e-mail de outra pessoa nem troca a autoria depois', async () => {
    const { membro, time, projeto } = await cenario();
    await time.post('/api/entities/DiarioBordo').send({ projeto_id: projeto.id, texto: 'x', autor_email: 'membro@x.com' }).expect(403);
    const { body: nota } = await membro.post('/api/entities/DiarioBordo').send({ projeto_id: projeto.id, texto: 'x', autor_email: 'Membro@X.com' }).expect(201);
    await membro.put(`/api/entities/DiarioBordo/${nota.id}`).send({ autor: 'Outra pessoa' }).expect(403);
    await membro.put(`/api/entities/DiarioBordo/${nota.id}`).send({ autor_email: 'time@x.com' }).expect(403);
  });

  it('diário de bordo: classificação e data no formato do modelo', async () => {
    const { membro, projeto } = await cenario();
    await membro.post('/api/entities/DiarioBordo').send({ projeto_id: projeto.id, texto: 'x', classificacao: 'Fofoca' }).expect(400);
    await membro.post('/api/entities/DiarioBordo').send({ projeto_id: projeto.id, texto: 'x', data: '2026-11-20' }).expect(400);
    await membro.post('/api/entities/DiarioBordo').send({ projeto_id: projeto.id, texto: 'x', data: '31/02/2026' }).expect(400);
    await membro.post('/api/entities/DiarioBordo').send({ projeto_id: projeto.id, texto: 'x', classificacao: '' }).expect(201);
  });

  it('medições da curva S: quem vê o projeto grava; só o admin apaga', async () => {
    const { admin, membro, time, fora, projeto } = await cenario();
    const { body: medicao } = await membro
      .post('/api/entities/MedicaoProjeto')
      .send({ projeto_id: projeto.id, data: '2026-11-25', previsto: 100, realizado: 48 })
      .expect(201);
    await time.put(`/api/entities/MedicaoProjeto/${medicao.id}`).send({ realizado: 50 }).expect(200);
    await fora.post('/api/entities/MedicaoProjeto').send({ projeto_id: projeto.id, data: '2026-11-25', realizado: 1 }).expect(403);
    await fora.put(`/api/entities/MedicaoProjeto/${medicao.id}`).send({ realizado: 1 }).expect(403);
    await membro.del(`/api/entities/MedicaoProjeto/${medicao.id}`).expect(403);
    await admin.del(`/api/entities/MedicaoProjeto/${medicao.id}`).expect(200);
  });

  it('medições da curva S: dia em aaaa-mm-dd e percentuais de 0 a 100', async () => {
    const { membro, projeto } = await cenario();
    const enviar = (dados) => membro.post('/api/entities/MedicaoProjeto').send({ projeto_id: projeto.id, data: '2026-11-25', realizado: 48, ...dados });
    await enviar({ data: '25/11/2026' }).expect(400);
    await enviar({ data: '2026-02-30' }).expect(400);
    await enviar({ realizado: 101 }).expect(400);
    await enviar({ previsto: -1 }).expect(400);
    await enviar({ realizado: 0, previsto: 100 }).expect(201);
  });

  // Evento do histórico do pedido, como a tela grava (src/lib/projeto-aumento.js).
  const evento = (dados) => ({ rodada: 1, fase: 1, acao: 'Enviou o pedido', por: 'Pessoa', data: '2026-11-25T10:00:00.000Z', comentario: '', ...dados });
  async function pedidoEnviado({ admin, membro, projeto }) {
    await admin.post('/api/entities/Configuracao')
      .send({ nomeOrganizacao: 'PMO', emailPMO: 'Fora@x.com', email_gerencia: 'time@x.com', email_diretoria: 'admin@x.com', email_diretor_geral: 'admin@x.com' })
      .expect(201);
    const historico = [evento({ por_email: 'membro@x.com' })];
    const { body } = await membro
      .post('/api/entities/SolicitacaoAumentoCusto')
      .send({ projeto_id: projeto.id, solicitante_email: 'membro@x.com', justificativa: 'Escopo novo', valor_adicional_solicitado: 120000, status: 'Aguardando PMO', fase_atual: 2, historico })
      .expect(201);
    return body;
  }
  const decidir = (quem, pedido, { fase, acao, status, fase_atual, comentario = 'ok', email, extra = {} }) => {
    const historico = [...(pedido.historico || []), evento({ fase, acao, por_email: email, comentario, rodada: extra.rodada || 1 })];
    const dados = { status, historico, [`fase${fase}_acao`]: acao, [`fase${fase}_comentario`]: comentario, ...extra };
    delete dados.rodada;
    if (fase_atual !== undefined) dados.fase_atual = fase_atual;
    return quem.put(`/api/entities/SolicitacaoAumentoCusto/${pedido.id}`).send(dados);
  };

  it('aumento de custo: cada aprovador só registra a decisão da própria fase, e o pedido segue a ordem', async () => {
    const ctx = await cenario();
    const { membro, fora, time } = ctx;
    const pedido = await pedidoEnviado(ctx);
    // Com o PMO, quem pediu não mexe mais no pedido, nem no valor.
    await membro.put(`/api/entities/SolicitacaoAumentoCusto/${pedido.id}`).send({ valor_adicional_solicitado: 999 }).expect(403);
    // O PMO não muda o valor, não pula para aprovada e não decide sem registrar no histórico.
    await fora.put(`/api/entities/SolicitacaoAumentoCusto/${pedido.id}`).send({ valor_adicional_solicitado: 1 }).expect(403);
    await decidir(fora, pedido, { fase: 2, acao: 'Ciente', status: 'Aprovada', email: 'fora@x.com' }).expect(403);
    await fora.put(`/api/entities/SolicitacaoAumentoCusto/${pedido.id}`).send({ status: 'Aguardando Gerência', fase_atual: 3 }).expect(403);
    // Nem assina em nome de outra pessoa, nem decide sem comentário.
    await decidir(fora, pedido, { fase: 2, acao: 'Ciente', status: 'Aguardando Gerência', fase_atual: 3, email: 'time@x.com' }).expect(403);
    await decidir(fora, pedido, { fase: 2, acao: 'Ciente', status: 'Aguardando Gerência', fase_atual: 3, email: 'fora@x.com', comentario: ' ' }).expect(403);
    const { body: comPMO } = await decidir(fora, pedido, { fase: 2, acao: 'Ciente', status: 'Aguardando Gerência', fase_atual: 3, email: 'fora@x.com' }).expect(200);
    expect(comPMO.historico).toHaveLength(2);
    // Na fase 3 quem age é a gerência; o PMO não age de novo e ninguém apaga o histórico.
    await decidir(fora, comPMO, { fase: 3, acao: 'Aprovou', status: 'Aguardando Diretoria', fase_atual: 4, email: 'fora@x.com' }).expect(403);
    await time.put(`/api/entities/SolicitacaoAumentoCusto/${pedido.id}`)
      .send({ status: 'Aguardando Diretoria', fase_atual: 4, historico: [evento({ fase: 3, acao: 'Aprovou', por_email: 'time@x.com', comentario: 'ok' })] })
      .expect(403);
    await decidir(time, comPMO, { fase: 3, acao: 'Aprovou', status: 'Aguardando Diretor Geral', fase_atual: 5, email: 'time@x.com' }).expect(403);
    await decidir(time, comPMO, { fase: 3, acao: 'Aprovou', status: 'Aguardando Diretoria', fase_atual: 4, email: 'time@x.com' }).expect(200);
    await membro.del(`/api/entities/SolicitacaoAumentoCusto/${pedido.id}`).expect(403);
  });

  it('aumento de custo: devolvido para ajuste, quem pediu reenvia numa nova rodada sem apagar a anterior', async () => {
    const ctx = await cenario();
    const { membro, fora, time } = ctx;
    const pedido = await pedidoEnviado(ctx);
    const { body: comPMO } = await decidir(fora, pedido, { fase: 2, acao: 'Ciente', status: 'Aguardando Gerência', fase_atual: 3, email: 'fora@x.com' }).expect(200);
    const { body: devolvido } = await decidir(time, comPMO, { fase: 3, acao: 'Devolveu para ajuste', status: 'Devolvida para ajuste', fase_atual: 1, email: 'time@x.com' }).expect(200);
    const reenvio = (dados) => membro.put(`/api/entities/SolicitacaoAumentoCusto/${pedido.id}`).send(dados);
    // Reenviar sem registrar, ou registrando na mesma rodada, não vale.
    await reenvio({ justificativa: 'detalhada', status: 'Aguardando PMO', fase_atual: 2 }).expect(403);
    await reenvio({ status: 'Aguardando PMO', fase_atual: 2, historico: [...devolvido.historico, evento({ acao: 'Reenviou o pedido', por_email: 'membro@x.com', rodada: 1 })] }).expect(403);
    const { body: reenviado } = await reenvio({
      justificativa: 'detalhada', valor_adicional_solicitado: 100000, status: 'Aguardando PMO', fase_atual: 2,
      historico: [...devolvido.historico, evento({ acao: 'Reenviou o pedido', por_email: 'membro@x.com', rodada: 2 })],
    }).expect(200);
    expect(reenviado.historico.map((e) => [e.rodada, e.fase, e.acao])).toEqual([
      [1, 1, 'Enviou o pedido'], [1, 2, 'Ciente'], [1, 3, 'Devolveu para ajuste'], [2, 1, 'Reenviou o pedido'],
    ]);
    // Na rodada 2, o PMO registra a decisão na rodada 2.
    await decidir(fora, reenviado, { fase: 2, acao: 'Ciente', status: 'Aguardando Gerência', fase_atual: 3, email: 'fora@x.com' }).expect(403);
    await decidir(fora, reenviado, { fase: 2, acao: 'Ciente', status: 'Aguardando Gerência', fase_atual: 3, email: 'fora@x.com', extra: { rodada: 2 } }).expect(200);
  });

  it('aumento de custo: só quem pediu edita o rascunho, e no próprio nome', async () => {
    const { membro, time, projeto } = await cenario();
    const base = { projeto_id: projeto.id, justificativa: 'x', status: 'Rascunho', fase_atual: 1 };
    await membro.post('/api/entities/SolicitacaoAumentoCusto').send({ ...base, solicitante_email: 'time@x.com' }).expect(403);
    await membro.post('/api/entities/SolicitacaoAumentoCusto').send({ ...base, solicitante_email: 'membro@x.com', status: 'Aguardando PMO', fase_atual: 2 }).expect(403);
    const { body: rascunho } = await membro
      .post('/api/entities/SolicitacaoAumentoCusto')
      .send({ ...base, solicitante_email: 'Membro@x.com' })
      .expect(201);
    await time.put(`/api/entities/SolicitacaoAumentoCusto/${rascunho.id}`).send({ justificativa: 'outra' }).expect(403);
    await membro.put(`/api/entities/SolicitacaoAumentoCusto/${rascunho.id}`).send({ solicitante_email: 'time@x.com' }).expect(403);
    // Enviar registra o envio no histórico, no nome de quem pediu.
    await membro.put(`/api/entities/SolicitacaoAumentoCusto/${rascunho.id}`)
      .send({ status: 'Aguardando PMO', fase_atual: 2, historico: [evento({ por_email: 'time@x.com' })] })
      .expect(403);
    await membro.put(`/api/entities/SolicitacaoAumentoCusto/${rascunho.id}`)
      .send({ status: 'Aguardando PMO', fase_atual: 2, historico: [evento({ fase: 3, acao: 'Aprovou', por_email: 'membro@x.com' })] })
      .expect(403);
    await membro
      .put(`/api/entities/SolicitacaoAumentoCusto/${rascunho.id}`)
      .send({ justificativa: 'revisada', status: 'Aguardando PMO', fase_atual: 2, historico: [evento({ por_email: 'membro@x.com' })] })
      .expect(200);
  });

  it('qualquer pessoa logada pede projeto e acesso, mas não se aprova', async () => {
    const { fora } = await cenario();
    const ideia = {
      nome: 'Ideia', empresa: 'Empresa A', tipoProjeto: 'TI', areaSolicitante: 'TI', solicitanteNome: 'Fora', solicitanteEmail: 'fora@x.com',
      justificativa: 'Retrabalho', objetivo: 'Automatizar', escopo: 'Relatórios', criterios: 'Sem digitação',
    };
    const { body: pedido } = await fora.post('/api/entities/SolicitacaoProjeto').send(ideia).expect(201);
    expect(pedido.status).toBe('pendente');
    await fora.post('/api/entities/SolicitacaoProjeto').send({ ...ideia, status: 'aprovado' }).expect(403);
    // O pedido vai no nome de quem está logado, com os campos obrigatórios da tela.
    await fora.post('/api/entities/SolicitacaoProjeto').send({ ...ideia, solicitanteEmail: 'outra@x.com' }).expect(403);
    await fora.post('/api/entities/SolicitacaoProjeto').send({ ...ideia, solicitanteEmail: ' FORA@x.com ' }).expect(201);
    for (const campo of ['empresa', 'areaSolicitante', 'objetivo', 'escopo', 'justificativa', 'criterios']) {
      await fora.post('/api/entities/SolicitacaoProjeto').send({ ...ideia, [campo]: '' }).expect(400);
    }
    await fora.put(`/api/entities/SolicitacaoProjeto/${pedido.id}`).send({ status: 'aprovado' }).expect(403);

    await fora.post('/api/entities/solicitacoesAcesso').send({ email: 'fora@x.com', aprovado: false, bloqueado: false }).expect(201);
    await fora.post('/api/entities/solicitacoesAcesso').send({ email: 'fora@x.com', aprovado: true }).expect(403);
    await fora.post('/api/entities/solicitacoesAcesso').send({ email: 'outra@x.com' }).expect(403);
  });
});

describe('documentos do projeto', () => {
  it('modelo aceita só as fases do projeto, e o documento guarda quem editou', async () => {
    const admin = await signIn('g-admin-doc', 'admin@x.com');
    await admin.post('/api/entities/DocumentoTemplate').send({ nome: 'Encerramento', codigo: 'DOC-9', fase: 'Fase inventada' }).expect(400);
    const { body: modelo } = await admin.post('/api/entities/DocumentoTemplate').send({ nome: 'Encerramento', codigo: 'DOC-9', fase: 'Encerramento' }).expect(201);
    expect(modelo.fase).toBe('Encerramento');
    const { body: projeto } = await admin.post('/api/entities/Projeto').send({ nome: 'ERP', codigo: 'PRJ-1', unidade: 'TI' }).expect(201);
    const { body: doc } = await admin.post('/api/entities/Documento').send({ projeto_id: projeto.id, template_id: modelo.id, valores: { Lições: 'a' } }).expect(201);
    const { body: editado } = await admin
      .put(`/api/entities/Documento/${doc.id}`)
      .send({ valores: { Lições: 'b' }, atualizadoPor: 'Admin', dataAtualizacao: '23/11/2026' })
      .expect(200);
    expect(editado).toMatchObject({ valores: { Lições: 'b' }, atualizadoPor: 'Admin', dataAtualizacao: '23/11/2026' });
  });
});

describe('custos do projeto', () => {
  it('o custo guarda a descrição e a condição de pagamento guarda se já foi paga (começa como não paga)', async () => {
    const admin = await signIn('g-admin-custo', 'admin@x.com');
    const { body: projeto } = await admin.post('/api/entities/Projeto').send({ nome: 'ERP', codigo: 'PRJ-1', unidade: 'TI' }).expect(201);
    const { body: custo } = await admin
      .post('/api/entities/CustoOI')
      .send({ projeto_id: projeto.id, tipoCusto: 'OI', numero: 'OI-1', descricao: 'Painéis CLP', tap: 100, atual: 120, realizado: 50 })
      .expect(201);
    expect(custo.descricao).toBe('Painéis CLP');
    const { body: cond } = await admin.post('/api/entities/CondicaoPagamento').send({ projeto_id: projeto.id, fornecedor: 'Siemens', pct: 40 }).expect(201);
    expect(cond.pago).toBe(false);
    await admin.put(`/api/entities/CondicaoPagamento/${cond.id}`).send({ pago: 'sim' }).expect(400);
    const { body: paga } = await admin.put(`/api/entities/CondicaoPagamento/${cond.id}`).send({ pago: true }).expect(200);
    expect(paga.pago).toBe(true);
  });
});
