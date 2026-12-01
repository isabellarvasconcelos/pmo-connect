// Tela Usuários e acessos: junta as contas (users) e os pedidos de acesso (solicitacoesAcesso) numa lista de
// pessoas, cada uma com a sua situação, e monta a tela: pedidos no topo, filtros, busca e a pessoa aberta na linha.
// Sem depender da tela nem da API, para poder ser testada sozinha (usuarios.test.js).
// As ações (data-action="us-…") e os campos (data-campo, data-novo) são tratados em pmo-app.js.
import { escapeHtml } from './projetos-lista.js';

export const ABAS_DO_PROJETO = [
  ['informacao', 'Informação'], ['cronograma', 'Cronograma'], ['custos', 'Custos'], ['riscos', 'Riscos'],
  ['diario', 'Diário de bordo'], ['statusreport', 'Status report'], ['aumentocusto', 'Aumento de custo'],
];
export const ABAS_PADRAO = ['informacao', 'cronograma', 'riscos', 'diario', 'statusreport', 'aumentocusto'];
export const FILTROS = [
  ['todos', 'Todos'], ['admin', 'Administradores'], ['user', 'Usuários'], ['convidado', 'Convidados'], ['visitante', 'Visitantes'], ['sem-acesso', 'Bloqueados e recusados'],
];
const ORDEM = ['admin', 'user', 'convidado', 'visitante', 'bloqueado', 'recusado'];
const ROTULO = { admin: 'Administrador', user: 'Usuário', convidado: 'Convidado', visitante: 'Visitante', bloqueado: 'Bloqueado', recusado: 'Pedido recusado' };
const TAG = { admin: 'admin', user: '', convidado: 'convidado', visitante: 'visitante', bloqueado: 'sem-acesso', recusado: 'sem-acesso' };
const SEM_ACESSO = ['bloqueado', 'recusado'];

const normEmail = (e) => String(e || '').trim().toLowerCase();
const semAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const por = (data, quem) => `${data ? ` em ${data}` : ''}${quem ? ` por ${quem}` : ''}`;

function situacaoDe(user, sol) {
  if (sol?.bloqueado && user?.role !== 'admin') return 'bloqueado';
  if (user?.role === 'admin' || user?.role === 'user') return user.entrou === false ? 'convidado' : user.role;
  if (sol?.recusado) return 'recusado';
  if (!user && sol?.aprovado) return 'convidado';
  return 'visitante';
}

function detalheDe(p, user, sol) {
  if (p.eu) return 'Você';
  if (p.situacao === 'admin') return 'Vê todos os projetos';
  if (p.situacao === 'user') return user.verProjetosEquipe === false ? 'Vê só os próprios projetos' : 'Vê os projetos da equipe';
  if (p.situacao === 'convidado') return 'Ainda não entrou';
  if (p.situacao === 'bloqueado') return `Bloqueado${por(sol.dataBloqueio, sol.bloqueadoPor)}`;
  if (p.situacao === 'recusado') return `Recusado${por(sol.dataRecusa, sol.recusadoPor)}`;
  return p.pediuEm ? `Pediu acesso em ${p.pediuEm}` : 'Não pediu acesso';
}

export function montarPessoas({ users = [], solicitacoes = [], equipes = [], membros = {}, eu }) {
  const sols = new Map(solicitacoes.map((s) => [normEmail(s.email), s]));
  const emails = [...new Set([...users.map((u) => normEmail(u.email)), ...sols.keys()])].filter(Boolean);
  const pessoas = emails.map((email) => {
    const user = users.find((u) => normEmail(u.email) === email) || null;
    const sol = sols.get(email) || null;
    const pendente = sol && !sol.aprovado && !sol.bloqueado && !sol.recusado;
    const p = {
      email, user, sol, eu: email === normEmail(eu?.email),
      nome: (user?.full_name || sol?.nome || email.split('@')[0]).trim(),
      papel: user?.role || 'visitante',
      situacao: situacaoDe(user, sol),
      pediuEm: pendente ? sol.data || 'data não informada' : '',
      equipes: equipes.filter((e) => (membros[e.id] || []).map(normEmail).includes(email)),
      verProjetosEquipe: user?.verProjetosEquipe !== false,
      abas: Array.isArray(user?.abasVisiveis) && user.abasVisiveis.length ? user.abasVisiveis : ABAS_PADRAO,
    };
    p.rotulo = ROTULO[p.situacao];
    p.detalhe = detalheDe(p, user, sol);
    return p;
  });
  return pessoas.sort((a, b) => ORDEM.indexOf(a.situacao) - ORDEM.indexOf(b.situacao) || Number(b.eu) - Number(a.eu) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

export const pedidosDeAcesso = (pessoas) => pessoas.filter((p) => p.situacao === 'visitante' && p.pediuEm);

const noFiltro = (p, filtro) => filtro === 'todos' || (filtro === 'sem-acesso' ? SEM_ACESSO.includes(p.situacao) : p.situacao === filtro);
export const contarPorFiltro = (pessoas) => Object.fromEntries(FILTROS.map(([id]) => [id, pessoas.filter((p) => noFiltro(p, id)).length]));

export function filtrarPessoas(pessoas, { filtro = 'todos', busca = '' } = {}) {
  const termo = semAcento(busca).trim();
  return pessoas.filter((p) => noFiltro(p, filtro) && (!termo || semAcento([p.nome, p.email, ...p.equipes.map((e) => e.nome)].join(' ')).includes(termo)));
}

// O sistema nunca fica sem administrador: ninguém muda o próprio papel, e o último admin não é rebaixado (a API confere).
export function podeMudarPapel(p, pessoas) {
  if (p.eu) return false;
  return !(p.papel === 'admin' && pessoas.filter((x) => x.papel === 'admin').length <= 1);
}

/* ===================== HTML ===================== */
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE = {
  check: svg('<path d="M5 12l5 5 9-10"/>'), mais: svg('<path d="M12 5v14M5 12h14"/>'), busca: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
  cadeado: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
};
const iniciais = (nome) => nome.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('') || '?';
const tag = (p) => `<span class="papel-tag ${TAG[p.situacao]}">${p.rotulo}</span>`;
const pessoaHtml = (p, extra = '') => `<div class="us-pessoa"><div class="avatar us-av" aria-hidden="true">${escapeHtml(iniciais(p.nome))}</div>
  <div><b>${escapeHtml(p.nome)}</b><span>${escapeHtml(p.email)}</span>${extra}</div></div>`;
const opcao = (v, t, atual) => `<option value="${escapeHtml(v)}"${v === atual ? ' selected' : ''}>${escapeHtml(t)}</option>`;
const PAPEIS = [['user', 'Usuário'], ['admin', 'Administrador']];
const papelSelect = (atual, attrs = '', travado = false) => `<select data-campo="papel" ${attrs}${travado ? ' disabled' : ''}>${PAPEIS.map(([v, t]) => opcao(v, t, atual)).join('')}</select>`;

function equipeSelect(equipes, atuais, attrs = '') {
  const atual = atuais.length > 1 ? 'varias' : atuais[0]?.id || '';
  const varias = atuais.length > 1 ? opcao('varias', `Várias equipes (${atuais.map((e) => e.nome).join(', ')})`, atual) : '';
  return `<select data-campo="equipe" ${attrs}>${opcao('', 'Sem equipe', atual)}${varias}${equipes.map((e) => opcao(e.id, e.nome, atual)).join('')}</select>`;
}

function pedidosHtml(pedidos, equipes) {
  if (!pedidos.length) return '';
  const cartoes = pedidos.map((p) => `<div class="us-pedido" data-pedido="${escapeHtml(p.email)}">${pessoaHtml(p, `<span>Pediu acesso em ${escapeHtml(p.pediuEm)}</span>`)}
    <label class="us-mini"><span>Papel</span>${papelSelect('user', `aria-label="Papel de ${escapeHtml(p.nome)}"`)}</label>
    <label class="us-mini"><span>Equipe</span>${equipeSelect(equipes, [], `aria-label="Equipe de ${escapeHtml(p.nome)}"`)}</label>
    <div class="us-acoes"><button type="button" class="btn btn-primary btn-sm" data-action="us-dar-acesso" data-email="${escapeHtml(p.email)}">${ICONE.check}Dar acesso</button>
      <button type="button" class="btn btn-ghost btn-sm" data-action="us-recusar" data-email="${escapeHtml(p.email)}">Recusar</button></div></div>`).join('');
  return `<section class="panel us-destaque" aria-labelledby="usPedidosTit"><h2 class="section-title" id="usPedidosTit">Pedidos de acesso <span class="ct-chip">${pedidos.length}</span></h2>${cartoes}</section>`;
}

function configHtml(p, pessoas, equipes) {
  const daAcesso = ['visitante', 'recusado'].includes(p.situacao);
  const ehAdmin = p.papel === 'admin' && !daAcesso;
  const papel = daAcesso ? 'user' : p.papel;
  const abas = ABAS_DO_PROJETO.map(([k, t]) => {
    const on = p.abas.includes(k);
    return `<label class="us-aba${on ? ' on' : ''}"><input type="checkbox" data-campo="aba" value="${k}"${on ? ' checked' : ''}>${t}</label>`;
  }).join('');
  const deUsuario = ehAdmin ? '' : `
    <label class="us-mini"><span>Equipe</span>${equipeSelect(equipes, p.equipes)}</label>
    <label class="us-mini"><span>Projetos que vê</span><select data-campo="verProjetosEquipe">${opcao('sim', 'Os da equipe e os próprios', p.verProjetosEquipe ? 'sim' : 'nao')}${opcao('nao', 'Só os próprios', p.verProjetosEquipe ? 'sim' : 'nao')}</select></label>`;
  return `<div class="us-config" data-config="${escapeHtml(p.email)}">
    <div class="us-campos"><label class="us-mini"><span>Papel</span>${papelSelect(papel, '', !daAcesso && !podeMudarPapel(p, pessoas))}</label>${deUsuario}</div>
    ${ehAdmin ? '' : `<fieldset class="us-mini us-abas-campo"><legend>Abas do projeto</legend><div class="us-abas">${abas}</div></fieldset>`}
    <div class="us-rodape">${!daAcesso && !ehAdmin ? `<button type="button" class="btn btn-ghost btn-sm us-perigo" data-action="us-bloquear" data-email="${escapeHtml(p.email)}">${ICONE.cadeado}Bloquear acesso</button>` : '<span></span>'}
      <div class="us-acoes"><button type="button" class="btn btn-ghost btn-sm" data-action="us-abrir" data-email="${escapeHtml(p.email)}">Cancelar</button>
        <button type="button" class="btn btn-primary btn-sm" data-action="us-salvar" data-email="${escapeHtml(p.email)}">${daAcesso ? `${ICONE.check}Dar acesso` : 'Salvar'}</button></div></div></div>`;
}

function acaoHtml(p, aberta) {
  if (p.eu) return '';
  if (p.situacao === 'bloqueado') return `<button type="button" class="btn btn-ghost btn-sm" data-action="us-reativar" data-email="${escapeHtml(p.email)}">Reativar</button>`;
  const dar = ['visitante', 'recusado'].includes(p.situacao);
  const rotulo = aberta ? 'Fechar' : dar ? 'Dar acesso' : 'Configurar';
  return `<button type="button" class="${dar && !aberta ? 'btn btn-ghost btn-sm' : 'ct-link'}" data-action="us-abrir" data-email="${escapeHtml(p.email)}" aria-expanded="${aberta}">${rotulo}</button>`;
}

function adicionarHtml(equipes) {
  return `<section class="panel us-add" aria-labelledby="usAddTit"><h2 class="section-title" id="usAddTit">Adicionar pessoa</h2><div class="us-add-campos">
    <label class="us-mini"><span>Nome</span><input type="text" data-novo="nome" autocomplete="off" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other"></label>
    <label class="us-mini"><span>E-mail Google</span><input type="email" data-novo="email" placeholder="nome@empresa.com" autocomplete="off" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other"></label>
    <label class="us-mini"><span>Papel</span><select data-novo="papel">${PAPEIS.map(([v, t]) => opcao(v, t, 'user')).join('')}</select></label>
    <label class="us-mini"><span>Equipe</span><select data-novo="equipe">${opcao('', 'Sem equipe', '')}${equipes.map((e) => opcao(e.id, e.nome, '')).join('')}</select></label>
    <div class="us-acoes"><button type="button" class="btn btn-ghost btn-sm" data-action="us-adicionar">Cancelar</button>
      <button type="button" class="btn btn-primary btn-sm" data-action="us-adicionar-salvar">${ICONE.check}Dar acesso</button></div></div></section>`;
}

export function usuariosHtml({ pessoas, equipes = [], filtro = 'todos', busca = '', aberta = null, adicionando = false }) {
  const pedidos = pedidosDeAcesso(pessoas);
  const contagem = contarPorFiltro(pessoas);
  const lista = filtrarPessoas(pessoas, { filtro, busca });
  const filtros = FILTROS.map(([id, t]) => `<button type="button" class="us-filtro${id === filtro ? ' on' : ''}" data-action="us-filtro" data-filtro="${id}" aria-pressed="${id === filtro}">${t} <span class="ct-chip">${contagem[id]}</span></button>`).join('');
  const linhas = lista.map((p) => {
    const aberto = p.email === aberta;
    const equipe = p.equipes.length ? escapeHtml(p.equipes.map((e) => e.nome).join(', ')) : '<span class="muted">Sem equipe</span>';
    return `<tr class="us-linha${aberto ? ' us-aberta' : ''}${SEM_ACESSO.includes(p.situacao) ? ' us-apagada' : ''}" data-email="${escapeHtml(p.email)}">
      <td>${pessoaHtml(p)}</td><td>${tag(p)}</td><td>${equipe}</td>
      <td class="muted t-small">${escapeHtml(p.detalhe)}</td><td class="num">${acaoHtml(p, aberto)}</td></tr>${
      aberto ? `<tr class="us-det"><td colspan="5">${configHtml(p, pessoas, equipes)}</td></tr>` : ''}`;
  }).join('');
  const qtd = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  return `<div class="dash-topo"><div><h1 class="view-title">Usuários e acessos</h1><div class="view-sub flush">${qtd(pessoas.length, 'pessoa', 'pessoas')}${pedidos.length ? `, ${qtd(pedidos.length, 'pedido de acesso', 'pedidos de acesso')}` : ''}.</div></div>
      ${adicionando ? '' : `<button type="button" class="btn btn-primary" data-action="us-adicionar">${ICONE.mais}Adicionar pessoa</button>`}</div>
    ${adicionando ? adicionarHtml(equipes) : ''}${pedidosHtml(pedidos, equipes)}
    <div class="panel"><div class="us-barra"><label class="us-busca">${ICONE.busca}<span class="sr-only">Buscar pessoa</span>
      <input type="search" id="usBusca" value="${escapeHtml(busca)}" placeholder="Buscar por nome, e-mail ou equipe" autocomplete="off" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other"></label>
      <div class="us-filtros" role="group" aria-label="Filtrar por situação">${filtros}</div></div>
      ${lista.length ? `<table class="list us-tabela"><thead><tr><th>Pessoa</th><th>Papel</th><th>Equipe</th><th>Situação</th><th><span class="sr-only">Ação</span></th></tr></thead><tbody>${linhas}</tbody></table>`
        : '<div class="empty">Ninguém encontrado com essa busca ou filtro.</div>'}</div>`;
}
