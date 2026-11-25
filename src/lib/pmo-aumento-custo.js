import { api } from '@/api/client';
import { aumentoHtml, envio, decisao } from '@/lib/projeto-aumento';
import { lerReais, reais } from '@/lib/projeto-custos';

/* ===================== AUMENTO DE CUSTO: aba do projeto ===================== */
// Estado, API e eventos da aba. As regras do fluxo e a tela ficam em projeto-aumento.js (testado),
// e a API confere as mesmas regras em server/src/permissoes.js.

let aumentoSolicitacoes = {}; // projeto_id -> [pedidos]
let erroAoCarregar = false;
let selecionadoId = null;      // pedido aberto à direita
let novo = false;              // formulário de novo pedido aberto

export async function loadAumentoSolicitacoes(){
  try{
    const todos = await api.entities.SolicitacaoAumentoCusto.list();
    const m = {};
    todos.forEach(s => { (m[s.projeto_id] = m[s.projeto_id] || []).push(s); });
    aumentoSolicitacoes = m; erroAoCarregar = false;
  }catch(e){ console.error(e); aumentoSolicitacoes = {}; erroAoCarregar = true; }
}
export function getAumentoSolicitacoes(pid){ return aumentoSolicitacoes[pid] || []; }
export function todasAsSolicitacoes(){ return Object.values(aumentoSolicitacoes).flat(); }
export function resetAumentoView(){ selecionadoId = null; novo = false; }
export function abrirPedido(sid){ selecionadoId = sid; novo = false; }

const buscar = (sid) => todasAsSolicitacoes().find(x => x.id === sid) || null;
const proximoNumero = (pid) => getAumentoSolicitacoes(pid).reduce((m, x) => Math.max(m, x.numero || 0), 0) + 1;

export function renderAumentoCustoTab(p, ctx){
  if(erroAoCarregar) return '<p class="rk-vazio">Não foi possível carregar os pedidos de aumento de custo. Recarregue a página para tentar de novo.</p>';
  return aumentoHtml(p, { pedidos:getAumentoSolicitacoes(p.id), selecionadoId, novo, user:ctx.currentUser, config:ctx.siteConfig||{}, tapCustos:ctx.tapCustos||0, previsto:ctx.previsto||0 });
}

function lerFormulario(){
  const form = document.querySelector('[data-ac-form]');
  const dados = {};
  if(form) form.querySelectorAll('[data-ac]').forEach(el => { dados[el.dataset.ac] = el.value; });
  return dados;
}

async function enviarOuSalvar(sid, modo, ctx){
  const pedido = sid ? buscar(sid) : null;
  if(sid && !pedido){ ctx.toast('Pedido não encontrado. Recarregue a página.'); return true; }
  const pid = ctx.currentProjectId;
  const { dados, erro } = envio(pedido, lerFormulario(), { modo, user:ctx.currentUser, projetoId:pid, numero:proximoNumero(pid) });
  if(erro){ ctx.toast(erro); return false; }
  try{
    if(pedido){ Object.assign(pedido, await api.entities.SolicitacaoAumentoCusto.update(pedido.id, dados)); }
    else{ const criado = await api.entities.SolicitacaoAumentoCusto.create(dados); (aumentoSolicitacoes[pid] = aumentoSolicitacoes[pid] || []).push(criado); selecionadoId = criado.id; }
  }catch(e){ ctx.toast('Não foi possível '+(modo==='enviar'?'enviar':'salvar')+' o pedido: '+(e.message||e)+'. O que você preencheu continua na tela.'); return false; }
  novo = false;
  ctx.toast(modo==='enviar' ? 'Pedido enviado ao PMO.' : 'Rascunho salvo.');
  return true;
}

async function decidir(el, ctx){
  const pedido = buscar(el.dataset.sid);
  if(!pedido){ ctx.toast('Pedido não encontrado. Recarregue a página.'); return true; }
  const comentario = (document.getElementById('acComentario')||{}).value || '';
  const { dados, erro } = decisao(pedido, { acao:el.dataset.acao, comentario, user:ctx.currentUser });
  if(erro){ ctx.toast(erro); return false; }
  try{ Object.assign(pedido, await api.entities.SolicitacaoAumentoCusto.update(pedido.id, dados)); }
  catch(e){ ctx.toast('Não foi possível registrar a decisão: '+(e.message||e)+'. O comentário continua na tela.'); return false; }
  ctx.toast(pedido.status==='Aprovada' ? 'Aumento aprovado. O valor entrou no TAP do projeto.' : 'Decisão registrada.');
  return true;
}

// Devolve true quando a tela deve ser redesenhada.
export async function handleAumentoClick(action, el, ctx){
  if(action === 'aumento-novo'){ novo = true; return true; }
  if(action === 'aumento-cancelar'){ novo = false; return true; }
  if(action === 'aumento-ver'){ abrirPedido(el.dataset.sid); return true; }
  if(action === 'aumento-enviar') return enviarOuSalvar(el.dataset.sid, 'enviar', ctx);
  if(action === 'aumento-salvar-rascunho') return enviarOuSalvar(el.dataset.sid, 'rascunho', ctx);
  if(action === 'aumento-decidir') return decidir(el, ctx);
  return false;
}

/* ---------- formulário: perguntas que dependem da resposta anterior e novo total ---------- */
function atualizarFormulario(ev){
  const el = ev.target;
  if(!el || !el.dataset || !el.dataset.ac) return;
  const form = el.closest('[data-ac-form]'); if(!form) return;
  const v = (campo) => (form.querySelector(`[data-ac="${campo}"]`)||{}).value || '';
  const mostrar = (grupo, sim) => { const g = form.querySelector(`[data-ac-grupo="${grupo}"]`); if(g) g.hidden = !sim; };
  mostrar('comprado', v('contemplado_no_tap')==='Sim');
  mostrar('onde', v('contemplado_no_tap')==='Sim' && v('item_ja_comprado')==='Não');
  mostrar('mudanca', v('houve_mudanca_escopo')==='Sim');
  mostrar('estimativa', v('contempla_totalidade')==='Há risco de custo adicional futuro');
  const total = form.querySelector('#acNovoTotal');
  if(total) total.textContent = reais(lerReais(v('valor_original')) + lerReais(v('valor_adicional')));
}
export function initAumentoGlobals(){
  document.addEventListener('change', atualizarFormulario);
  document.addEventListener('input', atualizarFormulario);
}
export function destroyAumentoGlobals(){
  document.removeEventListener('change', atualizarFormulario);
  document.removeEventListener('input', atualizarFormulario);
}
