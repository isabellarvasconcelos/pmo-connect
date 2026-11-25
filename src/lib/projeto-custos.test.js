// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { computeOI, lerReais, reais, corEstouro, totaisCustos, custosHtml } from './projeto-custos.js';

const OIS = [
  { id: 'o1', tipoCusto: 'OI', numero: 'OI-2026-104', descricao: 'Painéis CLP e sensores', controladoPMO: 'Sim', status: 'Aberta', tap: 480000, atual: 550000, realizado: 490000 },
  { id: 'o2', tipoCusto: 'PC', numero: 'PC-88412', controladoPMO: 'Não', status: 'Fechada', tap: 320000, atual: 370000, realizado: 250000 },
];
const CONDICOES = [
  { id: 'c1', fornecedor: 'Siemens', pct: 40, dataPrevista: '2026-08-15', pago: true },
  { id: 'c2', fornecedor: 'Montadora Sul', pct: 50, dataPrevista: '2026-12-15', pago: false },
];

describe('valores em reais', () => {
  it('lê o formato brasileiro, com ou sem "R$", milhar e centavos', () => {
    expect(lerReais('480.000,00')).toBe(480000);
    expect(lerReais('R$ 1.234,5')).toBe(1234.5);
    expect(lerReais('550000')).toBe(550000);
    expect(lerReais('12,75')).toBe(12.75);
    expect(lerReais('')).toBe(0);
    expect(lerReais('abc')).toBe(0);
  });

  it('escreve com centavos e separador de milhar', () => {
    expect(reais(480000)).toBe('R$ 480.000,00');
    expect(reais(1234.5, { simbolo: false })).toBe('1.234,50');
  });
});

describe('cálculos', () => {
  it('saldo, quanto do previsto já foi gasto e estouro sobre o TAP', () => {
    const o = computeOI(OIS[0]);
    expect(o.saldo).toBe(60000);
    expect(Math.round(o.aderencia)).toBe(89);
    expect(Math.round(o.estouro)).toBe(15);
    expect(computeOI({ tap: 0, atual: 10, realizado: 0 }).estouro).toBeNull();
  });

  it('cor do estouro segue o farol de custo: até 2% verde, até 10% amarelo, acima vermelho', () => {
    expect(corEstouro(1)).toBe('verde');
    expect(corEstouro(8)).toBe('amarelo');
    expect(corEstouro(15)).toBe('vermelho');
    expect(corEstouro(null)).toBe('cinza');
    // Com os limites da Configuração.
    expect(corEstouro(8, { verdeCusto: 10, amareloCusto: 20 })).toBe('verde');
  });

  it('totais do projeto e quanto das condições de pagamento já tem data', () => {
    const t = totaisCustos(OIS, CONDICOES);
    expect(t).toMatchObject({ tap: 800000, previsto: 920000, realizado: 740000, saldo: 180000, somaCondicoes: 90 });
    expect(Math.round(t.estouro)).toBe(15);
    expect(Math.round(t.consumo)).toBe(80);
  });
});

describe('limites do farol', () => {
  it('as cores do estouro seguem os limites da Configuração', () => {
    document.body.innerHTML = custosHtml({ id: 'p1' }, { ois: OIS, condicoes: CONDICOES, limites: { verdeCusto: 20, amareloCusto: 30 } });
    expect(document.body.querySelector('.ct-alerta').classList.contains('verde')).toBe(true);
  });
});

describe('aumentos aprovados', () => {
  it('somam ao TAP e o estouro passa a ser contra o TAP aumentado', () => {
    const t = totaisCustos(OIS, CONDICOES, { aumentos: 45000 });
    expect(t).toMatchObject({ tap: 845000, tapCustos: 800000, aumentos: 45000 });
    expect(Math.round(t.estouro)).toBe(9);
  });

  it('o cartão do TAP diz quanto veio de aumentos aprovados, e o aviso usa o TAP aumentado', () => {
    document.body.innerHTML = custosHtml({ id: 'p1' }, { ois: OIS, condicoes: CONDICOES, aumentos: 45000 });
    const cartao = document.body.querySelector('.ct-card').textContent.replace(/\s+/g, ' ');
    expect(cartao).toContain('R$ 845.000,00');
    expect(cartao).toContain('R$ 800.000,00 dos custos e R$ 45.000,00 em aumentos aprovados');
    expect(document.body.querySelector('.ct-alerta').textContent).toContain('R$ 75.000,00');
    // A linha de total da tabela continua sendo a soma das linhas.
    expect(document.body.querySelector('tfoot').textContent).toContain('R$ 800.000,00');
  });
});

describe('custosHtml', () => {
  const montar = (ctx = {}) => {
    document.body.innerHTML = custosHtml({ id: 'p1' }, { ois: OIS, condicoes: CONDICOES, ...ctx });
    return document.body;
  };
  const texto = (el) => el.textContent.replace(/\s+/g, ' ').trim();

  it('cartões com TAP, previsto com estouro, realizado com o gasto e saldo', () => {
    const t = texto(montar().querySelector('.ct-cards'));
    for (const trecho of ['R$ 800.000,00', 'R$ 920.000,00', '+15% sobre o TAP', 'R$ 740.000,00', '80% do previsto já gasto', 'R$ 180.000,00']) {
      expect(t).toContain(trecho);
    }
  });

  it('avisa o estouro e leva para a aba de aumento de custo', () => {
    const aviso = montar().querySelector('.ct-alerta');
    expect(texto(aviso)).toContain('O custo previsto passa o TAP em R$ 120.000,00 (+15%).');
    const botao = aviso.querySelector('[data-action="switch-tab"]');
    expect(botao.dataset.tab).toBe('aumentocusto');
  });

  it('sem estouro, não mostra o aviso', () => {
    expect(montar({ ois: [{ ...OIS[0], atual: 480000 }] }).querySelector('.ct-alerta')).toBeNull();
  });

  it('tabela com o número inteiro, descrição, situação, valores em reais e linha de total', () => {
    const tela = montar();
    const linha = texto(tela.querySelector('tr.ct-linha'));
    for (const trecho of ['OI-2026-104', 'Ordem interna: Painéis CLP e sensores', 'Aberta', 'Controlado pelo PMO', 'R$ 480.000,00', 'R$ 550.000,00', '89% do previsto', 'R$ 60.000,00', '+15%']) {
      expect(linha).toContain(trecho);
    }
    expect(texto(tela.querySelectorAll('tr.ct-linha')[1])).toContain('Pedido de compra avulso');
    expect(texto(tela.querySelector('.ct-tab tfoot'))).toContain('Total do projeto');
  });

  it('a linha aberta mostra o formulário com os valores em reais para editar', () => {
    const det = montar({ abertoId: 'o1' }).querySelector('.ct-det');
    expect(det.querySelector('[data-field="tap"][data-oid="o1"]').value).toBe('480.000,00');
    expect(det.querySelector('[data-field="descricao"]').value).toBe('Painéis CLP e sensores');
    expect(det.querySelector('[data-field="controladoPMO"]').checked).toBe(true);
    expect(det.querySelector('[data-action="del-oi"]').dataset.oid).toBe('o1');
  });

  it('condições de pagamento com valor, situação e o que falta para 100%', () => {
    const tela = montar();
    const linhas = [...tela.querySelectorAll('.ct-cond tbody tr')].map(texto);
    expect(linhas[0]).toContain('R$ 368.000,00');
    expect(tela.querySelector('.ct-cond [data-field="pago"][data-condid="c1"]').value).toBe('sim');
    expect(texto(tela.querySelector('.ct-cond tfoot'))).toContain('Faltam 10% (R$ 92.000,00) sem condição de pagamento');
  });

  it('com 100% das condições, mostra que fecha; sem condições, convida a cadastrar', () => {
    expect(texto(montar({ condicoes: [{ ...CONDICOES[0], pct: 100 }] }).querySelector('.ct-cond tfoot'))).toContain('Fecha 100% do previsto');
    expect(texto(montar({ condicoes: [] }))).toContain('Nenhuma condição de pagamento');
  });

  it('sem custos, convida a cadastrar o primeiro', () => {
    expect(texto(montar({ ois: [] }))).toContain('Nenhum custo cadastrado');
  });

  it('não deixa número ou descrição virar HTML', () => {
    const tela = montar({ ois: [{ ...OIS[0], numero: '<img src=x onerror=alert(1)>' }], abertoId: 'o1' });
    expect(tela.querySelector('img')).toBeNull();
  });
});
