// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  medicaoDoDia, curvaPrevista, serieRealizada, atividadesAtrasadas, proximasAtividades,
  riscosDoRelatorio, statusReportHtml, dataDoRelatorioValida,
} from './projeto-status.js';

// O cronograma do Envase 04 como chega da tela (datas já calculadas, sem linha de base).
const atividade = (dados) => ({ progresso: 0, ...dados });
const ATIVIDADES = [
  atividade({ id: 'a1', nome: '1.0 Engenharia executiva', inicioCalc: '2026-08-01', fimCalc: '2026-08-25', duracao: 25, progresso: 100, responsavel: 'Marina Costa' }),
  atividade({ id: 'a2', nome: '2.0 Aquisição de CLPs', inicioCalc: '2026-08-26', fimCalc: '2026-09-29', duracao: 35, progresso: 70, responsavel: 'Fernanda Lima' }),
  atividade({ id: 'a3', nome: '3.0 Montagem em campo', inicioCalc: '2026-09-30', fimCalc: '2026-10-29', duracao: 30, progresso: 20, responsavel: 'Carlos Mendes' }),
  atividade({ id: 'a4', nome: '4.0 Comissionamento', inicioCalc: '2026-10-30', fimCalc: '2026-11-23', duracao: 25, progresso: 0, responsavel: 'Marina Costa' }),
];
const HOJE = '2026-11-25';
const RISCOS = [
  { id: 'r1', tipo: 'Issue', descricao: 'Retenção na alfândega', nivel: 5, probabilidade: 4, status: 'Aberto', plano: 'Fretamento expresso' },
  { id: 'r2', tipo: 'Risco', descricao: 'Variação cambial', nivel: 4, probabilidade: 4, status: 'Aberto', plano: 'Suplementação' },
  { id: 'r3', tipo: 'Oportunidade', descricao: 'Reaproveitar sensores', nivel: 3, probabilidade: 3, status: 'Aberto' },
  { id: 'r4', tipo: 'Risco', descricao: 'Greve', nivel: 5, probabilidade: 5, status: 'Concluído' },
];
const METRICAS = { tapTotal: 800000, atualTotal: 920000, realTotal: 740000, estouroPct: 15, consumoPct: 92.5, farolCusto: 'amarelo' };
const PROJETO = { id: 'p1', nome: 'Automação da Linha de Envase 04', codigo: 'PRJ-IND-2026-01', kickoff: '05/08/2026', golive: '25/11/2026', faseAtual: 'Encerramento' };

describe('medição e curva S', () => {
  it('a medição do dia tem o realizado pesado pela duração e o previsto para o dia', () => {
    expect(medicaoDoDia(ATIVIDADES, HOJE)).toEqual({ data: HOJE, previsto: 100, realizado: 48 });
  });

  it('o previsto sai do início ao fim do cronograma, com um ponto no fim de cada mês', () => {
    const curva = curvaPrevista(ATIVIDADES);
    expect(curva[0]).toEqual({ data: '2026-08-01', valor: 0 });
    expect(curva.map((p) => p.data)).toEqual(['2026-08-01', '2026-08-31', '2026-09-30', '2026-10-31', '2026-11-23']);
    expect(curva.at(-1).valor).toBe(100);
    expect(curva[2].valor).toBeGreaterThan(curva[1].valor);
  });

  it('usa a linha de base quando ela existe', () => {
    const comBase = ATIVIDADES.map((a) => ({ ...a, inicioLB: a.inicioCalc, terminoLB: a.id === 'a4' ? '2026-12-20' : a.fimCalc }));
    expect(curvaPrevista(comBase).at(-1).data).toBe('2026-12-20');
  });

  it('sem datas no cronograma não há curva prevista', () => {
    expect(curvaPrevista([atividade({ id: 'x', duracao: 5 })])).toEqual([]);
    expect(curvaPrevista([])).toEqual([]);
  });

  it('o realizado junta as medições gravadas, uma por dia, e troca o ponto de hoje pelo valor atual', () => {
    const medicoes = [
      { data: '2026-11-25', realizado: 40, updated_date: '2026-11-25T09:00:00Z' },
      { data: '2026-11-20', realizado: 45 },
      { data: '2026-11-20', realizado: 46, updated_date: '2026-11-20T18:00:00Z' },
      { data: '2026-12-01', realizado: 60 },
      { data: 'lixo', realizado: 10 },
    ];
    expect(serieRealizada(medicoes, { data: HOJE, realizado: 48 })).toEqual([
      { data: '2026-11-20', valor: 46 },
      { data: '2026-11-25', valor: 48 },
    ]);
  });
});

describe('data do relatório', () => {
  it('só vale hoje ou uma data futura, porque o realizado é sempre o de hoje', () => {
    expect(dataDoRelatorioValida(HOJE, HOJE)).toBe(true);
    expect(dataDoRelatorioValida('2026-12-01', HOJE)).toBe(true);
    expect(dataDoRelatorioValida('2026-10-01', HOJE)).toBe(false);
    expect(dataDoRelatorioValida('', HOJE)).toBe(false);
  });
});

describe('atividades e riscos do relatório', () => {
  it('atrasadas: passaram do fim sem chegar a 100%, da mais antiga para a mais recente', () => {
    expect(atividadesAtrasadas(ATIVIDADES, HOJE).map((a) => [a.nome, a.dias])).toEqual([
      ['2.0 Aquisição de CLPs', 57], ['3.0 Montagem em campo', 27], ['4.0 Comissionamento', 2],
    ]);
  });

  it('próximas: terminam nos próximos 15 dias e ainda não estão concluídas, pela data', () => {
    const lista = [
      atividade({ id: 'b1', nome: 'Hoje', fimCalc: '2026-11-25', progresso: 50 }),
      atividade({ id: 'b2', nome: 'Dia 15', fimCalc: '2026-12-10' }),
      atividade({ id: 'b3', nome: 'Dia 16', fimCalc: '2026-12-11' }),
      atividade({ id: 'b4', nome: 'Feita', fimCalc: '2026-11-30', progresso: 100 }),
      atividade({ id: 'b5', nome: 'Amanhã', fimCalc: '2026-11-26' }),
    ];
    expect(proximasAtividades(lista, HOJE).map((a) => a.nome)).toEqual(['Hoje', 'Amanhã', 'Dia 15']);
  });

  it('riscos: só os abertos, sem oportunidades, do maior grau para o menor e com o ID da aba Riscos', () => {
    expect(riscosDoRelatorio(RISCOS).map((r) => [r.codigo, r.grau, r.significativo])).toEqual([['R01', 20, true], ['R02', 16, true]]);
  });

});

describe('statusReportHtml', () => {
  const montar = (opcoes = {}) => {
    const div = document.createElement('div');
    div.innerHTML = statusReportHtml(PROJETO, { atividades: ATIVIDADES, riscos: RISCOS, medicoes: [], metricas: METRICAS, data: HOJE, ...opcoes });
    return div;
  };
  const visivel = (div) => div.textContent.replace(/\s+/g, ' ');

  it('abre com a data, os cartões de farol, prazo, atrasadas e riscos', () => {
    const div = montar();
    expect(div.querySelector('#statusData').value).toBe(HOJE);
    expect(div.querySelector('#statusData').min).toBe(HOJE);
    expect(div.querySelector('.rk-cab h3').textContent).toContain('25/11/2026');
    const cartoes = [...div.querySelectorAll('.st-card')].map((c) => [...c.children].map((e) => e.textContent).join(' '));
    expect(cartoes).toEqual([
      expect.stringContaining('Farol de prazo Atrasado'),
      expect.stringContaining('48% concluído, contra 100% previsto'),
      expect.stringContaining('Atividades atrasadas 3 a mais antiga há 57 dias'),
      expect.stringContaining('Riscos abertos 2 2 significativos'),
    ]);
  });

  it('sem "Mostrar custos" nada de custo aparece na tela', () => {
    const div = montar();
    expect(div.querySelector('[data-status-custos]').checked).toBe(false);
    div.querySelector('[data-status-custos]').closest('label').remove();
    expect(visivel(div)).not.toMatch(/R\$|TAP|[Cc]usto/);
    expect(div.querySelector('.st-custos')).toBeNull();
  });

  it('com "Mostrar custos" aparecem o cartão e a seção de custos, para uso interno', () => {
    const div = montar({ mostrarCustos: true });
    expect(div.querySelector('[data-status-custos]').checked).toBe(true);
    expect(div.querySelector('.st-custos').textContent).toMatch(/uso interno/);
    expect(visivel(div)).toContain('R$ 920.000,00');
    expect(visivel(div)).toContain('15% acima do TAP');
    expect([...div.querySelectorAll('.st-card small')].map((s) => s.textContent)).toContain('Custo previsto');
    // A cor segue o farol de custo do projeto, calculado com os limites da Configuração.
    const custo = [...div.querySelectorAll('.st-card')].find((c) => c.querySelector('small').textContent === 'Custo previsto');
    expect(custo.classList.contains('atencao')).toBe(true);
  });

  it('atividades atrasadas e riscos abertos ficam em blocos separados; próximas avisa quando não há', () => {
    const div = montar();
    const atrasadas = [...div.querySelectorAll('.st-atrasadas li')];
    expect(atrasadas).toHaveLength(3);
    expect(atrasadas[0].textContent).toContain('57 dias');
    expect(atrasadas[0].textContent).toContain('Fim previsto em 29/09/2026, 70% concluída, com Fernanda Lima');
    const riscos = [...div.querySelectorAll('.st-riscos li')];
    expect(riscos.map((li) => li.querySelector('b + b, div > b').textContent)).toEqual(['Retenção na alfândega', 'Variação cambial']);
    expect(riscos[0].textContent).toContain('R01, issue; resposta: Fretamento expresso');
    expect(div.querySelector('.st-riscos h3').textContent).toBe('Riscos abertos 2');
    expect(div.querySelector('.st-proximas').textContent).toMatch(/Nenhuma atividade termina nos próximos 15 dias/);
  });

  it('a curva tem o previsto, o realizado e diz desde quando o realizado é registrado', () => {
    const sem = montar();
    expect(sem.querySelector('.st-curva polyline.prev')).not.toBeNull();
    expect(sem.querySelector('.st-curva circle.real')).not.toBeNull();
    expect(sem.querySelector('.st-curva-nota').textContent).toMatch(/a partir de hoje/);
    const com = montar({ medicoes: [{ data: '2026-11-20', realizado: 46 }] });
    expect(com.querySelector('.st-curva polyline.real')).not.toBeNull();
    expect(com.querySelector('.st-curva-nota').textContent).toMatch(/desde 20\/11\/2026/);
  });

  it('cronograma vazio e nenhum ponto de atenção têm mensagem própria', () => {
    const div = montar({ atividades: [], riscos: [] });
    expect(div.querySelector('.st-curva').textContent).toMatch(/Cronograma/);
    expect(div.querySelector('.st-atrasadas .rk-vazio').textContent).toBe('Nenhuma atividade atrasada.');
    expect(div.querySelector('.st-riscos .rk-vazio').textContent).toBe('Nenhum risco ou issue aberto.');
  });

  it('apresentando, o relatório cobre a tela com o nome do projeto e só o botão de sair', () => {
    const div = montar({ apresentando: true });
    const rel = div.querySelector('.st-relatorio');
    expect(rel.classList.contains('apresentando')).toBe(true);
    expect(rel.getAttribute('role')).toBe('dialog');
    expect(div.querySelector('.st-cab h3').textContent).toContain('Automação da Linha de Envase 04');
    expect(div.querySelector('[data-action="sair-apresentacao"]')).not.toBeNull();
    expect(div.querySelector('[data-action="exportar-pdf"]')).toBeNull();
    expect(div.querySelector('[data-status-custos]')).toBeNull();
  });

  it('nomes de atividades e riscos não viram HTML', () => {
    const div = montar({ atividades: [{ ...ATIVIDADES[1], nome: '<img src=x onerror=alert(1)>' }], riscos: [{ ...RISCOS[0], descricao: '<b>x</b>' }] });
    expect(div.querySelector('img')).toBeNull();
    expect(div.querySelector('.st-riscos div b b')).toBeNull();
    expect(div.querySelector('.st-riscos div > b').textContent).toBe('<b>x</b>');
  });
});
