// Lógica da Lista de projetos (filtros, ordenação, Kanban e Gantt), sem depender da tela nem da API,
// para poder ser testada sozinha (projetos-lista.test.js).

export const FASES = ['Iniciação', 'Planejamento', 'Execução', 'Encerramento'];
export const STATUS = ['Backlog', 'Em andamento', 'Concluído', 'Cancelado'];
const ORDEM_FAROL = { vermelho: 0, amarelo: 1, verde: 2, cinza: 3 };
const SEM_FASE = 'Sem fase';

export const statusDe = (p) => p.status || 'Backlog';
export const farolDe = (p) => p.farol || 'cinza';

export function escapeHtml(s) {
  if (s == null) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const normalizar = (v) => (v == null ? '' : String(v)).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Datas do cadastro vêm em dd/mm/aaaa; as do campo de calendário, em aaaa-mm-dd.
export function lerData(s) {
  if (!s) return null;
  const txt = String(s).trim();
  let m = txt.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = txt.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
}

// Abas da tela Projetos: "Encerrados" junta concluídos e cancelados; "" é Todos.
export const ABAS_STATUS = [['Em andamento', 'Em andamento'], ['Backlog', 'Backlog'], ['Encerrados', 'Encerrados'], ['', 'Todos']];
const ENCERRADOS = ['Concluído', 'Cancelado'];
const noStatus = (p, status) => (status === 'Encerrados' ? ENCERRADOS.includes(statusDe(p)) : statusDe(p) === status);

export function filtrarProjetos(portfolio, f = {}, { ignorarFarol = false } = {}) {
  const termo = normalizar(f.busca);
  const limite = (campo, data, depois) => {
    if (!f[campo]) return true;
    const d = lerData(f[campo]);
    return Boolean(data && d && (depois ? data >= d : data <= d));
  };
  return portfolio.filter((p) => {
    if (termo && !normalizar(`${p.nome} ${p.codigo} ${p.responsavel}`).includes(termo)) return false;
    if (!ignorarFarol && f.farol && farolDe(p) !== f.farol) return false;
    if (f.status && !noStatus(p, f.status)) return false;
    if (f.empresa && (p.emp || p.empresa) !== f.empresa) return false;
    if (f.responsavel && p.responsavel !== f.responsavel) return false;
    if (f.fase && p.faseAtual !== f.fase) return false;
    const ini = lerData(p.dataInicio), fim = lerData(p.dataFim);
    return limite('inicioDe', ini, true) && limite('inicioAte', ini, false) && limite('fimDe', fim, true) && limite('fimAte', fim, false);
  });
}

// Filtros em uso, na ordem da barra, para a linha "Filtrando por": cada um com o que mostrar e os campos
// que o ✕ limpa. Busca e farol ficam de fora porque já aparecem nos próprios controles.
// O status fica de fora: as abas já mostram qual está escolhido.
const FILTROS_SIMPLES = [['empresa', 'Empresa'], ['responsavel', 'Responsável'], ['fase', 'Fase']];
const FILTROS_DE_DATA = [['inicio', 'Início'], ['fim', 'Término']];
export const FILTROS_DO_PAINEL = ['responsavel', 'fase', 'inicio', 'fim'];

const dataCurta = (iso) => { const d = lerData(iso); return d ? d.toLocaleDateString('pt-BR') : iso; };

function intervalo(de, ate) {
  if (de && ate) return `${dataCurta(de)} a ${dataCurta(ate)}`;
  return de ? `a partir de ${dataCurta(de)}` : `até ${dataCurta(ate)}`;
}

export function filtrosAtivos(f = {}) {
  const ativos = FILTROS_SIMPLES.filter(([id]) => f[id]).map(([id, rotulo]) => ({ id, rotulo, valor: f[id], chaves: [id] }));
  for (const [id, rotulo] of FILTROS_DE_DATA) {
    const de = f[`${id}De`], ate = f[`${id}Ate`];
    if (de || ate) ativos.push({ id, rotulo, valor: intervalo(de, ate), chaves: [`${id}De`, `${id}Ate`] });
  }
  return ativos;
}

const CHAVES_ORDEM = {
  nome: (p) => normalizar(p.nome),
  empresa: (p) => normalizar(p.emp || p.empresa),
  responsavel: (p) => normalizar(p.responsavel),
  fase: (p) => FASES.indexOf(p.faseAtual),
  fim: (p) => (lerData(p.dataFim) || new Date(8.64e15)).getTime(), // sem fim: por último
  status: (p) => normalizar(statusDe(p)),
  farol: (p) => ORDEM_FAROL[farolDe(p)],
};
export function ordenarProjetos(lista, { k = 'nome', asc = true } = {}) {
  const chave = CHAVES_ORDEM[k] || CHAVES_ORDEM.nome;
  const sentido = asc ? 1 : -1;
  return lista.slice().sort((a, b) => { const x = chave(a), y = chave(b); return (x > y ? 1 : x < y ? -1 : 0) * sentido; });
}

// Colunas do Kanban. Por fase, as quatro fases aparecem mesmo vazias (para receber cartões).
export function agruparKanban(lista, agrupar) {
  const porFarol = (itens) => itens.slice().sort((a, b) => ORDEM_FAROL[farolDe(a)] - ORDEM_FAROL[farolDe(b)]);
  if (agrupar === 'status') {
    return STATUS
      .map((s) => ({ titulo: s, fase: null, itens: porFarol(lista.filter((p) => statusDe(p) === s)) }))
      .filter((c) => c.itens.length || c.titulo !== 'Cancelado');
  }
  const colunas = FASES.map((fase, i) => ({ titulo: fase, fase, cor: `f${i}`, itens: porFarol(lista.filter((p) => p.faseAtual === fase)) }));
  const semFase = lista.filter((p) => !FASES.includes(p.faseAtual));
  if (semFase.length) colunas.push({ titulo: SEM_FASE, fase: null, itens: porFarol(semFase) });
  return colunas;
}

// Fase anterior (-1) ou seguinte (+1). Sem fase, avançar leva à primeira.
export function faseVizinha(faseAtual, direcao) {
  const i = FASES.indexOf(faseAtual);
  if (i === -1) return direcao > 0 ? FASES[0] : null;
  return FASES[i + direcao] || null;
}
export const podeMoverPara = (p, fase) => FASES.includes(fase) && p.faseAtual !== fase;

// Escala do Gantt: do 1º dia do mês do primeiro início até um mês depois do mês do último fim.
// Posições em % da largura. Retorna null quando nenhum projeto tem início e fim válidos.
export function escalaGantt(lista, hoje = new Date()) {
  const comDatas = lista
    .map((p) => ({ p, ini: lerData(p.dataInicio), fim: lerData(p.dataFim) }))
    .filter((x) => x.ini && x.fim && x.fim >= x.ini)
    .sort((a, b) => a.ini - b.ini);
  if (!comDatas.length) return null;
  const primeiro = new Date(Math.min(...comDatas.map((x) => x.ini)));
  const ultimo = new Date(Math.max(...comDatas.map((x) => x.fim)));
  const inicio = new Date(primeiro.getFullYear(), primeiro.getMonth(), 1);
  const fim = new Date(ultimo.getFullYear(), ultimo.getMonth() + 2, 1);
  const pos = (d) => ((d - inicio) / (fim - inicio)) * 100;
  const meses = [];
  for (let d = new Date(inicio); d < fim; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) meses.push(d);
  const dia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  return {
    meses,
    linhas: comDatas.map(({ p, ini, fim: f }) => {
      const esquerda = pos(ini);
      const fimInclusivo = new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1);
      return { p, esquerda, largura: Math.max(pos(fimInclusivo) - esquerda, 1) };
    }),
    semDatas: lista.length - comDatas.length,
    hoje: dia >= inicio && dia < fim ? pos(dia) : null,
  };
}

/* ---------- Kanban em HTML ---------- */
const svg = (corpo) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${corpo}</svg>`;
const ICONES_STATUS = {
  'Em andamento': svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  Backlog: svg('<circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/>'),
  'Concluído': svg('<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.3 2.3L16 9.5"/>'),
  Cancelado: svg('<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>'),
};
const SETA = { '-1': svg('<path d="M15 18l-6-6 6-6"/>'), 1: svg('<path d="M9 18l6-6-6-6"/>') };

export const statusHtml = (p) => `<span class="proj-status">${ICONES_STATUS[statusDe(p)] || ICONES_STATUS.Backlog}${escapeHtml(statusDe(p))}</span>`;
export const farolHtml = (p, rotulos) => `<span class="farol-pill ${farolDe(p)}"><span class="dot ${farolDe(p)}"></span>${escapeHtml(rotulos[farolDe(p)])}</span>`;
export function pessoaHtml(nome, curto) {
  if (!nome) return '<span class="muted">Sem responsável</span>';
  const iniciais = nome.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return `<span class="proj-pessoa"><span class="proj-av" aria-hidden="true">${escapeHtml(iniciais)}</span>${escapeHtml(curto ? nome.split(/\s+/)[0] : nome)}</span>`;
}

function cartaoHtml(p, { agrupar, rotulos, podeMover }) {
  const porFase = agrupar === 'fase';
  const movel = porFase && podeMover;
  const mover = movel ? [-1, 1].map((dir) => {
    const destino = faseVizinha(p.faseAtual, dir);
    return destino ? `<button type="button" class="proj-mover" data-action="projeto-mover-fase" data-id="${escapeHtml(p.id)}" data-fase="${escapeHtml(destino)}" aria-label="Mover ${escapeHtml(p.nome)} para ${escapeHtml(destino)}" title="Mover para ${escapeHtml(destino)}">${SETA[dir]}</button>` : '';
  }).join('') : '';
  return `<div class="proj-card ${farolDe(p)}" data-id="${escapeHtml(p.id)}"${movel ? ' draggable="true"' : ''}>
      <div class="proj-card-l1"><span>${escapeHtml(p.codigo || 'Sem código')}</span>${farolHtml(p, rotulos)}</div>
      <button type="button" class="proj-card-nome" data-action="goto-project" data-id="${escapeHtml(p.id)}">${escapeHtml(p.nome)}</button>
      <div class="proj-card-l3">${pessoaHtml(p.responsavel, true)}<span>${escapeHtml(p.emp || p.empresa || '')}${p.dataFim ? `, até ${escapeHtml(p.dataFim)}` : ''}</span></div>
      ${(statusDe(p) !== 'Em andamento' && porFase) || mover ? `<div class="proj-card-l4">${statusDe(p) !== 'Em andamento' && porFase ? statusHtml(p) : '<span></span>'}${mover ? `<span class="proj-movers">${mover}</span>` : ''}</div>` : ''}
    </div>`;
}

// podeMover: só quem pode gravar o projeto (o admin) arrasta os cartões ou usa as setas.
export function kanbanHtml(colunas, { agrupar, rotulos, podeMover = false }) {
  return `<div class="proj-kanban" style="--colunas:${colunas.length}">${colunas.map((c) => `<section class="proj-coluna"${agrupar === 'fase' && c.fase ? ` data-fase="${escapeHtml(c.fase)}"` : ''} aria-label="${escapeHtml(c.titulo)}, ${c.itens.length}">
      <h2 class="proj-coluna-t"><i class="${c.cor || ''}" aria-hidden="true"></i>${escapeHtml(c.titulo)}<span class="proj-coluna-n">${c.itens.length}</span></h2>
      ${c.itens.length ? c.itens.map((p) => cartaoHtml(p, { agrupar, rotulos, podeMover })).join('') : '<div class="proj-coluna-vazia">Nenhum projeto aqui</div>'}
    </section>`).join('')}</div>`;
}

// ---------- abas de status
export function contarPorAba(portfolio, f = {}) {
  const semStatus = filtrarProjetos(portfolio, { ...f, status: '' });
  return Object.fromEntries(ABAS_STATUS.map(([status]) => [status, status ? semStatus.filter((p) => noStatus(p, status)).length : semStatus.length]));
}

export function abasStatusHtml(contagens, atual = '') {
  return `<div class="tabs proj-abas" role="tablist" aria-label="Status dos projetos">${ABAS_STATUS.map(([status, rotulo]) => {
    const on = status === (atual || '');
    return `<button type="button" role="tab" class="tab${on ? ' active' : ''}" aria-selected="${on}" data-action="projetos-aba" data-status="${status}">${rotulo} <span class="proj-aba-n">${contagens[status] ?? 0}</span></button>`;
  }).join('')}</div>`;
}

// ---------- projetos abertos recentemente (guardados no navegador de quem usa)
export const RECENTES_MAX = 5;
export const lembrarRecente = (ids, id) => [id, ...ids.filter((x) => x !== id)].slice(0, RECENTES_MAX);

// Os recentes que a pessoa ainda vê; se faltarem, completa com os em andamento.
export function recentesDe(ids, projetos, quantos = 4) {
  const lista = ids.map((id) => projetos.find((p) => p.id === id)).filter(Boolean);
  for (const p of projetos) {
    if (lista.length >= quantos) break;
    if (statusDe(p) === 'Em andamento' && !lista.includes(p)) lista.push(p);
  }
  return lista.slice(0, quantos);
}

export function rotuloRecentes(ids, lista) {
  const abertos = lista.filter((p) => ids.includes(p.id)).length;
  if (!abertos) return 'Em andamento';
  return abertos === lista.length ? 'Abertos recentemente' : 'Recentes e em andamento';
}

// ---------- troca rápida de projeto, no cabeçalho do projeto
export function buscarProjetos(projetos, termo, atualId) {
  const t = normalizar(termo);
  return projetos.filter((p) => p.id !== atualId && (!t || normalizar(`${p.nome} ${p.codigo}`).includes(t)));
}

const SETA_BAIXO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const LUPA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';

export function trocaProjetoHtml(p, { projetos = [], recentes = [], aberta = false, busca = '', titulo = 'Projetos' } = {}) {
  const botao = `<button type="button" class="troca-bt" data-action="troca-projeto" aria-expanded="${aberta}" aria-haspopup="true" aria-label="${escapeHtml(p.nome)}: trocar de projeto"><h1 class="view-title">${escapeHtml(p.nome)}</h1>${SETA_BAIXO}</button>`;
  if (!aberta) return `<div class="troca">${botao}</div>`;
  const termo = String(busca || '').trim();
  const lista = termo ? buscarProjetos(projetos, termo, p.id).slice(0, 8) : recentes.filter((x) => x.id !== p.id);
  const item = (x) => `<li><button type="button" class="troca-item" data-action="goto-project" data-id="${escapeHtml(x.id)}"><span class="dot ${escapeHtml(farolDe(x))}"></span><span><b>${escapeHtml(x.nome)}</b><small>${escapeHtml(x.codigo || 'Sem código')}${x.faseAtual ? `, ${escapeHtml(x.faseAtual.toLowerCase())}` : ''}</small></span></button></li>`;
  const corpo = lista.length
    ? `<ul class="troca-lista">${lista.map(item).join('')}</ul>`
    : `<p class="troca-vazio">${termo ? 'Nenhum projeto com esse nome ou código.' : 'Nenhum outro projeto para mostrar.'}</p>`;
  return `<div class="troca">${botao}<div class="troca-menu" role="dialog" aria-label="Trocar de projeto">
    <label class="proj-busca">${LUPA}<input type="search" id="trocaBusca" value="${escapeHtml(termo)}" placeholder="Buscar por nome ou código" aria-label="Buscar projeto por nome ou código" autocomplete="off"></label>
    <h2>${termo ? 'Encontrados' : escapeHtml(titulo)}</h2>${corpo}
    <button type="button" class="troca-todos" data-action="goto" data-view="projetos-lista">Ver todos os projetos</button></div></div>`;
}
