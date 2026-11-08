import { legacy } from '@/api/legacyClient';

/* ===================== AUMENTO DE CUSTO — aba de projeto ===================== */
// Fluxo sequencial de 5 fases. Sem novos papéis: a ação em cada fase (2-5) é
// permitida apenas ao e-mail configurado em Configuração do Site para aquela fase.

const NATUREZA_OPTS = ['Mão de obra externa (terceirizada)', 'Somente material', 'Ambos'];
const TOTALIDADE_OPTS = ['Contempla integralmente', 'Há risco de custo adicional futuro'];
const SIM_NAO = ['Sim', 'Não'];

const FASE_NOMES = {
  1: 'Solicitação',
  2: 'Conhecimento do PMO',
  3: 'Aprovação da Gerência da área',
  4: 'Aprovação da Diretoria da área',
  5: 'Aprovação do Diretor Geral',
};
// Chave do campo de e-mail em siteConfig para cada fase (2 = PMO reaproveita emailPMO)
const FASE_EMAIL_KEY = { 2: 'emailPMO', 3: 'email_gerencia', 4: 'email_diretoria', 5: 'email_diretor_geral' };
const FASE_ACOES = {
  2: [
    { v: 'Ciente', prox: 3, status: 'Aguardando Gerência' },
    { v: 'Devolver para ajuste', prox: 1, status: 'Devolvida para ajuste' },
  ],
  3: [
    { v: 'Aprovar', prox: 4, status: 'Aguardando Diretoria' },
    { v: 'Reprovar', prox: null, status: 'Reprovada' },
    { v: 'Devolver para ajuste', prox: 1, status: 'Devolvida para ajuste' },
  ],
  4: [
    { v: 'Aprovar', prox: 5, status: 'Aguardando Diretor Geral' },
    { v: 'Reprovar', prox: null, status: 'Reprovada' },
    { v: 'Devolver para ajuste', prox: 1, status: 'Devolvida para ajuste' },
  ],
  5: [
    { v: 'Aprovar', prox: null, status: 'Aprovada' },
    { v: 'Reprovar', prox: null, status: 'Reprovada' },
    { v: 'Devolver para ajuste', prox: 1, status: 'Devolvida para ajuste' },
  ],
};

let aumentoSolicitacoes = {}; // projeto_id -> [solicitações]
let aumentoViewId = null;      // null | 'novo' | id

/* ---------- helpers locais ---------- */
function fmtBRL(v){ if(typeof v!=='number') v=parseFloat(v)||0; return v.toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:2}); }
function escapeHtml(s){ if(s==null) return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function isFinal(s){ return s && (s.status==='Aprovada' || s.status==='Reprovada'); }

/* ---------- data ---------- */
export async function loadAumentoSolicitacoes(){
  try{
    const all = await legacy.entities.SolicitacaoAumentoCusto.list();
    const m = {};
    all.forEach(s => { (m[s.projeto_id] = m[s.projeto_id] || []).push(s); });
    aumentoSolicitacoes = m;
  }catch(e){ aumentoSolicitacoes = {}; }
}
export function getAumentoSolicitacoes(pid){ return aumentoSolicitacoes[pid] || []; }
export function resetAumentoView(){ aumentoViewId = null; }
function findSolicitude(id){
  for(const k in aumentoSolicitacoes){
    const f = aumentoSolicitacoes[k].find(x => x.id === id);
    if(f) return f;
  }
  return null;
}
function nextNumero(pid){
  const arr = aumentoSolicitacoes[pid] || [];
  return (arr.reduce((m, x) => Math.max(m, x.numero || 0), 0)) + 1;
}

/* ---------- coleta do formulário ---------- */
function collectAumentoForm(){
  const g = id => { const e = document.getElementById(id); return e ? e.value : ''; };
  const num = id => { const n = parseFloat(g(id)); return isNaN(n) ? 0 : n; };
  const orig = num('ac_vOrig'), adic = num('ac_vAdic');
  return {
    area_solicitante: g('ac_area').trim(),
    contemplado_no_tap: g('ac_contTap'),
    item_ja_comprado: g('ac_comprado'),
    onde_previsto_custo_original: g('ac_onde').trim(),
    houve_mudanca_escopo: g('ac_escopo'),
    descricao_mudanca: g('ac_descMudanca').trim(),
    natureza_recurso: g('ac_natureza'),
    contempla_totalidade: g('ac_totalidade'),
    estimativa_adicional: g('ac_estimativa').trim(),
    justificativa: g('ac_justif').trim(),
    valor_original_aprovado: orig,
    valor_adicional_solicitado: adic,
    novo_valor_total: orig + adic,
  };
}

/* ---------- render ---------- */
function statusBadge(st){
  const map = {
    'Aprovada': ['var(--verde)', 'rgba(46,125,70,.1)'],
    'Reprovada': ['var(--vermelho)', 'rgba(178,58,46,.1)'],
    'Rascunho': ['var(--ink-soft)', 'var(--bg-soft)'],
    'Devolvida para ajuste': ['var(--amarelo)', 'rgba(198,132,31,.12)'],
  };
  const c = map[st] || ['var(--bordo)', 'rgba(124,29,31,.1)'];
  return `<span class="farol-pill" style="color:${c[0]};background:${c[1]};"><span class="dot" style="background:${c[0]};"></span>${escapeHtml(st || '—')}</span>`;
}

function renderList(p){
  const list = getAumentoSolicitacoes(p.id);
  const rows = list.length ? list.map(s => `<tr class="clickable" data-action="aumento-ver" data-sid="${s.id}">
      <td><b>#${String(s.numero || 0).padStart(3, '0')}</b></td>
      <td>${escapeHtml(s.solicitante || '—')}</td>
      <td>${escapeHtml(s.data_solicitacao || '—')}</td>
      <td>${fmtBRL(s.valor_adicional_solicitado || 0)}</td>
      <td>Fase ${s.fase_atual} — ${escapeHtml(FASE_NOMES[s.fase_atual] || '')}</td>
      <td>${statusBadge(s.status)}</td>
      <td><button class="btn btn-ghost btn-sm" data-action="aumento-ver" data-sid="${s.id}">Ver</button></td>
    </tr>`).join('') : '<tr><td colspan="7" style="color:var(--ink-soft);">Nenhuma solicitação de aumento de custo.</td></tr>';
  return `
    <div class="sr-head"><h3 style="margin:0;">Aumento de Custo</h3><button class="btn btn-primary btn-sm" data-action="aumento-novo">+ Nova Solicitação</button></div>
    <div class="sr-sub">Solicitações de aumento de custo do projeto — fluxo de 5 fases de aprovação.</div>
    <table class="list"><tr><th>Nº</th><th>Solicitante</th><th>Data</th><th>Valor Adicional</th><th>Fase Atual</th><th>Status</th><th></th></tr>${rows}</table>
  `;
}

function renderTimeline(s){
  const final = isFinal(s);
  return [1, 2, 3, 4, 5].map(n => {
    let audit = '';
    if(n >= 2){
      const por = s['fase' + n + '_por'];
      if(por){
        audit = `<div style="font-size:12px;color:var(--ink-soft);margin-top:4px;line-height:1.5;"><b>${escapeHtml(por)}</b> em ${escapeHtml(s['fase' + n + '_data'] || '—')} — <b>${escapeHtml(s['fase' + n + '_acao'] || '')}</b>${s['fase' + n + '_comentario'] ? ' · ' + escapeHtml(s['fase' + n + '_comentario']) : ''}</div>`;
      }
    } else if(s.solicitante){
      audit = `<div style="font-size:12px;color:var(--ink-soft);margin-top:4px;"><b>${escapeHtml(s.solicitante)}</b> em ${escapeHtml(s.data_solicitacao || '—')}</div>`;
    }
    let dotColor;
    if(final && n === s.fase_atual) dotColor = s.status === 'Aprovada' ? 'var(--verde)' : 'var(--vermelho)';
    else if(s.fase_atual > n) dotColor = 'var(--verde)';
    else if(s.fase_atual === n) dotColor = 'var(--bordo)';
    else dotColor = 'var(--cinza)';
    const isCurrent = (s.fase_atual === n);
    return `<div style="display:flex;gap:12px;padding:10px 0;border-bottom:1px solid var(--border-light);${n === 5 ? 'border-bottom:none;' : ''}">
      <div><span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${dotColor};flex-shrink:0;margin-top:3px;"></span></div>
      <div style="flex:1;">
        <div style="font-weight:${isCurrent ? 700 : 500};font-size:13.5px;">Fase ${n} — ${escapeHtml(FASE_NOMES[n])}</div>
        ${audit}
      </div>
    </div>`;
  }).join('');
}

function renderDetail(s, p, ctx){
  const isNew = !s;
  const data = s || {};
  const editable = isNew || (s.fase_atual === 1 && (s.status === 'Rascunho' || s.status === 'Devolvida para ajuste') && (ctx.currentUser.email || '').toLowerCase().trim() === (s.solicitante_email || '').toLowerCase().trim());
  const e = editable;
  const solicitante = isNew ? (ctx.currentUser ? ctx.currentUser.name : '') : (s.solicitante || '');
  const data_solicitacao = isNew ? new Date().toLocaleDateString('pt-BR') : (s.data_solicitacao || '');

  const ftxt = (label, html) => `<div class="field"><label>${label}</label>${html}</div>`;
  const txtInput = (id, v) => e ? `<input type="text" id="${id}" value="${escapeHtml(v || '')}">` : escapeHtml(v || '—');
  const numInput = (id, v) => e ? `<input type="number" step="0.01" id="${id}" value="${v || 0}" oninput="window.__aumentoTotal()">` : fmtBRL(v || 0);
  const selInput = (id, opts, v, ph) => e
    ? `<select id="${id}" onchange="window.__aumentoCond()">${ph ? `<option value="">${ph}</option>` : ''}${opts.map(o => `<option value="${escapeHtml(o)}" ${o === v ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('')}</select>`
    : escapeHtml(v || '—');
  const area = (id, v) => e ? `<textarea id="${id}">${escapeHtml(v || '')}</textarea>` : `<div style="white-space:pre-wrap;">${escapeHtml(v || '—')}</div>`;

  const showComprado = data.contemplado_no_tap === 'Sim';
  const showOnde = showComprado && data.item_ja_comprado === 'Não';
  const showDesc = data.houve_mudanca_escopo === 'Sim';
  const showEst = data.contempla_totalidade === 'Há risco de custo adicional futuro';

  const h3 = (t) => `<h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:18px 0 10px;">${t}</h3>`;

  const formHtml = `
    ${h3('Identificação')}
    <div class="row2">
      ${ftxt('Área Solicitante', txtInput('ac_area', data.area_solicitante))}
      <div class="field"><label>Solicitante</label><div style="font-size:13.5px;padding:.5rem 0;color:var(--ink);">${escapeHtml(solicitante || '—')}</div></div>
    </div>
    <div class="field"><label>Data da Solicitação</label><div style="font-size:13.5px;padding:.5rem 0;color:var(--ink);">${escapeHtml(data_solicitacao || '—')}</div></div>

    ${h3('Diagnóstico')}
    ${ftxt('Contemplado no TAP?', selInput('ac_contTap', SIM_NAO, data.contemplado_no_tap, 'Selecione'))}
    <div id="ac_grp_comprado" style="display:${showComprado ? 'block' : 'none'}">${ftxt('Item já comprado?', selInput('ac_comprado', SIM_NAO, data.item_ja_comprado, 'Selecione'))}</div>
    <div id="ac_grp_onde" style="display:${showOnde ? 'block' : 'none'}">${ftxt('Onde estava previsto no custo original?', txtInput('ac_onde', data.onde_previsto_custo_original))}</div>
    ${ftxt('Houve mudança de escopo?', selInput('ac_escopo', SIM_NAO, data.houve_mudanca_escopo, 'Selecione'))}
    <div id="ac_grp_descMudanca" style="display:${showDesc ? 'block' : 'none'}">${ftxt('Descrição da mudança', txtInput('ac_descMudanca', data.descricao_mudanca))}</div>
    ${ftxt('Natureza do Recurso', selInput('ac_natureza', NATUREZA_OPTS, data.natureza_recurso, 'Selecione'))}
    ${ftxt('Contempla a totalidade?', selInput('ac_totalidade', TOTALIDADE_OPTS, data.contempla_totalidade, 'Selecione'))}
    <div id="ac_grp_estimativa" style="display:${showEst ? 'block' : 'none'}">${ftxt('Estimativa de custo adicional futuro', txtInput('ac_estimativa', data.estimativa_adicional))}</div>

    ${h3('Justificativa')}
    ${ftxt('Justificativa <span class="req">*</span>', area('ac_justif', data.justificativa))}

    ${h3('Valores')}
    <div class="row2">
      ${ftxt('Valor Original Aprovado (R$)', numInput('ac_vOrig', data.valor_original_aprovado))}
      ${ftxt('Valor Adicional Solicitado (R$)', numInput('ac_vAdic', data.valor_adicional_solicitado))}
    </div>
    <div class="field"><label>Novo Valor Total (R$)</label><div style="font-size:16px;font-weight:700;color:var(--bordo);"><span id="ac_vTotal">${fmtBRL((data.valor_original_aprovado || 0) + (data.valor_adicional_solicitado || 0))}</span></div></div>
  `;

  const enviarLabel = (s && s.status === 'Devolvida para ajuste') ? 'Reenviar Solicitação' : 'Enviar Solicitação';
  const buttons = e ? `
    <div style="display:flex;gap:8px;margin-top:14px;">
      <button class="btn btn-primary btn-sm" data-action="aumento-enviar" data-sid="${isNew ? '' : s.id}">${enviarLabel}</button>
      <button class="btn btn-ghost btn-sm" data-action="aumento-salvar-rascunho" data-sid="${isNew ? '' : s.id}">Salvar Rascunho</button>
    </div>` : '';

  // Área de ação da fase atual (fases 2-5, não final)
  let actionArea = '';
  if(s && !isFinal(s) && s.fase_atual >= 2){
    const emailConfig = (ctx.siteConfig[FASE_EMAIL_KEY[s.fase_atual]] || '').toLowerCase().trim();
    const canAct = !!emailConfig && (ctx.currentUser.email || '').toLowerCase().trim() === emailConfig;
    if(canAct){
      const acoes = FASE_ACOES[s.fase_atual];
      actionArea = `
        <div class="panel" style="margin-top:18px;">
          <h3>Ação da Fase ${s.fase_atual} — ${escapeHtml(FASE_NOMES[s.fase_atual])}</h3>
          <div class="field"><label>Comentário <span class="req">*</span></label><textarea id="ac_coment" placeholder="Comentário obrigatório..."></textarea></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${acoes.map(a => `<button class="btn ${a.v === 'Reprovar' ? 'btn-reject' : a.v === 'Devolver para ajuste' ? 'btn-ghost' : 'btn-approve'} btn-sm" data-action="aumento-acao" data-sid="${s.id}" data-fase="${s.fase_atual}" data-acao="${escapeHtml(a.v)}" data-prox="${a.prox == null ? '' : a.prox}" data-status="${escapeHtml(a.status)}">${escapeHtml(a.v)}</button>`).join('')}
          </div>
        </div>`;
    } else {
      actionArea = `<div class="panel" style="margin-top:18px;"><h3>Ação da Fase ${s.fase_atual} — ${escapeHtml(FASE_NOMES[s.fase_atual])}</h3><div class="sr-sub">${emailConfig ? 'Aguardando ação do responsável configurado (' + escapeHtml(emailConfig) + ').' : 'Nenhum e-mail configurado para esta fase em Configuração do Site.'}</div></div>`;
    }
  }

  const timeline = s ? `<div class="panel" style="margin-top:18px;"><h3>Fluxo de Aprovação</h3>${renderTimeline(s)}</div>` : '';
  const numLabel = s ? `#${String(s.numero || 0).padStart(3, '0')}` : 'Nova Solicitação';

  return `
    <div class="sr-head"><h3 style="margin:0;">Aumento de Custo — ${numLabel}</h3><button class="btn btn-ghost btn-sm" data-action="aumento-voltar">Voltar</button></div>
    ${s ? `<div style="margin-bottom:6px;">${statusBadge(s.status)}</div>` : ''}
    <div class="panel">${formHtml}${buttons}</div>
    ${timeline}
    ${actionArea}
  `;
}

export function renderAumentoCustoTab(p, ctx){
  if(aumentoViewId === 'novo') return renderDetail(null, p, ctx);
  if(aumentoViewId){
    const s = findSolicitude(aumentoViewId);
    if(s) return renderDetail(s, p, ctx);
    aumentoViewId = null;
  }
  return renderList(p);
}

/* ---------- ações ---------- */
async function submitAumento(sid, mode, ctx){
  const data = collectAumentoForm();
  if(mode === 'enviar'){
    if(!data.area_solicitante){ ctx.toast('Informe a Área Solicitante.'); return true; }
    if(!data.justificativa){ ctx.toast('Justificativa é obrigatória.'); return true; }
  }
  const pid = ctx.currentProjectId;
  if(!sid){
    const rec = {
      projeto_id: pid, numero: nextNumero(pid),
      area_solicitante: data.area_solicitante,
      solicitante: ctx.currentUser ? ctx.currentUser.name : '',
      solicitante_email: ctx.currentUser ? ctx.currentUser.email : '',
      data_solicitacao: new Date().toLocaleDateString('pt-BR'),
      contemplado_no_tap: data.contemplado_no_tap, item_ja_comprado: data.item_ja_comprado,
      onde_previsto_custo_original: data.onde_previsto_custo_original,
      houve_mudanca_escopo: data.houve_mudanca_escopo, descricao_mudanca: data.descricao_mudanca,
      natureza_recurso: data.natureza_recurso, contempla_totalidade: data.contempla_totalidade,
      estimativa_adicional: data.estimativa_adicional, justificativa: data.justificativa,
      valor_original_aprovado: data.valor_original_aprovado, valor_adicional_solicitado: data.valor_adicional_solicitado,
      novo_valor_total: data.novo_valor_total,
      fase_atual: mode === 'enviar' ? 2 : 1, status: mode === 'enviar' ? 'Aguardando PMO' : 'Rascunho',
    };
    try{
      const created = await legacy.entities.SolicitacaoAumentoCusto.create(rec);
      (aumentoSolicitacoes[pid] = aumentoSolicitacoes[pid] || []).push(created);
      ctx.toast(mode === 'enviar' ? 'Solicitação enviada para o PMO.' : 'Rascunho salvo.');
      aumentoViewId = mode === 'enviar' ? null : created.id;
    }catch(err){ ctx.toast('Erro: ' + (err.message || err)); }
    return true;
  }
  const s = findSolicitude(sid);
  if(!s){ ctx.toast('Solicitação não encontrada.'); return true; }
  const upd = {
    area_solicitante: data.area_solicitante, contemplado_no_tap: data.contemplado_no_tap,
    item_ja_comprado: data.item_ja_comprado, onde_previsto_custo_original: data.onde_previsto_custo_original,
    houve_mudanca_escopo: data.houve_mudanca_escopo, descricao_mudanca: data.descricao_mudanca,
    natureza_recurso: data.natureza_recurso, contempla_totalidade: data.contempla_totalidade,
    estimativa_adicional: data.estimativa_adicional, justificativa: data.justificativa,
    valor_original_aprovado: data.valor_original_aprovado, valor_adicional_solicitado: data.valor_adicional_solicitado,
    novo_valor_total: data.novo_valor_total,
  };
  if(mode === 'enviar'){ upd.fase_atual = 2; upd.status = 'Aguardando PMO'; }
  else { upd.status = 'Rascunho'; }
  try{
    const u = await legacy.entities.SolicitacaoAumentoCusto.update(sid, upd);
    Object.assign(s, u || upd);
    ctx.toast(mode === 'enviar' ? 'Solicitação reenviada para o PMO.' : 'Rascunho salvo.');
    if(mode === 'enviar') aumentoViewId = null;
  }catch(err){ ctx.toast('Erro: ' + (err.message || err)); }
  return true;
}

async function acaoFase(el, ctx){
  const sid = el.dataset.sid, fase = parseInt(el.dataset.fase), acao = el.dataset.acao;
  const proxStr = el.dataset.prox, status = el.dataset.status;
  const s = findSolicitude(sid);
  if(!s){ ctx.toast('Solicitação não encontrada.'); return true; }
  const emailConfig = (ctx.siteConfig[FASE_EMAIL_KEY[fase]] || '').toLowerCase().trim();
  if(!emailConfig || (ctx.currentUser.email || '').toLowerCase().trim() !== emailConfig){
    ctx.toast('Você não tem permissão para agir nesta fase.');
    return true;
  }
  const coment = (document.getElementById('ac_coment') || {}).value || '';
  if(!coment.trim()){ ctx.toast('Comentário obrigatório nesta fase.'); return true; }
  const prox = proxStr === '' ? null : parseInt(proxStr);
  const upd = {
    ['fase' + fase + '_por']: ctx.currentUser ? ctx.currentUser.name : '',
    ['fase' + fase + '_data']: new Date().toLocaleString('pt-BR'),
    ['fase' + fase + '_comentario']: coment.trim(),
    ['fase' + fase + '_acao']: acao,
    status,
  };
  if(status !== 'Reprovada' && prox != null) upd.fase_atual = prox;
  try{
    const u = await legacy.entities.SolicitacaoAumentoCusto.update(sid, upd);
    Object.assign(s, u || upd);
    ctx.toast('Ação registrada: ' + acao);
  }catch(err){ ctx.toast('Erro: ' + (err.message || err)); }
  return true;
}

export async function handleAumentoClick(action, el, ctx){
  if(action === 'aumento-novo'){ aumentoViewId = 'novo'; return true; }
  if(action === 'aumento-voltar'){ aumentoViewId = null; return true; }
  if(action === 'aumento-ver'){ aumentoViewId = el.dataset.sid; return true; }
  if(action === 'aumento-enviar') return await submitAumento(el.dataset.sid, 'enviar', ctx);
  if(action === 'aumento-salvar-rascunho') return await submitAumento(el.dataset.sid, 'rascunho', ctx);
  if(action === 'aumento-acao') return await acaoFase(el, ctx);
  return false;
}

/* ---------- globals para o formulário (condicionais + total) ---------- */
export function initAumentoGlobals(){
  window.__aumentoCond = function(){
    const v = id => { const e = document.getElementById(id); return e ? e.value : ''; };
    const set = (id, show) => { const e = document.getElementById(id); if(e) e.style.display = show ? '' : 'none'; };
    set('ac_grp_comprado', v('ac_contTap') === 'Sim');
    set('ac_grp_onde', v('ac_contTap') === 'Sim' && v('ac_comprado') === 'Não');
    set('ac_grp_descMudanca', v('ac_escopo') === 'Sim');
    set('ac_grp_estimativa', v('ac_totalidade') === 'Há risco de custo adicional futuro');
  };
  window.__aumentoTotal = function(){
    const a = parseFloat((document.getElementById('ac_vOrig') || {}).value) || 0;
    const b = parseFloat((document.getElementById('ac_vAdic') || {}).value) || 0;
    const el = document.getElementById('ac_vTotal');
    if(el) el.textContent = fmtBRL(a + b);
  };
}
export function destroyAumentoGlobals(){ delete window.__aumentoCond; delete window.__aumentoTotal; }