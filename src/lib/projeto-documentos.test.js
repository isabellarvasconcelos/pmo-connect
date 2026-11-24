// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { checklistDocumentos, documentosHtml, modelosQueFaltam } from './projeto-documentos.js';

const projeto = (dados = {}) => ({
  id: 'p1', codigo: 'PRJ-1', faseAtual: 'Planejamento', criticidade: 2.65, criticidadeLabel: 'Alta',
  pmoAprovador: 'Isabella', dataAberturaPMO: '28/07/2026', ...dados,
});
const TEMPLATES = [
  { id: 't1', codigo: 'DOC-001', nome: 'Termo de Abertura do Projeto (TAP)', campos: [] },
  { id: 't2', codigo: 'DOC-002', nome: 'Plano de Projeto', descricao: 'Objetivo e escopo.', campos: [{ label: 'Objetivo', tipo: 'textarea' }] },
  { id: 't3', codigo: 'DOC-003', nome: 'Solicitação de Aumento de Custo', campos: [] },
  { id: 't4', codigo: 'DOC-004', nome: 'Termo de encerramento', fase: 'Encerramento', campos: [{ label: 'Entregas', tipo: 'textarea' }] },
  { id: 't7', codigo: 'DOC-005', nome: 'Lições aprendidas', fase: 'Encerramento', campos: [{ label: 'O que funcionou', tipo: 'textarea' }] },
  { id: 't5', codigo: 'DOC-010', nome: 'Checklist livre', campos: [] },
  { id: 't6', codigo: 'DOC-020', nome: 'Ata de kickoff', descricao: 'Registro da reunião de abertura.', fase: 'Iniciação', campos: [{ label: 'Objetivo', tipo: 'textarea' }] },
];
const doc = (dados) => ({ projeto_id: 'p1', template_id: 't6', templateNome: 'Ata de kickoff', valores: { Objetivo: 'Automatizar.' }, criadoPor: 'Marina', dataCriacao: '12/08/2026', ...dados });

describe('checklistDocumentos', () => {
  it('segue as fases: TAP na Iniciação, cronograma no Planejamento e os modelos de cada fase', () => {
    const { itens } = checklistDocumentos(projeto(), { templates: TEMPLATES, documentos: [] });
    expect(itens.map((i) => `${i.fase || 'Sem fase'}: ${i.nome}`)).toEqual([
      'Iniciação: Termo de abertura (TAP)', 'Iniciação: Ata de kickoff', 'Planejamento: Cronograma',
      'Encerramento: Termo de encerramento', 'Encerramento: Lições aprendidas', 'Sem fase: Checklist livre',
    ]);
  });

  it('deixa fora do checklist o TAP manual, o Plano de Projeto e o aumento de custo', () => {
    const nomes = checklistDocumentos(projeto(), { templates: TEMPLATES, documentos: [] }).itens.map((i) => i.nome);
    expect(nomes).not.toContain('Termo de Abertura do Projeto (TAP)');
    expect(nomes).not.toContain('Plano de Projeto');
    expect(nomes).not.toContain('Solicitação de Aumento de Custo');
  });

  it('marca pronto, pendente (fase alcançada ou sem fase) e futuro, e conta só o que já é devido', () => {
    const { itens, prontos, devidos } = checklistDocumentos(projeto(), { templates: TEMPLATES, documentos: [] });
    expect(itens.map((i) => i.estado)).toEqual(['pronto', 'pendente', 'pendente', 'futuro', 'futuro', 'pendente']);
    expect([prontos, devidos]).toEqual([1, 4]);
  });

  it('no Encerramento, os dois documentos passam a ser devidos', () => {
    const { itens } = checklistDocumentos(projeto({ faseAtual: 'Encerramento' }), { templates: TEMPLATES, documentos: [] });
    expect(itens.filter((i) => i.fase === 'Encerramento').map((i) => i.estado)).toEqual(['pendente', 'pendente']);
  });

  it('o TAP fica pendente enquanto o PMO não abre o projeto', () => {
    const { itens } = checklistDocumentos(projeto({ pmoAprovador: '' }), { templates: TEMPLATES, documentos: [] });
    expect(itens[0].estado).toBe('pendente');
  });

  it('um documento por modelo: vale o mais recente e os outros viram versões anteriores', () => {
    const documentos = [doc({ id: 'd1', created_date: '2026-08-01T10:00:00Z' }), doc({ id: 'd2', created_date: '2026-08-12T10:00:00Z' })];
    const ata = checklistDocumentos(projeto(), { templates: TEMPLATES, documentos }).itens[1];
    expect(ata.estado).toBe('pronto');
    expect(ata.documento.id).toBe('d2');
    expect(ata.anteriores.map((d) => d.id)).toEqual(['d1']);
  });

  it('o cronograma fica pronto com linha de base ou planilha importada, não só por ter atividades', () => {
    const cron = (dados) => checklistDocumentos(projeto(), { templates: TEMPLATES, documentos: [], cronograma: dados }).itens.find((i) => i.tipo === 'cronograma');
    expect(cron({ atividades: 5, comLinhaDeBase: 0 }).estado).toBe('pendente');
    expect(cron({ atividades: 5, comLinhaDeBase: 2 }).estado).toBe('pronto');
    expect(cron({ atividades: 0, comLinhaDeBase: 0, planilha: 'cronograma.xlsx' }).estado).toBe('pronto');
  });

  it('guarda em "outros" os documentos de modelos fora do checklist', () => {
    const documentos = [
      doc({ id: 'd9', template_id: 't1', templateNome: 'Termo de Abertura do Projeto (TAP)', created_date: '2026-08-01' }),
      doc({ id: 'd8', template_id: 't2', templateNome: 'Plano de Projeto', created_date: '2026-08-12' }),
    ];
    expect(checklistDocumentos(projeto(), { templates: TEMPLATES, documentos }).outros.map((d) => d.id)).toEqual(['d8', 'd9']);
  });
});

describe('documentosHtml', () => {
  const montar = (p, ctx = {}) => {
    document.body.innerHTML = documentosHtml(p, { admin: true, templates: TEMPLATES, documentos: [], anexos: [], urlDownload: (id) => `/baixar/${id}`, ...ctx });
    return document.body;
  };
  const texto = (el) => el.textContent.replace(/\s+/g, ' ').trim();

  it('mostra o progresso e destaca o que falta com "Preencher"', () => {
    const tela = montar(projeto());
    expect(texto(tela.querySelector('.dc-prog'))).toContain('1 de 4');
    const pendente = tela.querySelector('.dc-modelo.pendente');
    expect(texto(pendente)).toContain('Ata de kickoff');
    expect(pendente.querySelector('[data-action="criar-doc"]').dataset.tpl).toBe('t6');
  });

  it('cronograma: diz o que falta e leva à aba Cronograma; pronto também exporta o Excel', () => {
    const item = (cronograma) => [...montar(projeto(), { cronograma }).querySelectorAll('.dc-modelo')].find((m) => texto(m).includes('Cronograma'));
    const pendente = item({ atividades: 5, comLinhaDeBase: 0 });
    expect(texto(pendente)).toContain('5 atividades, ainda sem linha de base.');
    expect(pendente.querySelector('[data-action="switch-tab"]').dataset.tab).toBe('cronograma');
    const vazio = item({ atividades: 0, comLinhaDeBase: 0 });
    expect(texto(vazio)).toContain('Ainda não montado.');
    const pronto = item({ atividades: 12, comLinhaDeBase: 12, planilha: 'plano.xlsx' });
    expect(texto(pronto)).toContain('12 atividades, com linha de base. Importado de plano.xlsx.');
    expect(pronto.querySelector('[data-action="exportar-cronograma"]').dataset.id).toBe('p1');
  });

  it('modelo de fase futura aparece neutro, sem botão', () => {
    const futuro = montar(projeto()).querySelector('.dc-modelo.futuro');
    expect(texto(futuro)).toContain('Termo de encerramento');
    expect(texto(futuro)).toContain('Para a fase de Encerramento');
    expect(futuro.querySelector('button')).toBeNull();
  });

  it('documento pronto tem Ver e Editar, e abre embaixo do próprio item', () => {
    const documentos = [doc({ id: 'd2', created_date: '2026-08-12T00:00:00Z' }), doc({ id: 'd1', created_date: '2026-01-01T00:00:00Z' })];
    const tela = montar(projeto(), { documentos, abertoId: 'd2' });
    const ata = [...tela.querySelectorAll('.dc-modelo')].find((m) => texto(m).includes('Ata de kickoff'));
    expect(ata.querySelector('[data-action="fechar-doc"]')).not.toBeNull();
    expect(ata.querySelector('[data-action="editar-doc"]').dataset.doc).toBe('d2');
    expect(texto(tela.querySelector('.dc-aberto'))).toContain('Automatizar.');
    expect(texto(tela.querySelector('.dc-aberto'))).toContain('1 versão anterior');
  });

  it('o formulário preenche os campos ao editar e diz qual documento salvar', () => {
    const tela = montar(projeto(), { documentos: [doc({ id: 'd2' })], editando: { templateId: 't6', documentoId: 'd2' } });
    expect(tela.querySelector('[data-docfield="0"]').value).toBe('Automatizar.');
    expect(tela.querySelector('[data-action="salvar-doc"]').dataset.doc).toBe('d2');
  });

  it('arquivos em grade, com área para soltar e link de download', () => {
    const anexos = [{ id: 'a1', nome: 'contrato.pdf', tamanho: 2400000, data: '05/08/2026', arquivo_id: 'f1' }];
    const tela = montar(projeto(), { anexos });
    expect(tela.querySelector('.dc-solta input[data-action-file="anexar-doc"]')).not.toBeNull();
    const arq = tela.querySelector('.dc-arq');
    expect(texto(arq)).toContain('PDF');
    expect(arq.querySelector('a[download]').getAttribute('href')).toBe('/baixar/a1');
  });

  it('para quem só vê: sem Preencher, Editar, apagar nem área para soltar', () => {
    const anexos = [{ id: 'a1', nome: 'contrato.pdf', tamanho: 10, data: '05/08/2026', arquivo_id: 'f1' }];
    const tela = montar(projeto(), { admin: false, documentos: [doc({ id: 'd2' })], anexos });
    for (const sel of ['[data-action="criar-doc"]', '[data-action="editar-doc"]', '[data-action="del-doc"]', '[data-action="del-doc-anexo"]', '.dc-solta']) {
      expect(tela.querySelector(sel)).toBeNull();
    }
    expect(texto(tela.querySelector('.dc-modelo.pendente') || document.createElement('i'))).not.toContain('Preencher');
  });

  it('não deixa texto de documento ou arquivo virar HTML', () => {
    const tela = montar(projeto(), {
      documentos: [doc({ id: 'd2', valores: { Objetivo: '<img src=x onerror=alert(1)>' } })], abertoId: 'd2',
      anexos: [{ id: 'a1', nome: '<b>x</b>.pdf', tamanho: 1, data: 'hoje' }],
    });
    expect(tela.querySelector('img')).toBeNull();
    expect(tela.querySelector('.dc-arq b b')).toBeNull();
  });
});

describe('modelosQueFaltam', () => {
  it('devolve os modelos padrão cujo código ainda não está gravado', () => {
    const padrao = [{ codigo: 'DOC-001' }, { codigo: 'DOC-004' }, { codigo: 'DOC-005' }];
    expect(modelosQueFaltam(padrao, [{ codigo: 'DOC-001' }, { codigo: 'DOC-004' }]).map((m) => m.codigo)).toEqual(['DOC-005']);
    expect(modelosQueFaltam(padrao, [])).toHaveLength(3);
  });
});
