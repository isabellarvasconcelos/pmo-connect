import { api } from '@/api/client';
import { parseExcelCronograma } from '@/lib/pmo-excel-import';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { loadAumentoSolicitacoes, renderAumentoCustoTab, handleAumentoClick, initAumentoGlobals, destroyAumentoGlobals, resetAumentoView } from '@/lib/pmo-aumento-custo';

/* ===================== DADOS (seed) ===================== */
const STATUS_LABEL = {verde:'No Prazo', amarelo:'Atenção', vermelho:'Atrasado', cinza:'A Definir'};

// Apenas 1 projeto (segurança) para início de testes
const SEED_RAW = [
  {id:'proj_seg', cod:'PRJ-SEG-2026-01', nome:'Projeto Segurança Industrial', emp:'Empresa A', farol:'amarelo',
   resp:'Carlos Pereira', ini:'01/06/2026', fim:'31/12/2026', faseAtual:'Execução', kickoff:'05/06/2026', golive:'15/12/2026',
   custos:{tap:350000,atual:380000,real:120000},
   equipe:[],
   proximas:[{a:'Treinamento de equipe NR-12', d:'20/07/2026', resp:'Carlos Pereira'}],
   atrasadas:[{a:'Instalação de proteções na linha 3', d:'10/07/2026', resp:'Ana Souza'}],
   riscos:[{r:'Fornecedor de EPI com atraso na entrega', sev:'alta'}],
   curva:[{m:'Jun',pp:15,pr:12,cp:null,cr:null},{m:'Jul',pp:30,pr:20,cp:null,cr:null}]},
];

function deriveProgress(curva){
  if(!curva || !curva.length) return {pp:null, pr:null};
  const lastPP = curva.filter(c=>typeof c.pp==='number').slice(-1)[0];
  const lastPR = curva.filter(c=>typeof c.pr==='number').slice(-1)[0];
  return {pp: lastPP ? Math.round(lastPP.pp) : null, pr: lastPR ? Math.round(lastPR.pr) : null};
}

const SEED_PORTFOLIO = SEED_RAW.map(p=>{
  const dp = deriveProgress(p.curva);
  const justificativa = (p.riscos[0] && p.riscos[0].r) || (p.atrasadas.length ? p.atrasadas.length+' atividade(s) atrasada(s) no cronograma.' : 'a definir');
  return {
    ...p,
    unidade: 'NEGOCIO',
    codigo: p.cod,
    responsavel: p.resp,
    dataInicio: p.ini, dataFim: p.fim,
    custoPrevisto: p.custos.tap, custoRealizado: p.custos.real,
    prazoPrevisto: dp.pp, prazoRealizado: dp.pr,
    farol: p.farol==='na' ? 'cinza' : p.farol,
    objetivo: 'Implantar melhorias de segurança industrial conforme NR-12.',
    justificativa,
  };
});

const SEED_PENDENTES = [];

const SEED_FASES = ['Planejamento e Governança','Engenharia e Documentação','Suprimentos e Contratos','Preparação da Área / Infraestrutura','Execução / Desenvolvimento','Testes e Validação','Go-Live / Entrada em Produção','Hypercare e Encerramento'];

const SEED_TEMPLATES = [
  {id:'tpl01', nome:'Termo de Abertura do Projeto (TAP)', codigo:'DOC-001',
   descricao:'Formaliza a solicitação de criação de projeto antes da aprovação do PMO.',
   campos:[
     {label:'Nome do Projeto', tipo:'texto'},
     {label:'Objetivo', tipo:'textarea'},
     {label:'Justificativa', tipo:'textarea'},
     {label:'Escopo', tipo:'textarea'},
     {label:'Custo Estimado (R$)', tipo:'numero'},
   ]},
  {id:'tpl02', nome:'Plano de Projeto', codigo:'DOC-002',
   descricao:'Consolida Iniciação e Planejamento — objetivo, escopo, riscos, cronograma macro, orçamento e plano de comunicação.',
   campos:[
     {label:'Objetivo', tipo:'textarea'},
     {label:'Escopo', tipo:'textarea'},
     {label:'Cronograma Macro', tipo:'textarea'},
     {label:'Orçamento (R$)', tipo:'numero'},
     {label:'Plano de Comunicação', tipo:'textarea'},
   ]},
  {id:'tpl03', nome:'Solicitação de Aumento de Custo', codigo:'DOC-003',
   descricao:'Formulário de solicitação de aumento de custo (backing form / OI).',
   campos:[
     {label:'Motivo do Aumento', tipo:'textarea'},
     {label:'Valor Solicitado (R$)', tipo:'numero'},
     {label:'Justificativa', tipo:'textarea'},
     {label:'Impacto no Cronograma', tipo:'texto'},
   ]},
];

const SEED_CONFIG = {
  nomeOrganizacao: 'PMO Connect',
  empresas: 'Empresa A,Empresa B',
  moeda: 'BRL',
  emailPMO: 'pmo@empresa.com',
  email_gerencia: '',
  email_diretoria: '',
  email_diretor_geral: '',
  limiteVerdePrazo: -5,
  limiteAmareloPrazo: -15,
  limiteVerdeCusto: 2,
  limiteAmareloCusto: 10,
};

/* ===================== ESTADO ===================== */
let portfolio = [];
let pendentes = [];
let aprovados = [];
let diarios = {};
let cronogramas = {};
let custosOI = {};
let condPagamento = {};
let anexos = {};
let docAnexos = {}; // anexos de documentos por projeto
let registroRiscos = {};
let templates = [];
let documentos = {};
let formSolicitarDraft = null;
let docTemplateAtivo = null;
let docViewId = null;
let siteConfig = {};
let solicitacoesAcesso = [];
let usersList = [];
let userPage = 0;
let projetosPage = 0;
let projetosFiltros = {};
let projetosFiltrosOpen = false;
let equipes = [];
let equipeMembros = {};
let configUserEmail = null;
let formRecursos = [{nome:'', qtd:1, valorUnit:0}];
let aberturaState = {};
let criarState = {codigo:'', pmoAprovador:'', prazo:1, impacto:1, aquisicao:1, equipe_id:'', status:'Backlog'};
let currentView = 'dashboard';
let currentProjectId = null;
let currentTab = 'informacao';
let treeOpen = {ATIVOS:true, BACKLOG:true, ENCERRADOS:false};
let sidebarCollapsed = false;
let currentUser = null;

async function loadCurrentUser(){
  try{
    const me = await api.auth.me();
    let name = me.full_name || '';
    const handle = (me.email||'').split('@')[0];
    if(!name || name===me.email || name===handle){ try{ const pn=localStorage.getItem('pmo_pending_name_'+(me.email||'').toLowerCase().trim()); if(pn) name=pn; }catch(e){} }
    if(!name) name = me.email || 'Usuário';
    currentUser = { email: (me.email||'').toLowerCase().trim(), role: me.role||'user', name, verProjetosEquipe: me.verProjetosEquipe !== false, abasVisiveis: Array.isArray(me.abasVisiveis) ? me.abasVisiveis : null };
  }catch(e){ currentUser = null; }
}

function isPendingApproval(){
  if(!currentUser || isAdmin()) return false;
  const email = currentUser.email;
  // Bloqueado explicitamente pelo admin
  if(solicitacoesAcesso.some(s => s.email === email && s.bloqueado === true)) return true;
  // Aprovado ou membro de equipe
  return !solicitacoesAcesso.some(s => s.email === email && s.aprovado === true) &&
         !portfolio.some(p => (p.equipe||[]).map(e=>e.toLowerCase().trim()).includes(email));
}

function renderPendingApproval(){
  const main = document.getElementById('main');
  if(!main) return;
  // Se já tem solicitação pendente
  const jasolicitou = solicitacoesAcesso.some(s => s.email === currentUser.email);
  main.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:60vh;text-align:center;padding:40px;">
      <div style="background:#fff;border:1px solid var(--border);border-radius:10px;padding:48px 40px;max-width:480px;width:100%;">
        <div style="width:64px;height:64px;border-radius:50%;background:rgba(131,32,35,.1);display:flex;align-items:center;justify-content:center;margin:0 auto 24px;">
          <svg viewBox="0 0 24 24" fill="none" stroke="var(--bordo)" stroke-width="2" width="32" height="32"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>
        </div>
        <h2 style="font-size:20px;font-weight:bold;margin:0 0 12px;color:var(--ink);">Acesso Pendente de Aprovação</h2>
        <p style="font-size:13.5px;color:var(--ink-soft);line-height:1.6;margin:0 0 28px;">
          Olá, <b>${currentUser.name}</b>! Seu cadastro foi realizado.<br>
          ${jasolicitou
            ? 'Sua solicitação de acesso já foi enviada ao administrador. Aguarde a aprovação para visualizar os projetos.'
            : 'Para acessar o sistema, solicite ao administrador que libere seu acesso.'}
        </p>
        ${!jasolicitou ? `
        <button class="btn btn-primary" data-action="solicitar-acesso-auto" style="width:100%;padding:12px;">
          Solicitar Acesso ao Sistema
        </button>` : `
        <div style="background:var(--bg-soft);border-radius:6px;padding:14px;font-size:12.5px;color:var(--ink-soft);">
          ✅ Solicitação enviada — aguardando aprovação do administrador.
        </div>`}
        <div style="margin-top:20px;">
          <button class="btn btn-ghost btn-sm" data-action="logout">Sair</button>
        </div>
      </div>
    </div>
  `;
}
function isAdmin(){ return currentUser && currentUser.role==='admin'; }
function getVisiblePortfolio(){
  if(!currentUser || currentUser.role==='admin') return portfolio;
  const email = (currentUser.email||'').toLowerCase().trim();
  const verEquipe = currentUser.verProjetosEquipe !== false;
  const myEquipes = getEquipesForUser(email);
  return portfolio.filter(p=>{
    if((p.equipe||[]).map(e=>e.toLowerCase().trim()).includes(email)) return true;
    if(verEquipe && p.equipe_id && myEquipes.includes(p.equipe_id)) return true;
    return false;
  });
}
function canViewDocs(p){
  if(isAdmin()) return true;
  return (p.docAcessos||[]).includes(currentUser && currentUser.email);
}
function renderUserBox(){
  const el = document.getElementById('userBox');
  if(!el) return;
  if(!currentUser){
    el.innerHTML = `<div class="avatar">··</div><div><div class="name">Carregando...</div><div class="role">—</div></div>`;
    return;
  }
  const initials = (currentUser.name||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const roleLabel = currentUser.role==='admin' ? 'Administrador do PMO' : 'Participante';
  el.innerHTML = `<div class="avatar">${initials}</div><div style="min-width:0"><div class="name">${escapeHtml(currentUser.name)}</div><div class="role">${roleLabel}</div><div class="role" title="${escapeHtml(currentUser.email)}">${escapeHtml(currentUser.email)}</div></div>`;
}

/* ===================== DATA LAYER (banco via entidades) ===================== */
async function safeList(name){ try{ return await api.entities[name].list(); }catch(e){ return []; } }
function indexByProjeto(records){ const m={}; records.forEach(r=>{ const pid=r.projeto_id; if(!m[pid]) m[pid]=[]; m[pid].push(r); }); return m; }
async function seedTemplatesDB(){ for(const t of SEED_TEMPLATES){ try{ await api.entities.DocumentoTemplate.create({nome:t.nome, codigo:t.codigo, descricao:t.descricao, campos:t.campos, ativo:true}); }catch(e){} } }

async function loadData(){
  portfolio = await safeList('Projeto');
  portfolio.forEach(p=>{ if(!Array.isArray(p.equipe)) p.equipe=[]; if(!Array.isArray(p.docAcessos)) p.docAcessos=[]; if(!Array.isArray(p.proximas)) p.proximas=[]; if(!Array.isArray(p.atrasadas)) p.atrasadas=[]; if(!Array.isArray(p.curva)) p.curva=[]; if(!Array.isArray(p.recursos)) p.recursos=[]; if(!Array.isArray(p.areasImpactadas)) p.areasImpactadas=[]; if(!p.status) p.status='Backlog'; p.emp=p.empresa; });
  const sols = await safeList('SolicitacaoProjeto');
  pendentes = sols.filter(s=>s.status==='pendente');
  aprovados = sols.filter(s=>s.status==='aprovado');
  diarios = indexByProjeto(await safeList('DiarioBordo'));
  cronogramas = indexByProjeto(await safeList('CronogramaAtividade'));
  custosOI = indexByProjeto(await safeList('CustoOI'));
  condPagamento = indexByProjeto(await safeList('CondicaoPagamento'));
  registroRiscos = indexByProjeto(await safeList('Risco'));
  documentos = indexByProjeto(await safeList('Documento'));
  const allAnexos = await safeList('Anexo'); anexos={}; docAnexos={};
  allAnexos.forEach(a=>{ if(a.tipo==='cronograma') anexos[a.projeto_id]=a; else { (docAnexos[a.projeto_id]=docAnexos[a.projeto_id]||[]).push(a); } });
  const allEquipe = await safeList('EquipeProjeto');
  const allDocAcessos = await safeList('AcessoDocumento');
  portfolio.forEach(p=>{ p.equipe = allEquipe.filter(e=>e.projeto_id===p.id).map(e=>e.email); p.docAcessos = allDocAcessos.filter(d=>d.projeto_id===p.id).map(d=>d.email); });
  templates = await safeList('DocumentoTemplate'); if(!templates.length){ await seedTemplatesDB(); templates = await safeList('DocumentoTemplate'); }
  const configs = await safeList('Configuracao'); siteConfig = configs[0] || SEED_CONFIG; if(!configs.length){ try{ const c=await api.entities.Configuracao.create(SEED_CONFIG); siteConfig=c; }catch(e){} }
  solicitacoesAcesso = await safeList('solicitacoesAcesso');
  equipes = await safeList('Equipe');
  await loadAumentoSolicitacoes();
  const allMembros = await safeList('EquipeMembro');
  equipeMembros = {};
  allMembros.forEach(m => { (equipeMembros[m.equipe_id] = equipeMembros[m.equipe_id] || []).push((m.email||'').toLowerCase().trim()); });
  render();
}
const savePortfolio=async()=>{}; const savePendentes=async()=>{}; const saveAprovados=async()=>{};
const saveDiarios=async()=>{}; const saveCronogramas=async()=>{}; const saveCustosOI=async()=>{};
const saveCondPagamento=async()=>{}; const saveAnexos=async()=>{}; const saveDocAnexos=async()=>{};
const saveRegistroRiscos=async()=>{}; const saveTemplates=async()=>{}; const saveDocumentos=async()=>{}; const saveConfig=async()=>{};
async function reloadSolicitacoes(){ try{ solicitacoesAcesso = await api.entities.solicitacoesAcesso.list(); }catch(e){ solicitacoesAcesso = []; } }
async function reloadEquipes(){ equipes = await safeList('Equipe'); const allM=await safeList('EquipeMembro'); equipeMembros={}; allM.forEach(m=>{(equipeMembros[m.equipe_id]=equipeMembros[m.equipe_id]||[]).push((m.email||'').toLowerCase().trim());}); }
function getEquipesForUser(email){ email=(email||'').toLowerCase().trim(); const ids=[]; Object.keys(equipeMembros).forEach(eid=>{ if(equipeMembros[eid].includes(email)) ids.push(eid); }); return ids; }
function getRealName(u){
  if(!u) return '';
  const email=(u.email||'').toLowerCase().trim();
  const handle=(u.email||'').split('@')[0];
  const sol=solicitacoesAcesso.find(s=>(s.email||'').toLowerCase().trim()===email && s.nome && s.nome!==email && s.nome!==handle);
  if(sol && sol.nome) return sol.nome;
  if(u.full_name && u.full_name!==email && u.full_name!==handle) return u.full_name;
  return u.full_name || u.email || '';
}

/* ===================== HELPERS ===================== */
function fmtMoney(v){ if(!v && v!==0) return 'a definir'; return v.toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:2}); }
function fmtNum(v){ return (typeof v==='number') ? v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}) : 'a definir'; }
function fmtBRL(v){ if(typeof v!=='number') return 'a definir'; return v.toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:2}); }
function toast(msg){
  const t = document.getElementById('toast');
  if(!t) return;
  t.textContent = msg; t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'), 2600);
}
function svgIcon(name){
  const icons = {
    dashboard:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
    folder:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6z"/></svg>',
    plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.3 2.3L16 9.5"/></svg>',
    doc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h9l3 3v15H6z"/><path d="M14 3v4h4"/></svg>',
    users:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15 20c0-2.8 1.7-5 4-5.5"/></svg>',
    logout:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 12H4M8 8l-4 4 4 4M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5"/></svg>',
    menu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h18M3 6h18M3 18h18"/></svg>',
    list:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 10h8M8 14h5"/></svg>',
    groups:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 2.7-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M15 20c0-2.5 1.5-4 3.5-4.5"/></svg>',
  };
  return icons[name]||'';
}
function gaugeSVG(status, size){
  size = size||96;
  const colors = {vermelho:'var(--vermelho)', amarelo:'var(--amarelo)', verde:'var(--verde)'};
  const tips = {vermelho:[25,40], amarelo:[60,20], verde:[95,40], cinza:[60,45]};
  const tip = tips[status]||tips.cinza;
  const needleColor = status==='cinza' ? 'var(--cinza)' : 'var(--ink)';
  return `<svg viewBox="0 0 120 70" width="${size}" height="${size*0.58}">
    <path d="M10,60 A50,50 0 0 1 35,16.7" fill="none" stroke="${status==='vermelho'?colors.vermelho:'var(--border)'}" stroke-width="10" stroke-linecap="round"/>
    <path d="M35,16.7 A50,50 0 0 1 85,16.7" fill="none" stroke="${status==='amarelo'?colors.amarelo:'var(--border)'}" stroke-width="10" stroke-linecap="round"/>
    <path d="M85,16.7 A50,50 0 0 1 110,60" fill="none" stroke="${status==='verde'?colors.verde:'var(--border)'}" stroke-width="10" stroke-linecap="round"/>
    <line x1="60" y1="60" x2="${tip[0]}" y2="${tip[1]}" stroke="${needleColor}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="60" cy="60" r="5" fill="${needleColor}"/>
  </svg>`;
}
function fmtBytes(v){ if(!v) return ''; if(v>=1e6) return (v/1e6).toFixed(1)+' MB'; if(v>=1e3) return (v/1e3).toFixed(0)+' KB'; return v+' B'; }
function getCustoTotal(r){ return (r.recursos||[]).reduce((s,x)=>s+(parseFloat(x.qtd||1)*parseFloat(x.valorUnit||x.valor||0)),0); }
function escapeHtml(s){ if(s==null) return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }

/* ===================== STATUS REPORT — helpers ===================== */
const SR_FASES = ['Iniciação','Planejamento','Execução','Encerramento'];
const SR_CORES = {pp:'#832023', pr:'#F26868', cp:'#1A2D54', cr:'#C07A00'};
const SR_NOMES = {pp:'Prazo Previsto', pr:'Prazo Realizado', cp:'Custo Previsto', cr:'Custo Realizado'};
const brl = v => (typeof v==='number') ? v.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0}) : (v||'a definir');
function fmtK(v){
  if(v>=1e6) return 'R$ '+(v/1e6).toLocaleString('pt-BR',{maximumFractionDigits:1})+'M';
  if(v>=1e3) return 'R$ '+(v/1e3).toLocaleString('pt-BR',{maximumFractionDigits:0})+'k';
  return 'R$ '+v.toLocaleString('pt-BR',{maximumFractionDigits:0});
}
function curvaCombinada(serie){
  const temPrazo = serie.some(p=>typeof p.pp==='number'||typeof p.pr==='number');
  const temCusto = serie.some(p=>(typeof p.cp==='number'&&p.cp>0)||(typeof p.cr==='number'&&p.cr>0));
  if(!serie.length||(!temPrazo&&!temCusto)) return '<p class="sr-note">Sem medições — preencher a Curva S do projeto.</p>';
  const W=640,H=260,padL=44,padR=64,padB=36,padT=22;
  const maxP=Math.max(...serie.flatMap(p=>[p.pp,p.pr]).filter(v=>typeof v==='number'),100);
  const maxC=Math.max(...serie.flatMap(p=>[p.cp,p.cr]).filter(v=>typeof v==='number'),1);
  const x=i=>padL+i*((W-padL-padR)/Math.max(serie.length-1,1));
  const yP=v=>H-padB-(v/maxP)*(H-padB-padT);
  const yC=v=>H-padB-(v/maxC)*(H-padB-padT);
  function linha(key,cor,yfn,dash,fmt){
    const pts=serie.map((p,i)=>typeof p[key]==='number'?{x:x(i),y:yfn(p[key]),v:p[key]}:null).filter(Boolean);
    if(!pts.length) return '';
    let s=`<polyline fill="none" stroke="${cor}" stroke-width="2.6" ${dash?'stroke-dasharray="6 4"':''} points="${pts.map(p=>p.x+','+p.y).join(' ')}"/>`;
    pts.forEach(p=>{ s+=`<circle cx="${p.x}" cy="${p.y}" r="3.6" fill="${cor}"/>`; const dy=(key==='pr'||key==='cr')?16:-8; s+=`<text x="${p.x}" y="${p.y+dy}" text-anchor="middle" fill="${cor}" font-weight="600" style="font-size:9.5px">${fmt(p.v)}</text>`; });
    return s;
  }
  const grid=[0,.25,.5,.75,1].map(f=>{const yy=padT+f*(H-padB-padT); return `<line x1="${padL}" y1="${yy}" x2="${W-padR}" y2="${yy}" stroke="rgba(36,23,22,.07)"/>`;}).join('');
  const eixoP=[0,.5,1].map(f=>`<text x="${padL-6}" y="${H-padB-f*(H-padB-padT)+3}" text-anchor="end">${Math.round(maxP*f)}%</text>`).join('');
  const eixoC=temCusto?[0,.5,1].map(f=>`<text x="${W-padR+6}" y="${H-padB-f*(H-padB-padT)+3}" text-anchor="start">${fmtK(maxC*f)}</text>`).join(''):'';
  const labels=serie.map((p,i)=>`<text x="${x(i)}" y="${H-padB+16}" text-anchor="middle">${p.m}</text>`).join('');
  const fmtPct=v=>Math.round(v)+'%';
  const svg=`<svg class="sr-curve-svg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${grid}${eixoP}${eixoC}${labels}${linha('pp',SR_CORES.pp,yP,true,fmtPct)}${linha('pr',SR_CORES.pr,yP,false,fmtPct)}${temCusto?linha('cp',SR_CORES.cp,yC,true,fmtK):''}${temCusto?linha('cr',SR_CORES.cr,yC,false,fmtK):''}</svg>`;
  const leg=['pp','pr','cp','cr'].filter(k=>k[0]!=='c'||temCusto).map(k=>`<span><svg width="26" height="8"><line x1="0" y1="4" x2="26" y2="4" stroke="${SR_CORES[k]}" stroke-width="2.6" ${k==='pp'||k==='cp'?'stroke-dasharray="6 4"':''}/></svg> ${SR_NOMES[k]}</span>`).join('');
  return svg+`<div class="sr-legend">${leg}</div>`;
}

const AREAS_LIST = ['TI','Produção','Financeiro','Civil','Qualidade','RH','Comercial','Suprimentos','Logística','Jurídico','Manutenção'];

/* ===================== CRITICIDADE ===================== */
const CRITICIDADE_CRITERIOS = [
  {key:'prazo', label:'Prazo total do projeto', peso:0.20, opcoes:[{v:1,l:'Baixo — < 3 meses'},{v:2,l:'Médio — 3 a 9 meses'},{v:3,l:'Alto — > 9 meses'}]},
  {key:'custo', label:'Custo total estimado', peso:0.25, opcoes:[{v:1,l:'Baixo — < R$ 100k'},{v:2,l:'Médio — R$ 100k a 500k'},{v:3,l:'Alto — > R$ 500k'}]},
  {key:'areas', label:'Nº de áreas envolvidas', peso:0.20, opcoes:[{v:1,l:'Baixo — 1 a 2 áreas'},{v:2,l:'Médio — 3 a 4 áreas'},{v:3,l:'Alto — 5 ou mais áreas'}]},
  {key:'impacto', label:'Impacto operacional', peso:0.20, opcoes:[{v:1,l:'Baixo — Melhoria local'},{v:2,l:'Médio — Impacto em linha'},{v:3,l:'Alto — Parada / virada de planta'}]},
  {key:'aquisicao', label:'Nível de aquisição externa', peso:0.15, opcoes:[{v:1,l:'Baixo — Sem fornecedor'},{v:2,l:'Médio — Fornecedor local'},{v:3,l:'Alto — Importação / fornecedor único'}]},
];
function calcularCriticidade(vals){
  const score = CRITICIDADE_CRITERIOS.reduce((s,c)=> s + (vals[c.key]||1)*c.peso, 0);
  let label; if(score < 1.7) label='Baixa'; else if(score < 2.3) label='Média'; else label='Alta';
  return {score: Math.round(score*100)/100, label};
}
function bandaCustoAuto(total){ if(total>500000) return 3; if(total>=100000) return 2; return 1; }
function bandaAreasAuto(qtd){ if(qtd>=5) return 3; if(qtd>=3) return 2; return 1; }

function ensureCustosOI(p){
  if(!custosOI[p.id]) custosOI[p.id] = [];
  return custosOI[p.id];
}
function computeOI(o){
  const saldo = (o.atual||0) - (o.realizado||0);
  const aderencia = o.atual ? (o.realizado/o.atual*100) : null;
  const estouro = o.tap ? ((o.realizado/o.tap)-1)*100 : null;
  return {...o, saldo, aderencia, estouro};
}

/* ===================== RISCOS — classificação ===================== */
const RISCO_NIVEL = {1:'Muito Baixo',2:'Baixo',3:'Moderado',4:'Alto',5:'Muito Alto'};
const RISCO_PROB = {1:'Muito Baixa',2:'Baixa',3:'Moderada',4:'Alta',5:'Muito Alta'};
function riscoClassifInfo(grau){ if(grau<=4) return {label:'Não Significativo', bg:'#C6EFCE', color:'#006100'}; if(grau<=12) return {label:'Importante', bg:'#FFEB9C', color:'#9C6500'}; return {label:'Significativo', bg:'#FFC7CE', color:'#9C0006'}; }

/* ===================== GUID ===================== */
function guid(){ if(typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID(); return 'g'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10); }

/* ===================== CRONOGRAMA ===================== */
async function importarExcelCronograma(pid, file){
  const novas = await parseExcelCronograma(file);
  if(!novas.length) throw new Error('Nenhuma atividade encontrada no arquivo.');
  for(const a of (cronogramas[pid]||[])){ try{ await api.entities.CronogramaAtividade.delete(a.id); }catch(e){} }
  const idMap={}; const created=[];
  for(const a of novas){
    const {id:oldId, ...rest} = a;
    try{ const rec=await api.entities.CronogramaAtividade.create({...rest, projeto_id:pid}); idMap[oldId]=rec.id; created.push(rec); }
    catch(e){ idMap[oldId]=oldId; created.push({...rest, projeto_id:pid, id:oldId}); }
  }
  for(const rec of created){ if(rec.pred && idMap[rec.pred] && idMap[rec.pred]!==rec.pred){ try{ await api.entities.CronogramaAtividade.update(rec.id,{pred:idMap[rec.pred]}); rec.pred=idMap[rec.pred]; }catch(e){} } }
  cronogramas[pid] = created;
  if(anexos[pid]){ try{ await api.entities.Anexo.delete(anexos[pid].id); }catch(e){} }
  try{ anexos[pid]=await api.entities.Anexo.create({projeto_id:pid, tipo:'cronograma', nome:file.name, tamanho:file.size, data:new Date().toLocaleDateString('pt-BR'), importado:true, qtdAtividades:novas.length}); }
  catch(e){ anexos[pid]={projeto_id:pid, tipo:'cronograma', nome:file.name, tamanho:file.size, data:new Date().toLocaleDateString('pt-BR'), importado:true, qtdAtividades:novas.length}; }
  return novas.length;
}
async function exportarCronogramaExcel(p){
  const acts = computeSchedule(ensureCronograma(p));
  const rows = acts.map((a,i)=>({
    '#': i+1, 'Nome da Tarefa': a.nome||'', 'Predecessoras': a.predecessoras||'',
    'Início': a.inicioCalc||'', 'Término': a.fimCalc||'', 'Duração': a.duracao||1,
    'Nomes dos Recursos': a.responsavel||'', '% Concluída': a.progresso||0,
    '% Trab. Planejado': calcTrabPlanejado(a)??'',
    '% Trab. Concluído': calcTrabConcluido(a),
    'Início da Linha de Base': a.inicioLB||'', 'Término da Linha de Base': a.terminoLB||'',
    'SPI': calcSPI(a)??'', 'FAROL': FAROL_SPI_LABEL[calcFarolSPI(a)],
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Cronograma');
  XLSX.writeFile(wb, 'Cronograma_'+(p.codigo||p.id)+'.xlsx');
  toast('Cronograma exportado para Excel.');
}

/* ===================== PDF STATUS REPORT ===================== */
async function exportarStatusReportPDF(p){
  const src = document.getElementById('statusReportContent-'+p.id);
  if(!src){ toast('Conteúdo do Status Report não encontrado.'); return; }
  toast('Gerando PDF... aguarde.');
  try{
    const canvas = await html2canvas(src, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth(), pageH = pdf.internal.pageSize.getHeight(), margin = 8;
    const usableW = pageW - margin*2, imgH = canvas.height * usableW / canvas.width;
    pdf.setFontSize(14); pdf.setTextColor(131, 32, 35);
    pdf.text('Status Report — ' + (p.nome||'') + ' (' + (p.codigo||'') + ')', margin, 12);
    pdf.setFontSize(9); pdf.setTextColor(120);
    pdf.text('Empresa: ' + (p.emp||'-') + '  ·  Kick Off: ' + (p.kickoff||'-') + '  ·  Go Live: ' + (p.golive||'-'), margin, 17);
    pdf.setDrawColor(200); pdf.line(margin, 20, pageW-margin, 20);
    const startY = 24, firstUsable = pageH - margin - startY;
    pdf.addImage(imgData, 'PNG', margin, startY, usableW, imgH);
    if(imgH > firstUsable){ let po = firstUsable; while(po < imgH){ pdf.addPage(); pdf.addImage(imgData, 'PNG', margin, margin-po, usableW, imgH); po += (pageH-margin*2); } }
    pdf.save('Status_Report_' + (p.codigo||p.id) + '.pdf');
    toast('PDF gerado com sucesso.');
  }catch(e){ console.error(e); toast('Erro ao gerar PDF: ' + (e.message||e)); }
}

/* ===================== TAP PDF ===================== */
function exportarTAPPDF(p){
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 18, pageW = pdf.internal.pageSize.getWidth();
  const usableW = pageW - margin*2;
  let y = 20;
  pdf.setFontSize(16); pdf.setTextColor(131,32,35);
  pdf.text('Termo de Abertura do Projeto (TAP)', margin, y); y += 8;
  pdf.setFontSize(11); pdf.setTextColor(40);
  pdf.text(`${p.nome||''} — ${p.codigo||''}`, margin, y); y += 5;
  pdf.setFontSize(9); pdf.setTextColor(120);
  pdf.text(`Empresa: ${p.emp||'-'}  |  Solicitante: ${p.solicitanteNome||p.responsavel||'-'}  |  Data: ${p.dataAberturaPMO||new Date().toLocaleDateString('pt-BR')}`, margin, y); y += 4;
  pdf.setDrawColor(200); pdf.line(margin, y, pageW-margin, y); y += 6;
  const section = (titulo, texto) => {
    if(y > 265){ pdf.addPage(); y = 20; }
    pdf.setFontSize(10); pdf.setTextColor(131,32,35); pdf.setFont(undefined,'bold');
    pdf.text(titulo, margin, y); y += 5;
    pdf.setFontSize(9.5); pdf.setTextColor(40); pdf.setFont(undefined,'normal');
    const lines = pdf.splitTextToSize(texto||'a definir', usableW);
    lines.forEach(l=>{ if(y>270){pdf.addPage();y=20;} pdf.text(l, margin, y); y+=4.5; });
    y += 3;
  };
  section('Objetivo', p.objetivo);
  section('Justificativa', p.justificativa);
  section('Escopo', p.escopo);
  section('Fora de Escopo', p.foraEscopo);
  section('Critérios de Aceitação', p.criterios);
  section('Áreas Impactadas', (p.areasImpactadas||[]).join(', '));
  // Recursos
  if(y > 230){ pdf.addPage(); y = 20; }
  pdf.setFontSize(10); pdf.setTextColor(131,32,35); pdf.setFont(undefined,'bold');
  pdf.text('Custo Estimado do Projeto', margin, y); y += 5;
  pdf.setFontSize(9); pdf.setTextColor(40); pdf.setFont(undefined,'normal');
  (p.recursos||[]).forEach(r=>{
    const val = parseFloat(r.qtd||1)*parseFloat(r.valorUnit||r.valor||0);
    pdf.text(`• ${r.nome||'—'}  |  Qtd: ${r.qtd||1}  |  Unitário: ${fmtBRL(parseFloat(r.valorUnit||r.valor||0))}  |  Total: ${fmtBRL(val)}`, margin, y); y+=4.5;
  });
  const total = getCustoTotal(p);
  pdf.setFont(undefined,'bold'); pdf.text(`Total: ${fmtBRL(total)}`, margin, y); y += 6;
  if(p.aprovadorSolicitacao){ section('Aprovação', `Aprovado por ${p.aprovadorSolicitacao} em ${p.dataAprovacaoSolicitacao||'-'}`); }
  if(p.pmoAprovador){ section('Abertura PMO', `Aberto por ${p.pmoAprovador} em ${p.dataAberturaPMO||'-'} — Criticidade: ${p.criticidadeLabel||'-'} (${(p.criticidade||0).toFixed(2)})`); }
  pdf.save('TAP_'+(p.codigo||p.id)+'.pdf');
  toast('TAP exportado em PDF.');
}

const FAROL_ORDEM = {vermelho:3, amarelo:2, verde:1, cinza:0};
function calcularMetricas(p){
  const acts = computeSchedule(ensureCronograma(p));
  const totalDur = acts.reduce((s,a)=>s+(a.duracao||1),0) || 1;
  const prevPond = acts.reduce((s,a)=>s+(a.prevista||0)*(a.duracao||1),0)/totalDur;
  const realPond = acts.reduce((s,a)=>s+(a.progresso||0)*(a.duracao||1),0)/totalDur;
  const deltaPrazo = realPond - prevPond;
  let farolPrazo;
  if(deltaPrazo >= -5) farolPrazo='verde';
  else if(deltaPrazo >= -15) farolPrazo='amarelo';
  else farolPrazo='vermelho';
  const ois = ensureCustosOI(p).map(computeOI);
  const tapTotal = ois.reduce((s,o)=>s+(o.tap||0),0);
  const atualTotal = ois.reduce((s,o)=>s+(o.atual||0),0);
  const realTotal = ois.reduce((s,o)=>s+(o.realizado||0),0);
  const estouroPct = tapTotal>0 ? ((realTotal/tapTotal)-1)*100 : null;
  let farolCusto;
  if(estouroPct===null) farolCusto='cinza';
  else if(estouroPct<=2) farolCusto='verde';
  else if(estouroPct<=10) farolCusto='amarelo';
  else farolCusto='vermelho';
  const farolGeral = [farolPrazo, farolCusto].reduce((a,b)=> FAROL_ORDEM[b]>FAROL_ORDEM[a] ? b : a);
  return {prevPond:Math.round(prevPond), realPond:Math.round(realPond), deltaPrazo:Math.round(deltaPrazo), farolPrazo, tapTotal, atualTotal, realTotal, estouroPct, farolCusto, farolGeral, qtdAtividades:acts.length, qtdOIs:ois.length};
}
function recalcularFarois(){ portfolio.forEach(p=>{ const m = calcularMetricas(p); p._metricas = m; p.farol = m.farolGeral; }); }

/* ===================== CRONOGRAMA EDITÁVEL ===================== */
function addDaysISO(iso, n){ const d = new Date(iso+'T00:00:00'); d.setDate(d.getDate()+n); return toISO(d); }
function toBR(iso){ if(!iso) return 'a definir'; const [y,m,d] = iso.split('-'); return `${d}/${m}/${y}`; }
function ensureCronograma(p){ if(!cronogramas[p.id]) cronogramas[p.id] = seedCronograma(p); return cronogramas[p.id]; }
async function ensureCronogramaDB(pid){
  const list = cronogramas[pid];
  if(!list || !list.length || !list[0]._seeded) return;
  const idMap={}; const created=[];
  for(const a of list){
    const {_seeded, id:oldId, inicioCalc, fimCalc, prevista, ...rest} = a;
    try{ const rec=await api.entities.CronogramaAtividade.create({...rest, projeto_id:pid}); idMap[oldId]=rec.id; created.push(rec); }
    catch(e){ idMap[oldId]=oldId; created.push({...rest, projeto_id:pid, id:oldId}); }
  }
  for(const rec of created){ if(rec.pred && idMap[rec.pred] && idMap[rec.pred]!==rec.pred){ try{ await api.entities.CronogramaAtividade.update(rec.id,{pred:idMap[rec.pred]}); rec.pred=idMap[rec.pred]; }catch(e){} } }
  cronogramas[pid] = created;
}
function seedCronograma(p){
  const start = parseDateBR(p.dataInicio) || new Date();
  const end = parseDateBR(p.dataFim);
  const totalDays = (end && end>start) ? Math.round((end-start)/86400000) : SEED_FASES.length*15;
  const segDays = Math.max(1, Math.round(totalDays/SEED_FASES.length));
  const overall = typeof p.prazoRealizado==='number' ? p.prazoRealizado : 0;
  const startISO = toISO(start);
  const responsavel = (p.responsavel && p.responsavel!=='a definir') ? p.responsavel : '';
  const fases = SEED_FASES.map((nome,i)=>{
    const segStartPct = i/SEED_FASES.length*100, segEndPct = (i+1)/SEED_FASES.length*100;
    let progresso;
    if(overall<=segStartPct) progresso=0;
    else if(overall>=segEndPct) progresso=100;
    else progresso = Math.round((overall-segStartPct)/(segEndPct-segStartPct)*100);
    return { id: guid(), nome:(i+1)+'.0 '+nome, pred: '', inicioManual: addDaysISO(startISO, i*segDays), duracao: segDays, responsavel, progresso, _seeded:true };
  });
  for(let i=1;i<fases.length;i++) fases[i].pred = fases[i-1].id;
  return fases;
}
function computeSchedule(acts){
  const byId = {}; acts.forEach(a=>byId[a.id]=a);
  const resolved = {};
  function resolve(a, guard){
    if(resolved[a.id]) return resolved[a.id];
    let inicioISO;
    if(a.pred && byId[a.pred] && !guard.has(a.id)){ guard.add(a.id); const predDates = resolve(byId[a.pred], guard); inicioISO = addDaysISO(predDates.fim, 1); }
    else { inicioISO = a.inicioManual || toISO(new Date()); }
    const fimISO = addDaysISO(inicioISO, Math.max(1,a.duracao||1)-1);
    resolved[a.id] = {inicio:inicioISO, fim:fimISO}; return resolved[a.id];
  }
  acts.forEach(a=>resolve(a, new Set()));
  const hojeMs = new Date(toISO(new Date())+'T00:00:00').getTime();
  return acts.map(a=>{
    const inicioMs = new Date(resolved[a.id].inicio+'T00:00:00').getTime();
    const fimMs = new Date(resolved[a.id].fim+'T00:00:00').getTime();
    let prevista;
    if(hojeMs<=inicioMs) prevista=0; else if(hojeMs>=fimMs) prevista=100; else prevista=Math.round((hojeMs-inicioMs)/(fimMs-inicioMs)*100);
    return {...a, inicioCalc:resolved[a.id].inicio, fimCalc:resolved[a.id].fim, prevista};
  });
}
function buildGanttTasksFromCronograma(acts){
  if(!acts.length) return null;
  return acts.map(a=>({ id:a.id, name:a.nome, start:a.inicioCalc, end:a.fimCalc, progress:a.progresso||0, dependencies:a.pred||'', custom_class: (a.progresso||0)===100 ? 'gantt-done' : (a.progresso||0)>0 ? 'gantt-green' : 'gantt-pending' }));
}

/* ===================== SPI / FAROL ===================== */
const FAROL_SPI_LABEL = {verde:'No Prazo', amarelo:'Risco de Atraso', vermelho:'Atrasado', cinza:'A Definir'};
function calcTrabPlanejado(a){
  const today = new Date(toISO(new Date())+'T00:00:00');
  const startStr = a.inicioLB || a.inicioCalc || a.inicioManual;
  const finishStr = a.terminoLB || a.fimCalc;
  if(!startStr || !finishStr) return null;
  const start = new Date(startStr+'T00:00:00'), finish = new Date(finishStr+'T00:00:00');
  if(today <= start) return 0; if(today >= finish) return 100;
  return Math.round((today-start)/(finish-start)*100);
}
function calcTrabConcluido(a){ return a.progresso || 0; }
function calcSPI(a){ const planejado = calcTrabPlanejado(a), concluido = calcTrabConcluido(a); if(planejado === null || planejado === 0) return null; return Math.round((concluido/planejado)*100)/100; }
function calcFarolSPI(a){ const spi = calcSPI(a); if(spi === null) return 'cinza'; if(spi > 0.96) return 'verde'; if(spi > 0.92) return 'amarelo'; return 'vermelho'; }
function parseDateBR(str){ if(!str) return null; const m = String(str).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if(!m) return null; return new Date(Number(m[3]), Number(m[2])-1, Number(m[1])); }
function toISO(d){ const y=d.getFullYear(), mo=String(d.getMonth()+1).padStart(2,'0'), da=String(d.getDate()).padStart(2,'0'); return `${y}-${mo}-${da}`; }
function initGanttChart(p){
  const el = document.getElementById('gantt-'+p.id);
  if(!el) return;
  const acts = computeSchedule(ensureCronograma(p));
  const tasks = buildGanttTasksFromCronograma(acts);
  if(!tasks) return;
  if(typeof window.Gantt==='undefined'){ console.error('Frappe Gantt não carregou.'); return; }
  try{ el.innerHTML = ''; new window.Gantt(el, tasks, {view_mode:'Week',view_mode_select:true,language:'pt',readonly_progress:true,readonly_dates:true,popup_on:'hover',bar_height:22,padding:16,today_button:true}); }catch(e){ console.error('Erro Gantt:', e); }
}

/* ===================== NAV / SIDEBAR ===================== */
function renderNav(){
  const nav = document.getElementById('navContainer');
  if(!nav) return;
  const vis = getVisiblePortfolio();
  const emAndamento = vis.filter(p=>p.status==='Em andamento');
  const backlog = vis.filter(p=>!p.status || p.status==='Backlog');
  const encerrados = vis.filter(p=>p.status==='Concluído' || p.status==='Cancelado');
  const collapsed = sidebarCollapsed;

  const sidebar = document.getElementById('sidebar');
  if(sidebar){ sidebar.style.width = ''; sidebar.classList.toggle('collapsed', collapsed); }

  // Oculta brand e userBox quando recolhido
  const brandArea = document.getElementById('brandArea');
  const userBox = document.getElementById('userBox');
  if(brandArea) brandArea.style.display = collapsed ? 'none' : '';
  if(userBox) userBox.style.display = collapsed ? 'none' : '';

  if(collapsed){
    nav.innerHTML = `
      <div class="nav-icon-btn" data-action="toggle-sidebar" title="Expandir menu">${svgIcon('menu')}</div>
      <div class="nav-icon-btn ${currentView==='dashboard'?'active':''}" data-action="goto" data-view="dashboard" title="Dashboard">${svgIcon('dashboard')}</div>
      <div class="nav-icon-btn ${currentView==='solicitar'?'active':''}" data-action="goto" data-view="solicitar" title="Solicitar Projeto">${svgIcon('plus')}</div>
      ${isAdmin() ? `<div class="nav-icon-btn ${currentView==='criar'?'active':''}" data-action="goto" data-view="criar" title="Criar Projeto">${svgIcon('list')}</div>` : ''}
      ${isAdmin() ? `<div class="nav-icon-btn ${currentView==='projetos-lista'?'active':''}" data-action="goto" data-view="projetos-lista" title="Lista de Projetos">${svgIcon('folder')}</div>` : ''}
      ${isAdmin() ? `<div class="nav-icon-btn ${currentView==='artefatos'?'active':''}" data-action="goto" data-view="artefatos" title="Artefatos">${svgIcon('doc')}</div>` : ''}
      ${isAdmin() ? `<div class="nav-icon-btn ${currentView==='usuarios'?'active':''}" data-action="goto" data-view="usuarios" title="Usuários">${svgIcon('users')}</div>` : ''}
      ${isAdmin() ? `<div class="nav-icon-btn ${currentView==='equipes'?'active':''}" data-action="goto" data-view="equipes" title="Equipes">${svgIcon('groups')}</div>` : ''}
      <div class="nav-icon-btn" data-action="logout" title="Sair">${svgIcon('logout')}</div>
    `;
    return;
  }

  function projetoDotClass(p){
    const st=p.status||'Backlog';
    if(st==='Backlog') return 'cinza';
    if(st==='Concluído') return 'azul';
    if(st==='Cancelado') return 'roxa';
    const m=p._metricas||calcularMetricas(p);
    const prev=m.prevPond, real=m.realPond;
    if(!prev||prev<=0) return 'cinza';
    const spi=real/prev;
    if(spi>0.96) return 'verde';
    if(spi>=0.92) return 'amarelo';
    return 'vermelho';
  }
  function treeItem(p){ return `<div class="tree-item ${currentView==='detalhe'&&currentProjectId===p.id?'active':''}" data-action="goto-project" data-id="${p.id}"><span class="dot ${projetoDotClass(p)}"></span>${p.nome}</div>`; }

  nav.innerHTML = `
    <div class="nav-item" data-action="toggle-sidebar" style="cursor:pointer;justify-content:space-between;">${svgIcon('menu')} <span style="font-size:10px;opacity:.6;">Recolher</span></div>
    <div class="nav-item ${currentView==='dashboard'?'active':''}" data-action="goto" data-view="dashboard">${svgIcon('dashboard')} Dashboard</div>
    <div class="nav-item" data-action="toggle-tree" style="cursor:pointer;">${svgIcon('folder')} Portfólio de Projetos</div>
    <div class="tree">
      <div class="tree-group" data-action="toggle-group" data-group="ATIVOS">${treeOpen.ATIVOS?'▾':'▸'} Projetos ativos (${emAndamento.length})</div>
      ${treeOpen.ATIVOS ? emAndamento.map(treeItem).join('') : ''}
      <div class="tree-group" data-action="toggle-group" data-group="BACKLOG">${treeOpen.BACKLOG?'▾':'▸'} Projetos em backlog (${backlog.length})</div>
      ${treeOpen.BACKLOG ? backlog.map(treeItem).join('') : ''}
      <div class="tree-group" data-action="toggle-group" data-group="ENCERRADOS">${treeOpen.ENCERRADOS?'▾':'▸'} Projetos encerrados (${encerrados.length})</div>
      ${treeOpen.ENCERRADOS ? encerrados.map(treeItem).join('') : ''}
    </div>
    <div class="nav-item ${currentView==='solicitar'?'active':''}" data-action="goto" data-view="solicitar">${svgIcon('plus')} Solicitar Criação de Projeto</div>
    ${isAdmin() ? `<div class="nav-item ${currentView==='aprovar'?'active':''}" data-action="goto" data-view="aprovar">${svgIcon('check')} Aprovar Criação de Projeto ${pendentes.length ? `<span class="nav-badge">${pendentes.length}</span>` : ''}</div>` : ''}
    ${isAdmin() ? `<div class="nav-item ${currentView==='abertura'?'active':''}" data-action="goto" data-view="abertura">${svgIcon('folder')} Abertura de Projeto (PMO) ${aprovados.length ? `<span class="nav-badge">${aprovados.length}</span>` : ''}</div>` : ''}
    ${isAdmin() ? `<div class="nav-item ${currentView==='criar'?'active':''}" data-action="goto" data-view="criar">${svgIcon('plus')} Criar Projeto</div>` : ''}
    ${isAdmin() ? `<div class="nav-item ${currentView==='projetos-lista'?'active':''}" data-action="goto" data-view="projetos-lista">${svgIcon('list')} Lista de Projetos</div>` : ''}
    ${isAdmin() ? `<div class="nav-item ${currentView==='artefatos'?'active':''}" data-action="goto" data-view="artefatos">${svgIcon('doc')} Artefatos</div>` : ''}
    ${isAdmin() ? `<div class="nav-item ${currentView==='usuarios'?'active':''}" data-action="goto" data-view="usuarios">${svgIcon('users')} Usuários e Acessos${solicitacoesAcesso.filter(s=>!s.aprovado&&!s.bloqueado).length?`<span class="nav-badge">${solicitacoesAcesso.filter(s=>!s.aprovado&&!s.bloqueado).length}</span>`:''}</div>` : ''}
    ${isAdmin() ? `<div class="nav-item ${currentView==='equipes'?'active':''}" data-action="goto" data-view="equipes">${svgIcon('groups')} Equipes</div>` : ''}
    ${isAdmin() ? `<div class="nav-item ${currentView==='configuracao'?'active':''}" data-action="goto" data-view="configuracao">${svgIcon('doc')} Configuração</div>` : ''}
    <div class="nav-item" data-action="logout">${svgIcon('logout')} Sair</div>
  `;
}

/* ===================== VIEWS — DASHBOARD ===================== */
function farolDonut(){
  const vis = getVisiblePortfolio();
  const counts = {vermelho:0, amarelo:0, verde:0, cinza:0};
  vis.forEach(p=>{ counts[p.farol] = (counts[p.farol]||0)+1; });
  const total = vis.length || 1;
  const colorVar = {vermelho:'var(--color-status-bad)', amarelo:'var(--color-status-warn)', verde:'var(--color-status-ok)', cinza:'var(--color-border-control)'};
  let acc=0; const stops=[];
  ['vermelho','amarelo','verde','cinza'].forEach(k=>{ if(counts[k]>0){ const start=acc/total*360; acc+=counts[k]; const end=acc/total*360; stops.push(`${colorVar[k]} ${start}deg ${end}deg`); } });
  const fundo = stops.length ? `conic-gradient(${stops.join(', ')})` : 'var(--color-track)';
  return `<div class="donut-wrap">
    <div class="donut" style="background:${fundo}" role="img" aria-label="${vis.length} projetos no portfólio">
      <div class="donut-hole"><span class="donut-num">${vis.length}</span><span class="donut-lbl">${vis.length===1?'projeto':'projetos'}</span></div>
    </div>
    <ul class="legend">
      ${['vermelho','amarelo','verde','cinza'].map(k=>`
        <li><span class="dot ${k}"></span><b>${counts[k]}</b> ${STATUS_LABEL[k]} <span class="muted">${Math.round(counts[k]/total*100)}%</span></li>`).join('')}
    </ul>
  </div>`;
}
function custosGeralPanel(){
  const vis = getVisiblePortfolio();
  const totals = vis.reduce((acc,p)=>{ acc.tap += p._metricas.tapTotal; acc.atual += p._metricas.atualTotal; acc.real += p._metricas.realTotal; return acc; }, {tap:0, atual:0, real:0});
  const cmax = Math.max(totals.tap, totals.atual, totals.real, 1);
  const bar = (lbl,v,cls) => `<div class="sr-cmp-row ${cls}"><span>${lbl}</span><div class="sr-track"><div class="sr-fill" style="width:${v/cmax*100}%"></div></div><span class="sr-val">${fmtK(v)}</span></div>`;
  return `${bar('Orçamento TAP', totals.tap, 'tap')}${bar('Custo Previsto', totals.atual, '')}${bar('Realizado', totals.real, 'real')}`;
}
function viewDashboard(){
  const atencao = getVisiblePortfolio().filter(p=>p.farol==='vermelho'||p.farol==='amarelo');
  return `
    <h1 class="view-title">Dashboard</h1>
    <div class="view-sub">Como está o portfólio de projetos hoje.</div>
    <div class="row2">
      <section class="panel"><h3>Faróis do portfólio</h3>${farolDonut()}</section>
      <section class="panel"><h3>Custos do portfólio</h3>${custosGeralPanel()}</section>
    </div>
    <section class="panel">
      <h3>Pontos de atenção</h3>
      ${atencao.length ? atencao.map(p=>`
        <div class="doc-row clickable" data-action="goto-project" data-id="${p.id}" tabindex="0" role="link">
          <div><span class="doc-name">${escapeHtml(p.nome)}</span>${p.justificativa ? `<div class="doc-meta">${escapeHtml(p.justificativa)}</div>` : ''}</div>
          <span class="farol-pill ${p.farol}"><span class="dot ${p.farol}"></span>${STATUS_LABEL[p.farol]}</span>
        </div>`).join('') : '<div class="empty">Nenhum projeto em atenção ou atrasado. Os que precisarem de ação aparecem aqui.</div>'}
    </section>
  `;
}

/* ===================== LISTA DE PROJETOS (admin) ===================== */
function viewProjetosLista(){
  if(!isAdmin()) return '<div class="empty">Acesso restrito a administradores.</div>';
  const f = projetosFiltros || {};
  const norm = v => (v==null?'':String(v)).toLowerCase().trim();
  const toD = s => { if(!s) return null; const m=String(s).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/); if(m) return new Date(+m[1],+m[2]-1,+m[3]); return parseDateBR(s); };
  const filtered = portfolio.filter(p=>{
    if(f.codigo && !norm(p.codigo).includes(norm(f.codigo))) return false;
    if(f.nome && !norm(p.nome).includes(norm(f.nome))) return false;
    if(f.empresa && norm(p.emp||p.empresa)!==norm(f.empresa)) return false;
    if(f.responsavel && norm(p.responsavel)!==norm(f.responsavel)) return false;
    if(f.fase && norm(p.faseAtual)!==norm(f.fase)) return false;
    if(f.status && norm(p.status||'Backlog')!==norm(f.status)) return false;
    if(f.farol && norm(p.farol)!==norm(f.farol)) return false;
    const di=parseDateBR(p.dataInicio), df=parseDateBR(p.dataFim);
    if(f.inicioDe){ const d=toD(f.inicioDe); if(!di||!d||di<d) return false; }
    if(f.inicioAte){ const d=toD(f.inicioAte); if(!di||!d||di>d) return false; }
    if(f.fimDe){ const d=toD(f.fimDe); if(!df||!d||df<d) return false; }
    if(f.fimAte){ const d=toD(f.fimAte); if(!df||!d||df>d) return false; }
    return true;
  }).sort((a,b)=>(a.codigo||'').localeCompare(b.codigo||''));
  const pageSize=15;
  const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
  if(projetosPage>=totalPages) projetosPage=totalPages-1;
  if(projetosPage<0) projetosPage=0;
  const pageItems=filtered.slice(projetosPage*pageSize,(projetosPage+1)*pageSize);
  const statusBadge=(s)=>{ const cls=s==='Concluído'?'verde':s==='Cancelado'?'vermelho':s==='Em andamento'?'amarelo':'cinza'; return `<span class="farol-pill ${cls}"><span class="dot ${cls}"></span>${escapeHtml(s||'Backlog')}</span>`; };
  const sel=(opts,val,ph)=>`<option value="">${ph}</option>`+opts.map(o=>`<option value="${escapeHtml(o)}" ${norm(o)===norm(val)?'selected':''}>${escapeHtml(o)}</option>`).join('');
  const empresas=[...new Set(portfolio.map(p=>p.emp||p.empresa).filter(Boolean))];
  const resps=[...new Set(portfolio.map(p=>p.responsavel).filter(Boolean))];
  const fases=[...new Set(portfolio.map(p=>p.faseAtual).filter(Boolean))];
  const farolOpts=['verde','amarelo','vermelho','cinza'];
  const statusOpts=['Backlog','Em andamento','Concluído','Cancelado'];
  const enterKb="if(event.key==='Enter'){event.preventDefault();window.__aplicarFiltrosProjetos();}";
  const filtrosPanel = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:12px;">
      <div class="field" style="margin:0;"><label>Código</label><input type="text" id="filtroCodigo" value="${escapeHtml(f.codigo||'')}" placeholder="Buscar..." onkeydown="${enterKb}"></div>
      <div class="field" style="margin:0;"><label>Nome</label><input type="text" id="filtroNome" value="${escapeHtml(f.nome||'')}" placeholder="Buscar..." onkeydown="${enterKb}"></div>
      <div class="field" style="margin:0;"><label>Empresa</label><select id="filtroEmpresa">${sel(empresas,f.empresa,'Todas')}</select></div>
      <div class="field" style="margin:0;"><label>Responsável</label><select id="filtroResp">${sel(resps,f.responsavel,'Todos')}</select></div>
      <div class="field" style="margin:0;"><label>Fase</label><select id="filtroFase">${sel(fases,f.fase,'Todas')}</select></div>
      <div class="field" style="margin:0;"><label>Status</label><select id="filtroStatus">${sel(statusOpts,f.status,'Todos')}</select></div>
      <div class="field" style="margin:0;"><label>Farol</label><select id="filtroFarol"><option value="">Todos</option>${farolOpts.map(x=>`<option value="${x}" ${norm(x)===norm(f.farol)?'selected':''}>${STATUS_LABEL[x]}</option>`).join('')}</select></div>
      <div class="field" style="margin:0;"><label>Início (de)</label><input type="date" id="filtroInicioDe" value="${escapeHtml(f.inicioDe||'')}"></div>
      <div class="field" style="margin:0;"><label>Início (até)</label><input type="date" id="filtroInicioAte" value="${escapeHtml(f.inicioAte||'')}"></div>
      <div class="field" style="margin:0;"><label>Fim (de)</label><input type="date" id="filtroFimDe" value="${escapeHtml(f.fimDe||'')}"></div>
      <div class="field" style="margin:0;"><label>Fim (até)</label><input type="date" id="filtroFimAte" value="${escapeHtml(f.fimAte||'')}"></div>
    </div>
    <div style="display:flex;gap:8px;margin-top:12px;">
      <button class="btn btn-primary btn-sm" data-action="aplicar-filtros-projetos">Aplicar Filtros</button>
      <button class="btn btn-ghost btn-sm" data-action="limpar-filtros-projetos">Limpar Filtros</button>
    </div>`;
  const pagControls = filtered.length > pageSize ? `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">
      <span style="font-size:12.5px;color:var(--ink-soft);">Página ${projetosPage+1} de ${totalPages} · ${filtered.length} projeto(s)</span>
      <div style="display:flex;gap:6px;">
        <button class="btn btn-ghost btn-sm" data-action="projetos-page-prev" ${projetosPage===0?'disabled style="opacity:.5;cursor:not-allowed;"':''}>← Anterior</button>
        <button class="btn btn-ghost btn-sm" data-action="projetos-page-next" ${projetosPage>=totalPages-1?'disabled style="opacity:.5;cursor:not-allowed;"':''}>Próxima →</button>
      </div>
    </div>` : `<div style="margin-top:12px;font-size:12.5px;color:var(--ink-soft);">${filtered.length} projeto(s)</div>`;
  return `
    <div class="view-title">Lista de Projetos</div>
    <div class="view-sub">Compilado de todos os projetos e seus códigos — somente administradores</div>
    <div class="panel">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <h3 style="margin:0;">Projetos (${filtered.length})</h3>
        <button class="btn btn-ghost btn-sm" data-action="toggle-filtros-projetos">${projetosFiltrosOpen?'▾ Ocultar Filtros':'▸ Filtros'}</button>
      </div>
      ${projetosFiltrosOpen?filtrosPanel:''}
      <table class="list" style="margin-top:14px;">
        <tr><th>Código</th><th>Nome</th><th>Empresa</th><th>Responsável</th><th>Fase</th><th>Status</th><th>Farol</th><th>Início</th><th>Fim</th></tr>
        ${pageItems.length ? pageItems.map(p=>`<tr class="clickable" data-action="goto-project" data-id="${p.id}">
          <td><b>${p.codigo||'—'}</b></td>
          <td>${p.nome}</td>
          <td>${p.emp||'—'}</td>
          <td>${p.responsavel||'—'}</td>
          <td>${p.faseAtual||'—'}</td>
          <td>${statusBadge(p.status)}</td>
          <td><span class="farol-pill ${p.farol}"><span class="dot ${p.farol}"></span>${STATUS_LABEL[p.farol]}</span></td>
          <td>${p.dataInicio||'—'}</td>
          <td>${p.dataFim||'—'}</td>
        </tr>`).join('') : '<tr><td colspan="9" style="color:var(--ink-soft);">Nenhum projeto encontrado com os filtros aplicados.</td></tr>'}
      </table>
      ${pagControls}
    </div>
  `;
}

/* ===================== VIEW SOLICITAR ===================== */
function viewSolicitar(){
  const d = formSolicitarDraft || {};
  const areasSel = d.areasImpactadas || [];
  const recursoRows = formRecursos.map((r,i)=>`
    <tr>
      <td><input type="text" value="${escapeHtml(r.nome||'')}" placeholder="Ex.: Robô de solda" oninput="window.__updRecurso(${i},'nome',this.value)"></td>
      <td><input type="number" min="1" step="1" value="${r.qtd||1}" oninput="window.__updRecurso(${i},'qtd',this.value)" style="width:60px;text-align:right;"></td>
      <td><input type="number" step="0.01" value="${r.valorUnit||0}" oninput="window.__updRecurso(${i},'valorUnit',this.value)" style="width:110px;text-align:right;"></td>
      <td style="text-align:right;font-size:12px;font-weight:bold;" id="rec-val-${i}">${fmtBRL(parseFloat(r.qtd||1)*parseFloat(r.valorUnit||0))}</td>
      <td><button type="button" class="btn-del" data-action="del-recurso" data-ridx="${i}" title="Remover">✕</button></td>
    </tr>`).join('');
  const total = formRecursos.reduce((s,r)=>s+parseFloat(r.qtd||1)*parseFloat(r.valorUnit||0),0);
  return `
    <div class="view-title">Solicitar Criação de Projeto</div>
    <div class="view-sub">Termo de Abertura simplificado — sua solicitação seguirá para aprovação do PMO</div>
    <div class="panel">
      <form id="formSolicitar">
        <div class="field"><label>Nome do Projeto <span class="req">*</span></label><input type="text" name="nome" value="${d.nome||''}" required></div>
        <div class="row2">
          <div class="field"><label>Empresa <span class="req">*</span></label><select name="empresa" required><option value="">Selecione</option><option ${d.empresa==='Empresa A'?'selected':''}>Empresa A</option><option ${d.empresa==='Empresa B'?'selected':''}>Empresa B</option></select></div>
          <div class="field"><label>Tipo de Projeto <span class="req">*</span></label><select name="tipoProjeto" required><option value="">Selecione</option><option value="NEGOCIO" ${d.tipoProjeto==='NEGOCIO'?'selected':''}>Negócio</option><option value="TI" ${d.tipoProjeto==='TI'?'selected':''}>TI</option></select></div>
        </div>
        <div class="row2">
          <div class="field"><label>Nome do Solicitante <span class="req">*</span></label><input type="text" name="solicitanteNome" value="${d.solicitanteNome||''}" required></div>
          <div class="field"><label>E-mail do Solicitante <span class="req">*</span></label><input type="email" name="solicitanteEmail" value="${d.solicitanteEmail||''}" required></div>
        </div>
        <div class="field"><label>Área Solicitante <span class="req">*</span></label><input type="text" name="areaSolicitante" value="${d.areaSolicitante||''}" required></div>
        <div class="field"><label>Objetivo do Projeto <span class="req">*</span></label><textarea name="objetivo" required>${d.objetivo||''}</textarea></div>
        <div class="row2">
          <div class="field"><label>Escopo do Projeto <span class="req">*</span></label><textarea name="escopo" required>${d.escopo||''}</textarea></div>
          <div class="field"><label>Fora de Escopo do Projeto</label><textarea name="foraEscopo">${d.foraEscopo||''}</textarea></div>
        </div>
        <div class="field">
          <label>Custo Estimado do Projeto</label>
          <table class="list cron-table" style="margin-bottom:8px;">
            <tr><th>Recurso / Item</th><th style="width:70px;">Qtd</th><th style="width:130px;">Custo Unitário (R$)</th><th style="width:130px;">Valor Total (R$)</th><th></th></tr>
            ${recursoRows}
          </table>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <button type="button" class="btn btn-ghost btn-sm" data-action="add-recurso">+ Adicionar Item</button>
            <div style="font-size:13px;">Total estimado: <b id="recursoTotalDisplay">${fmtBRL(total)}</b></div>
          </div>
        </div>
        <div class="field"><label>Justificativa / Problema a Resolver <span class="req">*</span></label><textarea name="justificativa" required>${d.justificativa||''}</textarea></div>
        <div class="field"><label>Critérios de Aceitação do Projeto <span class="req">*</span></label><textarea name="criterios" required>${d.criterios||''}</textarea></div>
        <div class="field">
          <label>Áreas Impactadas</label>
          <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:13px;font-weight:normal;text-transform:none;letter-spacing:0;">
            ${AREAS_LIST.map(a=>`<label style="display:flex;align-items:center;gap:6px;font-weight:normal;text-transform:none;"><input type="checkbox" name="areasImpactadas" value="${a}" ${areasSel.includes(a)?'checked':''} style="width:auto;"> ${a}</label>`).join('')}
          </div>
        </div>
        <button class="btn btn-primary" type="submit">Enviar Solicitação</button>
      </form>
    </div>
  `;
}

function viewAprovar(){
  return `
    <div class="view-title">Aprovar Criação de Projeto</div>
    <div class="view-sub">${pendentes.length} solicitação(ões) pendente(s) — Termo de Abertura</div>
    ${pendentes.length ? pendentes.map(r=>`
      <div class="req-card">
        <div class="req-top"><div><div class="req-nome">${r.nome}</div>
          <div class="req-meta">${r.empresa} • ${r.tipoProjeto==='NEGOCIO'?'Negócio':'TI'} • Área: ${r.areaSolicitante} • Aberto em ${r.dataAbertura}</div>
          <div class="req-meta">Solicitante: ${r.solicitanteNome} (${r.solicitanteEmail})</div></div></div>
        <div class="req-body"><b>Objetivo:</b> ${r.objetivo}<br><b>Escopo:</b> ${r.escopo}<br><b>Justificativa:</b> ${r.justificativa}<br><b>Áreas:</b> ${(r.areasImpactadas||[]).join(', ')||'nenhuma'}</div>
        <div class="req-body"><b>Custo Estimado:</b>
          <table class="list" style="margin-top:8px;">
            <tr><th>Item</th><th style="text-align:right;">Qtd</th><th style="text-align:right;">Unitário (R$)</th><th style="text-align:right;">Total (R$)</th></tr>
            ${(r.recursos||[]).map(rec=>`<tr><td>${rec.nome}</td><td style="text-align:right;">${rec.qtd||1}</td><td style="text-align:right;">${fmtBRL(parseFloat(rec.valorUnit||rec.valor||0))}</td><td style="text-align:right;">${fmtBRL(parseFloat(rec.qtd||1)*parseFloat(rec.valorUnit||rec.valor||0))}</td></tr>`).join('')}
            <tr><td colspan="3" style="font-weight:bold;">Total</td><td style="text-align:right;font-weight:bold;">${fmtBRL(getCustoTotal(r))}</td></tr>
          </table>
        </div>
        <div class="field" style="max-width:320px;margin-top:14px;"><label>Aprovador (nome) <span class="req">*</span></label><input type="text" id="aprovador-${r.id}" placeholder="Nome de quem está aprovando"></div>
        <div class="req-actions">
          <button class="btn btn-approve btn-sm" data-action="aprovar" data-id="${r.id}">Aprovar</button>
          <button class="btn btn-reject btn-sm" data-action="reprovar" data-id="${r.id}">Reprovar</button>
        </div>
      </div>`).join('') : '<div class="panel"><div class="empty">Nenhuma solicitação pendente.</div></div>'}
  `;
}

function viewAberturaPMO(){
  return `
    <div class="view-title">Abertura de Projeto pelo PMO</div>
    <div class="view-sub">${aprovados.length} projeto(s) aprovado(s) aguardando abertura formal</div>
    ${aprovados.length ? aprovados.map(r=>{
      const st = aberturaState[r.id] || (aberturaState[r.id] = {codigo:'', prazo:1, impacto:1, aquisicao:1, pmoAprovador:'', equipe_id:'', status:'Backlog'});
      const custoTotal = getCustoTotal(r);
      const custoBand = bandaCustoAuto(custoTotal), areasBand = bandaAreasAuto((r.areasImpactadas||[]).length);
      const crit = calcularCriticidade({prazo:st.prazo, custo:custoBand, areas:areasBand, impacto:st.impacto, aquisicao:st.aquisicao});
      const critCor = crit.label==='Alta' ? 'var(--vermelho)' : crit.label==='Média' ? 'var(--amarelo)' : 'var(--verde)';
      return `<div class="req-card">
        <div class="req-top"><div><div class="req-nome">${r.nome}</div>
          <div class="req-meta">${r.empresa} • Aprovado por ${r.aprovador} em ${r.dataAprovacao}</div></div></div>
        <div class="row2" style="margin-top:14px;">
          <div class="field"><label>Código do Projeto <span class="req">*</span></label><input type="text" placeholder="Ex.: PRJ-2026-XX" data-draft-id="${r.id}" data-draft-field="codigo" value="${st.codigo}"></div>
          <div class="field"><label>Nome do PMO Aprovador <span class="req">*</span></label><input type="text" data-draft-id="${r.id}" data-draft-field="pmoAprovador" value="${st.pmoAprovador}"></div>
        </div>
        <div class="field"><label>Equipe</label><select data-draft-id="${r.id}" data-draft-field="equipe_id"><option value="">Nenhuma</option>${equipes.map(eq=>`<option value="${eq.id}" ${st.equipe_id===eq.id?'selected':''}>${eq.nome}</option>`).join('')}</select></div>
        <div class="field"><label>Status</label><select data-draft-id="${r.id}" data-draft-field="status"><option value="Backlog" ${st.status==='Backlog'?'selected':''}>Backlog</option><option value="Em andamento" ${st.status==='Em andamento'?'selected':''}>Em andamento</option><option value="Concluído" ${st.status==='Concluído'?'selected':''}>Concluído</option><option value="Cancelado" ${st.status==='Cancelado'?'selected':''}>Cancelado</option></select></div>
        <h3 style="font-size:12.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:18px 0 10px;">Cálculo de Criticidade</h3>
        <table class="list" style="font-size:12px;">
          <tr><th>Critério</th><th>Peso</th><th>Classificação</th></tr>
          <tr><td>Prazo total</td><td>20%</td><td><select data-draft-id="${r.id}" data-draft-field="prazo">${CRITICIDADE_CRITERIOS[0].opcoes.map(o=>`<option value="${o.v}" ${st.prazo==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
          <tr><td>Custo estimado</td><td>25%</td><td style="color:var(--ink-soft);">${fmtBRL(custoTotal)} → automático</td></tr>
          <tr><td>Nº de áreas</td><td>20%</td><td style="color:var(--ink-soft);">${(r.areasImpactadas||[]).length} área(s) → automático</td></tr>
          <tr><td>Impacto operacional</td><td>20%</td><td><select data-draft-id="${r.id}" data-draft-field="impacto">${CRITICIDADE_CRITERIOS[3].opcoes.map(o=>`<option value="${o.v}" ${st.impacto==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
          <tr><td>Aquisição externa</td><td>15%</td><td><select data-draft-id="${r.id}" data-draft-field="aquisicao">${CRITICIDADE_CRITERIOS[4].opcoes.map(o=>`<option value="${o.v}" ${st.aquisicao==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
        </table>
        <div style="margin-top:10px;font-size:13px;">Criticidade: <b style="color:${critCor};">${crit.score.toFixed(2)} — ${crit.label}</b></div>
        <div class="req-actions">
          <button class="btn btn-primary btn-sm" data-action="abrir-projeto" data-id="${r.id}">Confirmar Abertura</button>
          <button class="btn btn-reject btn-sm" data-action="reprovar-aprovado" data-id="${r.id}">Reprovar</button>
        </div>
      </div>`;
    }).join('') : '<div class="panel"><div class="empty">Nenhum projeto aprovado aguardando abertura.</div></div>'}
  `;
}

function viewCriarProjeto(){
  if(!isAdmin()) return '<div class="empty">Acesso restrito a administradores.</div>';
  const d = formSolicitarDraft || {};
  const st = criarState;
  const areasSel = d.areasImpactadas || [];
  const recursoRows = formRecursos.map((r,i)=>`
    <tr>
      <td><input type="text" value="${escapeHtml(r.nome||'')}" placeholder="Ex.: Equipamento" oninput="window.__updRecurso(${i},'nome',this.value)"></td>
      <td><input type="number" min="1" step="1" value="${r.qtd||1}" oninput="window.__updRecurso(${i},'qtd',this.value)" style="width:60px;text-align:right;"></td>
      <td><input type="number" step="0.01" value="${r.valorUnit||0}" oninput="window.__updRecurso(${i},'valorUnit',this.value)" style="width:110px;text-align:right;"></td>
      <td style="text-align:right;font-size:12px;font-weight:bold;">${fmtBRL(parseFloat(r.qtd||1)*parseFloat(r.valorUnit||0))}</td>
      <td><button type="button" class="btn-del" data-action="del-recurso" data-ridx="${i}" title="Remover">✕</button></td>
    </tr>`).join('');
  const totalRecursos = formRecursos.reduce((s,r)=>s+parseFloat(r.qtd||1)*parseFloat(r.valorUnit||0),0);
  const custoBand = bandaCustoAuto(totalRecursos), areasBand = bandaAreasAuto(areasSel.length);
  const crit = calcularCriticidade({prazo:st.prazo, custo:custoBand, areas:areasBand, impacto:st.impacto, aquisicao:st.aquisicao});
  const critCor = crit.label==='Alta' ? 'var(--vermelho)' : crit.label==='Média' ? 'var(--amarelo)' : 'var(--verde)';
  return `
    <div class="view-title">Criar Projeto</div>
    <div class="view-sub">Criação direta pelo PMO — somente administradores</div>
    <div class="panel">
      <form id="formCriar">
        <div class="field"><label>Nome do Projeto <span class="req">*</span></label><input type="text" name="nome" value="${d.nome||''}" required></div>
        <div class="row2">
          <div class="field"><label>Empresa <span class="req">*</span></label><select name="empresa" required><option value="">Selecione</option><option ${d.empresa==='Empresa A'?'selected':''}>Empresa A</option><option ${d.empresa==='Empresa B'?'selected':''}>Empresa B</option></select></div>
          <div class="field"><label>Tipo <span class="req">*</span></label><select name="tipoProjeto" required><option value="">Selecione</option><option value="NEGOCIO" ${d.tipoProjeto==='NEGOCIO'?'selected':''}>Negócio</option><option value="TI" ${d.tipoProjeto==='TI'?'selected':''}>TI</option></select></div>
        </div>
        <div class="row2">
          <div class="field"><label>Responsável / Solicitante <span class="req">*</span></label><input type="text" name="solicitanteNome" value="${d.solicitanteNome||''}" required></div>
          <div class="field"><label>E-mail <span class="req">*</span></label><input type="email" name="solicitanteEmail" value="${d.solicitanteEmail||''}" required></div>
        </div>
        <div class="field"><label>Área Solicitante <span class="req">*</span></label><input type="text" name="areaSolicitante" value="${d.areaSolicitante||''}" required></div>
        <div class="field"><label>Objetivo do Projeto <span class="req">*</span></label><textarea name="objetivo" required>${d.objetivo||''}</textarea></div>
        <div class="row2">
          <div class="field"><label>Escopo <span class="req">*</span></label><textarea name="escopo" required>${d.escopo||''}</textarea></div>
          <div class="field"><label>Fora de Escopo</label><textarea name="foraEscopo">${d.foraEscopo||''}</textarea></div>
        </div>
        <div class="field">
          <label>Custo Estimado</label>
          <table class="list cron-table" style="margin-bottom:8px;">
            <tr><th>Item</th><th style="width:70px;">Qtd</th><th style="width:130px;">Custo Unitário (R$)</th><th style="width:130px;">Total (R$)</th><th></th></tr>
            ${recursoRows}
          </table>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <button type="button" class="btn btn-ghost btn-sm" data-action="add-recurso">+ Adicionar Item</button>
            <div style="font-size:13px;">Total: <b id="recursoTotalDisplay">${fmtBRL(totalRecursos)}</b></div>
          </div>
        </div>
        <div class="field"><label>Justificativa <span class="req">*</span></label><textarea name="justificativa" required>${d.justificativa||''}</textarea></div>
        <div class="field"><label>Critérios de Aceitação <span class="req">*</span></label><textarea name="criterios" required>${d.criterios||''}</textarea></div>
        <div class="field"><label>Áreas Impactadas</label>
          <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:13px;font-weight:normal;text-transform:none;letter-spacing:0;">
            ${AREAS_LIST.map(a=>`<label style="display:flex;align-items:center;gap:6px;font-weight:normal;text-transform:none;"><input type="checkbox" name="areasImpactadas" value="${a}" ${areasSel.includes(a)?'checked':''} style="width:auto;"> ${a}</label>`).join('')}
          </div>
        </div>
        <h3 style="font-size:12.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:24px 0 14px;">Abertura do Projeto (PMO)</h3>
        <div class="row2">
          <div class="field"><label>Código do Projeto <span class="req">*</span></label><input type="text" placeholder="Ex.: PRJ-SEG-2026-XX" data-criar-field="codigo" value="${st.codigo}"></div>
          <div class="field"><label>Nome do PMO Aprovador <span class="req">*</span></label><input type="text" data-criar-field="pmoAprovador" value="${st.pmoAprovador}"></div>
        </div>
        <div class="field"><label>Status</label><select data-criar-field="status"><option value="Backlog" ${st.status==='Backlog'?'selected':''}>Backlog</option><option value="Em andamento" ${st.status==='Em andamento'?'selected':''}>Em andamento</option><option value="Concluído" ${st.status==='Concluído'?'selected':''}>Concluído</option><option value="Cancelado" ${st.status==='Cancelado'?'selected':''}>Cancelado</option></select></div>
        <div class="field"><label>Equipe</label><select data-criar-field="equipe_id"><option value="">Nenhuma</option>${equipes.map(eq=>`<option value="${eq.id}" ${st.equipe_id===eq.id?'selected':''}>${eq.nome}</option>`).join('')}</select></div>
        <table class="list" style="font-size:12px;margin-top:12px;">
          <tr><th>Critério</th><th>Peso</th><th>Classificação</th></tr>
          <tr><td>Prazo total</td><td>20%</td><td><select data-criar-field="prazo">${CRITICIDADE_CRITERIOS[0].opcoes.map(o=>`<option value="${o.v}" ${st.prazo==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
          <tr><td>Custo</td><td>25%</td><td style="color:var(--ink-soft);">${fmtBRL(totalRecursos)} → automático</td></tr>
          <tr><td>Nº de áreas</td><td>20%</td><td style="color:var(--ink-soft);">${areasSel.length} área(s) → automático</td></tr>
          <tr><td>Impacto operacional</td><td>20%</td><td><select data-criar-field="impacto">${CRITICIDADE_CRITERIOS[3].opcoes.map(o=>`<option value="${o.v}" ${st.impacto==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
          <tr><td>Aquisição externa</td><td>15%</td><td><select data-criar-field="aquisicao">${CRITICIDADE_CRITERIOS[4].opcoes.map(o=>`<option value="${o.v}" ${st.aquisicao==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
        </table>
        <div style="margin-top:10px;font-size:13px;">Criticidade: <b style="color:${critCor};">${crit.score.toFixed(2)} — ${crit.label}</b></div>
        <button class="btn btn-primary" type="submit" style="margin-top:18px;">Criar Projeto</button>
      </form>
    </div>
  `;
}

function viewArtefatos(){
  const docs = [
    {nome:'Plano de Projeto', codigo:'DOC-002', desc:'Consolida Iniciação e Planejamento — objetivo, escopo, riscos, cronograma macro, orçamento e plano de comunicação.'},
    {nome:'Termo de Abertura do Projeto (TAP)', codigo:'DOC-001', desc:'Formaliza a solicitação de criação de projeto antes da aprovação do PMO.'},
  ];
  return `
    <div class="view-title">Artefatos</div>
    <div class="view-sub">Modelos e formulários padrão do PMO — documentos para download</div>
    ${docs.map(d=>`<div class="artefato-card"><div class="a-top"><span>${d.nome}</span><span class="a-code">${d.codigo}</span></div><div class="a-desc">${d.desc}</div></div>`).join('')}
  `;
}

async function loadUsers(){ try{ usersList = await api.entities.User.list(); }catch(e){ usersList = []; } }

function viewEquipes(){
  if(!isAdmin()) return '<div class="empty">Acesso restrito a administradores.</div>';
  return `
    <div class="view-title">Equipes</div>
    <div class="view-sub">Grupos de usuários — projetos vinculados a uma equipe são visíveis aos membros (padrão)</div>
    <div class="panel">
      <h3>Nova Equipe</h3>
      <form id="formEquipe">
        <div class="row2">
          <div class="field"><label>Nome <span class="req">*</span></label><input type="text" name="nome" required></div>
          <div class="field"><label>Descrição</label><input type="text" name="descricao"></div>
        </div>
        <button class="btn btn-primary" type="button" data-action="criar-equipe">Criar Equipe</button>
      </form>
    </div>
    ${equipes.length ? equipes.map(eq=>{
      const membros = equipeMembros[eq.id] || [];
      const projs = portfolio.filter(p => p.equipe_id === eq.id);
      return `<div class="panel">
        <div class="sr-head"><h3 style="margin:0;">${escapeHtml(eq.nome)}</h3>
          <button class="btn-del" data-action="del-equipe" data-eid="${eq.id}" title="Excluir equipe">✕</button>
        </div>
        ${eq.descricao ? `<div class="sr-sub">${escapeHtml(eq.descricao)}</div>` : ''}
        <div style="margin-top:10px;"><b style="font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);">Membros (${membros.length})</b>
          ${membros.length ? membros.map(email=>`<div class="doc-row"><span class="doc-name">${email}</span><button class="btn-del" data-action="del-membro-equipe" data-eid="${eq.id}" data-email="${email}">✕</button></div>`).join('') : '<div class="empty" style="text-align:left;padding:4px 0;">Nenhum membro.</div>'}
          <div class="field" style="display:flex;gap:8px;align-items:flex-end;margin-top:10px;">
            <div style="flex:1;"><label>Adicionar membro (e-mail)</label><input type="email" id="novoMembro-${eq.id}" placeholder="ex.: usuario@empresa.com"></div>
            <button class="btn btn-primary btn-sm" data-action="add-membro-equipe" data-eid="${eq.id}">Adicionar</button>
          </div>
        </div>
        <div style="margin-top:14px;"><b style="font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);">Projetos Vinculados (${projs.length})</b>
          ${projs.length ? projs.map(p=>`<div class="doc-row clickable" data-action="goto-project" data-id="${p.id}"><span class="doc-name">${p.codigo||''} — ${p.nome}</span></div>`).join('') : '<div class="empty" style="text-align:left;padding:4px 0;">Nenhum projeto vinculado.</div>'}
        </div>
      </div>`;
    }).join('') : '<div class="panel"><div class="empty">Nenhuma equipe cadastrada.</div></div>'}
  `;
}

function viewUsuarioConfig(){
  if(!isAdmin()) return '<div class="empty">Acesso restrito a administradores.</div>';
  const u = usersList.find(x => (x.email||'').toLowerCase().trim() === configUserEmail);
  if(!u) return '<div class="empty">Usuário não encontrado. <button class="btn btn-ghost btn-sm" data-action="voltar-usuarios">Voltar</button></div>';
  const verEquipe = u.verProjetosEquipe !== false;
  const abas = Array.isArray(u.abasVisiveis) && u.abasVisiveis.length ? u.abasVisiveis : ['informacao','cronograma','riscos','diario','statusreport','aumentocusto'];
  const todasAbas = [
    {k:'informacao', l:'Informação'}, {k:'cronograma', l:'Cronograma'}, {k:'riscos', l:'Riscos'},
    {k:'diario', l:'Diário de Bordo'}, {k:'statusreport', l:'Status Report'},
    {k:'custos', l:'Custos'}, {k:'calculo', l:'Cálculo'}, {k:'aumentocusto', l:'Aumento de Custo'},
  ];
  return `
    <div class="view-title">Configurar Acesso — ${getRealName(u)}</div>
    <div class="view-sub">${u.email} · ${u.role==='admin'?'Administrador (acesso total)':'Usuário Comum'}</div>
    ${u.role!=='admin' ? `
    <div class="panel">
      <h3>Nível de Acesso</h3>
      <div class="field"><label>Role</label><select id="cfgRole"><option value="user">Usuário Comum</option><option value="admin">Administrador</option></select></div>
      <div class="sr-sub">Promover a Administrador concede acesso total ao sistema. Não é possível alterar o nível de outro administrador.</div>
    </div>` : ''}
    <div class="panel">
      <h3>Visibilidade de Projetos</h3>
      <label style="display:flex;align-items:center;gap:8px;font-weight:normal;text-transform:none;letter-spacing:0;font-size:13px;">
        <input type="checkbox" id="cfgVerEquipe" ${verEquipe?'checked':''} style="width:auto;"> Ver projetos da equipe (além dos próprios)
      </label>
      <div class="sr-sub" style="margin-top:6px;">Desmarcado: o usuário vê apenas os projetos em que está alocado como participante.</div>
    </div>
    <div class="panel">
      <h3>Abas Visíveis no Projeto</h3>
      <div class="sr-sub">Marque as abas que este usuário pode ver. (Documentos é controlado por projeto, na aba Informação.)</div>
      <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px;">
        ${todasAbas.map(t=>`<label style="display:flex;align-items:center;gap:8px;font-weight:normal;text-transform:none;letter-spacing:0;font-size:13px;"><input type="checkbox" class="cfgAba" value="${t.k}" ${abas.includes(t.k)?'checked':''} style="width:auto;"> ${t.l}</label>`).join('')}
      </div>
    </div>
    <div style="display:flex;gap:8px;">
      <button class="btn btn-primary" data-action="salvar-config-usuario" data-email="${u.email}">Salvar</button>
      <button class="btn btn-ghost" data-action="voltar-usuarios">Voltar</button>
    </div>
  `;
}

function viewConfiguracao(){
  if(!isAdmin()) return '<div class="empty">Acesso restrito a administradores.</div>';
  const c = siteConfig && Object.keys(siteConfig).length ? siteConfig : SEED_CONFIG;
  return `
    <div class="view-title">Configuração do Site</div>
    <div class="view-sub">Parâmetros padrão do PMO Connect</div>
    <div class="panel">
      <form id="formConfig">
        <div class="field"><label>Nome da Organização</label><input type="text" name="nomeOrganizacao" value="${c.nomeOrganizacao||''}"></div>
        <div class="field"><label>Empresas (separadas por vírgula)</label><input type="text" name="empresas" value="${c.empresas||''}"></div>
        <div class="row2">
          <div class="field"><label>Moeda</label><input type="text" name="moeda" value="${c.moeda||'BRL'}"></div>
          <div class="field"><label>E-mail do PMO <span style="font-weight:400;color:var(--ink-soft);">(fase 2 do Aumento de Custo)</span></label><input type="email" name="emailPMO" value="${c.emailPMO||''}"></div>
        </div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:18px 0 10px;">E-mails de Aprovação — Aumento de Custo</h3>
        <div class="row2">
          <div class="field"><label>E-mail da Gerência <span style="font-weight:400;color:var(--ink-soft);">(fase 3)</span></label><input type="email" name="email_gerencia" value="${c.email_gerencia||''}"></div>
          <div class="field"><label>E-mail da Diretoria <span style="font-weight:400;color:var(--ink-soft);">(fase 4)</span></label><input type="email" name="email_diretoria" value="${c.email_diretoria||''}"></div>
        </div>
        <div class="field"><label>E-mail do Diretor Geral <span style="font-weight:400;color:var(--ink-soft);">(fase 5)</span></label><input type="email" name="email_diretor_geral" value="${c.email_diretor_geral||''}"></div>
        <button class="btn btn-primary" type="button" data-action="salvar-config">Salvar Configuração</button>
      </form>
    </div>
  `;
}

function viewUsuarios(){
  if(!isAdmin()) return '<div class="empty">Acesso restrito a administradores.</div>';
  const blockedEmails = solicitacoesAcesso.filter(s=>s.bloqueado).map(s=>s.email);
  const pageSize=10;
  const totalPages=Math.max(1,Math.ceil(usersList.length/pageSize));
  if(userPage>=totalPages) userPage=0;
  const pageUsers=usersList.slice(userPage*pageSize,(userPage+1)*pageSize);
  const userRows = pageUsers.length ? pageUsers.map(u=>{
    const bloqueado = blockedEmails.includes((u.email||'').toLowerCase().trim());
    const isMe = currentUser && (u.email||'').toLowerCase().trim() === currentUser.email;
    return `<tr style="${bloqueado?'opacity:.45;':''}">
      <td>${getRealName(u)}</td>
      <td>${u.email}</td>
      <td><span class="farol-pill ${u.role==='admin'?'vermelho':'verde'}"><span class="dot ${u.role==='admin'?'vermelho':'verde'}"></span>${u.role==='admin'?'Administrador':'Usuário Comum'}</span></td>
      <td style="white-space:nowrap;">${bloqueado ? `<span style="font-size:11px;color:var(--vermelho);font-weight:bold;">Acesso Bloqueado</span> <button class="btn btn-ghost btn-sm" data-action="desbloquear-usuario" data-email="${u.email}" style="margin-left:6px;">Reativar</button>` : `<button class="btn btn-ghost btn-sm" data-action="config-usuario" data-email="${u.email}" style="margin-right:6px;">⚙ Configurar</button>${!isMe ? `<button class="btn btn-reject btn-sm" data-action="bloquear-usuario" data-email="${u.email}">Remover Acesso</button>` : ''}`}</td>
    </tr>`;
  }).join('') : '<tr><td colspan="4" style="color:var(--ink-soft);">Nenhum usuário carregado.</td></tr>';
  const pagControls = usersList.length > pageSize ? `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">
      <span style="font-size:12.5px;color:var(--ink-soft);">Página ${userPage+1} de ${totalPages} · ${usersList.length} usuário(s)</span>
      <div style="display:flex;gap:6px;">
        <button class="btn btn-ghost btn-sm" data-action="user-page-prev" ${userPage===0?'disabled style="opacity:.5;cursor:not-allowed;"':''}>← Anterior</button>
        <button class="btn btn-ghost btn-sm" data-action="user-page-next" ${userPage>=totalPages-1?'disabled style="opacity:.5;cursor:not-allowed;"':''}>Próxima →</button>
      </div>
    </div>` : '';
  const pendSol = solicitacoesAcesso.filter(s=>!s.aprovado && !s.bloqueado);
  const eqOpts = equipes.map(eq=>`<option value="${eq.id}">${eq.nome}</option>`).join('');
  const reqRows = pendSol.length ? pendSol.map(s=>`<tr>
    <td>${s.nome||''}</td>
    <td>${s.email}</td>
    <td>${s.data||'—'}</td>
    <td>
      <div class="pend-action">
        <div class="pend-field">
          <span class="pend-lbl">Nível de Acesso</span>
          <select class="bs-select" data-aprovar-role="${s.email}"><option value="user">Usuário Comum</option><option value="admin">Administrador</option></select>
        </div>
        <div class="pend-field">
          <span class="pend-lbl">Equipe</span>
          <select class="bs-select" data-aprovar-equipe="${s.email}"><option value="">Sem equipe</option>${eqOpts}</select>
        </div>
        <div class="pend-btns">
          <button class="btn btn-approve btn-sm" data-action="aprovar-solicitacao" data-email="${s.email}">Aprovar</button>
          <button class="btn btn-reject btn-sm" data-action="rejeitar-solicitacao" data-email="${s.email}" title="Rejeitar">Rejeitar</button>
        </div>
      </div>
    </td>
  </tr>`).join('') : '<tr><td colspan="4" style="color:var(--ink-soft);">Nenhuma solicitação pendente.</td></tr>';
  return `
    <div class="view-title">Usuários e Acessos</div>
    <div class="panel"><h3>Usuários com Acesso (${usersList.length})</h3><table class="list"><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>Ação</th></tr>${userRows}</table>${pagControls}</div>
    <div class="panel">
      <h3>Adicionar Usuário por E-mail</h3>
      <div class="sr-sub">Informe o e-mail do usuário para registrar uma solicitação de acesso em nome dele.</div>
      <form id="formSolicitarAcesso">
        <div class="row2">
          <div class="field"><label>Nome <span class="req">*</span></label><input type="text" name="nome" required></div>
          <div class="field"><label>E-mail <span class="req">*</span></label><input type="email" name="email" required></div>
        </div>
        <button class="btn btn-primary" type="button" data-action="add-solicitacao">Registrar Solicitação</button>
      </form>
    </div>
    <div class="panel"><h3>Solicitações Pendentes (${pendSol.length})</h3><table class="list"><tr><th>Nome</th><th>E-mail</th><th>Data</th><th>Ação</th></tr>${reqRows}</table></div>
  `;
}

/* ===================== VIEW DETALHE ===================== */
function viewDetalhe(){
  const p = portfolio.find(x=>x.id===currentProjectId);
  if(!p) return '<div class="empty">Projeto não encontrado.</div>';
  if(!getVisiblePortfolio().includes(p)) return '<div class="empty">Você não tem acesso a este projeto.</div>';

  // Abas: admin vê tudo; usuário comum vê informacao, cronograma, riscos, diario, statusreport
  const allTabs = ['informacao','documentos','cronograma','custos','riscos','calculo','diario','statusreport','aumentocusto'];
  const defaultUserTabs = ['informacao','cronograma','riscos','diario','statusreport','aumentocusto'];
  let tabs;
  if(isAdmin()){
    tabs = allTabs;
  } else {
    let userTabs = (currentUser && Array.isArray(currentUser.abasVisiveis) && currentUser.abasVisiveis.length) ? currentUser.abasVisiveis.slice() : defaultUserTabs.slice();
    if(canViewDocs(p) && !userTabs.includes('documentos')) userTabs.push('documentos');
    tabs = allTabs.filter(t => userTabs.includes(t));
  }
  const tabLabels = {statusreport:'Status Report', informacao:'Informação', documentos:'Documentos', custos:'Custos', cronograma:'Cronograma', calculo:'Cálculo', riscos:'Riscos', diario:'Diário de Bordo', aumentocusto:'Aumento de Custo'};
  // redirect se aba não acessível
  if(!tabs.includes(currentTab)) currentTab = tabs[0] || 'informacao';

  let tabContent = '';

  if(currentTab==='informacao'){
    const ois = ensureCustosOI(p);
    const numsOI = ois.length ? ois.map(o=>`${o.tipoCusto==='PC'?'PC ':'OI '}${o.numero||'(sem número)'}`).join(', ') : 'Nenhuma OI cadastrada';
    tabContent = `
      <div class="meta-grid">
        <div class="meta-box"><div class="lbl">Responsável</div><div class="val">${p.responsavel}</div></div>
        <div class="meta-box"><div class="lbl">Farol</div><div class="val"><span class="farol-pill ${p.farol}"><span class="dot ${p.farol}"></span>${STATUS_LABEL[p.farol]}</span></div></div>
        <div class="meta-box"><div class="lbl">Status</div><div class="val">${isAdmin() ? `<select data-action="alterar-status" data-id="${p.id}" style="width:100%;"><option value="Backlog" ${p.status==='Backlog'?'selected':''}>Backlog</option><option value="Em andamento" ${p.status==='Em andamento'?'selected':''}>Em andamento</option><option value="Concluído" ${p.status==='Concluído'?'selected':''}>Concluído</option><option value="Cancelado" ${p.status==='Cancelado'?'selected':''}>Cancelado</option></select>` : escapeHtml(p.status||'Backlog')}</div></div>
        <div class="meta-box"><div class="lbl">Data Início</div><div class="val">${p.dataInicio}</div></div>
        <div class="meta-box"><div class="lbl">Data Fim</div><div class="val">${p.dataFim}</div></div>
        <div class="meta-box"><div class="lbl">Equipe</div><div class="val">${p.equipe_id ? (equipes.find(e=>e.id===p.equipe_id)||{}).nome || '—' : '—'}</div></div>
      </div>
      <div class="panel" style="margin-top:6px;"><h3>OI / Pedidos de Compra</h3><div style="font-size:13px;">${numsOI}</div></div>
      ${typeof p.criticidade==='number' ? `<div class="panel"><h3>Abertura do Projeto (PMO)</h3>
        <div style="font-size:12.5px;line-height:2;">
          Criticidade: <b style="color:${p.criticidadeLabel==='Alta'?'var(--vermelho)':p.criticidadeLabel==='Média'?'var(--amarelo)':'var(--verde)'};">${p.criticidade.toFixed(2)} — ${p.criticidadeLabel}</b><br>
          Código: <b>${p.codigo}</b><br>
          Aberto por: <b>${p.pmoAprovador||'a definir'}</b> em ${p.dataAberturaPMO||'a definir'}<br>
          Aprovado por: ${p.aprovadorSolicitacao||'a definir'} em ${p.dataAprovacaoSolicitacao||'a definir'}
        </div>
        <button class="btn btn-ghost btn-sm" data-action="exportar-tap" data-id="${p.id}" style="margin-top:12px;">📄 Exportar TAP (PDF)</button>
      </div>` : ''}
      ${isAdmin() ? `
      <div class="panel" style="margin-top:6px;">
        <h3>Dados do Projeto</h3>
        <div class="field"><label>Código</label><input type="text" id="editCodigo-${p.id}" value="${escapeHtml(p.codigo||'')}"></div>
        <button class="btn btn-primary btn-sm" data-action="salvar-dados-projeto" data-id="${p.id}" style="margin-top:8px;">Salvar</button>
      </div>
      <div class="panel" style="margin-top:6px;">
        <h3>Equipe do Projeto · Controle de Visibilidade</h3>
        <div class="sr-sub">Usuários comuns veem apenas projetos em que participam.</div>
        ${(p.equipe||[]).length ? (p.equipe||[]).map(email=>`<div class="doc-row"><span class="doc-name">${email}</span><button class="btn-del" data-action="del-equipe" data-id="${p.id}" data-email="${email}">✕</button></div>`).join('') : '<div class="empty" style="text-align:left;padding:6px 0;">Nenhum participante alocado.</div>'}
        <div class="field" style="display:flex;gap:8px;align-items:flex-end;margin-top:12px;">
          <div style="flex:1;"><label>Adicionar e-mail do participante</label><input type="email" id="novaEquipe-${p.id}" placeholder="usuario@empresa.com"></div>
          <button class="btn btn-primary btn-sm" data-action="add-equipe" data-id="${p.id}">Adicionar</button>
        </div>
      </div>
      <div class="panel" style="margin-top:6px;">
  <h3>Acesso à Aba Documentos</h3>

  <div class="sr-sub">
    Além de admins, estes e-mails também poderão ver a aba Documentos.
  </div>

  ${(p.docAcessos||[]).length
    ? (p.docAcessos||[]).map(email=>`
      <div class="doc-row">
        <span class="doc-name">${email}</span>
        <button
          class="btn-del"
          data-action="del-doc-acesso"
          data-id="${p.id}"
          data-email="${email}">
          ✕
        </button>
      </div>
    `).join('')
    : '<div class="empty" style="text-align:left;padding:4px 0;">Nenhum acesso extra cadastrado.</div>'
  }

  <div class="field" style="margin-top:12px;">
    <label for="novaDocAcesso-${p.id}">
      Adicionar e-mail com acesso a documentos
    </label>

    <div style="display:flex;gap:8px;align-items:flex-end;">
      <input
        type="email"
        id="novaDocAcesso-${p.id}"
        placeholder="ex.: usuario@empresa.com"
        style="flex:1;">

      <button
        class="btn btn-primary btn-sm"
        data-action="add-doc-acesso"
        data-id="${p.id}">
        Adicionar
      </button>
    </div>
  </div>
</div>` : ''}
    `;
  } else if(currentTab==='documentos'){
    if(!canViewDocs(p) && !isAdmin()){
      tabContent = '<div class="empty">Você não tem acesso à aba de Documentos. Solicite ao administrador.</div>';
    } else {
      const docs = documentos[p.id] || [];
      const dAnexos = docAnexos[p.id] || [];
      const tpl = docTemplateAtivo ? templates.find(t=>t.id===docTemplateAtivo) : null;

      // Bloco TAP automático consolidado
      const tapBlock = (p.objetivo || p.escopo) ? `
        <div class="panel" style="background:var(--bg-soft);margin-bottom:18px;">
          <div class="sr-head"><h3 style="margin:0;">TAP — Dados Consolidados do Projeto</h3>
            <button class="btn btn-primary btn-sm" data-action="exportar-tap" data-id="${p.id}">📄 Exportar TAP (PDF)</button>
          </div>
          <div style="font-size:12.5px;line-height:1.9;margin-top:12px;">
            <b>Objetivo:</b> ${p.objetivo||'—'}<br>
            <b>Justificativa:</b> ${p.justificativa||'—'}<br>
            <b>Escopo:</b> ${p.escopo||'—'}<br>
            <b>Fora de Escopo:</b> ${p.foraEscopo||'—'}<br>
            <b>Critérios de Aceitação:</b> ${p.criterios||'—'}<br>
            <b>Áreas Impactadas:</b> ${(p.areasImpactadas||[]).join(', ')||'—'}<br>
            <b>Solicitante:</b> ${p.solicitanteNome||p.responsavel||'—'} · ${p.solicitanteEmail||'—'}<br>
            ${p.aprovadorSolicitacao ? `<b>Aprovado por:</b> ${p.aprovadorSolicitacao} em ${p.dataAprovacaoSolicitacao||'—'}<br>` : ''}
            ${p.pmoAprovador ? `<b>Abertura PMO:</b> ${p.pmoAprovador} em ${p.dataAberturaPMO||'—'} · Criticidade: ${p.criticidadeLabel||'—'}<br>` : ''}
          </div>
          ${(p.recursos||[]).length ? `<table class="list" style="margin-top:10px;max-width:560px;"><tr><th>Item</th><th style="text-align:right;">Qtd</th><th style="text-align:right;">Unitário</th><th style="text-align:right;">Total</th></tr>${(p.recursos||[]).map(r=>`<tr><td>${r.nome}</td><td style="text-align:right;">${r.qtd||1}</td><td style="text-align:right;">${fmtBRL(parseFloat(r.valorUnit||r.valor||0))}</td><td style="text-align:right;">${fmtBRL(parseFloat(r.qtd||1)*parseFloat(r.valorUnit||r.valor||0))}</td></tr>`).join('')}<tr><td colspan="3" style="font-weight:bold;">Total</td><td style="text-align:right;font-weight:bold;">${fmtBRL(getCustoTotal(p))}</td></tr></table>` : ''}
        </div>` : '';

      if(tpl){
        const fields = tpl.campos.map((c,i)=>{
          const input = c.tipo==='textarea' ? `<textarea data-docfield="${i}"></textarea>` : c.tipo==='numero' ? `<input type="number" step="0.01" data-docfield="${i}">` : c.tipo==='data' ? `<input type="date" data-docfield="${i}">` : `<input type="text" data-docfield="${i}">`;
          return `<div class="field"><label>${c.label}</label>${input}</div>`;
        }).join('');
        tabContent = `<div class="sr-head"><h3 style="margin:0;">Criar Documento: ${tpl.nome}</h3><button class="btn btn-ghost btn-sm" data-action="cancelar-doc">Cancelar</button></div>
          <form id="formDoc">${fields}<button type="button" class="btn btn-primary" data-action="salvar-doc" data-id="${p.id}" data-tpl="${tpl.id}">Salvar Documento</button></form>`;
      } else {
        const docsList = docs.length ? docs.map(doc=>`
          <div class="doc-row">
            <div><span class="doc-name">${doc.templateNome}</span><br><span class="doc-meta">${doc.templateCodigo} · ${doc.dataCriacao}${doc.criadoPor?' por '+doc.criadoPor:''}</span></div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-ghost btn-sm" data-action="ver-doc" data-doc="${doc.id}">Ver</button>
              ${isAdmin()?`<button class="btn-del" data-action="del-doc" data-id="${p.id}" data-doc="${doc.id}">✕</button>`:''}
            </div>
          </div>`).join('') : '<div class="empty" style="text-align:left;padding:6px 0;">Nenhum documento criado ainda.</div>';

        // Anexos de documentos
        const anexosList = dAnexos.length ? dAnexos.map(a=>`
          <div class="doc-row">
            <div><span class="doc-name">📎 ${a.nome}</span><br><span class="doc-meta">${fmtBytes(a.tamanho)} · ${a.data}</span></div>
            ${isAdmin()?`<button class="btn-del" data-action="del-doc-anexo" data-id="${p.id}" data-aid="${a.id}">✕</button>`:''}
          </div>`).join('') : '<div class="empty" style="text-align:left;padding:6px 0;">Nenhum arquivo anexado.</div>';

        let viewBlock = '';
        const docView = docViewId ? docs.find(d=>d.id===docViewId) : null;
        if(docView){
          viewBlock = `<div class="panel" style="margin-top:18px;"><div class="sr-head"><h3 style="margin:0;">${docView.templateNome}</h3><button class="btn btn-ghost btn-sm" data-action="fechar-doc">Fechar</button></div>
            ${Object.entries(docView.valores).map(([k,v])=>`<div class="doc-row"><div style="font-weight:bold;">${k}</div><div style="font-size:12.5px;white-space:pre-wrap;max-width:60%;">${v||'—'}</div></div>`).join('')}</div>`;
        }
        tabContent = `
          ${tapBlock}
          <div class="sr-head" style="margin-bottom:16px;"><h3 style="margin:0;">Documentos do Projeto</h3>
            ${isAdmin()?`<div style="display:flex;gap:8px;">
              <button class="btn btn-ghost btn-sm" data-action="criar-doc" data-tpl="${(templates.find(t=>t.codigo!=='DOC-003')||{}).id||''}">+ Criar Documento</button>
              <label class="btn btn-ghost btn-sm" style="cursor:pointer;">📎 Anexar Arquivo<input type="file" data-action-file="anexar-doc" data-id="${p.id}" style="display:none;" multiple></label>
            </div>`:''}
          </div>
          <h3 style="font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:0 0 8px;">Templates</h3>
          ${templates.filter(t=>t.codigo!=='DOC-003').map(t=>`<div class="artefato-card" style="margin-bottom:8px;"><div class="a-top"><span>${t.nome}</span><span class="a-code">${t.codigo}</span></div><div class="a-desc">${t.descricao||''}</div>${isAdmin()?`<div style="margin-top:8px;"><button class="btn btn-primary btn-sm" data-action="criar-doc" data-tpl="${t.id}">Criar</button></div>`:''}</div>`).join('')}
          <h3 style="font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:18px 0 8px;">Documentos Criados (${docs.length})</h3>
          ${docsList}
          <h3 style="font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:18px 0 8px;">Arquivos Anexados (${dAnexos.length})</h3>
          ${anexosList}
          ${viewBlock}
        `;
      }
    }
  } else if(currentTab==='custos'){
    if(!isAdmin()){ tabContent = '<div class="empty">Acesso restrito a administradores.</div>'; }
    else {
      const ois = ensureCustosOI(p).map(computeOI);
      const oiRows = ois.map(o=>{
        const estCls = o.estouro===null ? '' : (o.estouro>2 ? 'vermelho' : (o.estouro>0 ? 'amarelo' : 'verde'));
        return `<tr>
          <td><select data-cid="${p.id}" data-oid="${o.id}" data-field="tipoCusto"><option value="OI" ${o.tipoCusto==='OI'?'selected':''}>OI</option><option value="PC" ${o.tipoCusto==='PC'?'selected':''}>PC Avulso</option></select></td>
          <td><input type="text" value="${o.numero||''}" placeholder="Nº" data-cid="${p.id}" data-oid="${o.id}" data-field="numero" style="width:80px;"></td>
          <td><select data-cid="${p.id}" data-oid="${o.id}" data-field="controladoPMO"><option ${o.controladoPMO==='Sim'?'selected':''}>Sim</option><option ${o.controladoPMO==='Não'?'selected':''}>Não</option></select></td>
          <td><select data-cid="${p.id}" data-oid="${o.id}" data-field="status"><option ${o.status==='Aberta'?'selected':''}>Aberta</option><option ${o.status==='Fechada'?'selected':''}>Fechada</option><option ${o.status==='Cancelada'?'selected':''}>Cancelada</option></select></td>
          <td><input type="number" step="0.01" value="${o.tap||0}" data-cid="${p.id}" data-oid="${o.id}" data-field="tap" style="width:110px;text-align:right;"></td>
          <td><input type="number" step="0.01" value="${o.atual||0}" data-cid="${p.id}" data-oid="${o.id}" data-field="atual" style="width:110px;text-align:right;"></td>
          <td><input type="number" step="0.01" value="${o.realizado||0}" data-cid="${p.id}" data-oid="${o.id}" data-field="realizado" style="width:110px;text-align:right;"></td>
          <td style="text-align:right;">${fmtBRL(o.saldo)}</td>
          <td style="text-align:right;">${o.aderencia===null?'—':Math.round(o.aderencia)+'%'}</td>
          <td style="text-align:right;font-weight:bold;" class="${estCls?'farol-pill '+estCls:''}">${o.estouro===null?'—':(o.estouro>=0?'+':'')+Math.round(o.estouro)+'%'}</td>
          <td><button class="btn-del" data-action="del-oi" data-id="${p.id}" data-oid="${o.id}">✕</button></td>
        </tr>`;
      }).join('');
      const tapSum = ois.reduce((s,o)=>s+(o.tap||0),0);
      const atualSum = ois.reduce((s,o)=>s+(o.atual||0),0);
      const realSum = ois.reduce((s,o)=>s+(o.realizado||0),0);

      // Condições de pagamento
      const conds = condPagamento[p.id] || [];
      const condRows = conds.map(c=>`<tr>
        <td><input type="text" value="${escapeHtml(c.fornecedor||'')}" data-cid="${p.id}" data-condid="${c.id}" data-field="fornecedor" placeholder="Fornecedor"></td>
        <td><input type="number" step="0.01" min="0" max="100" value="${c.pct||0}" data-cid="${p.id}" data-condid="${c.id}" data-field="pct" style="width:60px;text-align:right;"> %</td>
        <td style="text-align:right;">${fmtBRL(atualSum*(c.pct||0)/100)}</td>
        <td><input type="date" value="${c.dataPrevista||''}" data-cid="${p.id}" data-condid="${c.id}" data-field="dataPrevista" style="width:130px;"></td>
        <td><button class="btn-del" data-action="del-cond" data-id="${p.id}" data-condid="${c.id}">✕</button></td>
      </tr>`).join('');

      tabContent = `
        <div class="sr-head"><h3 style="margin:0;">Custos do Projeto</h3><button class="btn btn-ghost btn-sm" data-action="add-oi" data-id="${p.id}">+ Novo Custo</button></div>
        <div style="overflow-x:auto;">
          <table class="list cron-table">
            <tr><th>Tipo</th><th>Nº</th><th>PMO?</th><th>Status</th><th>TAP (R$)</th><th>Custo Previsto (R$)</th><th>Realizado (R$)</th><th>Saldo (R$)</th><th>% Aderência</th><th>% Estouro</th><th></th></tr>
            ${oiRows}
          </table>
        </div>
        <div class="panel" style="margin-top:18px;"><h3>Totais</h3>
          <table class="list" style="max-width:480px;">
            <tr><th>Orçamento TAP</th><td style="text-align:right;font-weight:bold;">${fmtBRL(tapSum)}</td></tr>
            <tr><th>Custo Previsto</th><td style="text-align:right;font-weight:bold;">${fmtBRL(atualSum)}</td></tr>
            <tr><th>Realizado</th><td style="text-align:right;font-weight:bold;">${fmtBRL(realSum)}</td></tr>
            <tr><th>Aderência Total</th><td style="text-align:right;font-weight:bold;">${atualSum ? Math.round(realSum/atualSum*100)+'%' : '—'}</td></tr>
          </table>
        </div>
        <div class="sr-head" style="margin-top:24px;"><h3 style="margin:0;">Condições de Pagamento</h3><button class="btn btn-ghost btn-sm" data-action="add-cond" data-id="${p.id}">+ Nova Condição</button></div>
        <div class="sr-sub">Fornecedor, % do custo previsto, valor calculado e data prevista de pagamento.</div>
        <div style="overflow-x:auto;">
          <table class="list cron-table">
            <tr><th>Fornecedor</th><th>% Pagamento</th><th>Valor (R$)</th><th>Data Prevista</th><th></th></tr>
            ${condRows || '<tr><td colspan="5" style="color:var(--ink-soft);">Nenhuma condição cadastrada.</td></tr>'}
          </table>
        </div>
      `;
    }
  } else if(currentTab==='cronograma'){
    const acts = computeSchedule(ensureCronograma(p));
    const anexo = anexos[p.id];
    const rows = acts.map((a,i)=>{
      const tp = calcTrabPlanejado(a), tc = calcTrabConcluido(a), spi = calcSPI(a), farol = calcFarolSPI(a);
      return `<tr>
        <td>${i+1}</td>
        <td style="text-align:center;white-space:nowrap;"><span class="farol-pill ${farol}"><span class="dot ${farol}"></span>${spi!==null?spi.toFixed(2):'—'}</span></td>
        <td><input type="number" min="0" max="100" value="${a.progresso||0}" data-cid="${p.id}" data-aid="${a.id}" data-field="progresso" style="width:56px;"></td>
        <td style="text-align:center;color:var(--ink-soft);">${tp!==null?tp+'%':'—'}</td>
        <td style="text-align:center;color:var(--ink-soft);">${tc+'%'}</td>
        <td style="min-width:200px;"><input type="text" value="${escapeHtml(a.nome)}" data-cid="${p.id}" data-aid="${a.id}" data-field="nome"></td>
        <td><input type="date" value="${a.inicioCalc||''}" data-cid="${p.id}" data-aid="${a.id}" data-field="inicioManual" style="width:130px;"></td>
        <td><input type="date" value="${a.fimCalc||''}" data-cid="${p.id}" data-aid="${a.id}" data-field="terminoManual" style="width:130px;"></td>
        <td><input type="number" min="1" value="${a.duracao||1}" data-cid="${p.id}" data-aid="${a.id}" data-field="duracao" style="width:50px;"></td>
        <td style="min-width:140px;"><input type="text" value="${escapeHtml(a.responsavel||'')}" data-cid="${p.id}" data-aid="${a.id}" data-field="responsavel"></td>
        <td><input type="text" value="${escapeHtml(a.predecessoras||'')}" data-cid="${p.id}" data-aid="${a.id}" data-field="predecessoras" style="width:70px;"></td>
        <td><input type="date" value="${a.inicioLB||''}" data-cid="${p.id}" data-aid="${a.id}" data-field="inicioLB" style="width:130px;"></td>
        <td><input type="date" value="${a.terminoLB||''}" data-cid="${p.id}" data-aid="${a.id}" data-field="terminoLB" style="width:130px;"></td>
        <td><button class="btn-del" data-action="del-atividade" data-id="${p.id}" data-aid="${a.id}">✕</button></td>
      </tr>`;
    }).join('');
    tabContent = `
      <div class="sr-head">
        <h3 style="margin:0;">Cronograma do Projeto</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <label class="btn btn-ghost btn-sm" style="cursor:pointer;">📎 Importar Excel<input type="file" accept=".xlsx,.xls" data-action-file="anexar-cronograma" data-id="${p.id}" style="display:none;"></label>
          <button class="btn btn-ghost btn-sm" data-action="exportar-cronograma" data-id="${p.id}">📊 Exportar Excel</button>
          <button class="btn btn-ghost btn-sm" data-action="add-atividade" data-id="${p.id}">+ Atividade</button>
          <button class="btn btn-primary btn-sm" data-action="salvar-cronograma" data-id="${p.id}">💾 Salvar</button>
        </div>
      </div>
      <div class="sr-sub">FAROL via SPI: > 0,96 = No Prazo (verde) · 0,92–0,96 = Risco de Atraso (amarelo) · ≤ 0,92 = Atrasado (vermelho). % Trab. Planejado e % Trab. Concluído são fórmulas.</div>
      ${anexo ? `<div class="gantt-fallback-note" style="display:flex;justify-content:space-between;align-items:center;"><span>📎 <b>${anexo.nome}</b> (${fmtBytes(anexo.tamanho)}) — ${anexo.importado ? `importado em ${anexo.data} (${anexo.qtdAtividades} atividades)` : `anexado em ${anexo.data}`}.</span><button class="btn-del" data-action="remover-anexo" data-id="${p.id}">✕</button></div>` : ''}
      <div style="overflow-x:auto;">
        <table class="list cron-table">
          <tr><th>#</th><th>FAROL</th><th>% Concluída</th><th>% Trab. Plan.</th><th>% Trab. Conc.</th><th>Nome da Tarefa</th><th>Início</th><th>Término</th><th>Duração</th><th>Recursos</th><th>Pred.</th><th>Início LB</th><th>Término LB</th><th></th></tr>
          ${rows}
        </table>
      </div>
      <div class="gantt-container" style="margin-top:20px;"><div id="gantt-${p.id}"></div></div>
    `;
  } else if(currentTab==='calculo'){
    if(!isAdmin()){ tabContent = '<div class="empty">Acesso restrito a administradores.</div>'; }
    else {
      const m = p._metricas;
      const farolCor = f => f==='vermelho'?'var(--vermelho)':f==='amarelo'?'var(--amarelo)':f==='verde'?'var(--verde)':'var(--cinza)';
      tabContent = `
        <div class="sr-head"><h3 style="margin:0;">Cálculo de Farol, Prazo e Custo</h3><button class="btn btn-primary btn-sm" data-action="calcular-projeto" data-id="${p.id}">🔄 Calcular</button></div>
        <div class="sr-note" style="margin-bottom:20px;">Recalcula o farol a partir do cronograma e custos — propaga para todo o sistema.</div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:0 0 14px;">Prazo</h3>
        <div class="compare">
          <div class="c-label"><span>% Prevista x % Concluído (ponderada por duração)</span><b>${m.prevPond}% prev / ${m.realPond}% real</b></div>
          <div class="bar-track"><div class="bar-fill prev" style="width:${m.prevPond}%"></div></div>
          <div class="bar-track" style="margin-top:-14px;"><div class="bar-fill real" style="width:${m.realPond}%"></div></div>
        </div>
        <div class="sr-note">Delta: ${m.deltaPrazo>=0?'+':''}${m.deltaPrazo} p.p. → Farol Prazo: <b style="color:${farolCor(m.farolPrazo)};">${STATUS_LABEL[m.farolPrazo]}</b></div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:28px 0 14px;">Custo</h3>
        <div class="sr-cmp-row tap"><span>TAP</span><div class="sr-track"><div class="sr-fill" style="width:100%"></div></div><span class="sr-val">${brl(m.tapTotal||null)}</span></div>
        <div class="sr-cmp-row"><span>Custo Previsto</span><div class="sr-track"><div class="sr-fill" style="width:${m.tapTotal?Math.min(150,m.atualTotal/m.tapTotal*100):0}%"></div></div><span class="sr-val">${brl(m.atualTotal||null)}</span></div>
        <div class="sr-cmp-row real"><span>Realizado</span><div class="sr-track"><div class="sr-fill" style="width:${m.tapTotal?Math.min(150,m.realTotal/m.tapTotal*100):0}%"></div></div><span class="sr-val">${brl(m.realTotal||null)}</span></div>
        <div class="sr-note">Estouro: <b style="color:${farolCor(m.farolCusto)};">${m.estouroPct===null?'—':(m.estouroPct>=0?'+':'')+Math.round(m.estouroPct)+'%'}</b> → Farol Custo: <b style="color:${farolCor(m.farolCusto)};">${STATUS_LABEL[m.farolCusto]}</b></div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:28px 0 14px;">Farol Geral</h3>
        <div class="sr-cmp-row" style="grid-template-columns:1fr auto;"><span>O mais crítico entre Prazo e Custo</span><span class="farol-pill ${m.farolGeral}"><span class="dot ${m.farolGeral}"></span>${STATUS_LABEL[m.farolGeral]}</span></div>
      `;
    }
  } else if(currentTab==='riscos'){
    const lista = registroRiscos[p.id] || [];
    const rows = lista.map((r,i)=>{
      const grau = (r.nivel||1)*(r.probabilidade||1), ci = riscoClassifInfo(grau);
      const nivelOpts = [1,2,3,4,5].map(v=>`<option value="${v}" ${r.nivel==v?'selected':''}>${v} — ${RISCO_NIVEL[v]}</option>`).join('');
      const probOpts = [1,2,3,4,5].map(v=>`<option value="${v}" ${r.probabilidade==v?'selected':''}>${v} — ${RISCO_PROB[v]}</option>`).join('');
      const tipoOpts = ['Risco','Issue','Oportunidade'].map(t=>`<option ${r.tipo===t?'selected':''}>${t}</option>`).join('');
      const medidaOpts = ['Mitigar','Compartilhar','Transferir','Eliminar','Justificar'].map(t=>`<option ${r.medida===t?'selected':''}>${t}</option>`).join('');
      const statusOpts = ['Aberto','Concluído','Cancelado'].map(t=>`<option ${r.status===t?'selected':''}>${t}</option>`).join('');
      return `<tr>
        <td style="font-weight:bold;text-align:center;">R${String(i+1).padStart(2,'0')}</td>
        <td><input type="text" value="${escapeHtml(r.descricao||'')}" data-cid="${p.id}" data-rid="${r.id}" data-field="descricao" placeholder="Descrição"></td>
        <td><select data-cid="${p.id}" data-rid="${r.id}" data-field="tipo">${tipoOpts}</select></td>
        <td><input type="text" value="${escapeHtml(r.consequencia||'')}" data-cid="${p.id}" data-rid="${r.id}" data-field="consequencia"></td>
        <td><select data-cid="${p.id}" data-rid="${r.id}" data-field="nivel">${nivelOpts}</select></td>
        <td><select data-cid="${p.id}" data-rid="${r.id}" data-field="probabilidade">${probOpts}</select></td>
        <td style="text-align:center;font-weight:bold;background:${ci.bg};color:${ci.color};">${grau}</td>
        <td style="background:${ci.bg};color:${ci.color};font-weight:bold;font-size:11px;">${ci.label}</td>
        <td><select data-cid="${p.id}" data-rid="${r.id}" data-field="medida">${medidaOpts}</select></td>
        <td><input type="text" value="${escapeHtml(r.plano||'')}" data-cid="${p.id}" data-rid="${r.id}" data-field="plano"></td>
        <td><input type="number" step="0.01" value="${r.custo||''}" data-cid="${p.id}" data-rid="${r.id}" data-field="custo" style="width:90px;text-align:right;"></td>
        <td><select data-cid="${p.id}" data-rid="${r.id}" data-field="status">${statusOpts}</select></td>
        <td><input type="text" value="${escapeHtml(r.obs||'')}" data-cid="${p.id}" data-rid="${r.id}" data-field="obs"></td>
        <td><button class="btn-del" data-action="del-risco" data-id="${p.id}" data-rid="${r.id}">✕</button></td>
      </tr>`;
    }).join('');
    tabContent = `
      <div class="sr-head"><h3 style="margin:0;">Registro de Riscos</h3><button class="btn btn-ghost btn-sm" data-action="add-risco" data-id="${p.id}">+ Novo Risco</button></div>
      <div class="sr-sub">Grau = Nível × Probabilidade. Até 4 = Não Significativo · 5–12 = Importante · 15+ = Significativo.</div>
      ${lista.length ? `<div style="overflow-x:auto;"><table class="list cron-table">
        <tr><th>ID</th><th>Descrição</th><th>Tipo</th><th>Consequência</th><th>Nível</th><th>Prob.</th><th>Grau</th><th>Classif.</th><th>Medida</th><th>Plano</th><th>Custo (R$)</th><th>Status</th><th>Obs.</th><th></th></tr>
        ${rows}</table></div>
        <div style="margin-top:10px;font-size:12.5px;">Custo total de mitigação: <b>${fmtBRL(lista.reduce((s,r)=>s+(parseFloat(r.custo)||0),0))}</b></div>` : '<div class="empty">Nenhum risco. Clique em "+ Novo Risco".</div>'}
    `;
  } else if(currentTab==='diario'){
    const entries = diarios[p.id] || [];
    tabContent = `
      ${entries.length ? entries.slice().reverse().map(e=>`<div class="diario-entry"><div class="de-meta">${e.data} — ${e.autor}</div>${e.texto}</div>`).join('') : '<div class="empty">Nenhum registro.</div>'}
      <div class="diario-form"><textarea id="diarioTexto" placeholder="Registrar novo apontamento..."></textarea><button class="btn btn-primary" data-action="add-diario" data-id="${p.id}">Registrar</button></div>
    `;
  } else if(currentTab==='statusreport'){
    const cur = SR_FASES.indexOf(p.faseAtual);
    const steps = SR_FASES.map((f,i)=>{ const cls = i<cur ? 'done' : (i===cur ? 'current' : ''); return `<div class="sr-tl-step ${cls}"><div class="sr-tl-dot">${i<cur?'✓':(i+1)}</div><div class="sr-tl-name">${f}</div>${i===cur?'<div class="sr-aqui">Estamos aqui</div>':''}</div>`; }).join('');
    const m = p._metricas || calcularMetricas(p);
    const c = {tap:m.tapTotal||null, atual:m.atualTotal||null, real:m.realTotal||null};
    const nums = [c.tap,c.atual,c.real].filter(v=>typeof v==='number');
    const cmax = Math.max(...nums,1);
    const bar = (lbl,v,cls)=>`<div class="sr-cmp-row ${cls}"><span>${lbl}</span><div class="sr-track"><div class="sr-fill" style="width:${typeof v==='number'?v/cmax*100:0}%"></div></div><span class="sr-val">${brl(v)}</span></div>`;
    let verdict = '<div class="sr-verdict nd">Custos "a definir".</div>';
    if(typeof c.tap==='number' && c.tap>0 && typeof c.real==='number'){ const est = c.real/c.tap-1; verdict = est>0.02 ? `<div class="sr-verdict estouro">Estouro de +${Math.round(est*100)}% sobre o TAP.</div>` : `<div class="sr-verdict ok">Dentro do orçamento — ${Math.round((c.real/c.tap)*100)}% do TAP consumido.</div>`; }
    const prox = (p.proximas&&p.proximas.length) ? p.proximas.map(a=>`<li><span class="sr-ad">${a.d}</span><span>${a.a}</span><span class="sr-ar">${a.resp||''}</span></li>`).join('') : '<li style="opacity:.6"><span>Nenhuma atividade cadastrada</span></li>';
    const atr = (p.atrasadas&&p.atrasadas.length) ? p.atrasadas.map(a=>`<li><span class="sr-ad">${a.d}</span><span>${a.a}</span><span class="sr-ar">${a.resp||''}</span></li>`).join('') : '<li style="opacity:.6"><span>Nenhuma atividade atrasada</span></li>';
    const rk = (p.riscos&&p.riscos.length) ? p.riscos.map(r=>`<div class="sr-risk-row"><span>${r.r}</span><span class="sr-sev ${r.sev}">${r.sev}</span></div>`).join('') : '<div class="sr-note">Sem riscos cadastrados.</div>';
    tabContent = `
      <div class="sr-head"><h3 style="margin:0;">Status Report — ${p.nome} (${p.codigo})</h3><button class="btn btn-primary btn-sm" data-action="exportar-pdf" data-id="${p.id}">📄 Exportar PDF</button></div>
      <div id="statusReportContent-${p.id}">
        <div class="sr-head"><h3 style="margin:0;">Linha do Tempo</h3><span class="emp-badge">${p.emp}</span></div>
        <div class="sr-sub">Kick Off: <b style="color:var(--bordo);">${p.kickoff}</b> &nbsp;·&nbsp; Go Live: <b style="color:var(--bordo);">${p.golive}</b></div>
        <div class="sr-tl">${steps}</div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:28px 0 14px;">Curva S</h3>
        ${curvaCombinada(p.curva||[])}
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:28px 0 14px;">Custos</h3>
        ${bar('TAP', c.tap, 'tap')}${bar('Custo Previsto', c.atual, '')}${bar('Realizado', c.real, 'real')}${verdict}
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:28px 0 14px;">Atividades</h3>
        <div class="row2"><div><b style="font-size:12.5px;">Próximas</b><ul class="sr-act-list" style="margin-top:8px;">${prox}</ul></div><div><b style="font-size:12.5px;">Atrasadas</b><ul class="sr-act-list atrasada" style="margin-top:8px;">${atr}</ul></div></div>
        <h3 style="font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:var(--bordo-dark);margin:28px 0 14px;">Riscos</h3>
        ${rk}
      </div>
    `;
  } else if(currentTab==='aumentocusto'){
    tabContent = renderAumentoCustoTab(p, {isAdmin:isAdmin(), currentUser, siteConfig, currentProjectId, toast});
  }

  // Farol de três luzes: só a luz do status atual acende (cinza = todas apagadas).
  const farolCor = {vermelho:'var(--color-status-bad)', amarelo:'var(--color-status-warn)', verde:'var(--color-status-ok)'}[p.farol] || 'var(--color-status-none)';
  const farol = `<div class="farol" role="img" aria-label="Farol: ${STATUS_LABEL[p.farol]||'A Definir'}">${['vermelho','amarelo','verde'].map(c=>`<span class="${p.farol===c?'on '+c:''}"></span>`).join('')}</div>`;
  const faseAtual = SR_FASES.indexOf(p.faseAtual);
  const fases = `<ol class="fases" aria-label="Fases do projeto">${SR_FASES.map((f,i)=>`<li class="${i<faseAtual?'feita':i===faseAtual?'atual':''}"${i===faseAtual?' aria-current="step"':''}>${f}</li>`).join('')}</ol>`;
  const temResponsavel = p.responsavel && p.responsavel!=='a definir';

  return `
    <header class="proj-head">
      ${farol}
      <div class="titulo">
        <h1 class="view-title">${escapeHtml(p.nome)}</h1>
        <div class="resumo"><span class="farol-txt" style="color:${farolCor}">${STATUS_LABEL[p.farol]||'A Definir'}</span>. ${escapeHtml(p.codigo||'Sem código')}${temResponsavel ? `, sob responsabilidade de ${escapeHtml(p.responsavel)}` : ''}.</div>
      </div>
    </header>
    ${fases}
    <div class="panel">
      <div class="tabs">
        ${tabs.map(t=>`<div class="tab ${currentTab===t?'active':''}" data-action="switch-tab" data-tab="${t}">${tabLabels[t]}</div>`).join('')}
      </div>
      ${tabContent}
    </div>
  `;
}

function captureFormDraft(){
  const form = document.getElementById('formSolicitar') || document.getElementById('formCriar');
  if(!form) return;
  const fd = new FormData(form);
  formSolicitarDraft = {
    nome: fd.get('nome'), empresa: fd.get('empresa'), tipoProjeto: fd.get('tipoProjeto'),
    solicitanteNome: fd.get('solicitanteNome'), solicitanteEmail: fd.get('solicitanteEmail'),
    areaSolicitante: fd.get('areaSolicitante'), objetivo: fd.get('objetivo'),
    escopo: fd.get('escopo'), foraEscopo: fd.get('foraEscopo'),
    justificativa: fd.get('justificativa'), criterios: fd.get('criterios'),
    areasImpactadas: fd.getAll('areasImpactadas'),
  };
}

/* ===================== RENDER ===================== */
function render(){
  recalcularFarois();
  renderUserBox();
  const main = document.getElementById('main');
  if(!main) return;

  // Usuário comum sem acesso aprovado: mostra tela de pendência
  if(currentUser && !isAdmin() && isPendingApproval()){
    // Esconde o nav lateral para usuários pendentes
    const nav = document.getElementById('navContainer');
    if(nav) nav.innerHTML = '';
    renderPendingApproval();
    return;
  }

  renderNav();
  if(currentView==='dashboard') main.innerHTML = viewDashboard();
  else if(currentView==='solicitar') main.innerHTML = viewSolicitar();
  else if(currentView==='aprovar') main.innerHTML = viewAprovar();
  else if(currentView==='abertura') main.innerHTML = viewAberturaPMO();
  else if(currentView==='criar') main.innerHTML = viewCriarProjeto();
  else if(currentView==='projetos-lista') main.innerHTML = viewProjetosLista();
  else if(currentView==='artefatos') main.innerHTML = viewArtefatos();
  else if(currentView==='usuarios') main.innerHTML = viewUsuarios();
  else if(currentView==='usuario-config') main.innerHTML = viewUsuarioConfig();
  else if(currentView==='equipes') main.innerHTML = viewEquipes();
  else if(currentView==='configuracao') main.innerHTML = viewConfiguracao();
  else if(currentView==='detalhe') main.innerHTML = viewDetalhe();

  if(currentView==='detalhe' && currentTab==='cronograma'){ const p = portfolio.find(x=>x.id===currentProjectId); if(p) initGanttChart(p); }

  if(currentView==='solicitar'){
    const form = document.getElementById('formSolicitar');
    if(form) form.addEventListener('submit', async (ev)=>{
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const recursos = formRecursos.map(r=>({nome:r.nome,qtd:parseFloat(r.qtd)||1,valorUnit:parseFloat(r.valorUnit)||0,valor:parseFloat(r.qtd||1)*parseFloat(r.valorUnit||0)})).filter(r=>r.nome&&r.nome.trim());
      const total = recursos.reduce((s,r)=>s+r.qtd*r.valorUnit,0);
      try{
        const rec = await api.entities.SolicitacaoProjeto.create({nome:fd.get('nome'), empresa:fd.get('empresa'), tipoProjeto:fd.get('tipoProjeto'), solicitanteNome:fd.get('solicitanteNome'), solicitanteEmail:fd.get('solicitanteEmail'), areaSolicitante:fd.get('areaSolicitante'), objetivo:fd.get('objetivo'), escopo:fd.get('escopo'), foraEscopo:fd.get('foraEscopo'), justificativa:fd.get('justificativa'), criterios:fd.get('criterios'), areasImpactadas:fd.getAll('areasImpactadas'), recursos, custoEstimadoTotal:total, dataAbertura:new Date().toLocaleDateString('pt-BR'), status:'pendente'});
        pendentes.push(rec);
        formSolicitarDraft=null; formRecursos=[{nome:'',qtd:1,valorUnit:0}];
        toast('Solicitação enviada para aprovação.'); currentView='aprovar';
      }catch(e){ toast('Erro: '+(e.message||e)); }
      render();
    });
  }

  if(currentView==='criar'){
    const form = document.getElementById('formCriar');
    if(form) form.addEventListener('submit', async (ev)=>{
      ev.preventDefault();
      const fd = new FormData(ev.target);
      captureFormDraft();
      const recursos = formRecursos.map(r=>({nome:r.nome,qtd:parseFloat(r.qtd)||1,valorUnit:parseFloat(r.valorUnit)||0})).filter(r=>r.nome&&r.nome.trim());
      const total = recursos.reduce((s,r)=>s+r.qtd*r.valorUnit,0);
      if(!criarState.codigo||!criarState.codigo.trim()){ toast('Informe o Código do Projeto.'); return; }
      if(portfolio.some(p=>(p.codigo||'').trim().toLowerCase()===criarState.codigo.trim().toLowerCase())){ toast('Código de projeto já existente'); return; }
      if(!criarState.pmoAprovador||!criarState.pmoAprovador.trim()){ toast('Informe o Nome do PMO Aprovador.'); return; }
      const areasArr = fd.getAll('areasImpactadas')||[];
      const crit = calcularCriticidade({prazo:criarState.prazo||1, custo:bandaCustoAuto(total), areas:bandaAreasAuto(areasArr.length), impacto:criarState.impacto||1, aquisicao:criarState.aquisicao||1});
      try{
        const np=await api.entities.Projeto.create({codigo:criarState.codigo, nome:fd.get('nome'), unidade:fd.get('tipoProjeto')||'NEGOCIO', empresa:fd.get('empresa')||'Empresa A', responsavel:fd.get('solicitanteNome')||'a definir', status:criarState.status||'Backlog', farol:'cinza', faseAtual:'Iniciação', dataInicio:'a definir', dataFim:'a definir', kickoff:'a definir', golive:'a definir', custoPrevisto:total||null, prazoPrevisto:null, prazoRealizado:null, objetivo:fd.get('objetivo'), justificativa:fd.get('justificativa'), escopo:fd.get('escopo'), foraEscopo:fd.get('foraEscopo'), criterios:fd.get('criterios'), areaSolicitante:fd.get('areaSolicitante'), solicitanteNome:fd.get('solicitanteNome'), solicitanteEmail:fd.get('solicitanteEmail'), areasImpactadas:areasArr, recursos, criticidade:crit.score, criticidadeLabel:crit.label, equipe_id:criarState.equipe_id||'', pmoAprovador:criarState.pmoAprovador, dataAberturaPMO:new Date().toLocaleDateString('pt-BR'), proximas:[], atrasadas:[], curva:[]});
        const novoId=np.id;
        portfolio.push({...np, emp:np.empresa, equipe:[], docAcessos:[]});
        if(fd.get('solicitanteEmail')){ try{ await api.entities.EquipeProjeto.create({projeto_id:novoId, email:String(fd.get('solicitanteEmail')).toLowerCase(), papel:'Solicitante'}); portfolio[portfolio.length-1].equipe.push(String(fd.get('solicitanteEmail')).toLowerCase()); }catch(e){} }
        if(total){ try{ const oi=await api.entities.CustoOI.create({projeto_id:novoId, tipoCusto:'PC', numero:'', controladoPMO:'Não', status:'Aberta', tap:total, atual:total, realizado:0}); custosOI[novoId]=[oi]; }catch(e){} }
        toast('Projeto criado: '+criarState.codigo);
        formSolicitarDraft=null; formRecursos=[{nome:'',qtd:1,valorUnit:0}]; criarState={codigo:'',pmoAprovador:'',prazo:1,impacto:1,aquisicao:1,equipe_id:'',status:'Backlog'};
        currentView='detalhe'; currentProjectId=novoId; currentTab='informacao';
      }catch(e){ toast('Erro: '+(e.message||e)); }
      render();
    });
  }
}

/* ===================== EVENTOS ===================== */
let clickHandler, changeHandler;

export function initPMOApp() {
  initAumentoGlobals();
  window.__aplicarFiltrosProjetos = function(){
    const g=id=>{ const el=document.getElementById(id); return el?el.value:''; };
    projetosFiltros = { codigo:g('filtroCodigo'), nome:g('filtroNome'), empresa:g('filtroEmpresa'), responsavel:g('filtroResp'), fase:g('filtroFase'), status:g('filtroStatus'), farol:g('filtroFarol'), inicioDe:g('filtroInicioDe'), inicioAte:g('filtroInicioAte'), fimDe:g('filtroFimDe'), fimAte:g('filtroFimAte') };
    projetosPage=0;
    render();
  };
  window.__limparFiltrosProjetos = function(){ projetosFiltros={}; projetosPage=0; render(); };

  window.__updRecurso = function(idx, field, value){
    if(!formRecursos[idx]) return;
    formRecursos[idx][field] = value;
    const total = formRecursos.reduce((s,r)=>s+parseFloat(r.qtd||1)*parseFloat(r.valorUnit||0),0);
    const disp = document.getElementById('recursoTotalDisplay');
    if(disp) disp.textContent = fmtBRL(total);
    // update row value cell
    const valCell = document.getElementById('rec-val-'+idx);
    if(valCell) valCell.textContent = fmtBRL(parseFloat(formRecursos[idx].qtd||1)*parseFloat(formRecursos[idx].valorUnit||0));
  };

  clickHandler = async (ev)=>{
    const el = ev.target.closest('[data-action]');
    if(!el) return;
    const action = el.dataset.action;

    if(action && action.startsWith('aumento-')){ await handleAumentoClick(action, el, {isAdmin:isAdmin(), currentUser, siteConfig, currentProjectId, toast}); render(); return; }

    if(action==='goto'){ currentView=el.dataset.view; if(currentView==='usuarios'&&isAdmin()){ userPage=0; await loadUsers(); await reloadSolicitacoes(); } if(currentView==='equipes'&&isAdmin()){ await reloadEquipes(); } render(); }
    else if(action==='user-page-prev'){ if(userPage>0) userPage--; render(); }
    else if(action==='user-page-next'){ const tp=Math.max(1,Math.ceil(usersList.length/10)); if(userPage<tp-1) userPage++; render(); }
    else if(action==='projetos-page-prev'){ if(projetosPage>0) projetosPage--; render(); }
    else if(action==='projetos-page-next'){ projetosPage++; render(); }
    else if(action==='toggle-filtros-projetos'){ projetosFiltrosOpen=!projetosFiltrosOpen; render(); }
    else if(action==='aplicar-filtros-projetos'){ window.__aplicarFiltrosProjetos(); }
    else if(action==='limpar-filtros-projetos'){ window.__limparFiltrosProjetos(); }
    else if(action==='goto-project'){ currentView='detalhe'; currentProjectId=el.dataset.id; currentTab='informacao'; resetAumentoView(); render(); }
    else if(action==='toggle-sidebar'){ sidebarCollapsed=!sidebarCollapsed; renderNav(); }
    else if(action==='toggle-group'){ const g=el.dataset.group; treeOpen[g]=!treeOpen[g]; render(); }
    else if(action==='switch-tab'){ currentTab=el.dataset.tab; if(currentTab==='cronograma' && currentProjectId){ await ensureCronogramaDB(currentProjectId); } render(); }
    else if(action==='add-recurso'){ captureFormDraft(); formRecursos.push({nome:'',qtd:1,valorUnit:0}); render(); }
    else if(action==='del-recurso'){ captureFormDraft(); const idx=parseInt(el.dataset.ridx); formRecursos.splice(idx,1); if(!formRecursos.length) formRecursos.push({nome:'',qtd:1,valorUnit:0}); render(); }
    else if(action==='aprovar'){
      const r=pendentes.find(x=>x.id===el.dataset.id); if(!r) return;
      const nomeAprovador=(document.getElementById('aprovador-'+r.id)||{}).value||'';
      if(!nomeAprovador){ toast('Informe o nome do aprovador.'); return; }
      try{
        await api.entities.SolicitacaoProjeto.update(r.id, {status:'aprovado', aprovador:nomeAprovador, dataAprovacao:new Date().toLocaleDateString('pt-BR')});
        aprovados.push({...r, status:'aprovado', aprovador:nomeAprovador, dataAprovacao:new Date().toLocaleDateString('pt-BR')});
        pendentes=pendentes.filter(x=>x.id!==el.dataset.id);
        toast('Solicitação aprovada — aguardando Abertura pelo PMO.');
      }catch(e){ toast('Erro: '+(e.message||e)); }
      render();
    }
    else if(action==='reprovar'){ if(!confirm('Reprovar esta solicitação?')) return; try{ await api.entities.SolicitacaoProjeto.update(el.dataset.id, {status:'reprovado'}); }catch(e){ toast('Erro: '+(e.message||e)); } pendentes=pendentes.filter(x=>x.id!==el.dataset.id); toast('Solicitação reprovada.'); render(); }
    else if(action==='reprovar-aprovado'){ if(!confirm('Reprovar este projeto aprovado?')) return; try{ await api.entities.SolicitacaoProjeto.update(el.dataset.id, {status:'reprovado'}); }catch(e){ toast('Erro: '+(e.message||e)); } aprovados=aprovados.filter(x=>x.id!==el.dataset.id); delete aberturaState[el.dataset.id]; toast('Projeto reprovado antes da abertura.'); render(); }
    else if(action==='abrir-projeto'){
      const r=aprovados.find(x=>x.id===el.dataset.id); if(!r) return;
      const st=aberturaState[r.id]||{};
      if(!st.codigo||!st.codigo.trim()){ toast('Informe o Código.'); return; }
      if(portfolio.some(p=>(p.codigo||'').trim().toLowerCase()===st.codigo.trim().toLowerCase())){ toast('Código de projeto já existente'); return; }
      if(!st.pmoAprovador||!st.pmoAprovador.trim()){ toast('Informe o PMO Aprovador.'); return; }
      const custoTotal=getCustoTotal(r);
      const crit=calcularCriticidade({prazo:st.prazo||1, custo:bandaCustoAuto(custoTotal), areas:bandaAreasAuto((r.areasImpactadas||[]).length), impacto:st.impacto||1, aquisicao:st.aquisicao||1});
      try{
        const np=await api.entities.Projeto.create({codigo:st.codigo, nome:r.nome, unidade:r.tipoProjeto||'NEGOCIO', empresa:r.empresa||'Empresa A', responsavel:r.solicitanteNome||'a definir', status:st.status||'Backlog', farol:'cinza', faseAtual:'Iniciação', dataInicio:'a definir', dataFim:'a definir', kickoff:'a definir', golive:'a definir', custoPrevisto:custoTotal||null, prazoPrevisto:null, prazoRealizado:null, objetivo:r.objetivo, justificativa:r.justificativa, escopo:r.escopo, foraEscopo:r.foraEscopo, criterios:r.criterios, areaSolicitante:r.areaSolicitante, solicitanteNome:r.solicitanteNome, solicitanteEmail:r.solicitanteEmail, areasImpactadas:r.areasImpactadas||[], recursos:r.recursos||[], criticidade:crit.score, criticidadeLabel:crit.label, equipe_id:st.equipe_id||'', aprovadorSolicitacao:r.aprovador, dataAprovacaoSolicitacao:r.dataAprovacao, pmoAprovador:st.pmoAprovador, dataAberturaPMO:new Date().toLocaleDateString('pt-BR'), proximas:[], atrasadas:[], curva:[]});
        const novoId=np.id;
        portfolio.push({...np, emp:np.empresa, equipe:[], docAcessos:[]});
        if(r.solicitanteEmail){ try{ await api.entities.EquipeProjeto.create({projeto_id:novoId, email:r.solicitanteEmail.toLowerCase().trim(), papel:'Solicitante'}); portfolio[portfolio.length-1].equipe.push(r.solicitanteEmail.toLowerCase().trim()); }catch(e){} }
        if(custoTotal){ try{ const oi=await api.entities.CustoOI.create({projeto_id:novoId, tipoCusto:'PC', numero:'', controladoPMO:'Não', status:'Aberta', tap:custoTotal, atual:custoTotal, realizado:0}); custosOI[novoId]=[oi]; }catch(e){} }
        await api.entities.SolicitacaoProjeto.update(r.id, {status:'aberto', projeto_id:novoId, codigoAtribuido:st.codigo, criticidade:crit.score, criticidadeLabel:crit.label, pmoAprovador:st.pmoAprovador});
        aprovados=aprovados.filter(x=>x.id!==r.id); delete aberturaState[r.id];
        toast('Projeto aberto: '+st.codigo); currentView='detalhe'; currentProjectId=novoId; currentTab='informacao';
      }catch(e){ toast('Erro ao abrir projeto: '+(e.message||e)); }
      render();
    }
    else if(action==='calcular-projeto'){ const p=portfolio.find(x=>x.id===el.dataset.id); if(!p) return; const m=calcularMetricas(p); p._metricas=m; p.farol=m.farolGeral; try{ await api.entities.Projeto.update(p.id, {farol:m.farolGeral, custoPrevisto:m.tapTotal, custoRealizado:m.realTotal, prazoPrevisto:m.prevPond, prazoRealizado:m.realPond}); }catch(e){} toast('Farol: '+STATUS_LABEL[m.farolGeral]); render(); }
    else if(action==='salvar-dados-projeto'){ const p=portfolio.find(x=>x.id===el.dataset.id); if(!p) return; const codEl=document.getElementById('editCodigo-'+p.id); const newCode=(codEl?codEl.value:'').trim(); if(!newCode){ toast('Informe o Código.'); return; } if(portfolio.some(x=>x.id!==p.id && (x.codigo||'').trim().toLowerCase()===newCode.toLowerCase())){ toast('Código de projeto já existente'); return; } try{ await api.entities.Projeto.update(p.id, {codigo:newCode}); p.codigo=newCode; toast('Código do projeto salvo.'); }catch(e){ toast('Erro: '+(e.message||e)); } render(); }
    else if(action==='exportar-pdf'){ const p=portfolio.find(x=>x.id===el.dataset.id); if(p) await exportarStatusReportPDF(p); }
    else if(action==='exportar-tap'){ const p=portfolio.find(x=>x.id===el.dataset.id); if(p) exportarTAPPDF(p); }
    else if(action==='add-diario'){ const txt=(document.getElementById('diarioTexto')||{}).value||''; if(!txt.trim()) return; const pid=el.dataset.id; try{ const rec=await api.entities.DiarioBordo.create({projeto_id:pid, autor:currentUser?currentUser.name:'Usuário', autor_email:currentUser?currentUser.email:'', texto:txt, data:new Date().toLocaleDateString('pt-BR')}); diarios[pid]=diarios[pid]||[]; diarios[pid].push(rec); toast('Apontamento registrado.'); }catch(e){ toast('Erro: '+(e.message||e)); } render(); }
    else if(action==='add-atividade'){ const pid=el.dataset.id; const list=cronogramas[pid]||[]; const last=list[list.length-1]; try{ const rec=await api.entities.CronogramaAtividade.create({projeto_id:pid, nome:'Nova Atividade', pred:last?last.id:'', inicioManual:toISO(new Date()), duracao:5, responsavel:'', progresso:0}); list.push(rec); }catch(e){ list.push({id:guid(), projeto_id:pid, nome:'Nova Atividade', pred:last?last.id:'', inicioManual:toISO(new Date()), duracao:5, responsavel:'', progresso:0}); } cronogramas[pid]=list; render(); }
    else if(action==='del-atividade'){ const pid=el.dataset.id, aid=el.dataset.aid; const list=cronogramas[pid]||[]; try{ await api.entities.CronogramaAtividade.delete(aid); }catch(e){} const affected=list.filter(a=>a.pred===aid); for(const a of affected){ try{ await api.entities.CronogramaAtividade.update(a.id,{pred:''}); }catch(e){} } cronogramas[pid]=list.filter(a=>a.id!==aid).map(a=>a.pred===aid?{...a,pred:''}:a); toast('Atividade removida.'); render(); }
    else if(action==='remover-anexo'){ const pid=el.dataset.id; if(anexos[pid]){ try{ await api.entities.Anexo.delete(anexos[pid].id); }catch(e){} } delete anexos[pid]; toast('Anexo removido.'); render(); }
    else if(action==='add-equipe'){ const pid=el.dataset.id, p=portfolio.find(x=>x.id===pid); if(!p) return; const input=document.getElementById('novaEquipe-'+pid); const email=input?input.value.trim().toLowerCase():''; if(!email||!email.includes('@')){ toast('E-mail inválido.'); return; } p.equipe=p.equipe||[]; if(p.equipe.includes(email)){ toast('E-mail já na equipe.'); return; } try{ await api.entities.EquipeProjeto.create({projeto_id:pid, email}); p.equipe.push(email); toast(email+' adicionado à equipe.'); }catch(e){ toast('Erro: '+(e.message||e)); } render(); }
    else if(action==='del-equipe'){ const pid=el.dataset.id, email=el.dataset.email, p=portfolio.find(x=>x.id===pid); if(!p) return; try{ const recs=await api.entities.EquipeProjeto.filter({projeto_id:pid, email}); for(const r of recs){ await api.entities.EquipeProjeto.delete(r.id); } }catch(e){} p.equipe=(p.equipe||[]).filter(e=>e!==email); toast('Participante removido.'); render(); }
    else if(action==='add-doc-acesso'){ const pid=el.dataset.id, p=portfolio.find(x=>x.id===pid); if(!p) return; const input=document.getElementById('novaDocAcesso-'+pid); const email=input?input.value.trim().toLowerCase():''; if(!email||!email.includes('@')){ toast('E-mail inválido.'); return; } p.docAcessos=p.docAcessos||[]; if(p.docAcessos.includes(email)){ toast('E-mail já tem acesso.'); return; } try{ await api.entities.AcessoDocumento.create({projeto_id:pid, email}); p.docAcessos.push(email); toast(email+' adicionado ao acesso de documentos.'); }catch(e){ toast('Erro: '+(e.message||e)); } render(); }
    else if(action==='del-doc-acesso'){ const pid=el.dataset.id, email=el.dataset.email, p=portfolio.find(x=>x.id===pid); if(!p) return; try{ const recs=await api.entities.AcessoDocumento.filter({projeto_id:pid, email}); for(const r of recs){ await api.entities.AcessoDocumento.delete(r.id); } }catch(e){} p.docAcessos=(p.docAcessos||[]).filter(e=>e!==email); toast('Acesso removido.'); render(); }
    else if(action==='logout'){ try{ await api.auth.logout('/login'); }catch(e){ window.location.href='/login'; } }
    else if(action==='salvar-config'){ const form=document.getElementById('formConfig'); if(!form) return; const fd=new FormData(form); siteConfig={nomeOrganizacao:fd.get('nomeOrganizacao'), empresas:fd.get('empresas'), moeda:fd.get('moeda'), emailPMO:fd.get('emailPMO'), email_gerencia:fd.get('email_gerencia'), email_diretoria:fd.get('email_diretoria'), email_diretor_geral:fd.get('email_diretor_geral'), limiteVerdePrazo:-5, limiteAmareloPrazo:-15, limiteVerdeCusto:2, limiteAmareloCusto:10}; try{ if(siteConfig.id){ await api.entities.Configuracao.update(siteConfig.id, siteConfig); } else { const rec=await api.entities.Configuracao.create(siteConfig); siteConfig=rec; } toast('Configuração salva.'); }catch(e){ toast('Erro: '+(e.message||e)); } render(); }
    else if(action==='add-solicitacao'){ const form=document.getElementById('formSolicitarAcesso'); if(!form) return; const fd=new FormData(form); const nome=(fd.get('nome')||'').toString().trim(), email=(fd.get('email')||'').toString().trim().toLowerCase(); if(!email||!email.includes('@')){ toast('E-mail inválido.'); return; } if(solicitacoesAcesso.some(s=>s.email===email)){ toast('Já existe solicitação para este e-mail.'); return; } try{ await api.entities.solicitacoesAcesso.create({nome,email,data:new Date().toLocaleDateString('pt-BR'),aprovado:false,bloqueado:false}); await reloadSolicitacoes(); toast('Solicitação registrada.'); }catch(e){ toast('Erro: '+(e.message||e)); } render(); }
    else if(action==='aprovar-solicitacao'){
      const email=el.dataset.email;
      const roleSel=document.querySelector('[data-aprovar-role="'+CSS.escape(email)+'"]');
      const eqSel=document.querySelector('[data-aprovar-equipe="'+CSS.escape(email)+'"]');
      const role=roleSel?roleSel.value:'user';
      const equipeId=eqSel?eqSel.value:'';
      try{ await api.users.inviteUser(email, role); }catch(e){ console.warn('inviteUser:', e.message||e); }
      const existUser=usersList.find(u=>(u.email||'').toLowerCase().trim()===email.toLowerCase().trim());
      if(existUser){ try{ await api.entities.User.update(existUser.id, {role}); }catch(e){ console.warn('User.update role:', e.message||e); } }
      if(equipeId){ try{ await api.entities.EquipeMembro.create({equipe_id:equipeId, email:email.toLowerCase().trim()}); (equipeMembros[equipeId]=equipeMembros[equipeId]||[]).push(email.toLowerCase().trim()); }catch(e){ console.warn('EquipeMembro:', e.message||e); } }
      try{
        const rec = solicitacoesAcesso.find(s=>s.email===email);
        if(rec) await api.entities.solicitacoesAcesso.update(rec.id, {aprovado:true, bloqueado:false});
        else await api.entities.solicitacoesAcesso.create({email, aprovado:true, bloqueado:false, data:new Date().toLocaleDateString('pt-BR')});
        await reloadSolicitacoes(); toast('Acesso aprovado para '+email+' ('+(role==='admin'?'Administrador':'Usuário Comum')+(equipeId?', equipe vinculada':'')+').'); if(isAdmin()) await loadUsers();
      }catch(e){ toast('Erro: '+(e.message||e)); }
      render();
    }
    else if(action==='rejeitar-solicitacao'){ const email=el.dataset.email; const rec=solicitacoesAcesso.find(s=>s.email===email); if(rec) try{ await api.entities.solicitacoesAcesso.delete(rec.id); await reloadSolicitacoes(); }catch(e){ toast('Erro: '+(e.message||e)); } toast('Solicitação rejeitada.'); render(); }
    else if(action==='bloquear-usuario'){
      const email=(el.dataset.email||'').toLowerCase().trim();
      if(!confirm('Remover acesso de '+email+'? O usuário não conseguirá mais acessar o sistema.')) return;
      try{
        const rec = solicitacoesAcesso.find(s=>s.email===email);
        if(rec) await api.entities.solicitacoesAcesso.update(rec.id, {aprovado:false, bloqueado:true});
        else await api.entities.solicitacoesAcesso.create({email, aprovado:false, bloqueado:true, data:new Date().toLocaleDateString('pt-BR')});
        await reloadSolicitacoes(); toast('Acesso removido de '+email+'.');
      }catch(e){ toast('Erro: '+(e.message||e)); }
      render();
    }
    else if(action==='desbloquear-usuario'){
      const email=(el.dataset.email||'').toLowerCase().trim();
      try{
        const rec = solicitacoesAcesso.find(s=>s.email===email);
        if(rec) await api.entities.solicitacoesAcesso.update(rec.id, {bloqueado:false, aprovado:true});
        await reloadSolicitacoes(); toast('Acesso reativado para '+email+'.');
      }catch(e){ toast('Erro: '+(e.message||e)); }
      render();
    }
    else if(action==='config-usuario'){ configUserEmail=(el.dataset.email||'').toLowerCase().trim(); currentView='usuario-config'; render(); }
    else if(action==='voltar-usuarios'){ currentView='usuarios'; render(); }
    else if(action==='salvar-config-usuario'){
      const email=(el.dataset.email||'').toLowerCase().trim();
      const u = usersList.find(x=>(x.email||'').toLowerCase().trim()===email);
      if(!u){ toast('Usuário não encontrado.'); return; }
      const verEquipe = document.getElementById('cfgVerEquipe') ? document.getElementById('cfgVerEquipe').checked : true;
      const abas = Array.from(document.querySelectorAll('.cfgAba:checked')).map(c=>c.value);
      const roleSel = document.getElementById('cfgRole');
      const newRole = roleSel ? roleSel.value : null;
      const updateData = {verProjetosEquipe:verEquipe, abasVisiveis:abas};
      if(newRole && newRole !== u.role) updateData.role = newRole;
      try{
        await api.entities.User.update(u.id, updateData);
        u.verProjetosEquipe = verEquipe; u.abasVisiveis = abas;
        if(newRole) u.role = newRole;
        if(currentUser && (currentUser.email||'').toLowerCase().trim()===email){ currentUser.verProjetosEquipe=verEquipe; currentUser.abasVisiveis=abas; if(newRole) currentUser.role=newRole; }
        toast('Configuração salva para '+email+'.'); currentView='usuarios';
      }catch(e){ toast('Erro: '+(e.message||e)); }
      render();
    }
    else if(action==='criar-equipe'){
      const form=document.getElementById('formEquipe'); if(!form) return;
      const fd=new FormData(form); const nome=(fd.get('nome')||'').toString().trim();
      if(!nome){ toast('Informe o nome da equipe.'); return; }
      try{ const rec=await api.entities.Equipe.create({nome, descricao:(fd.get('descricao')||'').toString()}); equipes.push(rec); toast('Equipe criada.'); }catch(e){ toast('Erro: '+(e.message||e)); }
      render();
    }
    else if(action==='del-equipe'){
      const eid=el.dataset.eid; if(!confirm('Excluir esta equipe? Membros serão removidos.')) return;
      try{ const recs=await api.entities.EquipeMembro.filter({equipe_id:eid}); for(const r of recs){ await api.entities.EquipeMembro.delete(r.id); } await api.entities.Equipe.delete(eid); }catch(e){}
      equipes=equipes.filter(e=>e.id!==eid); delete equipeMembros[eid]; toast('Equipe excluída.'); render();
    }
    else if(action==='add-membro-equipe'){
      const eid=el.dataset.eid; const input=document.getElementById('novoMembro-'+eid);
      const email=(input?input.value:'').trim().toLowerCase();
      if(!email||!email.includes('@')){ toast('E-mail inválido.'); return; }
      if(equipeMembros[eid]&&equipeMembros[eid].includes(email)){ toast('Membro já na equipe.'); return; }
      try{ await api.entities.EquipeMembro.create({equipe_id:eid, email}); (equipeMembros[eid]=equipeMembros[eid]||[]).push(email); toast(email+' adicionado.'); }catch(e){ toast('Erro: '+(e.message||e)); }
      render();
    }
    else if(action==='del-membro-equipe'){
      const eid=el.dataset.eid, email=(el.dataset.email||'').toLowerCase().trim();
      try{ const recs=await api.entities.EquipeMembro.filter({equipe_id:eid, email}); for(const r of recs){ await api.entities.EquipeMembro.delete(r.id); } }catch(e){}
      equipeMembros[eid]=(equipeMembros[eid]||[]).filter(e=>e!==email); toast('Membro removido.'); render();
    }
    else if(action==='solicitar-acesso-auto'){
      if(!currentUser) return;
      const jasolicitou = solicitacoesAcesso.some(s=>s.email===currentUser.email);
      if(jasolicitou){ toast('Solicitação já enviada.'); return; }
      const nome=currentUser.name||'';
      if(!nome||nome===currentUser.email){ toast('Nome não disponível.'); return; }
      try{ await api.entities.solicitacoesAcesso.create({nome, email:currentUser.email, data:new Date().toLocaleDateString('pt-BR'), aprovado:false, bloqueado:false}); try{localStorage.removeItem('pmo_pending_name_'+currentUser.email);}catch(e){} await reloadSolicitacoes(); toast('Solicitação enviada ao administrador!'); }catch(e){ toast('Erro: '+(e.message||e)); }
      render();
    }
    else if(action==='salvar-cronograma'){ toast('Cronograma salvo.'); }
    else if(action==='exportar-cronograma'){ const p=portfolio.find(x=>x.id===el.dataset.id); if(p) try{ await exportarCronogramaExcel(p); }catch(e){ toast('Erro: '+(e.message||e)); } }
    else if(action==='add-risco'){ const pid=el.dataset.id, list=registroRiscos[pid]||[]; try{ const rec=await api.entities.Risco.create({projeto_id:pid, descricao:'', tipo:'Risco', consequencia:'', nivel:1, probabilidade:1, medida:'Mitigar', plano:'', custo:0, status:'Aberto', obs:''}); list.push(rec); }catch(e){ list.push({id:'r_'+Date.now(), projeto_id:pid, descricao:'', tipo:'Risco', consequencia:'', nivel:1, probabilidade:1, medida:'Mitigar', plano:'', custo:0, status:'Aberto', obs:''}); } registroRiscos[pid]=list; render(); }
    else if(action==='del-risco'){ const pid=el.dataset.id, rid=el.dataset.rid; try{ await api.entities.Risco.delete(rid); }catch(e){} registroRiscos[pid]=(registroRiscos[pid]||[]).filter(r=>r.id!==rid); toast('Risco removido.'); render(); }
    else if(action==='criar-doc'){ docTemplateAtivo=el.dataset.tpl; docViewId=null; render(); }
    else if(action==='cancelar-doc'){ docTemplateAtivo=null; render(); }
    else if(action==='salvar-doc'){
      const pid=el.dataset.id, tplId=el.dataset.tpl, tpl=templates.find(t=>t.id===tplId); if(!tpl) return;
      const form=document.getElementById('formDoc'); const valores={};
      tpl.campos.forEach((c,i)=>{ const inp=form?form.querySelector('[data-docfield="'+i+'"]'):null; valores[c.label]=inp?inp.value:''; });
      try{ const rec=await api.entities.Documento.create({projeto_id:pid, template_id:tpl.id, templateNome:tpl.nome, templateCodigo:tpl.codigo, valores, dataCriacao:new Date().toLocaleDateString('pt-BR'), criadoPor:currentUser?currentUser.name:'', criadoPor_email:currentUser?currentUser.email:''}); documentos[pid]=documentos[pid]||[]; documentos[pid].push(rec); toast('Documento "'+tpl.nome+'" criado.'); }catch(e){ toast('Erro: '+(e.message||e)); } docTemplateAtivo=null; render();
    }
    else if(action==='ver-doc'){ docViewId=el.dataset.doc; render(); }
    else if(action==='fechar-doc'){ docViewId=null; render(); }
    else if(action==='del-doc'){ const pid=el.dataset.id, did=el.dataset.doc; try{ await api.entities.Documento.delete(did); }catch(e){} documentos[pid]=(documentos[pid]||[]).filter(d=>d.id!==did); if(docViewId===did) docViewId=null; toast('Documento removido.'); render(); }
    else if(action==='del-doc-anexo'){ const pid=el.dataset.id, aid=el.dataset.aid; try{ await api.entities.Anexo.delete(aid); }catch(e){} docAnexos[pid]=(docAnexos[pid]||[]).filter(a=>a.id!==aid); toast('Anexo removido.'); render(); }
    else if(action==='add-oi'){ const pid=el.dataset.id, list=custosOI[pid]||[]; try{ const rec=await api.entities.CustoOI.create({projeto_id:pid, tipoCusto:'OI', numero:'', controladoPMO:'Sim', status:'Aberta', tap:0, atual:0, realizado:0}); list.push(rec); }catch(e){ list.push({id:'oi_'+Date.now(), projeto_id:pid, tipoCusto:'OI', numero:'', controladoPMO:'Sim', status:'Aberta', tap:0, atual:0, realizado:0}); } custosOI[pid]=list; render(); }
    else if(action==='del-oi'){ const pid=el.dataset.id, oid=el.dataset.oid; try{ await api.entities.CustoOI.delete(oid); }catch(e){} custosOI[pid]=(custosOI[pid]||[]).filter(o=>o.id!==oid); toast('Custo removido.'); render(); }
    else if(action==='add-cond'){ const pid=el.dataset.id, list=condPagamento[pid]||[]; try{ const rec=await api.entities.CondicaoPagamento.create({projeto_id:pid, fornecedor:'', pct:0, dataPrevista:''}); list.push(rec); }catch(e){ list.push({id:'cp_'+Date.now(), projeto_id:pid, fornecedor:'', pct:0, dataPrevista:''}); } condPagamento[pid]=list; render(); }
    else if(action==='del-cond'){ const pid=el.dataset.id, cid=el.dataset.condid; try{ await api.entities.CondicaoPagamento.delete(cid); }catch(e){} condPagamento[pid]=(condPagamento[pid]||[]).filter(c=>c.id!==cid); toast('Condição removida.'); render(); }
  };

  changeHandler = async (ev)=>{
    // File inputs
    const fileEl = ev.target.closest('[data-action-file]');
    if(fileEl){
      const file = fileEl.files && fileEl.files[0];
      if(!file) return;
      const pid = fileEl.dataset.id;
      if(fileEl.dataset.actionFile==='anexar-cronograma'){
        try{ toast('Importando...'); const qtd=await importarExcelCronograma(pid,file); toast('Cronograma importado: '+qtd+' atividades.'); render(); }
        catch(e){ console.error(e); toast('Erro ao importar: '+(e.message||e)); }
      } else if(fileEl.dataset.actionFile==='anexar-doc'){
        const allFiles = fileEl.files;
        docAnexos[pid] = docAnexos[pid] || [];
        for(const f of allFiles){ try{ const ax=await api.entities.Anexo.create({projeto_id:pid, tipo:'documento', nome:f.name, tamanho:f.size, data:new Date().toLocaleDateString('pt-BR')}); docAnexos[pid].push(ax); }catch(e){ docAnexos[pid].push({id:'da_'+Date.now(), projeto_id:pid, tipo:'documento', nome:f.name, tamanho:f.size, data:new Date().toLocaleDateString('pt-BR')}); } }
        toast(allFiles.length+' arquivo(s) anexado(s).'); render();
      }
      return;
    }
    const statusSel = ev.target.closest('[data-action="alterar-status"]');
    if(statusSel){ const p=portfolio.find(x=>x.id===statusSel.dataset.id); if(p){ const ns=statusSel.value; try{ await api.entities.Projeto.update(p.id, {status:ns}); p.status=ns; toast('Status atualizado: '+ns); }catch(e){ toast('Erro: '+(e.message||e)); } render(); } return; }
    if(ev.target.closest&&ev.target.closest('#formCriar')) captureFormDraft();
    const criarEl = ev.target.closest('[data-criar-field]');
    if(criarEl){ const field=criarEl.dataset.criarField; if(['prazo','impacto','aquisicao'].includes(field)) criarState[field]=parseInt(criarEl.value); else criarState[field]=criarEl.value; render(); return; }
    const draftEl = ev.target.closest('[data-draft-id]');
    if(draftEl){ const rid=draftEl.dataset.draftId, field=draftEl.dataset.draftField, st=aberturaState[rid]||(aberturaState[rid]={codigo:'',prazo:1,impacto:1,aquisicao:1,pmoAprovador:'',equipe_id:'',status:'Backlog'}); if(['prazo','impacto','aquisicao'].includes(field)) st[field]=parseInt(draftEl.value); else st[field]=draftEl.value; render(); return; }
    const el = ev.target.closest('[data-field]');
    if(!el) return;
    const pid=el.dataset.cid, field=el.dataset.field;

    if(el.dataset.aid){
      const list=cronogramas[pid]; if(!list) return;
      const act=list.find(a=>a.id===el.dataset.aid); if(!act) return;
      if(field==='duracao') act.duracao=Math.max(1,parseInt(el.value)||1);
      else if(field==='progresso') act.progresso=Math.min(100,Math.max(0,parseInt(el.value)||0));
      else if(field==='terminoManual'){ if(act.pred){act.pred='';act.predecessoras='';} const s=new Date((act.inicioManual||toISO(new Date()))+'T00:00:00'), e=new Date(el.value+'T00:00:00'); if(!isNaN(s)&&!isNaN(e)&&e>=s) act.duracao=Math.round((e-s)/86400000)+1; }
      else if(field==='inicioManual'){ act.inicioManual=el.value; if(act.pred){act.pred='';act.predecessoras='';} }
      else if(field==='predecessoras'){ act.predecessoras=el.value; const m=el.value.match(/(\d+)/); if(m){const pi=parseInt(m[1])-1; if(list[pi]&&list[pi].id!==act.id) act.pred=list[pi].id; else act.pred='';}else act.pred=''; }
      else act[field]=el.value;
      try{ await api.entities.CronogramaAtividade.update(act.id, {nome:act.nome, pred:act.pred, predecessoras:act.predecessoras, inicioManual:act.inicioManual, duracao:act.duracao, responsavel:act.responsavel, progresso:act.progresso, inicioLB:act.inicioLB, terminoLB:act.terminoLB}); }catch(e){}
      render();
    } else if(el.dataset.oid){
      const list=custosOI[pid]; if(!list) return;
      const row=list.find(o=>o.id===el.dataset.oid); if(!row) return;
      if(['tap','atual','realizado'].includes(field)) row[field]=parseFloat(el.value)||0; else row[field]=el.value;
      try{ const u={}; u[field]=row[field]; await api.entities.CustoOI.update(row.id, u); }catch(e){}
      render();
    } else if(el.dataset.rid){
      const list=registroRiscos[pid]; if(!list) return;
      const item=list.find(r=>r.id===el.dataset.rid); if(!item) return;
      if(['nivel','probabilidade'].includes(field)) item[field]=parseInt(el.value)||1; else if(field==='custo') item[field]=parseFloat(el.value)||0; else item[field]=el.value;
      try{ const u={}; u[field]=item[field]; await api.entities.Risco.update(item.id, u); }catch(e){}
      render();
    } else if(el.dataset.condid){
      const list=condPagamento[pid]; if(!list) return;
      const item=list.find(c=>c.id===el.dataset.condid); if(!item) return;
      if(field==='pct') item[field]=parseFloat(el.value)||0; else item[field]=el.value;
      try{ const u={}; u[field]=item[field]; await api.entities.CondicaoPagamento.update(item.id, u); }catch(e){}
      render();
    }
  };

  document.addEventListener('click', clickHandler);
  document.addEventListener('change', changeHandler);

  // Acesso pelo teclado: itens clicáveis feitos com <div data-action> ganham foco e respondem a Enter/Espaço.
  const NATIVOS = 'a,button,input,select,textarea,label,option';
  const tornarFocaveis = (raiz) => raiz.querySelectorAll('[data-action]:not([tabindex])').forEach(el => {
    if(el.matches(NATIVOS)) return;
    el.tabIndex = 0;
    if(!el.hasAttribute('role')) el.setAttribute('role', 'button');
  });
  const pmoRoot = document.querySelector('.pmo-root');
  const observer = new MutationObserver(() => pmoRoot && tornarFocaveis(pmoRoot));
  if(pmoRoot){ tornarFocaveis(pmoRoot); observer.observe(pmoRoot, {childList:true, subtree:true}); }
  const keyHandler = (ev) => {
    if(ev.key!=='Enter' && ev.key!==' ') return;
    const el = ev.target.closest && ev.target.closest('[data-action]');
    if(!el || el !== ev.target || el.matches(NATIVOS)) return;
    ev.preventDefault();
    el.click();
  };
  document.addEventListener('keydown', keyHandler);

  (async () => {
    await loadCurrentUser();
    await loadData();
  })();

  return () => {
    document.removeEventListener('click', clickHandler);
    document.removeEventListener('change', changeHandler);
    document.removeEventListener('keydown', keyHandler);
    observer.disconnect();
    delete window.__updRecurso;
    delete window.__aplicarFiltrosProjetos;
    delete window.__limparFiltrosProjetos;
    destroyAumentoGlobals();
  };
}