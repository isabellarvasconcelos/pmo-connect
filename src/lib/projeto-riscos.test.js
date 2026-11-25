// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { classificarGrau, grauDe, resumoRiscos, filtrarRiscos, riscosHtml, novoRisco } from './projeto-riscos.js';

const risco = (dados) => ({ tipo: 'Risco', nivel: 1, probabilidade: 1, medida: 'Mitigar', status: 'Aberto', custo: 0, ...dados });
// Na ordem em que foram criados: é ela que dá o ID (R01, R02…).
const RISCOS = [
  risco({ id: 'a', tipo: 'Issue', descricao: 'Retenção na alfândega', consequencia: 'Atraso de 3 semanas', nivel: 5, probabilidade: 4, plano: 'Fretamento expresso', custo: 45000 }),
  risco({ id: 'b', descricao: 'Variação cambial', consequencia: 'Aumento de 12%', nivel: 4, probabilidade: 4, medida: 'Justificar', custo: 75000 }),
  risco({ id: 'c', descricao: 'Equipe indisponível', nivel: 3, probabilidade: 2 }),
  risco({ id: 'd', tipo: 'Oportunidade', descricao: 'Reaproveitar sensores', nivel: 2, probabilidade: 3, status: 'Concluído' }),
];

describe('grau e classificação', () => {
  it('grau é impacto × probabilidade; até 4 não significativo, até 12 importante, a partir de 15 significativo', () => {
    expect(grauDe(RISCOS[0])).toBe(20);
    expect(classificarGrau(4)).toEqual({ cor: 'verde', rotulo: 'Não significativo' });
    expect(classificarGrau(12)).toEqual({ cor: 'amarelo', rotulo: 'Importante' });
    expect(classificarGrau(15)).toEqual({ cor: 'vermelho', rotulo: 'Significativo' });
  });
});

describe('novoRisco', () => {
  it('nasce aberto, do tipo risco e com descrição, que a API exige', () => {
    const r = novoRisco('p1');
    expect(r).toMatchObject({ projeto_id: 'p1', tipo: 'Risco', status: 'Aberto', nivel: 1, probabilidade: 1 });
    expect(r.descricao.trim()).not.toBe('');
  });
});

describe('resumoRiscos', () => {
  it('conta os abertos por tipo, os significativos e soma o custo das respostas abertas', () => {
    expect(resumoRiscos(RISCOS)).toEqual({ abertos: 3, riscos: 2, issues: 1, oportunidades: 0, significativos: 2, custo: 120000 });
  });
});

describe('filtrarRiscos', () => {
  it('dá o ID pela ordem de criação e ordena abertos primeiro, do maior grau para o menor', () => {
    expect(filtrarRiscos(RISCOS, { soAbertos: false }).map((r) => `${r.codigo} ${grauDe(r)}`)).toEqual(['R01 20', 'R02 16', 'R03 6', 'R04 6']);
  });

  it('filtra por tipo e esconde os fechados', () => {
    expect(filtrarRiscos(RISCOS, { tipo: 'Risco', soAbertos: true }).map((r) => r.codigo)).toEqual(['R02', 'R03']);
    expect(filtrarRiscos(RISCOS, { tipo: 'Oportunidade', soAbertos: true })).toEqual([]);
  });
});

describe('riscosHtml', () => {
  const montar = (ctx = {}) => {
    document.body.innerHTML = riscosHtml({ id: 'p1' }, { riscos: RISCOS, tipo: 'Todos', soAbertos: true, ...ctx });
    return document.body;
  };
  const texto = (el) => el.textContent.replace(/\s+/g, ' ').trim();

  it('cartões de abertos, significativos e custo das respostas', () => {
    const t = texto(montar().querySelector('.rk-cards'));
    expect(t).toContain('3');
    expect(t).toContain('2 riscos, 1 issue, 0 oportunidades');
    expect(t).toContain('R$ 120.000,00');
  });

  it('filtros por tipo com a contagem e "Só abertos", com o que está escolhido marcado', () => {
    const tela = montar({ tipo: 'Issue' });
    const chips = [...tela.querySelectorAll('[data-action="riscos-tipo"]')].map((b) => `${texto(b)}:${b.getAttribute('aria-pressed')}`);
    expect(chips).toEqual(['Todos 4:false', 'Riscos 2:false', 'Issues 1:true', 'Oportunidades 1:false']);
    expect(tela.querySelector('[data-riscos-abertos]').checked).toBe(true);
  });

  it('tabela por grau, com descrição, consequência, tipo, grau, resposta com plano, custo em reais e situação', () => {
    const linhas = [...montar().querySelectorAll('tr.rk-linha')].map(texto);
    expect(linhas).toHaveLength(3);
    for (const trecho of ['R01', 'Retenção na alfândega', 'Se ocorrer: Atraso de 3 semanas', 'Issue', '20', 'Significativo', 'Impacto muito alto, probabilidade alta', 'Mitigar', 'Fretamento expresso', 'R$ 45.000,00', 'Aberto']) {
      expect(linhas[0]).toContain(trecho);
    }
  });

  it('avisa quantos fechados estão escondidos', () => {
    expect(texto(montar().querySelector('.rk-ocultos'))).toContain('1 concluído ou cancelado escondido');
    expect(montar({ soAbertos: false }).querySelector('.rk-ocultos')).toBeNull();
  });

  it('a linha aberta mostra o formulário completo, com o custo em reais', () => {
    const det = montar({ abertoId: 'a' }).querySelector('.rk-det');
    for (const campo of ['descricao', 'tipo', 'consequencia', 'status', 'nivel', 'probabilidade', 'medida', 'custo', 'plano', 'obs']) {
      expect(det.querySelector(`[data-field="${campo}"][data-rid="a"]`)).not.toBeNull();
    }
    expect(det.querySelector('[data-field="custo"]').value).toBe('45.000,00');
    expect(det.querySelector('[data-field="nivel"]').value).toBe('5');
    expect(det.querySelector('[data-action="del-risco"]').dataset.rid).toBe('a');
  });

  it('sem registros, convida a cadastrar; com filtro sem resultado, oferece mostrar todos', () => {
    expect(texto(montar({ riscos: [] }))).toContain('Nenhum risco, issue ou oportunidade registrado');
    const vazio = montar({ tipo: 'Oportunidade' });
    expect(texto(vazio)).toContain('Nada aberto neste filtro');
    expect(vazio.querySelector('[data-action="riscos-tipo"][data-tipo="Todos"]')).not.toBeNull();
  });

  it('não deixa descrição ou plano virar HTML', () => {
    const tela = montar({ riscos: [{ ...RISCOS[0], descricao: '<img src=x onerror=alert(1)>' }], abertoId: 'a' });
    expect(tela.querySelector('img')).toBeNull();
  });
});
