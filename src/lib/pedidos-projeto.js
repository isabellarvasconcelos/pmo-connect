// Tela Pedidos de projeto: junta a aprovação e a abertura dos pedidos (SolicitacaoProjeto) numa tela, com abas por
// situação, a lista à esquerda e o pedido escolhido à direita. Também tem a criticidade e o código sugerido.
// Sem depender da tela nem da API, para poder ser testada sozinha (pedidos-projeto.test.js).
// As ações (data-action="pp-…") e os campos (data-pp) são tratados em pmo-app.js.
import { escapeHtml } from './projetos-lista.js';
import { reais } from './projeto-custos.js';

export const ABAS_PEDIDOS = [
  ['aprovacao', 'Aguardando aprovação', 'pendente'], ['abertura', 'Aguardando abertura', 'aprovado'],
  ['aberto', 'Abertos', 'aberto'], ['reprovado', 'Reprovados', 'reprovado'],
];
const STATUS_DA_ABA = Object.fromEntries(ABAS_PEDIDOS.map(([id, , st]) => [id, st]));
const VAZIO = { aprovacao: 'Nenhum pedido aguardando aprovação.', abertura: 'Nenhum pedido aguardando abertura.', aberto: 'Nenhum pedido aberto ainda.', reprovado: 'Nenhum pedido reprovado.' };
const SITUACAO = { pendente: ['amarelo', 'Aguardando aprovação'], aprovado: ['azul', 'Aguardando abertura'], aberto: ['verde', 'Aberto'], reprovado: ['vermelho', 'Reprovado'] };
const STATUS_INICIAIS = ['Backlog', 'Em andamento'];

// Critérios da criticidade: prazo, custo e áreas saem do pedido e das datas; impacto e aquisição o PMO escolhe.
export const CRITICIDADE_CRITERIOS = [
  { key: 'prazo', label: 'Prazo', peso: 0.20, opcoes: [{ v: 1, l: 'Baixo, até 3 meses' }, { v: 2, l: 'Médio, de 3 a 9 meses' }, { v: 3, l: 'Alto, mais de 9 meses' }] },
  { key: 'custo', label: 'Custo', peso: 0.25, opcoes: [{ v: 1, l: 'Baixo, até R$ 100 mil' }, { v: 2, l: 'Médio, de R$ 100 mil a 500 mil' }, { v: 3, l: 'Alto, mais de R$ 500 mil' }] },
  { key: 'areas', label: 'Áreas envolvidas', peso: 0.20, opcoes: [{ v: 1, l: 'Baixo, 1 ou 2 áreas' }, { v: 2, l: 'Médio, 3 ou 4 áreas' }, { v: 3, l: 'Alto, 5 áreas ou mais' }] },
  { key: 'impacto', label: 'Impacto operacional', peso: 0.20, opcoes: [{ v: 1, l: 'Baixo, melhoria local' }, { v: 2, l: 'Médio, impacto em linha' }, { v: 3, l: 'Alto, parada ou virada de planta' }] },
  { key: 'aquisicao', label: 'Aquisição externa', peso: 0.15, opcoes: [{ v: 1, l: 'Baixo, sem fornecedor' }, { v: 2, l: 'Médio, fornecedor local' }, { v: 3, l: 'Alto, importação ou fornecedor único' }] },
];
export function calcularCriticidade(vals) {
  const score = CRITICIDADE_CRITERIOS.reduce((s, c) => s + (vals[c.key] || 1) * c.peso, 0);
  const label = score < 1.7 ? 'Baixa' : score < 2.3 ? 'Média' : 'Alta';
  return { score: Math.round(score * 100) / 100, label };
}
export const bandaCustoAuto = (total) => (total > 500000 ? 3 : total >= 100000 ? 2 : 1);
export const bandaAreasAuto = (qtd) => (qtd >= 5 ? 3 : qtd >= 3 ? 2 : 1);

const diaBR = (br) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br || ''); return m ? `${m[3]}${m[2]}${m[1]}` : ''; };
const isoParaBR = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
const dataBR = (d) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
export const custoDoPedido = (p) => (p.recursos || []).reduce((s, r) => s + (Number(r.qtd) || 1) * (Number(r.valorUnit ?? r.valor) || 0), 0);

// Data que ordena cada aba: pendentes pela chegada (o mais antigo primeiro); os decididos pela decisão (o mais recente primeiro).
const dataDaAba = { aprovacao: (p) => p.dataAbertura, abertura: (p) => p.dataAprovacao || p.dataAbertura, aberto: (p) => p.dataAberturaProjeto || p.dataAbertura, reprovado: (p) => p.dataReprovacao || p.dataAbertura };
export function pedidosDaAba(pedidos, aba) {
  const lista = pedidos.filter((p) => p.status === STATUS_DA_ABA[aba]);
  const chave = (p) => diaBR(dataDaAba[aba](p));
  return lista.sort((a, b) => (['aprovacao', 'abertura'].includes(aba) ? chave(a).localeCompare(chave(b)) : chave(b).localeCompare(chave(a))));
}
export const contarAbas = (pedidos) => Object.fromEntries(ABAS_PEDIDOS.map(([id]) => [id, pedidos.filter((p) => p.status === STATUS_DA_ABA[id]).length]));

// Próximo código livre do ano, no padrão PRJ-UNIDADE-ANO-NN: o número segue a sequência de todos os projetos do ano.
export function proximoCodigo(codigos, tipoProjeto, ano) {
  const nums = codigos.map((c) => new RegExp(`^PRJ-[A-Z]+-${ano}-(\\d+)$`, 'i').exec(String(c || '').trim())).filter(Boolean).map((m) => Number(m[1]));
  const prox = (nums.length ? Math.max(...nums) : 0) + 1;
  return `PRJ-${tipoProjeto === 'TI' ? 'TI' : 'NEG'}-${ano}-${String(prox).padStart(2, '0')}`;
}

export function faixaDePrazo(inicio, fim) {
  const a = Date.parse(inicio), b = Date.parse(fim);
  if (!inicio || !fim || Number.isNaN(a) || Number.isNaN(b) || b <= a) return null;
  const meses = (b - a) / (86400000 * 30.44);
  return { faixa: meses <= 3 ? 1 : meses <= 9 ? 2 : 3, meses: Math.round(meses) };
}

export function criticidadeDaAbertura({ inicio, fim, custo = 0, areas = 0, impacto = 1, aquisicao = 1 }) {
  const faixas = { prazo: faixaDePrazo(inicio, fim)?.faixa || 1, custo: bandaCustoAuto(custo), areas: bandaAreasAuto(areas), impacto: Number(impacto) || 1, aquisicao: Number(aquisicao) || 1 };
  return { ...calcularCriticidade(faixas), faixas };
}

export function novaAbertura(pedido, { codigos = [], ano = new Date().getFullYear() } = {}) {
  return { codigo: proximoCodigo(codigos, pedido.tipoProjeto, ano), responsavel: pedido.solicitanteNome || '', equipe_id: '', inicio: '', fim: '', status: 'Backlog', impacto: 1, aquisicao: 1 };
}

export function validarAbertura(a, codigos = []) {
  const erros = [];
  const codigo = String(a.codigo || '').trim();
  if (!codigo) erros.push('Informe o código do projeto.');
  else if (codigos.some((c) => String(c || '').trim().toLowerCase() === codigo.toLowerCase())) erros.push(`Já existe um projeto com o código ${codigo}.`);
  if (!String(a.responsavel || '').trim()) erros.push('Escolha o responsável.');
  if (!a.inicio) erros.push('Informe o início previsto.');
  if (!a.fim) erros.push('Informe o fim previsto.');
  if (a.inicio && a.fim && a.fim <= a.inicio) erros.push('O fim previsto precisa ser depois do início.');
  if (!STATUS_INICIAIS.includes(a.status)) erros.push('O projeto começa em Backlog ou Em andamento.');
  return erros;
}

export function projetoDaAbertura(pedido, a, user, hoje = new Date()) {
  const custo = custoDoPedido(pedido);
  const crit = criticidadeDaAbertura({ ...a, custo, areas: (pedido.areasImpactadas || []).length });
  return {
    codigo: String(a.codigo).trim(), nome: pedido.nome, unidade: pedido.tipoProjeto || 'NEGOCIO', empresa: pedido.empresa || '', responsavel: a.responsavel,
    equipe_id: a.equipe_id || '', status: a.status, farol: 'cinza', faseAtual: 'Iniciação', dataInicio: isoParaBR(a.inicio), dataFim: isoParaBR(a.fim), kickoff: 'a definir', golive: 'a definir',
    custoPrevisto: custo || null, objetivo: pedido.objetivo || '', justificativa: pedido.justificativa || '', escopo: pedido.escopo || '', foraEscopo: pedido.foraEscopo || '', criterios: pedido.criterios || '',
    areaSolicitante: pedido.areaSolicitante || '', solicitanteNome: pedido.solicitanteNome || '', solicitanteEmail: pedido.solicitanteEmail || '', areasImpactadas: pedido.areasImpactadas || [], recursos: pedido.recursos || [],
    criticidade: crit.score, criticidadeLabel: crit.label, aprovadorSolicitacao: pedido.aprovador || '', dataAprovacaoSolicitacao: pedido.dataAprovacao || '',
    pmoAprovador: user.name || user.email, dataAberturaPMO: dataBR(hoje), proximas: [], atrasadas: [], curva: [],
  };
}

/* ===================== HTML ===================== */
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE = { check: svg('<path d="M5 12l5 5 9-10"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>') };
const situacaoHtml = (p) => { const [cor, t] = SITUACAO[p.status] || SITUACAO.pendente; return `<span class="sp-sit ${cor}"><span class="sp-dot"></span>${t}</span>`; };
const por = (data, quem) => `${data || 'data não informada'}${quem ? ` por ${escapeHtml(quem)}` : ''}`;
function detalheDaSituacao(p) {
  if (p.status === 'aprovado') return `Aprovado em ${por(p.dataAprovacao, p.aprovador)}`;
  if (p.status === 'aberto') return `Aberto em ${por(p.dataAberturaProjeto, p.pmoAprovador)}`;
  if (p.status === 'reprovado') return `Reprovado em ${por(p.dataReprovacao, p.reprovadoPor)}`;
  return `Enviado em ${escapeHtml(p.dataAbertura || 'data não informada')}`;
}
const opcao = (v, t, atual) => `<option value="${escapeHtml(v)}"${String(v) === String(atual) ? ' selected' : ''}>${escapeHtml(t)}</option>`;
const campo = (rotulo, entrada) => `<label class="pp-campo"><span>${rotulo}</span>${entrada}</label>`;
const invalido = (erros, ...trechos) => (erros.some((e) => trechos.some((t) => e.includes(t))) ? ' aria-invalid="true"' : '');

function resumoHtml(p, { compacto = false } = {}) {
  const areas = p.areasImpactadas || [];
  const itens = p.recursos || [];
  const tipo = p.tipoProjeto === 'TI' ? 'TI' : 'Negócio';
  const cartao = (t, b, s) => `<div><span>${t}</span><b>${b}</b><small>${s}</small></div>`;
  const textos = [['Problema', p.justificativa], ['Objetivo', p.objetivo], ...(compacto ? [] : [['Escopo', p.escopo], ['Fora de escopo', p.foraEscopo], ['Critérios de aceitação', p.criterios]])]
    .filter(([, v]) => String(v || '').trim()).map(([t, v]) => `<div class="pp-bloco"><span>${t}</span><p>${escapeHtml(v)}</p></div>`).join('');
  const tabela = compacto || !itens.length ? '' : `<table class="list pp-itens"><thead><tr><th>Item</th><th class="num">Quantidade</th><th class="num">Valor unitário</th><th class="num">Total</th></tr></thead><tbody>${
    itens.map((i) => { const q = Number(i.qtd) || 1, v = Number(i.valorUnit ?? i.valor) || 0; return `<tr><td>${escapeHtml(i.nome)}</td><td class="num">${q}</td><td class="num">${reais(v)}</td><td class="num strong">${reais(q * v)}</td></tr>`; }).join('')}</tbody></table>`;
  return `<div class="pp-dados">${cartao('Solicitante', escapeHtml(p.solicitanteNome || 'Não informado'), escapeHtml(p.areaSolicitante || ''))}
    ${cartao('Empresa e tipo', escapeHtml(p.empresa || 'Não informada'), tipo)}
    ${cartao('Custo estimado', reais(custoDoPedido(p)), itens.length === 1 ? '1 item' : `${itens.length} itens`)}
    ${cartao('Áreas impactadas', String(areas.length), escapeHtml(areas.join(', ') || 'Nenhuma'))}</div>
    ${textos ? `<div class="pp-textos">${textos}</div>` : ''}${tabela}`;
}

function criticidadeHtml(p, a) {
  const custo = custoDoPedido(p), nAreas = (p.areasImpactadas || []).length;
  const c = criticidadeDaAbertura({ ...a, custo, areas: nAreas });
  const prazo = faixaDePrazo(a.inicio, a.fim);
  const rotulo = (key) => CRITICIDADE_CRITERIOS.find((x) => x.key === key).opcoes[c.faixas[key] - 1].l.split(',')[0];
  const auto = (titulo, valor, origem) => `<div class="pp-crit-l"><span>${titulo}</span><b>${valor}</b><small>${origem}</small></div>`;
  const escolha = (key) => { const cr = CRITICIDADE_CRITERIOS.find((x) => x.key === key); return `<label class="pp-crit-l"><span>${cr.label}</span><select data-pp="${key}">${cr.opcoes.map((o) => opcao(o.v, o.l, a[key])).join('')}</select></label>`; };
  const cor = { Baixa: 'verde', 'Média': 'amarelo', Alta: 'vermelho' }[c.label];
  return `<div class="pp-crit"><div class="pp-crit-cab"><h3>Criticidade</h3><span class="pp-crit-res ${cor}">${c.label} <small>${c.score.toFixed(1).replace('.', ',')}</small></span></div>
    <div class="pp-crit-grade">${auto('Prazo', prazo ? `${rotulo('prazo')}, ${prazo.meses} ${prazo.meses === 1 ? 'mês' : 'meses'}` : 'Sem datas', 'pelas datas')}
      ${auto('Custo', `${rotulo('custo')}, ${reais(custo)}`, 'pelo custo estimado')}${auto('Áreas envolvidas', `${rotulo('areas')}, ${nAreas} ${nAreas === 1 ? 'área' : 'áreas'}`, 'pelas áreas impactadas')}
      ${escolha('impacto')}${escolha('aquisicao')}</div></div>`;
}

function aberturaHtml(p, a, { pessoas, equipes, erros }) {
  const nomes = [...new Set([p.solicitanteNome, ...pessoas].filter(Boolean))].sort((x, y) => x.localeCompare(y, 'pt-BR'));
  const status = STATUS_INICIAIS.map((s) => `<button type="button" class="${a.status === s ? 'on' : ''}" data-action="pp-status" data-pp="status" data-valor="${s}" aria-pressed="${a.status === s}">${s}</button>`).join('');
  return `<h3 class="pp-sub">Abertura</h3><div class="pp-form">
    <div class="pp-grade3">${campo('Código do projeto', `<input type="text" data-pp="codigo" value="${escapeHtml(a.codigo)}"${invalido(erros, 'código')} autocomplete="off" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other">`)}
      ${campo('Responsável', `<select data-pp="responsavel"${invalido(erros, 'responsável')}>${opcao('', 'Escolha', a.responsavel)}${nomes.map((n) => opcao(n, n, a.responsavel)).join('')}</select>`)}
      ${campo('Equipe', `<select data-pp="equipe_id">${opcao('', 'Sem equipe', a.equipe_id)}${equipes.map((e) => opcao(e.id, e.nome, a.equipe_id)).join('')}</select>`)}</div>
    <div class="pp-grade3">${campo('Início previsto', `<input type="date" data-pp="inicio" value="${escapeHtml(a.inicio)}"${invalido(erros, 'início')}>`)}
      ${campo('Fim previsto', `<input type="date" data-pp="fim" value="${escapeHtml(a.fim)}"${invalido(erros, 'fim previsto')}>`)}
      <div class="pp-campo"><span id="ppStatusRot">Status</span><div class="pp-seg" role="group" aria-labelledby="ppStatusRot">${status}</div></div></div>
    ${criticidadeHtml(p, a)}</div>`;
}

function reprovarHtml(motivo, erros) {
  return `<div class="pp-reprovar">${campo('Motivo da reprovação', `<textarea rows="2" data-pp="motivo"${invalido(erros, 'motivo')}>${escapeHtml(motivo || '')}</textarea>`)}
    <div class="pp-acoes"><button type="button" class="btn btn-ghost btn-sm" data-action="pp-cancelar-reprovacao">Cancelar</button>
      <button type="button" class="btn btn-perigo btn-sm" data-action="pp-confirmar-reprovacao">${ICONE.x}Reprovar pedido</button></div></div>`;
}

function detalheHtml(p, opts) {
  const { abertura, reprovando, motivo, erros } = opts;
  const alerta = erros.length ? `<div class="pp-erro" role="alert">${erros.map(escapeHtml).join(' ')}</div>` : '';
  const decidindo = ['pendente', 'aprovado'].includes(p.status);
  let corpo = resumoHtml(p, { compacto: p.status === 'aprovado' });
  if (p.status === 'aprovado') corpo += aberturaHtml(p, abertura, opts);
  if (p.status === 'aberto' && p.projeto_id) corpo += `<div class="pp-aberto">Projeto <button type="button" class="ct-link" data-action="goto-project" data-id="${escapeHtml(p.projeto_id)}">${escapeHtml(p.codigoAtribuido || 'Abrir projeto')}</button></div>`;
  if (p.status === 'reprovado') corpo += `<div class="pp-motivo"><b>Motivo</b><p>${escapeHtml(p.motivoReprovacao || 'Não informado.')}</p></div>`;
  const principal = p.status === 'pendente' ? `<button type="button" class="btn btn-primary" data-action="pp-aprovar">${ICONE.check}Aprovar</button>`
    : `<button type="button" class="btn btn-primary" data-action="pp-abrir">${ICONE.check}Abrir projeto</button>`;
  const rodape = !decidindo ? '' : reprovando ? reprovarHtml(motivo, erros)
    : `<div class="pp-rodape"><button type="button" class="btn btn-ghost us-perigo" data-action="pp-reprovar">Reprovar</button>${principal}</div>`;
  return `<section class="panel pp-det" aria-labelledby="ppTitulo"><div class="pp-det-cab"><h2 class="section-title" id="ppTitulo">${escapeHtml(p.nome)}</h2>
    <div class="pp-situacao">${situacaoHtml(p)}<span class="muted t-small">${detalheDaSituacao(p)}</span></div></div>${alerta}${corpo}${rodape}</section>`;
}

export function pedidosHtml({ pedidos, aba = 'aprovacao', selecionado = null, aberturas = {}, reprovando = false, motivo = '', erros = [], pessoas = [], equipes = [], codigos = [], ano = new Date().getFullYear() }) {
  const contagem = contarAbas(pedidos);
  const lista = pedidosDaAba(pedidos, aba);
  const atual = lista.find((p) => p.id === selecionado) || lista[0] || null;
  const abas = ABAS_PEDIDOS.map(([id, t]) => `<button type="button" role="tab" id="ppAba-${id}" aria-selected="${id === aba}" aria-controls="ppPainel" class="${id === aba ? 'on' : ''}" data-action="pp-aba" data-aba="${id}">${t} <span class="ct-chip">${contagem[id]}</span></button>`).join('');
  const itens = lista.map((p) => `<button type="button" class="pp-item${p === atual ? ' on' : ''}" data-action="pp-selecionar" data-id="${escapeHtml(p.id)}"${p === atual ? ' aria-current="true"' : ''}>
      <b>${escapeHtml(p.nome)}</b><span>${escapeHtml([p.solicitanteNome, p.areaSolicitante].filter(Boolean).join(', '))}</span>
      <span class="pp-item-pe"><span>${reais(custoDoPedido(p))}</span><small>${escapeHtml(detalheDaSituacao(p).split(' por ')[0])}</small></span></button>`).join('');
  const pend = [contagem.aprovacao && `${contagem.aprovacao} aguardando aprovação`, contagem.abertura && `${contagem.abertura} aguardando abertura`].filter(Boolean).join(', ');
  const corpo = atual
    ? `<div class="pp-a"><nav class="panel pp-lista" aria-label="Pedidos da aba">${itens}</nav>${detalheHtml(atual, { abertura: aberturas[atual.id] || novaAbertura(atual, { codigos, ano }), reprovando, motivo, erros, pessoas, equipes })}</div>`
    : `<div class="panel"><div class="empty">${VAZIO[aba]}</div></div>`;
  return `<div class="dash-topo"><div><h1 class="view-title">Pedidos de projeto</h1><div class="view-sub flush">${pend ? `${pend}.` : 'Nenhum pedido pendente.'}</div></div></div>
    <div class="sp-abas pp-abas" role="tablist" aria-label="Situação dos pedidos">${abas}</div><div id="ppPainel" role="tabpanel" aria-labelledby="ppAba-${aba}">${corpo}</div>`;
}
