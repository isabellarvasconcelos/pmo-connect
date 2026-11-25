// Aba Riscos da tela do projeto: grau e classificação, resumo, filtros e tabela priorizada pelo grau
// com a linha que abre para editar. Sem depender da tela nem da API, para poder ser testada sozinha
// (projeto-riscos.test.js). As ações (data-action) e a gravação de cada campo (data-field) ficam em pmo-app.js.
import { escapeHtml } from './projetos-lista.js';
import { reais } from './projeto-custos.js';

export const RISCO_NIVEL = { 1: 'Muito baixo', 2: 'Baixo', 3: 'Moderado', 4: 'Alto', 5: 'Muito alto' };
export const RISCO_PROB = { 1: 'Muito baixa', 2: 'Baixa', 3: 'Moderada', 4: 'Alta', 5: 'Muito alta' };
const TIPOS = [['Todos', 'Todos'], ['Risco', 'Riscos'], ['Issue', 'Issues'], ['Oportunidade', 'Oportunidades']];
const TIPO_CLASSE = { Risco: 'risco', Issue: 'issue', Oportunidade: 'oport' };
const MEDIDAS = ['Mitigar', 'Compartilhar', 'Transferir', 'Eliminar', 'Justificar'];
const SITUACOES = ['Aberto', 'Concluído', 'Cancelado'];

export const grauDe = (r) => (Number(r.nivel) || 1) * (Number(r.probabilidade) || 1);
export function classificarGrau(grau) {
  if (grau <= 4) return { cor: 'verde', rotulo: 'Não significativo' };
  if (grau <= 12) return { cor: 'amarelo', rotulo: 'Importante' };
  return { cor: 'vermelho', rotulo: 'Significativo' };
}
const aberto = (r) => (r.status || 'Aberto') === 'Aberto';

// Registro novo: a API exige descrição, então ele nasce com um texto que a pessoa troca em seguida.
export const novoRisco = (projetoId) => ({
  projeto_id: projetoId, descricao: 'Novo registro', tipo: 'Risco', consequencia: '', nivel: 1, probabilidade: 1,
  medida: 'Mitigar', plano: '', custo: 0, status: 'Aberto', obs: '',
});

export function resumoRiscos(riscos) {
  const abertos = riscos.filter(aberto);
  const conta = (tipo) => abertos.filter((r) => (r.tipo || 'Risco') === tipo).length;
  return {
    abertos: abertos.length, riscos: conta('Risco'), issues: conta('Issue'), oportunidades: conta('Oportunidade'),
    significativos: abertos.filter((r) => grauDe(r) >= 15).length,
    custo: abertos.reduce((s, r) => s + (Number(r.custo) || 0), 0),
  };
}

// O ID (R01, R02…) vem da ordem de criação e não muda com o filtro; a lista mostra abertos primeiro, pelo grau.
export function filtrarRiscos(riscos, { tipo = 'Todos', soAbertos = true } = {}) {
  return riscos
    .map((r, i) => ({ ...r, codigo: `R${String(i + 1).padStart(2, '0')}` }))
    .filter((r) => (tipo === 'Todos' || (r.tipo || 'Risco') === tipo) && (!soAbertos || aberto(r)))
    .sort((a, b) => Number(!aberto(a)) - Number(!aberto(b)) || grauDe(b) - grauDe(a));
}

const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE = {
  ok: I('<path d="M20 16.6A5 5 0 0 0 18 7h-1.3A8 8 0 1 0 4 15.3"/><path d="M9 15l2 2 4-4"/>'),
  mais: I('<path d="M12 5v14M5 12h14"/>'),
  seta: I('<path d="M9 6l6 6-6 6"/>'),
};

function grauHtml(r) {
  const g = grauDe(r), c = classificarGrau(g);
  return `<span class="rk-grau ${c.cor}"><b>${g}</b><span>${c.rotulo}</span></span>`;
}

function cartoesHtml(s) {
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  return `<div class="rk-cards">
    <div class="rk-card"><small>Abertos</small><b>${s.abertos}</b><span>${plural(s.riscos, 'risco', 'riscos')}, ${plural(s.issues, 'issue', 'issues')}, ${plural(s.oportunidades, 'oportunidade', 'oportunidades')}</span></div>
    <div class="rk-card${s.significativos ? ' alerta' : ''}"><small>Significativos abertos</small><b>${s.significativos}</b><span>Grau 15 ou mais: pedem resposta já</span></div>
    <div class="rk-card"><small>Custo das respostas</small><b>${reais(s.custo)}</b><span>Soma dos abertos</span></div>
  </div>`;
}

function filtrosHtml(riscos, tipo, soAbertos) {
  const conta = (t) => (t === 'Todos' ? riscos.length : riscos.filter((r) => (r.tipo || 'Risco') === t).length);
  const chips = TIPOS.map(([t, rot]) => `<button type="button" class="proj-chip" data-action="riscos-tipo" data-tipo="${t}" aria-pressed="${t === tipo}">${rot} <span class="proj-chip-n">${conta(t)}</span></button>`).join('');
  return `<div class="rk-filtros"><div class="proj-chips" role="group" aria-label="Tipo">${chips}</div>
    <label class="rk-so"><input type="checkbox" data-riscos-abertos ${soAbertos ? 'checked' : ''}> Só abertos</label></div>`;
}

const campo = (p, r, f) => `data-cid="${escapeHtml(p.id)}" data-rid="${escapeHtml(r.id)}" data-field="${f}"`;
const opcoes = (lista, atual) => lista.map(([v, rot]) => `<option value="${v}" ${String(v) === String(atual) ? 'selected' : ''}>${rot}</option>`).join('');

function detalheHtml(p, r) {
  const escala = (rotulos) => Object.entries(rotulos).map(([v, t]) => [v, `${v}: ${t}`]);
  const f = (rotulo, html, cls = '') => `<div class="field ${cls}"><label>${rotulo}${html}</label></div>`;
  return `<tr class="rk-det"><td></td><td colspan="6"><div class="rk-form">
    ${f('Descrição', `<input type="text" value="${escapeHtml(r.descricao || '')}" placeholder="O que pode acontecer ou aconteceu" ${campo(p, r, 'descricao')}>`, 'larga')}
    ${f('Tipo', `<select ${campo(p, r, 'tipo')}>${opcoes([['Risco', 'Risco'], ['Issue', 'Issue'], ['Oportunidade', 'Oportunidade']], r.tipo || 'Risco')}</select>`)}
    ${f('Consequência se ocorrer', `<input type="text" value="${escapeHtml(r.consequencia || '')}" ${campo(p, r, 'consequencia')}>`, 'larga')}
    ${f('Situação', `<select ${campo(p, r, 'status')}>${opcoes(SITUACOES.map((s) => [s, s]), r.status || 'Aberto')}</select>`)}
    ${f('Impacto', `<select ${campo(p, r, 'nivel')}>${opcoes(escala(RISCO_NIVEL), r.nivel || 1)}</select>`)}
    ${f('Probabilidade', `<select ${campo(p, r, 'probabilidade')}>${opcoes(escala(RISCO_PROB), r.probabilidade || 1)}</select>`)}
    ${f('Resposta', `<select ${campo(p, r, 'medida')}>${opcoes(MEDIDAS.map((m) => [m, m]), r.medida || 'Mitigar')}</select>`)}
    ${f('Custo da resposta', `<span class="rk-din"><span>R$</span><input type="text" inputmode="decimal" value="${reais(r.custo, { simbolo: false })}" ${campo(p, r, 'custo')}></span>`)}
    ${f('Plano de ação', `<textarea rows="2" ${campo(p, r, 'plano')}>${escapeHtml(r.plano || '')}</textarea>`, 'inteira')}
    ${f('Observações', `<input type="text" value="${escapeHtml(r.obs || '')}" ${campo(p, r, 'obs')}>`, 'inteira')}
    <div class="rk-form-acoes"><button type="button" class="rk-link perigo" data-action="del-risco" data-id="${escapeHtml(p.id)}" data-rid="${escapeHtml(r.id)}">Apagar registro</button>
      <button type="button" class="btn btn-ghost btn-sm" data-action="abrir-risco" data-rid="${escapeHtml(r.id)}">Fechar</button></div>
  </div></td></tr>`;
}

function linhaHtml(p, r, abertoId) {
  const aberta = r.id === abertoId;
  const fechado = !aberto(r);
  return `<tr class="rk-linha${aberta ? ' aberta' : ''}${fechado ? ' fechado' : ''}"><td class="rk-id">${r.codigo}</td>
    <td><button type="button" class="rk-nome" data-action="abrir-risco" data-rid="${escapeHtml(r.id)}" aria-expanded="${aberta}">${ICONE.seta}<span><b>${escapeHtml(r.descricao || 'Sem descrição')}</b>${r.consequencia ? `<small>Se ocorrer: ${escapeHtml(r.consequencia)}</small>` : ''}</span></button></td>
    <td><span class="rk-tipo ${TIPO_CLASSE[r.tipo] || 'risco'}">${escapeHtml(r.tipo || 'Risco')}</span></td>
    <td>${grauHtml(r)}<small class="rk-sub">Impacto ${(RISCO_NIVEL[r.nivel] || RISCO_NIVEL[1]).toLowerCase()}, probabilidade ${(RISCO_PROB[r.probabilidade] || RISCO_PROB[1]).toLowerCase()}</small></td>
    <td><b>${escapeHtml(r.medida || 'Mitigar')}</b>${r.plano ? `<small class="rk-sub rk-plano">${escapeHtml(r.plano)}</small>` : ''}</td>
    <td class="num">${Number(r.custo) ? reais(r.custo) : '—'}</td>
    <td><span class="rk-st ${fechado ? '' : 'aberto'}">${escapeHtml(r.status || 'Aberto')}</span></td></tr>${aberta ? detalheHtml(p, r) : ''}`;
}

export function riscosHtml(p, { riscos = [], abertoId = null, tipo = 'Todos', soAbertos = true } = {}) {
  const cab = `<div class="rk-cab"><h3>Registro de riscos <span>(${riscos.length})</span></h3><div class="rk-cab-dir">
    <span class="rk-salvo">${ICONE.ok}Alterações salvas automaticamente</span>
    <button type="button" class="btn btn-ghost btn-sm" data-action="add-risco" data-id="${escapeHtml(p.id)}">${ICONE.mais}Registro</button></div></div>`;
  if (!riscos.length) {
    return `${cartoesHtml(resumoRiscos(riscos))}${cab}<p class="rk-vazio">Nenhum risco, issue ou oportunidade registrado. Use "+ Registro" para cadastrar o primeiro.</p>`;
  }
  const lista = filtrarRiscos(riscos, { tipo, soAbertos });
  const ocultos = soAbertos ? filtrarRiscos(riscos, { tipo, soAbertos: false }).length - lista.length : 0;
  const tabela = lista.length
    ? `<table class="rk-tab"><thead><tr><th>ID</th><th>Descrição</th><th>Tipo</th><th>Grau</th><th>Resposta</th><th class="num">Custo</th><th>Situação</th></tr></thead>
        <tbody>${lista.map((r) => linhaHtml(p, r, abertoId)).join('')}</tbody></table>`
    : `<p class="rk-vazio">Nada aberto neste filtro.</p>`;
  const aviso = ocultos ? `<p class="rk-ocultos">${ocultos === 1 ? '1 concluído ou cancelado escondido' : `${ocultos} concluídos ou cancelados escondidos`}. Desmarque "Só abertos" para ver.</p>` : '';
  return `${cartoesHtml(resumoRiscos(riscos))}${cab}${filtrosHtml(riscos, tipo, soAbertos)}${tabela}${aviso}
    <p class="rk-nota">Abertos primeiro, do maior grau para o menor. Grau = impacto × probabilidade: até 4 não significativo, de 5 a 12 importante, a partir de 15 significativo.</p>`;
}
