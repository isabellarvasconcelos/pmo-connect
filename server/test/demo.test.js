import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { gerarDadosDemo, carregarDemo, COLECOES_DEMO, EMAIL_DEMO, NOME_DEMO } from '../src/demo.js';
import { loadSchemas, validate } from '../src/schemas.js';

const HOJE = new Date(2027, 2, 10); // 10/03/2027
const dados = gerarDadosDemo(HOJE);
const doProjeto = (colecao, p) => dados[colecao].filter((r) => r.projeto_id === String(p._id));

describe('gerarDadosDemo', () => {
  it('são 10 projetos, cobrindo as quatro fases, backlog e concluído', () => {
    expect(dados.Projeto).toHaveLength(10);
    expect(new Set(dados.Projeto.map((p) => p.faseAtual))).toEqual(new Set(['Iniciação', 'Planejamento', 'Execução', 'Encerramento']));
    expect(new Set(dados.Projeto.map((p) => p.status))).toEqual(new Set(['Em andamento', 'Backlog', 'Concluído']));
  });

  it('todo projeto tem cronograma com linha de base, custos, condições de pagamento, riscos e diário', () => {
    for (const p of dados.Projeto) {
      const atividades = doProjeto('CronogramaAtividade', p);
      expect(atividades.length, p.nome).toBeGreaterThanOrEqual(5);
      expect(atividades.every((a) => a.inicioLB && a.terminoLB), p.nome).toBe(true);
      for (const c of ['CustoOI', 'CondicaoPagamento', 'Risco', 'DiarioBordo']) expect(doProjeto(c, p).length, `${p.nome} ${c}`).toBeGreaterThan(0);
    }
  });

  it('quem já começou tem medições da curva S; quem está no backlog, não', () => {
    for (const p of dados.Projeto) expect(doProjeto('MedicaoProjeto', p).length > 0, p.nome).toBe(p.status !== 'Backlog');
  });

  it('o andamento segue o momento do projeto: concluído em 100%, backlog em 0%', () => {
    const media = (p) => doProjeto('CronogramaAtividade', p).reduce((s, a) => s + a.progresso, 0) / 5;
    expect(media(dados.Projeto.find((p) => p.status === 'Concluído'))).toBe(100);
    expect(media(dados.Projeto.find((p) => p.status === 'Backlog'))).toBe(0);
  });

  it('projetos em encerramento têm termo de encerramento e lições aprendidas com todos os campos', () => {
    for (const p of dados.Projeto.filter((x) => x.faseAtual === 'Encerramento')) {
      for (const codigo of ['DOC-004', 'DOC-005']) {
        const doc = doProjeto('Documento', p).find((d) => d.templateCodigo === codigo);
        const modelo = dados.DocumentoTemplate.find((m) => m.codigo === codigo);
        expect(Object.keys(doc.valores).sort(), `${p.nome} ${codigo}`).toEqual(modelo.campos.map((c) => c.label).sort());
      }
    }
  });

  it('há pedidos de aumento de custo aprovados, em aprovação e devolvidos, com histórico', () => {
    const status = dados.SolicitacaoAumentoCusto.map((s) => s.status);
    expect(status).toEqual(expect.arrayContaining(['Aprovada', 'Aguardando PMO', 'Aguardando Gerência', 'Aguardando Diretoria', 'Devolvida para ajuste', 'Reprovada']));
    const comPedido = new Set(dados.SolicitacaoAumentoCusto.map((s) => s.projeto_id));
    const passaramDaIniciacao = dados.Projeto.filter((p) => p.faseAtual !== 'Iniciação');
    expect(passaramDaIniciacao.every((p) => comPedido.has(String(p._id)))).toBe(true);
    expect(dados.SolicitacaoAumentoCusto.some((s) => s.historico.some((e) => e.acao === 'Devolveu para ajuste'))).toBe(true);
  });

  it('há pedidos de projeto para aprovar e para abrir', () => {
    expect(dados.SolicitacaoProjeto.map((s) => s.status)).toEqual(expect.arrayContaining(['pendente', 'aprovado']));
  });

  it('as datas são recentes: tudo acontece num intervalo de um ano em torno do dia da carga', () => {
    const dia = (br) => { const [d, m, a] = br.split('/').map(Number); return new Date(a, m - 1, d); };
    for (const p of dados.Projeto) {
      expect(Math.abs(dia(p.dataInicio) - HOJE) / 864e5, p.nome).toBeLessThan(366);
      expect(Math.abs(dia(p.dataFim) - HOJE) / 864e5, p.nome).toBeLessThan(366);
    }
  });

  it('as referências entre registros apontam para registros que existem', () => {
    const projetos = new Set(dados.Projeto.map((p) => String(p._id)));
    const modelos = new Set(dados.DocumentoTemplate.map((m) => String(m._id)));
    for (const c of COLECOES_DEMO.filter((x) => !['Projeto', 'DocumentoTemplate', 'SolicitacaoProjeto'].includes(x))) {
      expect(dados[c].every((r) => projetos.has(r.projeto_id)), c).toBe(true);
    }
    expect(dados.Documento.every((d) => modelos.has(d.template_id))).toBe(true);
  });

  it('todo registro passa na validação do esquema da entidade', () => {
    const schemas = loadSchemas();
    for (const c of COLECOES_DEMO) {
      for (const r of dados[c]) {
        const { _id, created_date, updated_date, created_by, ...campos } = r;
        expect(validate(schemas[c], campos, { partial: false }), `${c} ${r.nome || r.descricao || ''}`).toEqual([]);
      }
    }
  });

  it('não traz nenhuma pessoa real: e-mails fictícios e aprovadores como equipe do PMO', () => {
    const emails = JSON.stringify(dados).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
    expect(emails.filter((e) => !e.endsWith('@empresa.com'))).toEqual([]);
    expect(new Set(dados.Projeto.map((p) => p.pmoAprovador))).toEqual(new Set([NOME_DEMO]));
    expect(dados.Projeto.every((p) => p.created_by === EMAIL_DEMO)).toBe(true);
  });
});

describe('carregarDemo', () => {
  let mongod;
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri('demo'));
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });
  beforeEach(async () => { await mongoose.connection.db.dropDatabase(); });
  const db = () => mongoose.connection.db;

  it('num banco vazio, grava tudo com os mesmos ids', async () => {
    const r = await carregarDemo(db(), dados);
    expect(r.carregado).toBe(true);
    expect(r.colecoes).toMatchObject({ Projeto: 10, DocumentoTemplate: 5 });
    const projeto = await db().collection('Projeto').findOne({ _id: dados.Projeto[0]._id });
    expect(projeto.nome).toBe(dados.Projeto[0].nome);
  });

  it('com modelos já no banco, cria só os que faltam e liga os documentos aos que ficaram', async () => {
    const { insertedId } = await db().collection('DocumentoTemplate').insertOne({ nome: 'Termo de encerramento', codigo: 'DOC-004' });
    const r = await carregarDemo(db(), dados);
    expect(r.colecoes.DocumentoTemplate).toBe(4);
    const termos = await db().collection('Documento').find({ templateCodigo: 'DOC-004' }).toArray();
    expect(termos.length).toBeGreaterThan(0);
    expect(termos.every((d) => d.template_id === String(insertedId))).toBe(true);
  });

  it('num banco que já tem projetos, não grava nada', async () => {
    await db().collection('Projeto').insertOne({ nome: 'Real' });
    expect(await carregarDemo(db(), dados)).toEqual({ carregado: false, colecoes: {} });
    expect(await db().collection('Risco').countDocuments()).toBe(0);
  });
});
