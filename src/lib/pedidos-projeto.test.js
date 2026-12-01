// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  ABAS_PEDIDOS, pedidosDaAba, contarAbas, proximoCodigo, faixaDePrazo, criticidadeDaAbertura, novaAbertura,
  validarAbertura, projetoDaAbertura, pedidosHtml,
} from './pedidos-projeto.js';

const PEDIDOS = [
  { id: 'p1', nome: 'Assinatura Eletrônica', status: 'pendente', dataAbertura: '27/11/2026', solicitanteNome: 'Viviane Castro', solicitanteEmail: 'viviane@empresa.com', areaSolicitante: 'Jurídico', empresa: 'Empresa B', tipoProjeto: 'TI',
    objetivo: 'Assinar contratos', justificativa: '9 dias por contrato', escopo: 'Plataforma', criterios: '2 dias', areasImpactadas: ['Jurídico', 'Suprimentos', 'Comercial'],
    recursos: [{ nome: 'Licença', qtd: 1, valorUnit: 42000 }, { nome: 'Integração', qtd: 1, valorUnit: 35000 }] },
  { id: 'p2', nome: 'Reuso de Água', status: 'pendente', dataAbertura: '22/11/2026', solicitanteNome: 'Sofia Nunes', tipoProjeto: 'NEGOCIO', recursos: [] },
  { id: 'p3', nome: 'Manutenção Preditiva', status: 'aprovado', dataAbertura: '15/11/2026', dataAprovacao: '19/11/2026', aprovador: 'Marina Costa', solicitanteNome: 'Mariana Duarte', solicitanteEmail: 'mariana@empresa.com',
    tipoProjeto: 'NEGOCIO', empresa: 'Empresa C', areasImpactadas: ['Manutenção', 'Produção', 'TI'], recursos: [{ nome: 'Sensores', qtd: 30, valorUnit: 3200 }, { nome: 'Plataforma', qtd: 1, valorUnit: 90000 }] },
  { id: 'p4', nome: 'Portal do Fornecedor', status: 'aberto', dataAbertura: '01/11/2026', dataAberturaProjeto: '18/11/2026', pmoAprovador: 'Marina Costa', codigoAtribuido: 'PRJ-TI-2026-11', projeto_id: 'x1' },
  { id: 'p5', nome: 'Inventário Rotativo', status: 'reprovado', dataAbertura: '01/10/2026', dataReprovacao: '10/10/2026', reprovadoPor: 'Ricardo Nogueira', motivoReprovacao: 'Incluir no orçamento de 2027.' },
];
const USER = { name: 'Marina Costa', email: 'marina@empresa.com' };

describe('abas e lista', () => {
  it('separa os pedidos pela situação e conta cada aba', () => {
    expect(ABAS_PEDIDOS.map(([id]) => id)).toEqual(['aprovacao', 'abertura', 'aberto', 'reprovado']);
    expect(contarAbas(PEDIDOS)).toEqual({ aprovacao: 2, abertura: 1, aberto: 1, reprovado: 1 });
  });

  it('pendentes em ordem de chegada; os já decididos, do mais recente para o mais antigo', () => {
    expect(pedidosDaAba(PEDIDOS, 'aprovacao').map((p) => p.id)).toEqual(['p2', 'p1']);
    const decididos = [...PEDIDOS, { id: 'p6', status: 'aberto', dataAbertura: '01/09/2026', dataAberturaProjeto: '25/11/2026' }];
    expect(pedidosDaAba(decididos, 'aberto').map((p) => p.id)).toEqual(['p6', 'p4']);
  });
});

describe('código do projeto', () => {
  it('sugere o próximo número do ano, com a unidade do pedido', () => {
    const codigos = ['PRJ-TI-2026-11', 'PRJ-IND-2026-14', 'prj-ti-2025-30', 'OUTRO-1'];
    expect(proximoCodigo(codigos, 'TI', 2026)).toBe('PRJ-TI-2026-15');
    expect(proximoCodigo(codigos, 'NEGOCIO', 2026)).toBe('PRJ-NEG-2026-15');
    expect(proximoCodigo([], 'TI', 2027)).toBe('PRJ-TI-2027-01');
  });
});

describe('criticidade', () => {
  it('o prazo sai das datas: até 3 meses baixo, até 9 médio, acima alto', () => {
    expect(faixaDePrazo('2027-01-01', '2027-03-15')).toMatchObject({ faixa: 1, meses: 2 });
    expect(faixaDePrazo('2027-01-11', '2027-09-10')).toMatchObject({ faixa: 2, meses: 8 });
    expect(faixaDePrazo('2027-01-01', '2028-01-01')).toMatchObject({ faixa: 3, meses: 12 });
    expect(faixaDePrazo('', '2027-01-01')).toBeNull();
  });

  it('calcula a nota com prazo, custo e áreas automáticos e o impacto e a aquisição escolhidos', () => {
    const c = criticidadeDaAbertura({ inicio: '2027-01-11', fim: '2027-09-10', custo: 186000, areas: 3, impacto: 2, aquisicao: 2 });
    expect(c).toMatchObject({ score: 2, label: 'Média' });
    expect(c.faixas).toMatchObject({ prazo: 2, custo: 2, areas: 2 });
    expect(criticidadeDaAbertura({ inicio: '2027-01-01', fim: '2028-06-01', custo: 900000, areas: 6, impacto: 3, aquisicao: 3 }).label).toBe('Alta');
    expect(criticidadeDaAbertura({ custo: 10000, areas: 1, impacto: 1, aquisicao: 1 }).label).toBe('Baixa');
  });
});

describe('abertura', () => {
  const codigos = ['PRJ-TI-2026-11'];
  const pedido = PEDIDOS[2];

  it('começa com o código sugerido e quem pediu como responsável', () => {
    expect(novaAbertura(pedido, { codigos, ano: 2026 })).toMatchObject({ codigo: 'PRJ-NEG-2026-12', responsavel: 'Mariana Duarte', status: 'Backlog', impacto: 1, aquisicao: 1 });
  });

  it('exige código livre, responsável e datas em ordem', () => {
    const ok = { codigo: 'PRJ-NEG-2026-12', responsavel: 'Mariana Duarte', inicio: '2027-01-11', fim: '2027-09-10', status: 'Backlog' };
    expect(validarAbertura(ok, codigos)).toEqual([]);
    expect(validarAbertura({ ...ok, codigo: ' prj-ti-2026-11 ' }, codigos)).toEqual(['Já existe um projeto com o código prj-ti-2026-11.']);
    expect(validarAbertura({ ...ok, codigo: '', responsavel: '', inicio: '' }, codigos)).toEqual(['Informe o código do projeto.', 'Escolha o responsável.', 'Informe o início previsto.']);
    expect(validarAbertura({ ...ok, fim: '2027-01-01' }, codigos)).toEqual(['O fim previsto precisa ser depois do início.']);
    expect(validarAbertura({ ...ok, status: 'Concluído' }, codigos)).toEqual(['O projeto começa em Backlog ou Em andamento.']);
  });

  it('monta o projeto com os dados do pedido, as datas, a criticidade e quem abriu', () => {
    const a = { codigo: ' PRJ-NEG-2026-12 ', responsavel: 'Paulo Henrique', equipe_id: 'e1', inicio: '2027-01-11', fim: '2027-09-10', status: 'Em andamento', impacto: 2, aquisicao: 2 };
    const p = projetoDaAbertura(pedido, a, USER, new Date(2026, 11, 1));
    expect(p).toMatchObject({
      codigo: 'PRJ-NEG-2026-12', nome: 'Manutenção Preditiva', unidade: 'NEGOCIO', empresa: 'Empresa C', responsavel: 'Paulo Henrique', equipe_id: 'e1',
      status: 'Em andamento', faseAtual: 'Iniciação', dataInicio: '11/01/2027', dataFim: '10/09/2027', custoPrevisto: 186000,
      criticidade: 2, criticidadeLabel: 'Média', aprovadorSolicitacao: 'Marina Costa', dataAprovacaoSolicitacao: '19/11/2026', pmoAprovador: 'Marina Costa', dataAberturaPMO: '01/12/2026',
    });
  });
});

describe('tela', () => {
  const montar = (props = {}) => {
    const div = document.createElement('div');
    div.innerHTML = pedidosHtml({ pedidos: PEDIDOS, aba: 'aprovacao', pessoas: ['Mariana Duarte', 'Paulo Henrique'], equipes: [{ id: 'e1', nome: 'Manutenção' }], codigos: ['PRJ-TI-2026-11'], ano: 2026, ...props });
    return div;
  };

  it('as abas mostram a contagem e marcam a escolhida', () => {
    const div = montar({ aba: 'abertura' });
    expect(div.querySelector('[role="tab"][aria-selected="true"]').dataset.aba).toBe('abertura');
    expect(div.querySelector('[data-aba="aprovacao"]').textContent).toContain('2');
  });

  it('sem pedido escolhido, abre o primeiro da aba', () => {
    const div = montar();
    expect(div.querySelector('.pp-item.on').dataset.id).toBe('p2');
    expect(div.querySelector('.pp-det h2').textContent).toBe('Reuso de Água');
  });

  it('o pedido aguardando aprovação mostra o resumo, os itens e Aprovar e Reprovar', () => {
    const det = montar({ selecionado: 'p1' }).querySelector('.pp-det');
    expect(det.textContent).toContain('Viviane Castro');
    expect(det.textContent).toContain('R$ 77.000,00');
    expect(det.querySelectorAll('.pp-itens tbody tr')).toHaveLength(2);
    expect(det.querySelector('[data-action="pp-aprovar"]')).not.toBeNull();
    expect(det.querySelector('[data-action="pp-reprovar"]')).not.toBeNull();
  });

  it('reprovar abre o campo do motivo', () => {
    const det = montar({ selecionado: 'p1', reprovando: true, erros: ['Escreva o motivo da reprovação.'] }).querySelector('.pp-det');
    expect(det.querySelector('[data-pp="motivo"]').getAttribute('aria-invalid')).toBe('true');
    expect(det.querySelector('[data-action="pp-confirmar-reprovacao"]')).not.toBeNull();
    expect(det.querySelector('[role="alert"]').textContent).toContain('motivo');
  });

  it('o pedido aprovado mostra o formulário de abertura e a criticidade', () => {
    const det = montar({ aba: 'abertura' }).querySelector('.pp-det');
    expect(det.querySelector('[data-pp="codigo"]').value).toBe('PRJ-NEG-2026-12');
    expect(det.querySelector('[data-pp="responsavel"]').value).toBe('Mariana Duarte');
    expect([...det.querySelectorAll('[data-pp="status"]')].map((b) => b.dataset.valor)).toEqual(['Backlog', 'Em andamento']);
    expect(det.querySelector('.pp-crit-res').textContent).toMatch(/Baixa|Média|Alta/);
    expect(det.querySelector('[data-action="pp-abrir"]')).not.toBeNull();
  });

  it('mostra o rascunho da abertura do pedido na tela, mesmo sem ele ter sido escolhido', () => {
    const det = montar({ aba: 'abertura', aberturas: { p3: { codigo: 'PRJ-X', responsavel: 'Paulo Henrique', equipe_id: '', inicio: '2027-01-11', fim: '2027-09-10', status: 'Em andamento', impacto: 2, aquisicao: 2 } } }).querySelector('.pp-det');
    expect(det.querySelector('[data-pp="inicio"]').value).toBe('2027-01-11');
    expect(det.querySelector('[data-pp="status"][aria-pressed="true"]').dataset.valor).toBe('Em andamento');
  });

  it('o pedido aberto leva ao projeto; o reprovado mostra o motivo', () => {
    const aberto = montar({ aba: 'aberto' }).querySelector('.pp-det');
    expect(aberto.querySelector('[data-action="goto-project"]').dataset.id).toBe('x1');
    expect(aberto.textContent).toContain('Aberto em 18/11/2026 por Marina Costa');
    expect(montar({ aba: 'reprovado' }).querySelector('.pp-motivo').textContent).toContain('Incluir no orçamento de 2027.');
  });

  it('trata o texto do pedido como texto', () => {
    const div = montar({ pedidos: [{ ...PEDIDOS[0], nome: '<img src=x onerror=alert(1)>' }] });
    expect(div.querySelector('img')).toBeNull();
  });

  it('aba vazia avisa', () => {
    expect(montar({ pedidos: [] }).textContent).toContain('Nenhum pedido aguardando aprovação.');
  });
});
