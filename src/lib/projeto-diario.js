// Aba Diário de bordo da tela do projeto: caixa de registro, filtro por classificação, busca e
// linha do tempo por dia, com edição no próprio cartão. Sem depender da tela nem da API, para poder
// ser testada sozinha (projeto-diario.test.js). As ações (data-action) ficam em pmo-app.js.
import { escapeHtml } from './projetos-lista.js';

// As mesmas do esquema DiarioBordo (server/entities/DiarioBordo.jsonc).
export const CLASSIFICACOES = ['Decisão', 'Técnica', 'Segurança', 'Cronograma', 'Custo', 'Comercial', 'Outros'];
const COR = { Decisão: 'dec', Segurança: 'seg', Cronograma: 'cro', Custo: 'cro' };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const dois = (n) => String(n).padStart(2, '0');
const isoDe = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

function dataDeBR(br) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br || '');
  if (!m) return null;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return d.getDate() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 ? d : null;
}

export const paraISO = (br) => { const d = dataDeBR(br); return d ? isoDe(d) : ''; };
export function paraBR(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m && dataDeBR(`${m[3]}/${m[2]}/${m[1]}`) ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

// Dia da ocorrência; registro antigo sem data usa o dia em que foi registrado.
function diaDe(n) {
  const d = dataDeBR(n.data);
  if (d) return d;
  const c = n.created_date ? new Date(n.created_date) : null;
  return c && !Number.isNaN(c.getTime()) ? new Date(c.getFullYear(), c.getMonth(), c.getDate()) : null;
}

export function nomeDoDia(br, hoje = new Date()) {
  const d = dataDeBR(br);
  if (!d) return 'Sem data';
  const h = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const dias = Math.round((h - d) / 86400000);
  const nome = dias === 0 ? 'Hoje' : dias === 1 ? 'Ontem' : SEMANA[d.getDay()];
  const ano = d.getFullYear() === h.getFullYear() ? '' : ` de ${d.getFullYear()}`;
  return `${nome}, ${d.getDate()} de ${MESES[d.getMonth()]}${ano}`;
}

const brDe = (d) => (d ? `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}` : '');
const registradoEm = (n) => new Date(n.created_date || 0).getTime() || 0;

export function ordenarApontamentos(lista) {
  return lista.slice().sort((a, b) => (diaDe(b) || 0) - (diaDe(a) || 0) || registradoEm(b) - registradoEm(a));
}

const semAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function filtrarApontamentos(lista, { classificacao = '', busca = '' } = {}) {
  const termo = semAcento(busca.trim());
  return ordenarApontamentos(lista).filter((n) =>
    (!classificacao || n.classificacao === classificacao) &&
    (!termo || semAcento(n.texto).includes(termo) || semAcento(n.autor).includes(termo)));
}

export function agruparPorDia(lista, hoje = new Date()) {
  const dias = [];
  for (const n of lista) {
    const br = brDe(diaDe(n));
    const ultimo = dias[dias.length - 1];
    if (ultimo && ultimo.br === br) ultimo.itens.push(n);
    else dias.push({ br, titulo: nomeDoDia(br, hoje), itens: [n] });
  }
  return dias;
}

// Igual ao servidor (server/src/permissoes.js): quem registrou ou a administração.
export function podeEditar(n, user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return Boolean(n.created_by) && String(n.created_by).toLowerCase() === String(user.email || '').toLowerCase();
}

export function novoApontamento({ projetoId, texto, dataISO, classificacao = '', user }) {
  const t = String(texto || '').trim();
  if (!t) return { erro: 'Escreva a ocorrência antes de registrar.' };
  const data = paraBR(dataISO);
  if (!data) return { erro: 'Escolha a data da ocorrência.' };
  if (classificacao && !CLASSIFICACOES.includes(classificacao)) return { erro: 'Escolha uma classificação da lista.' };
  return { dados: { projeto_id: projetoId, texto: t, data, classificacao, autor: user?.name || 'Usuário', autor_email: user?.email || '' } };
}

// Parágrafos separados por linha em branco; quebras simples viram <br>. Tudo escapado.
const paragrafos = (texto) => String(texto || '').split(/\n\s*\n/).filter((p) => p.trim())
  .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('');

const etiqueta = (c) => c
  ? `<span class="dj-tag ${COR[c] || ''}">${escapeHtml(c)}</span>`
  : '<span class="dj-tag vazio">Sem classificação</span>';
const opcoes = (sel) => `<option value="">${sel ? 'Sem classificação' : 'Escolha'}</option>` +
  CLASSIFICACOES.map((c) => `<option${c === sel ? ' selected' : ''}>${c}</option>`).join('');

function caixaDeRegistro(p, { texto = '', dataISO, classificacao = '' }) {
  return `<form class="dj-novo" data-diario-form onsubmit="return false">
    <label class="dj-texto"><span>Ocorrência</span><textarea rows="3" data-diario-novo="texto" placeholder="O que aconteceu, o que foi decidido ou o que precisa de atenção">${escapeHtml(texto)}</textarea></label>
    <div class="dj-novo-linha">
      <label><span>Data</span><input type="date" data-diario-novo="data" value="${escapeHtml(dataISO)}"></label>
      <label><span>Classificação</span><select data-diario-novo="classificacao">${opcoes(classificacao)}</select></label>
      <button type="button" class="btn btn-primary" data-action="add-diario" data-id="${escapeHtml(p.id)}">Registrar</button>
    </div></form>`;
}

function cartao(n, { user, editandoId }) {
  const did = escapeHtml(n.id);
  if (editandoId === n.id && podeEditar(n, user)) {
    return `<article class="dj-item editando" aria-label="Editando apontamento"><div class="dj-edit">
      <label class="dj-texto"><span>Ocorrência</span><textarea rows="3" data-diario-ed="texto">${escapeHtml(n.texto)}</textarea></label>
      <div class="dj-novo-linha">
        <label><span>Data</span><input type="date" data-diario-ed="data" value="${escapeHtml(paraISO(n.data) || isoDe(diaDe(n) || new Date()))}"></label>
        <label><span>Classificação</span><select data-diario-ed="classificacao">${opcoes(n.classificacao || '')}</select></label>
        <div class="dj-edit-acoes">
          <button type="button" class="rk-link perigo" data-action="del-diario" data-did="${did}">Apagar registro</button>
          <button type="button" class="btn btn-secondary" data-action="cancelar-diario">Cancelar</button>
          <button type="button" class="btn btn-primary" data-action="salvar-diario" data-did="${did}">Salvar</button>
        </div></div></div></article>`;
  }
  const acoes = podeEditar(n, user)
    ? `<span class="dj-acoes"><button type="button" class="rk-link" data-action="editar-diario" data-did="${did}">Editar</button><button type="button" class="rk-link perigo" data-action="del-diario" data-did="${did}">Apagar</button></span>`
    : '';
  return `<article class="dj-item"><div class="dj-item-cab">${etiqueta(n.classificacao)}<span class="dj-quem">${escapeHtml(n.autor || n.created_by || 'Sem autor')}</span>${acoes}</div>
    <div class="dj-corpo">${paragrafos(n.texto)}</div></article>`;
}

export function diarioHtml(p, { apontamentos = [], user = null, hoje = new Date(), classificacao = '', busca = '', editandoId = null, rascunho = {} } = {}) {
  const caixa = caixaDeRegistro(p, { dataISO: isoDe(hoje), ...rascunho });
  if (!apontamentos.length) {
    return `${caixa}<p class="rk-vazio dj-vazio">Nenhum apontamento ainda. Registre o primeiro acima: o que aconteceu, o que foi decidido ou o que precisa de atenção.</p>`;
  }
  const conta = (c) => apontamentos.filter((n) => n.classificacao === c).length;
  const usadas = CLASSIFICACOES.filter((c) => conta(c));
  const chip = (c, rotulo, qtd) => `<button type="button" class="proj-chip" data-action="diario-classe" data-classe="${escapeHtml(c)}" aria-pressed="${c === classificacao}">${rotulo} <span class="proj-chip-n">${qtd}</span></button>`;
  const filtros = `<div class="rk-filtros"><div class="proj-chips" role="group" aria-label="Classificação">${chip('', 'Todas', apontamentos.length)}${usadas.map((c) => chip(c, c, conta(c))).join('')}</div></div>`;

  const lista = filtrarApontamentos(apontamentos, { classificacao, busca });
  const total = lista.length === apontamentos.length ? `${lista.length}` : `${lista.length} de ${apontamentos.length}`;
  const cab = `<div class="rk-cab"><h3>Apontamentos <span>${total}</span></h3><div class="rk-cab-dir">
    <label class="dj-busca"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" id="diarioBusca" aria-label="Buscar no diário" placeholder="Buscar no diário" value="${escapeHtml(busca)}"></label></div></div>`;
  const corpo = lista.length
    ? `<div class="dj-linha">${agruparPorDia(lista, hoje).map((d) => `<section class="dj-dia"><h4>${d.titulo}</h4>${d.itens.map((n) => cartao(n, { user, editandoId })).join('')}</section>`).join('')}</div>`
    : '<p class="rk-vazio">Nenhum apontamento neste filtro.</p>';
  const semClasse = apontamentos.filter((n) => !n.classificacao).length;
  const nota = semClasse
    ? `<p class="rk-nota">${semClasse === 1 ? '1 registro está' : `${semClasse} registros estão`} sem classificação. ${semClasse === 1 ? 'Ele aparece' : 'Eles aparecem'} em "Todas" e ${semClasse === 1 ? 'pode ser classificado' : 'podem ser classificados'} em Editar.</p>`
    : '';
  return `${caixa}${cab}${filtros}${corpo}${nota}`;
}
