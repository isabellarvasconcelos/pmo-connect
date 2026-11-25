// Aba Custos da tela do projeto: cálculos por OI/PC e do projeto, leitura e escrita de valores em reais,
// cartões de resumo, aviso de estouro, tabela com a linha que abre para editar e condições de pagamento.
// Sem depender da tela nem da API, para poder ser testada sozinha (projeto-custos.test.js).
// As ações (data-action) e a gravação de cada campo (data-field) são tratadas em pmo-app.js.
import { escapeHtml } from './projetos-lista.js';
import { farolCusto } from './configuracao.js';

// Lê valores digitados no formato brasileiro: "R$ 1.234,56", "480.000,00", "550000" ou "12,75".
export function lerReais(texto) {
  let t = String(texto ?? '').replace(/[R$\s]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : 0;
}

export function reais(valor, { simbolo = true } = {}) {
  const v = Number(valor) || 0;
  const texto = v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return simbolo ? `R$ ${texto}` : texto;
}

export function computeOI(o) {
  const saldo = (o.atual || 0) - (o.realizado || 0);
  const aderencia = o.atual ? (o.realizado / o.atual) * 100 : null;
  // Estouro = quanto o custo previsto (projeção) passa do TAP. Sem TAP ou sem previsão, não há como medir.
  const estouro = o.tap && o.atual ? (o.atual / o.tap - 1) * 100 : null;
  return { ...o, saldo, aderencia, estouro };
}

// Cor do estouro pelos limites do farol de custo da Configuração (configuracao.js).
export const corEstouro = (estouro, limites) => farolCusto(estouro, limites);
const textoEstouro = (estouro) => (estouro === null ? '—' : `${Math.round(estouro) > 0 ? '+' : ''}${Math.round(estouro)}%`);

// aumentos: soma dos pedidos de aumento de custo já aprovados, que entram no TAP do projeto.
export function totaisCustos(ois, condicoes = [], { aumentos = 0 } = {}) {
  const soma = (campo) => ois.reduce((s, o) => s + (o[campo] || 0), 0);
  const tapCustos = soma('tap'), tap = tapCustos + aumentos, previsto = soma('atual'), realizado = soma('realizado');
  return {
    tap, tapCustos, aumentos, previsto, realizado, saldo: previsto - realizado,
    estouro: tap && previsto ? (previsto / tap - 1) * 100 : null,
    consumo: previsto ? (realizado / previsto) * 100 : null,
    somaCondicoes: condicoes.reduce((s, c) => s + (Number(c.pct) || 0), 0),
  };
}

const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE = {
  alerta: I('<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/>'),
  ok: I('<path d="M20 16.6A5 5 0 0 0 18 7h-1.3A8 8 0 1 0 4 15.3"/><path d="M9 15l2 2 4-4"/>'),
  mais: I('<path d="M12 5v14M5 12h14"/>'),
  seta: I('<path d="M9 6l6 6-6 6"/>'),
  x: I('<path d="M6 6l12 12M18 6L6 18"/>'),
};
const pill = (cor, texto) => `<span class="farol-pill ${cor}"><span class="dot ${cor}"></span>${texto}</span>`;
const TIPO = { OI: 'Ordem interna', PC: 'Pedido de compra avulso' };

function cartoesHtml(t) {
  return `<div class="ct-cards">
    <div class="ct-card"><small>Orçamento do TAP</small><b>${reais(t.tap)}</b><span>${t.aumentos ? `${reais(t.tapCustos)} dos custos e ${reais(t.aumentos)} em aumentos aprovados` : 'Soma do TAP de cada custo'}</span></div>
    <div class="ct-card"><small>Custo previsto</small><b>${reais(t.previsto)}</b><span>${t.estouro === null ? 'Sem TAP para comparar' : pill(corEstouro(t.estouro, t.limites), `${textoEstouro(t.estouro)} sobre o TAP`)}</span></div>
    <div class="ct-card"><small>Realizado</small><b>${reais(t.realizado)}</b><span>${t.consumo === null ? 'Sem custo previsto' : `${Math.round(t.consumo)}% do previsto já gasto`}</span>
      <div class="ct-trilho" aria-hidden="true"><i style="width:${Math.min(100, Math.round(t.consumo || 0))}%"></i></div></div>
    <div class="ct-card"><small>Saldo a realizar</small><b>${reais(t.saldo)}</b><span>Previsto menos realizado</span></div>
  </div>`;
}

function alertaHtml(t) {
  if (!(t.tap && t.previsto > t.tap)) return '';
  return `<div class="ct-alerta ${corEstouro(t.estouro, t.limites)}"><span class="ct-ico">${ICONE.alerta}</span>
    <span><b>O custo previsto passa o TAP em ${reais(t.previsto - t.tap)} (${textoEstouro(t.estouro)}).</b> Para aprovar o valor a mais, abra uma solicitação de aumento de custo.</span>
    <button type="button" class="btn btn-primary btn-sm" data-action="switch-tab" data-tab="aumentocusto">Pedir aumento de custo</button></div>`;
}

const campo = (p, o, f) => `data-cid="${escapeHtml(p.id)}" data-oid="${escapeHtml(o.id)}" data-field="${f}"`;

function detalheHtml(p, o) {
  const opcoes = (lista, atual) => lista.map(([v, rot]) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${rot}</option>`).join('');
  const dinheiro = (rotulo, f) => `<div class="field"><label>${rotulo}<span class="ct-din"><span>R$</span><input type="text" inputmode="decimal" value="${reais(o[f], { simbolo: false })}" ${campo(p, o, f)}></span></label></div>`;
  return `<tr class="ct-det"><td colspan="7"><div class="ct-form">
    <div class="field"><label>Tipo<select ${campo(p, o, 'tipoCusto')}>${opcoes([['OI', 'Ordem interna (OI)'], ['PC', 'Pedido de compra avulso (PC)']], o.tipoCusto)}</select></label></div>
    <div class="field"><label>Número<input type="text" value="${escapeHtml(o.numero || '')}" placeholder="Ex.: OI-2026-104" ${campo(p, o, 'numero')}></label></div>
    <div class="field"><label>Descrição<input type="text" value="${escapeHtml(o.descricao || '')}" placeholder="Para que é este custo" ${campo(p, o, 'descricao')}></label></div>
    <div class="field"><label>Situação<select ${campo(p, o, 'status')}>${opcoes([['Aberta', 'Aberta'], ['Fechada', 'Fechada'], ['Cancelada', 'Cancelada']], o.status)}</select></label></div>
    ${dinheiro('Orçamento do TAP', 'tap')}${dinheiro('Custo previsto', 'atual')}${dinheiro('Realizado', 'realizado')}
    <label class="ct-check"><input type="checkbox" ${o.controladoPMO === 'Sim' ? 'checked' : ''} ${campo(p, o, 'controladoPMO')}> Controlado pelo PMO</label>
    <div class="ct-form-acoes"><button type="button" class="ct-link perigo" data-action="del-oi" data-id="${escapeHtml(p.id)}" data-oid="${escapeHtml(o.id)}">Apagar custo</button>
      <button type="button" class="btn btn-ghost btn-sm" data-action="abrir-custo" data-oid="${escapeHtml(o.id)}">Fechar</button></div>
  </div></td></tr>`;
}

function tabelaHtml(p, ois, t, abertoId) {
  const linhas = ois.map((o) => {
    const aberta = o.id === abertoId;
    const subtitulo = [TIPO[o.tipoCusto] || 'Custo', o.descricao].filter(Boolean).join(': ');
    return `<tr class="ct-linha${aberta ? ' aberta' : ''}"><td><button type="button" class="ct-nome" data-action="abrir-custo" data-oid="${escapeHtml(o.id)}" aria-expanded="${aberta}">${ICONE.seta}<span><b>${escapeHtml(o.numero || 'Sem número')}</b><small>${escapeHtml(subtitulo)}</small></span></button></td>
      <td><span class="ct-chip">${escapeHtml(o.status || 'Aberta')}</span>${o.controladoPMO === 'Sim' ? '<span class="ct-chip pmo">Controlado pelo PMO</span>' : ''}</td>
      <td class="num" data-rotulo="TAP">${reais(o.tap)}</td><td class="num" data-rotulo="Previsto"><b>${reais(o.atual)}</b></td>
      <td class="num" data-rotulo="Realizado">${reais(o.realizado)}${o.aderencia === null ? '' : `<small>${Math.round(o.aderencia)}% do previsto</small>`}</td>
      <td class="num" data-rotulo="Saldo">${reais(o.saldo)}</td><td class="num" data-rotulo="Estouro">${o.estouro === null ? '—' : pill(corEstouro(o.estouro, t.limites), textoEstouro(o.estouro))}</td></tr>${aberta ? detalheHtml(p, o) : ''}`;
  }).join('');
  return `<table class="ct-tab"><thead><tr><th>Custo</th><th>Situação</th><th class="num">TAP</th><th class="num">Previsto</th><th class="num">Realizado</th><th class="num">Saldo</th><th class="num">Estouro</th></tr></thead>
    <tbody>${linhas}</tbody>
    <tfoot><tr><td>Total do projeto</td><td></td><td class="num" data-rotulo="TAP">${reais(t.tapCustos)}</td><td class="num" data-rotulo="Previsto">${reais(t.previsto)}</td><td class="num" data-rotulo="Realizado">${reais(t.realizado)}</td><td class="num" data-rotulo="Saldo">${reais(t.saldo)}</td>
      <td class="num" data-rotulo="Estouro">${t.estouro === null ? '—' : pill(corEstouro(t.estouro, t.limites), textoEstouro(t.estouro))}</td></tr></tfoot></table>`;
}

function condicoesHtml(p, condicoes, t) {
  const id = escapeHtml(p.id);
  const cab = `<div class="ct-cab"><h3>Condições de pagamento <span>(${condicoes.length})</span></h3>
    <button type="button" class="btn btn-ghost btn-sm" data-action="add-cond" data-id="${id}">${ICONE.mais}Condição</button></div>`;
  if (!condicoes.length) return `${cab}<p class="ct-vazio">Nenhuma condição de pagamento. Cadastre fornecedor, % do custo previsto e data para acompanhar o desembolso.</p>`;
  const c = (x, f) => `data-cid="${id}" data-condid="${escapeHtml(x.id)}" data-field="${f}"`;
  const linhas = condicoes.map((x) => `<tr>
    <td><input type="text" value="${escapeHtml(x.fornecedor || '')}" placeholder="Fornecedor" aria-label="Fornecedor" ${c(x, 'fornecedor')}></td>
    <td class="num"><span class="ct-pct"><input type="number" min="0" max="100" step="0.01" value="${Number(x.pct) || 0}" aria-label="Percentual do previsto" ${c(x, 'pct')}>%</span></td>
    <td class="num">${reais((t.previsto * (Number(x.pct) || 0)) / 100)}</td>
    <td><input type="date" value="${escapeHtml(x.dataPrevista || '')}" aria-label="Data prevista" ${c(x, 'dataPrevista')}></td>
    <td><select aria-label="Situação do pagamento" ${c(x, 'pago')}><option value="nao" ${x.pago ? '' : 'selected'}>A pagar</option><option value="sim" ${x.pago ? 'selected' : ''}>Pago</option></select></td>
    <td class="ct-x-td"><button type="button" class="ct-x" data-action="del-cond" data-id="${id}" data-condid="${escapeHtml(x.id)}" aria-label="Apagar a condição de ${escapeHtml(x.fornecedor || 'pagamento')}">${ICONE.x}</button></td></tr>`).join('');
  const falta = 100 - t.somaCondicoes;
  const situacao = Math.abs(falta) < 0.005
    ? `<span class="ct-fecha">Fecha 100% do previsto</span>`
    : falta > 0
      ? `<span class="ct-falta">${ICONE.alerta}Faltam ${falta.toLocaleString('pt-BR')}% (${reais((t.previsto * falta) / 100)}) sem condição de pagamento</span>`
      : `<span class="ct-falta">${ICONE.alerta}As condições somam ${t.somaCondicoes.toLocaleString('pt-BR')}%, mais que o previsto</span>`;
  return `${cab}<table class="ct-tab ct-cond"><thead><tr><th>Fornecedor</th><th class="num">% do previsto</th><th class="num">Valor</th><th>Data prevista</th><th>Situação</th><th></th></tr></thead>
    <tbody>${linhas}</tbody>
    <tfoot><tr><td>Total</td><td class="num">${t.somaCondicoes.toLocaleString('pt-BR')}%</td><td class="num">${reais((t.previsto * t.somaCondicoes) / 100)}</td><td colspan="3">${situacao}</td></tr></tfoot></table>`;
}

// limites: os do farol de custo da Configuração (limitesDe em configuracao.js); sem eles, os padrões.
export function custosHtml(p, { ois = [], condicoes = [], abertoId = null, aumentos = 0, limites } = {}) {
  const calculados = ois.map(computeOI);
  const t = { ...totaisCustos(calculados, condicoes, { aumentos }), limites };
  const cab = `<div class="ct-cab"><h3>Custos do projeto <span>(${ois.length})</span></h3><div class="ct-cab-dir">
    <span class="ct-salvo">${ICONE.ok}Alterações salvas automaticamente</span>
    <button type="button" class="btn btn-ghost btn-sm" data-action="add-oi" data-id="${escapeHtml(p.id)}">${ICONE.mais}Custo</button></div></div>`;
  const tabela = calculados.length
    ? tabelaHtml(p, calculados, t, abertoId)
    : '<p class="ct-vazio">Nenhum custo cadastrado. Use "+ Custo" para registrar a primeira OI ou pedido de compra, com o valor do TAP.</p>';
  return `${cartoesHtml(t)}${alertaHtml(t)}${cab}${tabela}${condicoesHtml(p, condicoes, t)}`;
}
