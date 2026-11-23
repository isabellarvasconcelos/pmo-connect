import { describe, it, expect } from 'vitest';
import { identificacaoTAP, custosTAP, aprovacoesTAP, montarTAP } from './tap-pdf.js';

const projeto = (dados = {}) => ({
  id: 'p1', codigo: 'PRJ-IND-2026-01', nome: 'Automação da Linha de Envase 04', empresa: 'Empresa A', responsavel: 'Marina Costa',
  dataInicio: '01/08/2026', dataFim: '15/12/2026', kickoff: '05/08/2026', golive: '25/11/2026',
  solicitanteNome: 'Roberto Almeida', areaSolicitante: 'Produção', solicitanteEmail: 'roberto@empresa.com',
  objetivo: 'Automatizar a linha 04.', justificativa: 'Atraso dos CLPs.', escopo: 'Painéis e sensores.', foraEscopo: 'Reforma civil.',
  criterios: 'OEE >= 85%.', areasImpactadas: ['Produção', 'TI'],
  recursos: [{ nome: 'Painéis CLP', qtd: 2, valorUnit: 240000 }, { nome: 'Montagem', qtd: '1', valor: '320000' }],
  criticidade: 2.65, criticidadeLabel: 'Alta',
  aprovadorSolicitacao: 'Isabella Vasconcelos', dataAprovacaoSolicitacao: '25/07/2026', pmoAprovador: 'Isabella Vasconcelos', dataAberturaPMO: '28/07/2026',
  ...dados,
});

describe('identificacaoTAP', () => {
  it('reúne os dados do projeto lendo a empresa do cadastro (e não de "emp")', () => {
    expect(Object.fromEntries(identificacaoTAP(projeto()))).toEqual({
      'Código': 'PRJ-IND-2026-01', Empresa: 'Empresa A', 'Responsável': 'Marina Costa',
      Solicitante: 'Roberto Almeida, da área de Produção', 'Período': '01/08/2026 a 15/12/2026',
      Kickoff: '05/08/2026', 'Go-live': '25/11/2026', Criticidade: 'Alta (2,65 de 3)',
    });
  });

  it('escreve "A definir" no que ainda não foi preenchido', () => {
    const d = Object.fromEntries(identificacaoTAP(projeto({ empresa: '', kickoff: '', criticidade: undefined, dataInicio: '', dataFim: '' })));
    expect(d).toMatchObject({ Empresa: 'A definir', Kickoff: 'A definir', Criticidade: 'A definir', 'Período': 'A definir' });
  });
});

describe('custosTAP', () => {
  it('calcula o total de cada item e do projeto, aceitando valores em texto', () => {
    const { itens, total } = custosTAP(projeto());
    expect(itens).toEqual([
      ['Painéis CLP', '2', 'R$ 240.000,00', 'R$ 480.000,00'],
      ['Montagem', '1', 'R$ 320.000,00', 'R$ 320.000,00'],
    ]);
    expect(total).toBe('R$ 800.000,00');
  });

  it('não tem itens quando o TAP não estimou custo', () => {
    expect(custosTAP(projeto({ recursos: [] }))).toEqual({ itens: [], total: 'R$ 0,00' });
  });
});

describe('aprovacoesTAP', () => {
  it('lista as etapas com quem fez e quando, deixando a data em branco quando não há', () => {
    expect(aprovacoesTAP(projeto())).toEqual([
      ['Pedido do projeto', 'Roberto Almeida', ''],
      ['Aprovação do pedido', 'Isabella Vasconcelos', '25/07/2026'],
      ['Abertura pelo PMO', 'Isabella Vasconcelos', '28/07/2026'],
    ]);
  });

  it('marca como pendente a etapa que ainda não aconteceu', () => {
    expect(aprovacoesTAP(projeto({ pmoAprovador: '', dataAberturaPMO: '' }))[2]).toEqual(['Abertura pelo PMO', 'Pendente', '']);
  });
});

describe('montarTAP', () => {
  const texto = (pdf) => pdf.output();

  it('gera o documento com título, seções, tabela de custo, assinaturas e rodapé numerado', () => {
    const pdf = montarTAP(projeto(), { hoje: '23/11/2026' });
    const t = texto(pdf);
    for (const trecho of ['Termo de Abertura do Projeto', 'Automação da Linha de Envase 04', 'Objetivo', 'Fora do escopo',
      'Custo estimado', 'R$ 800.000,00', 'Aprovações', 'Assinaturas', 'Responsável pelo projeto',
      'PRJ-IND-2026-01, gerado em 23/11/2026', `Página 1 de ${pdf.getNumberOfPages()}`]) {
      expect(t).toContain(trecho);
    }
  });

  it('quebra a página quando o texto é longo, numerando todas', () => {
    const longo = 'Texto longo do escopo. '.repeat(400);
    const pdf = montarTAP(projeto({ escopo: longo }), { hoje: '23/11/2026' });
    const paginas = pdf.getNumberOfPages();
    expect(paginas).toBeGreaterThan(1);
    expect(texto(pdf)).toContain(`Página ${paginas} de ${paginas}`);
  });

  it('avisa nas seções vazias em vez de deixá-las em branco', () => {
    expect(texto(montarTAP(projeto({ foraEscopo: '' }), { hoje: '23/11/2026' }))).toContain('Não informado.');
  });
});
