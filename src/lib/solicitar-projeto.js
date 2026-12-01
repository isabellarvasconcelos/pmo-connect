// Tela Solicitar projeto: o pedido em cinco etapas (aba Novo pedido) e a lista dos pedidos da pessoa (aba Meus pedidos).
// Sem depender da tela nem da API, para poder ser testada sozinha (solicitar-projeto.test.js).
// As ações (data-action="sp-…") e a gravação dos campos (data-sp-campo, data-sp-recurso) são tratadas em pmo-app.js.
import { escapeHtml } from './projetos-lista.js';
import { reais } from './projeto-custos.js';

export const ETAPAS = [
  { titulo: 'Identificação', campos: { nome: 'Nome do projeto', empresa: 'Empresa', tipoProjeto: 'Tipo de projeto', areaSolicitante: 'Área solicitante' } },
  { titulo: 'Problema e objetivo', campos: { justificativa: 'Justificativa ou problema a resolver', objetivo: 'Objetivo do projeto' } },
  { titulo: 'Escopo', campos: { escopo: 'Escopo', criterios: 'Critérios de aceitação' } },
  { titulo: 'Custo estimado', campos: {} },
  { titulo: 'Áreas impactadas', campos: {} },
];
const ITEM_VAZIO = () => ({ nome: '', qtd: 1, valorUnit: 0 });
const ROTULO_ITEM_SEM_NOME = 'Nome do item de custo';
const TIPOS = [['NEGOCIO', 'Negócio'], ['TI', 'TI']];

const normEmail = (e) => String(e || '').trim().toLowerCase();
const dataBR = (d) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const diaDe = (br) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br || ''); return m ? `${m[3]}${m[2]}${m[1]}` : ''; };

export function novoRascunho(user, hoje = new Date()) {
  return {
    etapa: 0, comecadoEm: dataBR(hoje), nome: '', empresa: '', tipoProjeto: '', areaSolicitante: '', justificativa: '', objetivo: '',
    escopo: '', foraEscopo: '', criterios: '', recursos: [ITEM_VAZIO()], areasImpactadas: [],
  };
}

const valorDoItem = (r) => (Number(r.qtd) || 0) * (Number(r.valorUnit) || 0);
export const itensSemNome = (r) => (r.recursos || []).filter((i) => !String(i.nome || '').trim() && valorDoItem(i) > 0).length;
export const totalRecursos = (r) => (r.recursos || []).filter((i) => String(i.nome || '').trim()).reduce((s, i) => s + valorDoItem(i), 0);

export function faltaNaEtapa(r, etapa) {
  const falta = Object.entries(ETAPAS[etapa].campos).filter(([campo]) => !String(r[campo] ?? '').trim()).map(([, rotulo]) => rotulo);
  if (etapa === 3 && itensSemNome(r)) falta.push(ROTULO_ITEM_SEM_NOME);
  return falta;
}

export const primeiraEtapaIncompleta = (r) => ETAPAS.findIndex((_, i) => faltaNaEtapa(r, i).length > 0);

// O solicitante é sempre quem está logado (a API recusa outro e-mail).
export function paraGravar(r, user, hoje = new Date()) {
  const recursos = (r.recursos || []).filter((i) => String(i.nome || '').trim())
    .map((i) => ({ nome: i.nome.trim(), qtd: Number(i.qtd) || 1, valorUnit: Number(i.valorUnit) || 0, valor: valorDoItem(i) }));
  const texto = (c) => String(r[c] || '').trim();
  return {
    nome: texto('nome'), empresa: r.empresa, tipoProjeto: r.tipoProjeto, areaSolicitante: r.areaSolicitante,
    solicitanteNome: user.full_name || user.email, solicitanteEmail: normEmail(user.email),
    justificativa: texto('justificativa'), objetivo: texto('objetivo'), escopo: texto('escopo'), foraEscopo: texto('foraEscopo'), criterios: texto('criterios'),
    recursos, custoEstimadoTotal: recursos.reduce((s, i) => s + i.valor, 0), areasImpactadas: r.areasImpactadas || [],
    dataAbertura: dataBR(hoje), status: 'pendente',
  };
}

export function situacaoDoPedido(p) {
  const enviado = `Enviado em ${p.dataAbertura || 'data não informada'}`;
  const por = (data, quem) => `${data}${quem ? ` por ${quem}` : ''}`;
  if (p.status === 'aprovado') return { chave: 'aprovado', texto: 'Aprovado, aguardando abertura', detalhe: p.dataAprovacao ? `Aprovado em ${por(p.dataAprovacao, p.aprovador)}` : enviado };
  if (p.status === 'aberto') return { chave: 'projeto', texto: 'Virou projeto', detalhe: p.dataAberturaProjeto ? `Aberto em ${p.dataAberturaProjeto}` : enviado };
  if (p.status === 'reprovado') return { chave: 'reprovado', texto: 'Reprovado', detalhe: p.dataReprovacao ? `Reprovado em ${por(p.dataReprovacao, p.reprovadoPor)}` : enviado, motivo: p.motivoReprovacao || '' };
  return { chave: 'aguardando', texto: 'Aguardando aprovação', detalhe: enviado };
}

export function pedidosDe(lista, user, { todos = false } = {}) {
  const meus = todos ? lista : lista.filter((p) => normEmail(p.solicitanteEmail) === normEmail(user.email));
  return [...meus].sort((a, b) => diaDe(b.dataAbertura).localeCompare(diaDe(a.dataAbertura)));
}

// Rascunho guardado no navegador, um por pessoa. Navegador sem armazenamento (aba anônima, bloqueio): segue sem rascunho.
const chave = (user) => `pmo_pedido_rascunho:${normEmail(user.email)}`;
export function lerRascunho(storage, user) {
  try { const t = storage.getItem(chave(user)); return t ? JSON.parse(t) : null; } catch { return null; }
}
export function gravarRascunho(storage, user, r) {
  try { storage.setItem(chave(user), JSON.stringify(r)); } catch { /* sem armazenamento: o rascunho fica só na tela */ }
}
export function apagarRascunho(storage, user) {
  try { storage.removeItem(chave(user)); } catch { /* idem */ }
}

/* ===================== HTML ===================== */
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE = {
  check: svg('<path d="M5 12l5 5 9-10"/>'), cadeado: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  lixo: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'), mais: svg('<path d="M12 5v14M5 12h14"/>'),
  voltar: svg('<path d="M15 6l-6 6 6 6"/>'), seguir: svg('<path d="M9 6l6 6-6 6"/>'), enviar: svg('<path d="M4 12l16-8-6 16-3-7z"/>'),
  nuvem: svg('<path d="M20 16.6A5 5 0 0 0 18 7h-1.3A8 8 0 1 0 4 15.3"/><path d="M9 15l2 2 4-4"/>'),
};
const COR = { rascunho: 'cinza', aguardando: 'amarelo', aprovado: 'azul', projeto: 'verde', reprovado: 'vermelho' };
const situacaoHtml = (chaveSit, texto) => `<span class="sp-sit ${COR[chaveSit]}"><span class="sp-dot"></span>${escapeHtml(texto)}</span>`;

function campoHtml(r, campo, entrada, { obrigatorio = true, erros = [] } = {}) {
  const rotulo = ETAPAS.flatMap((e) => Object.entries(e.campos)).find(([c]) => c === campo)?.[1] || 'Fora de escopo';
  const invalido = erros.includes(rotulo);
  return `<div class="field"><label><span>${rotulo}${obrigatorio ? ' <span class="req">*</span>' : ''}</span>${entrada(invalido)}</label></div>`;
}
const texto = (r, campo, opts) => campoHtml(r, campo, (inv) => `<input type="text" data-sp-campo="${campo}" value="${escapeHtml(r[campo] || '')}"${inv ? ' aria-invalid="true"' : ''}>`, opts);
const area = (r, campo, opts, linhas = 3) => campoHtml(r, campo, (inv) => `<textarea rows="${linhas}" data-sp-campo="${campo}"${inv ? ' aria-invalid="true"' : ''}>${escapeHtml(r[campo] || '')}</textarea>`, opts);
const selecao = (r, campo, opcoes, opts) => campoHtml(r, campo, (inv) => `<select data-sp-campo="${campo}"${inv ? ' aria-invalid="true"' : ''}><option value="">Selecione</option>${
  opcoes.map(([v, t]) => `<option value="${escapeHtml(v)}"${v === r[campo] ? ' selected' : ''}>${escapeHtml(t)}</option>`).join('')}</select>`, opts);

const comAtual = (lista, atual) => [...new Set([...lista, ...(atual ? [atual] : [])])].map((v) => [v, v]);

function etapaHtml(r, user, opcoes, erros) {
  const o = { erros };
  if (r.etapa === 0) {
    return `<div class="row2">${texto(r, 'nome', o)}
      <div class="field"><span class="sp-rotulo">Solicitante</span><div class="sp-quem"><div class="avatar">${escapeHtml(iniciais(user))}</div>
        <div><b>${escapeHtml(user.full_name || user.email)}</b><span>${escapeHtml(normEmail(user.email))}</span></div><span class="sp-trava" title="Vem da sua conta">${ICONE.cadeado}</span></div></div></div>
      <div class="sp-tres">${selecao(r, 'empresa', comAtual(opcoes.empresas, r.empresa), o)}${selecao(r, 'tipoProjeto', TIPOS, o)}${selecao(r, 'areaSolicitante', comAtual(opcoes.areas, r.areaSolicitante), o)}</div>`;
  }
  if (r.etapa === 1) return `${area(r, 'justificativa', o)}${area(r, 'objetivo', o, 2)}`;
  if (r.etapa === 2) return `<div class="row2">${area(r, 'escopo', o)}${area(r, 'foraEscopo', { obrigatorio: false })}</div>${area(r, 'criterios', o, 2)}`;
  if (r.etapa === 3) {
    const linhas = r.recursos.map((i, n) => {
      const semNome = erros.includes(ROTULO_ITEM_SEM_NOME) && !String(i.nome || '').trim() && valorDoItem(i) > 0;
      return `<tr><td><input type="text" aria-label="Item ${n + 1}" placeholder="Ex.: Licença, serviço, equipamento" data-sp-recurso="${n}" data-sp-item="nome" value="${escapeHtml(i.nome || '')}"${semNome ? ' aria-invalid="true"' : ''}></td>
        <td><input type="text" inputmode="numeric" aria-label="Quantidade do item ${n + 1}" class="num sp-qtd" data-sp-recurso="${n}" data-sp-item="qtd" value="${Number(i.qtd) || 1}"></td>
        <td><input type="text" inputmode="decimal" aria-label="Valor unitário do item ${n + 1}" class="num sp-rs" data-sp-recurso="${n}" data-sp-item="valorUnit" value="${reais(i.valorUnit)}"></td>
        <td class="num strong" data-sp-valor="${n}">${reais(valorDoItem(i))}</td>
        <td><button type="button" class="icone-btn sp-del" data-action="sp-remover-item" data-idx="${n}" aria-label="Remover item ${n + 1}">${ICONE.lixo}</button></td></tr>`;
    }).join('');
    return `<table class="list sp-custo"><thead><tr><th>Item</th><th class="num">Quantidade</th><th class="num">Valor unitário</th><th class="num">Total</th><th><span class="sr-only">Remover</span></th></tr></thead><tbody>${linhas}</tbody>
      <tfoot><tr><td colspan="3"><button type="button" class="btn btn-ghost btn-sm" data-action="sp-adicionar-item">${ICONE.mais}Adicionar item</button></td><td class="num sp-total">${reais(totalRecursos(r))}</td><td></td></tr></tfoot></table>`;
  }
  return `<fieldset class="sp-areas"><legend class="sr-only">Áreas impactadas</legend>${opcoes.areas.map((a) => {
    const on = (r.areasImpactadas || []).includes(a);
    return `<label class="sp-area${on ? ' on' : ''}"><input type="checkbox" data-sp-area="${escapeHtml(a)}"${on ? ' checked' : ''}>${escapeHtml(a)}</label>`;
  }).join('')}</fieldset>`;
}

const iniciais = (user) => String(user.full_name || user.email || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

function novoHtml(r, user, opcoes, erros, visitante) {
  const etapas = ETAPAS.map((e, i) => {
    const cls = i < r.etapa ? 'feita' : i === r.etapa ? 'atual' : '';
    const marca = `<span class="sp-num">${i < r.etapa ? ICONE.check : i + 1}</span>${e.titulo}${i === r.etapa ? `<span class="sp-de">Etapa ${i + 1} de ${ETAPAS.length}</span>` : ''}`;
    return `<li class="${cls}"${i === r.etapa ? ' aria-current="step"' : ''}>${i < r.etapa ? `<button type="button" data-action="sp-ir-etapa" data-etapa="${i}">${marca}</button>` : marca}</li>`;
  }).join('');
  const ultima = r.etapa === ETAPAS.length - 1;
  const aviso = erros.length ? `<div class="sp-erro" role="alert">Preencha: ${erros.map(escapeHtml).join(', ')}.</div>` : '';
  return `<div class="panel"><ol class="sp-etapas" aria-label="Etapas do pedido">${etapas}</ol>
    <section class="sp-etapa" aria-labelledby="spEtapaTit"><h2 class="section-title" id="spEtapaTit">${ETAPAS[r.etapa].titulo}</h2>${aviso}${etapaHtml(r, user, opcoes, erros)}</section>
    <div class="sp-rodape">${r.etapa > 0 ? `<button type="button" class="btn btn-ghost" data-action="sp-voltar">${ICONE.voltar}Voltar</button>` : '<span></span>'}
      <div class="ct-salvo">${ICONE.nuvem}Rascunho salvo</div>
      ${ultima ? `<button type="button" class="btn btn-primary" data-action="sp-enviar"${visitante ? ' disabled' : ''}>${ICONE.enviar}Enviar pedido</button>`
        : `<button type="button" class="btn btn-primary" data-action="sp-proxima">Próximo${ICONE.seguir}</button>`}</div></div>`;
}

function meusHtml(pedidos, rascunho) {
  const linhaRascunho = rascunho && String(rascunho.nome || '').trim()
    ? `<tr><td><b>${escapeHtml(rascunho.nome)}</b></td><td>${situacaoHtml('rascunho', 'Rascunho')}</td><td class="muted">Começado em ${escapeHtml(rascunho.comecadoEm || '')}</td>
       <td><button type="button" class="ct-link" data-action="sp-aba" data-aba="novo">Continuar</button></td></tr>` : '';
  const linhas = pedidos.map((p) => {
    const s = situacaoDoPedido(p);
    const link = s.chave === 'projeto' && p.projeto_id ? `<button type="button" class="ct-link" data-action="goto-project" data-id="${escapeHtml(p.projeto_id)}">${escapeHtml(p.codigoAtribuido || 'Abrir projeto')}</button>` : '';
    return `<tr><td><b>${escapeHtml(p.nome)}</b></td><td>${situacaoHtml(s.chave, s.texto)}</td><td class="muted">${escapeHtml(s.detalhe)}${s.motivo ? `<span class="sp-motivo">${escapeHtml(s.motivo)}</span>` : ''}</td><td>${link}</td></tr>`;
  }).join('');
  if (!linhaRascunho && !linhas) return '<div class="panel"><div class="empty">Nenhum pedido ainda.</div></div>';
  return `<div class="panel"><table class="list sp-meus"><thead><tr><th>Pedido</th><th>Situação</th><th>Data</th><th><span class="sr-only">Ação</span></th></tr></thead><tbody>${linhaRascunho}${linhas}</tbody></table></div>`;
}

export function solicitarHtml({ aba = 'novo', rascunho, pedidos = [], user, opcoes, erros = [], visitante = false }) {
  const qtd = pedidos.length + (rascunho && String(rascunho.nome || '').trim() ? 1 : 0);
  const tab = (id, rotulo) => `<button type="button" role="tab" id="spAba-${id}" aria-selected="${aba === id}" aria-controls="spPainel" class="${aba === id ? 'on' : ''}" data-action="sp-aba" data-aba="${id}">${rotulo}</button>`;
  return `<div class="dash-topo"><div><h1 class="view-title">Solicitar projeto</h1></div></div>
    <div class="sp-abas" role="tablist" aria-label="Pedidos de projeto">${tab('novo', 'Novo pedido')}${tab('meus', `Meus pedidos <span class="ct-chip">${qtd}</span>`)}</div>
    <div id="spPainel" role="tabpanel" aria-labelledby="spAba-${aba}">${aba === 'meus' ? meusHtml(pedidos, rascunho) : novoHtml(rascunho || novoRascunho(user), user, opcoes, erros, visitante)}</div>`;
}
