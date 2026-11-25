import { describe, it, expect } from 'vitest';
import { montarStatusReport } from './status-pdf.js';

const PROJETO = { id: 'p1', nome: 'Automação da Linha de Envase 04', codigo: 'PRJ-IND-2026-01', empresa: 'Empresa A', responsavel: 'Marina Costa', kickoff: '05/08/2026', golive: '25/11/2026', faseAtual: 'Encerramento' };
const ATIVIDADES = [
  { id: 'a1', nome: '1.0 Engenharia executiva', inicioCalc: '2026-08-01', fimCalc: '2026-08-25', duracao: 25, progresso: 100 },
  { id: 'a2', nome: '2.0 Aquisição de CLPs', inicioCalc: '2026-08-26', fimCalc: '2026-09-29', duracao: 35, progresso: 70, responsavel: 'Fernanda Lima' },
  { id: 'a3', nome: '3.0 Montagem em campo', inicioCalc: '2026-09-30', fimCalc: '2026-10-29', duracao: 30, progresso: 20 },
  { id: 'a4', nome: '4.0 Comissionamento', inicioCalc: '2026-10-30', fimCalc: '2026-11-23', duracao: 25, progresso: 0 },
];
const RISCOS = [{ id: 'r1', tipo: 'Issue', descricao: 'Retenção na alfândega', nivel: 5, probabilidade: 4, status: 'Aberto', plano: 'Fretamento expresso' }];
const METRICAS = { tapTotal: 800000, atualTotal: 920000, realTotal: 740000, estouroPct: 15, consumoPct: 92.5 };
const montar = (opcoes = {}) => montarStatusReport(PROJETO, {
  atividades: ATIVIDADES, riscos: RISCOS, medicoes: [], metricas: METRICAS, data: '2026-11-25', geradoEm: '25/11/2026', ...opcoes,
});
const texto = (pdf) => pdf.output();

describe('montarStatusReport', () => {
  it('traz cabeçalho, números, curva, atrasadas, riscos, próximas e rodapé numerado', () => {
    const pdf = montar();
    const t = texto(pdf);
    for (const trecho of ['Status report', 'Automação da Linha de Envase 04', 'Situação em 25/11/2026', 'Farol de prazo', 'Atrasado',
      '48%', 'Curva S', 'Atividades atrasadas', '2.0 Aquisição de CLPs', '57 dias', 'Riscos abertos', 'R01', 'Retenção na alfândega',
      'Próximas atividades', 'Nenhuma atividade termina nos próximos 15 dias.',
      'PRJ-IND-2026-01, gerado em 25/11/2026', `Página 1 de ${pdf.getNumberOfPages()}`]) {
      expect(t).toContain(trecho);
    }
  });

  it('sem "Mostrar custos" não leva nenhum valor nem menção a custo', () => {
    const t = texto(montar());
    expect(t).not.toMatch(/R\$|TAP|[Cc]usto/);
  });

  it('com "Mostrar custos" leva a seção de custos para uso interno', () => {
    const t = texto(montar({ mostrarCustos: true }));
    for (const trecho of ['Custos', 'uso interno', 'R$ 800.000,00', 'R$ 920.000,00', '15% acima do TAP']) expect(t).toContain(trecho);
  });

  it('muitas atividades atrasadas quebram a página, com todas numeradas', () => {
    const muitas = Array.from({ length: 60 }, (_, i) => ({ id: `x${i}`, nome: `Atividade ${i}`, inicioCalc: '2026-08-01', fimCalc: '2026-09-01', duracao: 5, progresso: 10 }));
    const pdf = montar({ atividades: muitas });
    const paginas = pdf.getNumberOfPages();
    expect(paginas).toBeGreaterThan(1);
    expect(texto(pdf)).toContain(`Página ${paginas} de ${paginas}`);
  });

  it('nomes longos quebram linha na tabela em vez de serem cortados', () => {
    const longa = { ...ATIVIDADES[1], nome: '2.0 Aquisição de CLPs, painéis elétricos e instrumentação de campo' };
    const t = texto(montar({ atividades: [longa], riscos: [{ ...RISCOS[0], descricao: 'Retenção de componentes eletrônicos na alfândega de Santos' }] }));
    expect(t).toContain('instrumentação');
    expect(t).toContain('Santos');
  });

  it('cronograma vazio e nenhum risco têm aviso no lugar da curva e das tabelas', () => {
    const t = texto(montar({ atividades: [], riscos: [] }));
    for (const trecho of ['Ainda não há datas no Cronograma', 'Nenhuma atividade atrasada.', 'Nenhum risco ou issue aberto.']) expect(t).toContain(trecho);
  });
});
