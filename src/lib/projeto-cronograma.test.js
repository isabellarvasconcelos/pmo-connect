// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  calcTrabPlanejado, calcSPI, calcFarolSPI, resumoCronograma, estadoLinhaDeBase, cronogramaHtml,
} from './projeto-cronograma.js';

const HOJE = '2026-11-24';
const atv = (dados) => ({ id: dados.nome, duracao: 10, progresso: 0, responsavel: 'Ana', ...dados });
// Como o app entrega depois de computeSchedule: datas calculadas em inicioCalc e fimCalc (aaaa-mm-dd).
const ATIVIDADES = [
  atv({ id: 'a1', nome: 'Engenharia', inicioCalc: '2026-08-01', fimCalc: '2026-08-25', duracao: 25, progresso: 100, responsavel: 'Marina' }),
  atv({ id: 'a2', nome: 'Aquisição', inicioCalc: '2026-08-26', fimCalc: '2026-09-29', duracao: 35, progresso: 70, pred: 'a1', predecessoras: '1' }),
  atv({ id: 'a3', nome: 'Montagem', inicioCalc: '2026-11-10', fimCalc: '2026-12-09', duracao: 30, progresso: 50, pred: 'a2', predecessoras: '2' }),
  atv({ id: 'a4', nome: 'Go-live', inicioCalc: '2026-12-10', fimCalc: '2026-12-15', duracao: 6, progresso: 0 }),
];

describe('cálculos de prazo', () => {
  it('o previsto para hoje vai de 0 a 100 entre início e término, usando a linha de base quando existe', () => {
    expect(calcTrabPlanejado(ATIVIDADES[1], HOJE)).toBe(100);
    expect(calcTrabPlanejado(ATIVIDADES[3], HOJE)).toBe(0);
    expect(calcTrabPlanejado(ATIVIDADES[2], HOJE)).toBe(48);
    expect(calcTrabPlanejado({ ...ATIVIDADES[1], inicioLB: '2026-11-20', terminoLB: '2026-11-28' }, HOJE)).toBe(50);
  });

  it('linha de base pela metade (só início ou só término) não vale: usa as datas atuais', () => {
    expect(calcTrabPlanejado({ ...ATIVIDADES[0], inicioLB: '2026-11-23' }, '2026-11-23')).toBe(100);
    expect(calcTrabPlanejado({ ...ATIVIDADES[2], terminoLB: '2026-11-20' }, HOJE)).toBe(48);
  });

  it('desempenho é concluído dividido pelo previsto, e o farol segue os limites de 0,96 e 0,92', () => {
    expect(calcSPI(ATIVIDADES[1], HOJE)).toBe(0.7);
    expect(calcSPI(ATIVIDADES[3], HOJE)).toBeNull();
    expect(calcFarolSPI(ATIVIDADES[0], HOJE)).toBe('verde');
    expect(calcFarolSPI({ ...ATIVIDADES[1], progresso: 94 }, HOJE)).toBe('amarelo');
    expect(calcFarolSPI(ATIVIDADES[1], HOJE)).toBe('vermelho');
    expect(calcFarolSPI(ATIVIDADES[3], HOJE)).toBe('cinza');
  });
});

describe('resumoCronograma', () => {
  it('pondera realizado e previsto pela duração e traz o término previsto', () => {
    const r = resumoCronograma(ATIVIDADES, HOJE);
    // realizado = (25*100 + 35*70 + 30*50 + 6*0) / 96 = 67,2 ; previsto = (25*100 + 35*100 + 30*48 + 6*0) / 96 = 77,5
    expect(r).toMatchObject({ realizado: 67, previsto: 78, terminoPrevisto: '2026-12-15' });
    expect(r.desempenho).toBeCloseTo(0.87, 2);
    expect(r.farol).toBe('vermelho');
  });

  it('sem atividades não há o que medir', () => {
    expect(resumoCronograma([], HOJE)).toMatchObject({ realizado: 0, previsto: 0, desempenho: null, farol: 'cinza', terminoPrevisto: null });
  });
});

describe('estadoLinhaDeBase', () => {
  it('completa só quando toda atividade tem início e término de linha de base', () => {
    expect(estadoLinhaDeBase(ATIVIDADES)).toEqual({ estado: 'vazia', com: 0, parciais: 0, total: 4 });
    const uma = ATIVIDADES.map((a, i) => (i === 0 ? { ...a, inicioLB: '2026-11-23' } : a));
    expect(estadoLinhaDeBase(uma)).toEqual({ estado: 'incompleta', com: 0, parciais: 1, total: 4 });
    const todas = ATIVIDADES.map((a) => ({ ...a, inicioLB: a.inicioCalc, terminoLB: a.fimCalc }));
    expect(estadoLinhaDeBase(todas)).toEqual({ estado: 'completa', com: 4, parciais: 0, total: 4 });
  });
});

describe('cronogramaHtml', () => {
  const montar = (ctx = {}) => {
    document.body.innerHTML = cronogramaHtml({ id: 'p1', dataFim: '15/12/2026' }, { atividades: ATIVIDADES, hoje: HOJE, visao: 'tabela', ...ctx });
    return document.body;
  };
  const texto = (el) => el.textContent.replace(/\s+/g, ' ').trim();

  it('resumo no topo com realizado contra previsto, desempenho e término', () => {
    const t = texto(montar().querySelector('.cg-resumo'));
    expect(t).toContain('67%');
    expect(t).toContain('de 78% previsto para hoje');
    expect(t).toContain('0,87');
    expect(t).toContain('15/12/2026');
  });

  it('avisa a linha de base e oferece definir com as datas atuais', () => {
    const tela = montar();
    expect(texto(tela.querySelector('.cg-lb'))).toContain('Linha de base não definida');
    expect(tela.querySelector('[data-action="definir-linha-base"]').dataset.id).toBe('p1');
    const parcial = montar({ atividades: ATIVIDADES.map((a, i) => (i === 0 ? { ...a, inicioLB: '2026-11-23' } : a)) });
    expect(texto(parcial.querySelector('.cg-lb'))).toContain('Nenhuma atividade tem início e término de linha de base; 1 tem só uma das datas.');
    const completa = montar({ atividades: ATIVIDADES.map((a) => ({ ...a, inicioLB: a.inicioCalc, terminoLB: a.fimCalc })) });
    expect(texto(completa.querySelector('.cg-lb'))).toContain('Linha de base definida em todas as atividades');
  });

  it('não tem mais o botão "Salvar cronograma"; diz que grava sozinho', () => {
    const tela = montar();
    expect(tela.querySelector('[data-action="salvar-cronograma"]')).toBeNull();
    expect(texto(tela)).toContain('Alterações salvas automaticamente');
  });

  it('tabela com atividade, período, concluído contra o esperado e situação', () => {
    const linhas = [...montar().querySelectorAll('tbody tr.cg-linha')].map(texto);
    expect(linhas[1]).toContain('Aquisição');
    expect(linhas[1]).toContain('Ana, depois da 1');
    expect(linhas[1]).toContain('26/08 a 29/09');
    expect(linhas[1]).toContain('35 dias');
    expect(linhas[1]).toContain('100% esperado hoje');
    expect(linhas[1]).toContain('Atrasada');
    expect(linhas[1]).toContain('Desempenho 0,70');
  });

  it('o percentual concluído é editável na própria linha', () => {
    const input = montar().querySelector('tr.cg-linha [data-field="progresso"][data-aid="a2"]');
    expect(input.value).toBe('70');
    expect(input.dataset.cid).toBe('p1');
  });

  it('a linha aberta mostra o formulário com datas, dependência e linha de base', () => {
    const det = montar({ abertoId: 'a3' }).querySelector('.cg-det');
    for (const campo of ['nome', 'inicioManual', 'terminoManual', 'duracao', 'responsavel', 'predecessoras', 'inicioLB', 'terminoLB']) {
      expect(det.querySelector(`[data-field="${campo}"][data-aid="a3"]`)).not.toBeNull();
    }
    const dep = det.querySelector('select[data-field="predecessoras"]');
    expect(dep.value).toBe('2');
    expect([...dep.options].map((o) => o.textContent)).toEqual(['Nenhuma', '1. Engenharia', '2. Aquisição', '4. Go-live']);
    expect(det.querySelector('[data-action="del-atividade"]').dataset.aid).toBe('a3');
  });

  it('a visão Gantt desenha uma barra por atividade, a linha de base e o dia de hoje', () => {
    const atividades = ATIVIDADES.map((a, i) => (i === 0 ? { ...a, inicioLB: a.inicioCalc, terminoLB: a.fimCalc } : a));
    const tela = montar({ visao: 'gantt', atividades });
    expect(tela.querySelector('table.cg-tab')).toBeNull();
    expect(tela.querySelectorAll('.cg-g-linha')).toHaveLength(4);
    expect(tela.querySelectorAll('.cg-g-lb')).toHaveLength(1);
    expect(tela.querySelector('.cg-g-hoje')).not.toBeNull();
    expect(tela.querySelector('[data-action="cronograma-visao"][data-visao="gantt"]').getAttribute('aria-pressed')).toBe('true');
  });

  it('sem atividades, convida a criar ou importar', () => {
    expect(texto(montar({ atividades: [] }))).toContain('Nenhuma atividade ainda');
  });

  it('não deixa nome de atividade virar HTML', () => {
    const tela = montar({ atividades: [{ ...ATIVIDADES[0], nome: '<img src=x onerror=alert(1)>' }], abertoId: 'a1' });
    expect(tela.querySelector('img')).toBeNull();
  });
});
