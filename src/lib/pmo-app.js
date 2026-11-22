import { api } from '@/api/client';
import { parseExcelCronograma } from '@/lib/pmo-excel-import';
import { STATUS as STATUS_PROJETO, filtrarProjetos, ordenarProjetos, agruparKanban, escalaGantt, podeMoverPara, kanbanHtml, filtrosAtivos, FILTROS_DO_PAINEL, statusHtml, farolHtml, pessoaHtml, statusDe, farolDe } from '@/lib/projetos-lista';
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
// Lista de projetos: abre nos projetos em andamento; a visão escolhida fica guardada neste navegador.
const PROJETOS_FILTRO_INICIAL = {status:'Em andamento'};
let projetosFiltros = {...PROJETOS_FILTRO_INICIAL};
let projetosFiltrosOpen = false;
let projetosVisao = (()=>{ try{ const v=localStorage.getItem('pmo_projetos_visao'); return ['kanban','gantt','tabela'].includes(v)?v:'kanban'; }catch(e){ return 'kanban'; } })();
let projetosAgrupar = 'fase';
let projetosOrdem = {k:'nome', asc:true};
let equipes = [];
let equipeMembros = {};
let configUserEmail = null;
let formRecursos = [{nome:'', qtd:1, valorUnit:0}];
let aberturaState = {};
let criarState = {codigo:'', pmoAprovador:'', prazo:1, impacto:1, aquisicao:1, equipe_id:'', status:'Backlog'};
let currentView = 'dashboard';
let currentProjectId = null;
let currentTab = 'informacao';
let treeOpen = {BACKLOG:false, ENCERRADOS:false};
let navGrupos = {projetos:true, entrada:true, admin:true};
let navBusca = '';
let dashEmpresa = '';   // filtro de empresa do dashboard
let dashFarol = '';     // farol escolhido na legenda do dashboard
let navTodos = false;
const NAV_LIMITE = 8;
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
        <div class="pending-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="2" width="32" height="32"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>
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
          Solicitar acesso ao sistema
        </button>` : `
        <div style="background:var(--bg-soft);border-radius:6px;padding:14px;font-size:12.5px;color:var(--ink-soft);">
          Solicitação enviada. Agora ela aguarda a aprovação do administrador.
        </div>`}
        <div class="mt-5">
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
/* ===================== TEMA (claro / escuro) ===================== */
// Sem escolha salva, segue o sistema. A escolha fica só neste navegador.
const temaEscuroSistema = () => typeof window!=='undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
function temaAtual(){ const t=document.documentElement.dataset.theme; return t==='dark'||t==='light' ? t : (temaEscuroSistema()?'dark':'light'); }
function alternarTema(){
  const novo = temaAtual()==='dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = novo;
  try{ localStorage.setItem('pmo_tema', novo); }catch(e){}
  renderUserBox();
  const b=document.querySelector('[data-action="alternar-tema"]'); if(b) b.focus();
}
function botaoTema(){
  const escuro = temaAtual()==='dark';
  const rot = escuro ? 'Usar modo claro' : 'Usar modo escuro';
  return `<button type="button" class="icone-btn" data-action="alternar-tema" aria-label="${rot}" title="${rot}">${svgIcon(escuro?'sol':'lua')}</button>`;
}
function renderUserBox(){
  const el = document.getElementById('userBox');
  if(!el) return;
  const sair = `<button type="button" class="icone-btn" data-action="logout" aria-label="Sair" title="Sair">${svgIcon('logout')}</button>`;
  if(!currentUser){ el.innerHTML = `<div class="avatar" aria-hidden="true">··</div><div class="quem"><div class="name">Carregando…</div></div>${botaoTema()}`; return; }
  const initials = (currentUser.name||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const roleLabel = currentUser.role==='admin' ? 'Administrador do PMO' : 'Participante';
  el.innerHTML = `<div class="avatar" aria-hidden="true" title="${escapeHtml(currentUser.email)}">${initials}</div><div class="quem"><div class="name" title="${escapeHtml(currentUser.email)}">${escapeHtml(currentUser.name)}</div><div class="role">${roleLabel}</div></div>${botaoTema()}${sair}`;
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
// Aviso no canto da tela. Com acao ({rotulo, acao}), ganha um botão (ex.: Desfazer) e fica mais tempo.
let toastTimer = null;
function toast(msg, acao){
  const t = document.getElementById('toast');
  if(!t) return;
  t.textContent = msg;
  if(acao){
    const b = document.createElement('button'); b.type='button'; b.className='toast-acao'; b.textContent=acao.rotulo;
    b.addEventListener('click', ()=>{ t.classList.remove('show'); acao.acao(); });
    t.appendChild(b);
  }
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.classList.remove('show'), acao ? 8000 : 2600);
}
function svgIcon(name){
  const P = {
    dashboard:'<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',
    list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    solicitar:'<path d="M12 3v12M6 9l6-6 6 6"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    aprovar:'<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.3 2.3L16 9.5"/>',
    abrir:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H3z"/><path d="M3 10h18l-2 9H5z"/>',
    criar:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M12 12v6M9 15h6"/>',
    users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 3.5a3 3 0 0 1 0 6M21 20c0-2.5-1.5-4.6-3.6-5.5"/>',
    groups:'<circle cx="12" cy="7" r="3"/><circle cx="5" cy="15" r="2.5"/><circle cx="19" cy="15" r="2.5"/><path d="M8 21c0-2.2 1.8-4 4-4s4 1.8 4 4"/>',
    artefatos:'<path d="M4 4h16v4H4zM5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/>',
    config:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    relogio:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pendente:'<circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/>',
    cancelado:'<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    kanban:'<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>',
    gantt:'<path d="M4 6h9M8 12h10M6 18h8"/>',
    filtro:'<path d="M4 5h16l-6 8v5l-4 2v-7z"/>',
    mais:'<path d="M12 5v14M5 12h14"/>',
    folder:'<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6z"/>',
    lua:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    sol:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    logout:'<path d="M15 12H4M8 8l-4 4 4 4M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5"/>',
    busca:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    fechar:'<path d="M6 6l12 12M18 6L6 18"/>',
    seta:'<path d="M6 9l6 6 6-6"/>',
  };
  if(!P[name]) return '';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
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
const SR_CORES = {pp:'var(--color-chart-plan-progress)', pr:'var(--color-chart-real-progress)', cp:'var(--color-chart-plan-cost)', cr:'var(--color-chart-real-cost)'};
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
  if(!serie.length||(!temPrazo&&!temCusto)) return '<p class="sr-note">Ainda não há medições. Preencha a curva S do projeto para ver o gráfico.</p>';
  const W=640,H=260,padL=44,padR=64,padB=36,padT=22;
  const maxP=Math.max(...serie.flatMap(p=>[p.pp,p.pr]).filter(v=>typeof v==='number'),100);
  const maxC=Math.max(...serie.flatMap(p=>[p.cp,p.cr]).filter(v=>typeof v==='number'),1);
  const x=i=>padL+i*((W-padL-padR)/Math.max(serie.length-1,1));
  const yP=v=>H-padB-(v/maxP)*(H-padB-padT);
  const yC=v=>H-padB-(v/maxC)*(H-padB-padT);
  // Os rótulos dos valores são guardados por mês e desenhados no fim, já afastados uns dos outros.
  const rotulos=[];
  function linha(key,cor,yfn,dash,fmt){
    const pts=serie.map((p,i)=>typeof p[key]==='number'?{i,x:x(i),y:yfn(p[key]),v:p[key]}:null).filter(Boolean);
    if(!pts.length) return '';
    let s=`<polyline fill="none" style="stroke:${cor}" stroke-width="2.6" ${dash?'stroke-dasharray="6 4"':''} points="${pts.map(p=>p.x+','+p.y).join(' ')}"/>`;
    pts.forEach(p=>{ s+=`<circle cx="${p.x}" cy="${p.y}" r="3.6" style="fill:${cor}"/>`; const dy=(key==='pr'||key==='cr')?16:-8; rotulos.push({i:p.i,x:p.x,y:p.y+dy,cor,txt:fmt(p.v)}); });
    return s;
  }
  function desenharRotulos(){
    const GAP=13, topo=padT-6, base=H-padB-2, ultimo=serie.length-1;
    const porMes={}; rotulos.forEach(r=>{ (porMes[r.i]=porMes[r.i]||[]).push(r); });
    let s='';
    Object.values(porMes).forEach(lista=>{
      lista.sort((a,b)=>a.y-b.y);
      // Empurra para baixo o que encosta no anterior; se passar da base, sobe o grupo todo.
      for(let k=1;k<lista.length;k++) lista[k].y=Math.max(lista[k].y, lista[k-1].y+GAP);
      const sobra=lista[lista.length-1].y-base; if(sobra>0) lista.forEach(r=>{ r.y-=sobra; });
      for(let k=0;k<lista.length;k++) lista[k].y=Math.max(lista[k].y, k? lista[k-1].y+GAP : topo);
      lista.forEach(r=>{
        // Nas pontas, o texto fica para dentro do gráfico, longe dos eixos.
        const anc = r.i===0&&ultimo>0 ? 'start' : (r.i===ultimo&&ultimo>0 ? 'end' : 'middle');
        const tx = anc==='start' ? r.x+6 : (anc==='end' ? r.x-6 : r.x);
        s+=`<text x="${tx}" y="${r.y}" text-anchor="${anc}" font-weight="600" class="sr-curve-valor" style="fill:${r.cor}">${r.txt}</text>`;
      });
    });
    return s;
  }
  const grid=[0,.25,.5,.75,1].map(f=>{const yy=padT+f*(H-padB-padT); return `<line x1="${padL}" y1="${yy}" x2="${W-padR}" y2="${yy}" style="stroke:var(--color-border)"/>`;}).join('');
  const eixoP=[0,.5,1].map(f=>`<text x="${padL-6}" y="${H-padB-f*(H-padB-padT)+3}" text-anchor="end">${Math.round(maxP*f)}%</text>`).join('');
  const eixoC=temCusto?[0,.5,1].map(f=>`<text x="${W-padR+6}" y="${H-padB-f*(H-padB-padT)+3}" text-anchor="start">${fmtK(maxC*f)}</text>`).join(''):'';
  const labels=serie.map((p,i)=>`<text x="${x(i)}" y="${H-padB+16}" text-anchor="middle">${p.m}</text>`).join('');
  const fmtPct=v=>Math.round(v)+'%';
  const svg=`<svg class="sr-curve-svg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${grid}${eixoP}${eixoC}${labels}${linha('pp',SR_CORES.pp,yP,true,fmtPct)}${linha('pr',SR_CORES.pr,yP,false,fmtPct)}${temCusto?linha('cp',SR_CORES.cp,yC,true,fmtK):''}${temCusto?linha('cr',SR_CORES.cr,yC,false,fmtK):''}${desenharRotulos()}</svg>`;
  const leg=['pp','pr','cp','cr'].filter(k=>k[0]!=='c'||temCusto).map(k=>`<span><svg width="26" height="8"><line x1="0" y1="4" x2="26" y2="4" style="stroke:${SR_CORES[k]}" stroke-width="2.6" ${k==='pp'||k==='cp'?'stroke-dasharray="6 4"':''}/></svg> ${SR_NOMES[k]}</span>`).join('');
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
  // Estouro = quanto o custo previsto (projeção) passa do TAP. Sem TAP ou sem previsão, não há como medir.
  const estouro = (o.tap && o.atual) ? ((o.atual/o.tap)-1)*100 : null;
  return {...o, saldo, aderencia, estouro};
}

/* ===================== RISCOS — classificação ===================== */
const RISCO_NIVEL = {1:'Muito Baixo',2:'Baixo',3:'Moderado',4:'Alto',5:'Muito Alto'};
const RISCO_PROB = {1:'Muito Baixa',2:'Baixa',3:'Moderada',4:'Alta',5:'Muito Alta'};
function riscoClassifInfo(grau){ if(grau<=4) return {label:'Não significativo', bg:'var(--color-status-ok-bg)', color:'var(--color-status-ok)'}; if(grau<=12) return {label:'Importante', bg:'var(--color-status-warn-bg)', color:'var(--color-status-warn)'}; return {label:'Significativo', bg:'var(--color-status-bad-bg)', color:'var(--color-status-bad)'}; }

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
  // Guarda a planilha importada (o servidor substitui a anterior do projeto).
  try{ anexos[pid]=await api.anexos.enviar(file, {projetoId:pid, tipo:'cronograma', importado:true, qtdAtividades:novas.length}); }
  catch(e){ console.error(e); toast('Cronograma importado, mas a planilha não foi guardada: '+(e.message||e)); }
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
    // O PDF sai sempre no tema claro, mesmo com a tela no escuro.
    const raizTema = document.documentElement, temaAntes = raizTema.dataset.theme;
    raizTema.dataset.theme = 'light';
    let canvas;
    try{ canvas = await html2canvas(src, { scale: 2, backgroundColor: '#ffffff', useCORS: true }); }
    finally{ if(temaAntes) raizTema.dataset.theme = temaAntes; else delete raizTema.dataset.theme; }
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
  // Estouro pela projeção (custo previsto x TAP): avisa antes de o dinheiro passar do orçamento.
  const estouroPct = (tapTotal>0 && atualTotal>0) ? ((atualTotal/tapTotal)-1)*100 : null;
  // Quanto do TAP já foi gasto (informativo; não define o farol).
  const consumoPct = tapTotal>0 ? (realTotal/tapTotal)*100 : null;
  let farolCusto;
  if(estouroPct===null) farolCusto='cinza';
  else if(estouroPct<=2) farolCusto='verde';
  else if(estouroPct<=10) farolCusto='amarelo';
  else farolCusto='vermelho';
  const farolGeral = [farolPrazo, farolCusto].reduce((a,b)=> FAROL_ORDEM[b]>FAROL_ORDEM[a] ? b : a);
  return {prevPond:Math.round(prevPond), realPond:Math.round(realPond), deltaPrazo:Math.round(deltaPrazo), farolPrazo, tapTotal, atualTotal, realTotal, estouroPct, consumoPct, farolCusto, farolGeral, qtdAtividades:acts.length, qtdOIs:ois.length};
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
  try{ el.innerHTML = ''; new window.Gantt(el, tasks, {view_mode:'Week',view_mode_select:true,language:'pt',readonly_progress:true,readonly_dates:true,popup_on:'hover',bar_height:22,padding:16,today_button:true});
    // A biblioteca deixa os controles em inglês: traduz só o texto visível.
    const raiz = el.closest('.gantt-container') || el.parentElement || el;
    const NOMES = {'Mode':'Escala','Hour':'Hora','Quarter Day':'¼ de dia','Half Day':'½ dia','Day':'Dia','Week':'Semana','Month':'Mês','Year':'Ano','Today':'Hoje'};
    raiz.querySelectorAll('button, option').forEach(n=>{ const t=n.textContent.trim(); if(NOMES[t]) n.textContent=NOMES[t]; });
    raiz.querySelectorAll('select').forEach(sel=>{ if(!sel.getAttribute('aria-label')) sel.setAttribute('aria-label','Escala do gráfico'); });
  }catch(e){ console.error('Erro Gantt:', e); }
}

/* ===================== NAV / SIDEBAR ===================== */
function renderNav(){
  const nav = document.getElementById('navContainer');
  if(!nav) return;
  const vis = getVisiblePortfolio();
  const emAndamento = vis.filter(p=>p.status==='Em andamento');
  const backlog = vis.filter(p=>!p.status || p.status==='Backlog');
  const encerrados = vis.filter(p=>p.status==='Concluído' || p.status==='Cancelado');
  const admin = isAdmin();

  const item = (view, icone, nome, cont) => {
    const ativo = currentView===view;
    return `<button type="button" class="nav-item ${ativo?'active':''}" data-action="goto" data-view="${view}" data-nome="${nome}"${ativo?' aria-current="page"':''}>${svgIcon(icone)}<span class="rot">${nome}</span>${cont?`<span class="nav-badge" aria-label="${cont} pendente${cont>1?'s':''}">${cont}</span>`:''}</button>`;
  };
  // No computador o menu é de ícones: o ícone do grupo leva a uma tela dele (destino = atributos do botão) e o submenu abre ao passar o mouse.
  // No celular o menu é uma lista, e o título do grupo abre e fecha o grupo.
  const menuDeIcones = window.matchMedia && window.matchMedia('(min-width:861px)').matches;
  const grupo = (id, titulo, corpo, icone, destino) => {
    if(!corpo) return '';
    const acao = menuDeIcones && destino ? destino :`data-action="toggle-nav-grupo" data-grupo="${id}" aria-expanded="${navGrupos[id]}"`;
    return `<div class="nav-grupo grupo-${id}${navGrupos[id]?'':' fechado'}"><button type="button" class="nav-grupo-tit" ${acao}><span class="nav-grupo-ico" aria-hidden="true">${svgIcon(icone)}</span><span class="nav-grupo-nome">${titulo}</span>${svgIcon('seta')}</button><div class="nav-grupo-corpo"><div class="nav-grupo-flyout-tit" aria-hidden="true">${titulo}</div>${corpo}</div></div>`;
  };
  const irPara = (view) => `data-action="goto" data-view="${view}"`;
  const projItem = (p) => { const ativo = currentView==='detalhe'&&currentProjectId===p.id; return `<button type="button" class="tree-item ${ativo?'active':''}" data-action="goto-project" data-id="${p.id}" title="${escapeHtml(p.nome)}"${ativo?' aria-current="page"':''}><span class="dot ${p.farol||'cinza'}"></span><span class="nome">${escapeHtml(p.nome)}</span></button>`; };

  // Projetos ativos: busca aparece quando passam de NAV_LIMITE; sem busca, mostra NAV_LIMITE e "ver todos".
  const comBusca = emAndamento.length > NAV_LIMITE;
  const termo = navBusca.trim().toLowerCase();
  const filtrados = termo ? emAndamento.filter(p=>(p.nome||'').toLowerCase().includes(termo) || (p.codigo||'').toLowerCase().includes(termo)) : emAndamento;
  const mostrar = comBusca && !navTodos && !termo ? filtrados.slice(0, NAV_LIMITE) : filtrados;
  const extra = (chave, rotulo, lista) => lista.length ? `<button type="button" class="nav-sub" data-action="toggle-group" data-group="${chave}" aria-expanded="${!!treeOpen[chave]}">${rotulo} (${lista.length})</button>${treeOpen[chave] ? `<div class="nav-sub-lista">${lista.map(projItem).join('')}</div>` : ''}` : '';
  const projetos = `
    ${comBusca ? `<div class="nav-busca">${svgIcon('busca')}<input type="search" id="navBusca" placeholder="Buscar projeto" aria-label="Buscar projeto" value="${escapeHtml(navBusca)}" autocomplete="off"></div>` : ''}
    ${mostrar.map(projItem).join('')}
    ${!emAndamento.length ? '<div class="nav-vazio">Nenhum projeto ativo.</div>' : ''}
    ${termo && !filtrados.length ? '<div class="nav-vazio">Nenhum projeto com esse nome.</div>' : ''}
    ${comBusca && !navTodos && !termo ? `<button type="button" class="nav-mais" data-action="nav-ver-todos">Ver todos os ${emAndamento.length} ativos</button>` : ''}
    <div class="nav-subs">${extra('BACKLOG','Backlog',backlog)}${extra('ENCERRADOS','Encerrados',encerrados)}</div>`;

  const pendSolic = solicitacoesAcesso.filter(s=>!s.aprovado&&!s.bloqueado).length;
  let html = item('dashboard','dashboard','Dashboard');
  if(admin) html += item('projetos-lista','list','Lista de projetos');
  // Projetos: admin vai para a lista; os demais, para o primeiro projeto ativo (sem nenhum, só abre o grupo).
  const destinoProjetos = admin ? irPara('projetos-lista') : (emAndamento[0] ? `data-action="goto-project" data-id="${emAndamento[0].id}"` : null);
  html += grupo('projetos', `Projetos ativos (${emAndamento.length})`, projetos, 'folder', destinoProjetos);
  html += grupo('entrada', 'Entrada de projetos',
    item('solicitar','solicitar','Solicitar projeto') +
    (admin ? item('aprovar','aprovar','Aprovar solicitações', pendentes.length) + item('abertura','abrir','Abrir projetos', aprovados.length) + item('criar','criar','Criar projeto') : ''), 'solicitar', irPara('solicitar'));
  if(admin) html += grupo('admin', 'Administração',
    item('usuarios','users','Usuários e acessos', pendSolic) + item('equipes','groups','Equipes') + item('artefatos','artefatos','Artefatos') + item('configuracao','config','Configuração'), 'config', irPara('usuarios'));

  const focado = document.activeElement && document.activeElement.id==='navBusca';
  nav.innerHTML = html;
  if(focado){ const f=document.getElementById('navBusca'); if(f){ f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }
}

// Depois de redesenhar a tela, devolve o foco ao controle que a pessoa usou (teclado e leitor de tela não se perdem).
function focarDepois(seletor){ const alvo = document.querySelector(seletor); if(alvo) alvo.focus(); }

/* ===================== VIEWS — DASHBOARD ===================== */
// Valor curto para números grandes do dashboard: "R$ 3,43 mi", "R$ 155 mil".
function brlCurto(v){
  const n = Math.abs(v)||0, sinal = v<0?'-':'';
  if(n>=1e6) return sinal+'R$ '+(n/1e6).toLocaleString('pt-BR',{maximumFractionDigits:2})+' mi';
  if(n>=1e3) return sinal+'R$ '+Math.round(n/1e3).toLocaleString('pt-BR')+' mil';
  return sinal+'R$ '+Math.round(n).toLocaleString('pt-BR');
}
const pctSinal = v => (v>0?'+':'')+Math.round(v)+'%';
const FAROIS = ['vermelho','amarelo','verde','cinza'];

// Projetos que o dashboard considera: os visíveis para a pessoa, sem os encerrados, filtrados pela empresa escolhida.
function dashBase(){
  return getVisiblePortfolio().filter(p=>p.status!=='Concluído' && p.status!=='Cancelado' && (!dashEmpresa || (p.emp||p.empresa)===dashEmpresa));
}
// Números do portfólio que o dashboard usa em mais de um lugar.
function resumoPortfolio(lista){
  const ativos = lista.filter(p=>p.status==='Em andamento');
  const conta = {vermelho:0, amarelo:0, verde:0, cinza:0};
  lista.forEach(p=>{ conta[p.farol||'cinza']++; });
  const comFarol = lista.length - conta.cinza;
  // Desvio só entre projetos que já têm custo previsto lançado, para não comparar com zero.
  const comCusto = lista.filter(p=>p._metricas && p._metricas.estouroPct!==null);
  const tapComCusto = comCusto.reduce((s,p)=>s+p._metricas.tapTotal,0);
  const previsto = comCusto.reduce((s,p)=>s+p._metricas.atualTotal,0);
  const totais = lista.reduce((acc,p)=>{ const m=p._metricas||{}; acc.tap += m.tapTotal||0; acc.real += m.realTotal||0; return acc; }, {tap:0, real:0});
  return {
    ativos: ativos.length, backlog: lista.length-ativos.length, conta, comFarol,
    noPrazoPct: comFarol ? Math.round(conta.verde/comFarol*100) : null,
    previsto, desvio: tapComCusto ? (previsto/tapComCusto-1)*100 : null, excesso: previsto-tapComCusto,
    tap: totais.tap, realizado: totais.real, entregas: proximasEntregas(lista).length,
  };
}
const plural = (n, um, varios) => `${n} ${n===1?um:varios}`;

// Cabeçalho: saudação, data e um resumo do que pede atenção (atrasados e em atenção filtram a lista).
function dashSaudacao(r, filtroEmp){
  const primeiroNome = ((currentUser && currentUser.name) || '').split(/\s+/)[0];
  const data = new Date().toLocaleDateString('pt-BR',{weekday:'long', day:'numeric', month:'long', year:'numeric'});
  const emAtencao = r.conta.vermelho + r.conta.amarelo;
  const frase = emAtencao ? (emAtencao===1 ? 'Este projeto precisa da sua atenção.' : 'Estes projetos precisam da sua atenção.') : 'Nenhum projeto precisa de atenção agora.';
  const filtro = (k, txt) => r.conta[k] ? `<button type="button" class="dash-resumo-item ${k}" data-action="dash-farol" data-farol="${k}" aria-pressed="${dashFarol===k}"><span class="dot ${k}"></span>${txt}</button>` : '';
  const resumo = filtro('vermelho', plural(r.conta.vermelho,'atrasado','atrasados'))
    + filtro('amarelo', plural(r.conta.amarelo,'em atenção','em atenção'))
    + (r.entregas ? `<span class="dash-resumo-item info">${plural(r.entregas,'entrega','entregas')} em 30 dias</span>` : '');
  return `<div class="dash-topo">
      <div><h1 class="view-title">Olá${primeiroNome?`, ${escapeHtml(primeiroNome)}`:''}</h1>
        <div class="view-sub flush">${data.charAt(0).toUpperCase()+data.slice(1)}${dashEmpresa?`, em ${escapeHtml(dashEmpresa)}`:''}. ${frase}</div>
        ${resumo?`<div class="dash-resumo">${resumo}</div>`:''}</div>
      ${filtroEmp}
    </div>`;
}

// Por que o projeto está em atenção: a justificativa escrita ou o que o cálculo do farol encontrou.
function motivoAtencao(p){
  if(p.justificativa) return p.justificativa;
  const m = p._metricas || {}, partes = [];
  if(m.farolPrazo && m.farolPrazo!=='verde' && m.qtdAtividades) partes.push(`Avanço ${Math.abs(m.deltaPrazo)} pontos abaixo do previsto.`);
  if(m.estouroPct!==null && m.estouroPct>2) partes.push(`Custo previsto ${brlCurto(m.atualTotal-m.tapTotal)} acima do TAP.`);
  return partes.join(' ');
}
// Coluna principal: um cartão por projeto atrasado ou em atenção (ou pelo farol escolhido no filtro).
function dashAtencao(lista){
  const ordem = {vermelho:0, amarelo:1, verde:2, cinza:3};
  const est = p => (p._metricas && p._metricas.estouroPct!==null) ? p._metricas.estouroPct : null;
  let at = dashFarol ? lista.filter(p=>(p.farol||'cinza')===dashFarol) : lista.filter(p=>p.farol==='vermelho'||p.farol==='amarelo');
  at = at.slice().sort((a,b)=>ordem[a.farol||'cinza']-ordem[b.farol||'cinza'] || (est(b)||0)-(est(a)||0));
  const clsD = p => est(p)===null ? '' : est(p)>10 ? 'ruim' : est(p)>2 ? 'alerta' : '';
  const chip = dashFarol ? `<button type="button" class="dash-chip" data-action="dash-farol" data-farol="${dashFarol}" aria-label="Tirar o filtro ${STATUS_LABEL[dashFarol]}">Só “${STATUS_LABEL[dashFarol]}” <span aria-hidden="true">✕</span></button>` : '';
  const titulo = dashFarol ? `Projetos “${STATUS_LABEL[dashFarol]}”` : 'Precisam de atenção';
  const vazio = dashFarol ? `Nenhum projeto com farol “${STATUS_LABEL[dashFarol]}”.` : 'Nenhum projeto em atenção ou atrasado. Os que precisarem de ação aparecem aqui.';
  const cartao = p => { const f = p.farol||'cinza', motivo = motivoAtencao(p);
    return `<div class="dash-alerta ${f} clickable" data-action="goto-project" data-id="${p.id}" tabindex="0" role="link">
      <div class="dash-alerta-txt">
        <div class="dash-alerta-nome">${escapeHtml(p.nome)}</div>
        ${motivo?`<div class="dash-alerta-motivo">${escapeHtml(motivo)}</div>`:''}
        <div class="dash-alerta-meta"><span>${escapeHtml(p.responsavel||'Sem responsável')}</span><span>${escapeHtml(p.faseAtual||'Fase a definir')}</span>${p.dataFim?`<span>Termina em ${escapeHtml(p.dataFim)}</span>`:''}</div>
      </div>
      <div class="dash-alerta-lado">
        <span class="farol-pill ${f}"><span class="dot ${f}"></span>${STATUS_LABEL[f]}</span>
        ${est(p)!==null?`<span class="dash-alerta-desvio ${clsD(p)}">${pctSinal(est(p))}</span><span class="dash-alerta-rot">custo × orçamento</span>`:''}
      </div></div>`; };
  return `<section class="dash-secao">
    <div class="dash-ph"><h2 class="dash-h2">${titulo} <span class="muted dash-qtd">(${at.length})</span></h2>${chip}</div>
    ${at.length ? at.map(cartao).join('') : `<div class="empty">${vazio}</div>`}
  </section>`;
}

function proximasEntregas(lista){
  const hoje = new Date(); hoje.setHours(0,0,0,0);
  const limite = new Date(hoje); limite.setDate(limite.getDate()+30);
  const ev = [];
  lista.forEach(p=>[['kickoff','Kickoff'],['golive','Go-live']].forEach(([k,rot])=>{ const d=parseDateBR(p[k]); if(d && d>=hoje && d<=limite) ev.push({p,d,k,rot,dias:Math.round((d-hoje)/864e5)}); }));
  return ev.sort((a,b)=>a.d-b.d);
}
function dashEntregas(lista){
  const ev = proximasEntregas(lista);
  const meses = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const quando = d => d===0 ? 'hoje' : d===1 ? 'amanhã' : `em ${d} dias`;
  return `<section class="panel"><h3>Próximas entregas <span class="muted dash-qtd">nos próximos 30 dias</span></h3>
    ${ev.length ? ev.map(e=>`<div class="dash-entrega clickable" data-action="goto-project" data-id="${e.p.id}" tabindex="0" role="link" aria-label="${escapeHtml(e.p.nome)}, ${e.rot} em ${e.d.toLocaleDateString('pt-BR')}">
      <div class="dash-data" aria-hidden="true"><b>${e.d.getDate()}</b><span>${meses[e.d.getMonth()]}</span></div>
      <div class="dash-entrega-o"><div class="dash-nome">${escapeHtml(e.p.nome)}</div><div class="dash-motivo">${escapeHtml(e.p.responsavel||'Sem responsável')}</div></div>
      <span class="dash-marco ${e.k}">${e.rot}</span><span class="dash-quando">${quando(e.dias)}</span></div>`).join('')
    : '<div class="empty">Nenhum kickoff ou go-live nos próximos 30 dias. As datas vêm do cadastro de cada projeto.</div>'}</section>`;
}

// Coluna lateral: os números do portfólio em blocos compactos.
function dashLado(lista, r){
  const admin = isAdmin();
  const num = (valor, rot, det, cls='', acao='') => { const corpo = `<span class="dash-num-v">${valor}</span><span class="dash-num-r">${rot}</span>${det?`<span class="dash-num-d ${cls}">${det}</span>`:''}`;
    return acao ? `<button type="button" class="dash-num" ${acao}>${corpo}</button>` : `<div class="dash-num">${corpo}</div>`; };
  const pend = pendentes.length + aprovados.length;
  const quarto = admin
    ? num(pend, 'aguardando você', pend ? `${pendentes.length} para aprovar, ${aprovados.length} para abrir` : 'Nada pendente', pend?'alerta':'', pend ? `data-action="goto" data-view="${pendentes.length?'aprovar':'abertura'}"` : '')
    : num(r.entregas, 'entregas em 30 dias', 'Kickoffs e go-lives');
  const portfolio = `<div class="dash-numeros">
      ${num(r.ativos, r.ativos===1?'projeto ativo':'projetos ativos', r.backlog?`Mais ${r.backlog} no backlog`:'Nenhum no backlog', '', admin?'data-action="goto" data-view="projetos-lista"':'')}
      ${num(r.noPrazoPct===null?'—':r.noPrazoPct+'%', 'no prazo', r.comFarol?`${r.conta.verde} de ${r.comFarol}`:'Sem farol calculado')}
      ${num(r.desvio===null?'—':brlCurto(r.previsto), 'custo previsto', r.desvio===null?'Sem custos lançados':r.desvio>2?`${pctSinal(r.desvio)} sobre o orçamento`:'Dentro do orçamento', r.desvio===null?'':r.desvio>10?'ruim':r.desvio>2?'alerta':'bom')}
      ${quarto}
    </div>`;
  const total = lista.length;
  const barra = total ? `<div class="dash-farol-barra" role="img" aria-label="${FAROIS.map(k=>`${r.conta[k]} ${STATUS_LABEL[k]}`).join(', ')}">${FAROIS.filter(k=>r.conta[k]).map(k=>`<i class="${k}" style="flex:${r.conta[k]}"></i>`).join('')}</div>` : '';
  const farois = `${barra}<ul class="legend-filtro dash-farol-leg">${FAROIS.map(k=>`<li><button type="button" data-action="dash-farol" data-farol="${k}" aria-pressed="${dashFarol===k}"><span class="dot ${k}"></span><b>${r.conta[k]}</b> ${STATUS_LABEL[k]}</button></li>`).join('')}</ul>`;
  let custos = '<p class="dash-nota flush">Nenhum orçamento TAP lançado ainda. Os totais aparecem quando os projetos tiverem custos na aba Custos.</p>';
  if(r.tap>0){
    const gasto = Math.round(r.realizado/r.tap*100);
    custos = `<div class="dash-custo-l"><span>Realizado</span><b>${brlCurto(r.realizado)} de ${brlCurto(r.tap)}</b></div>
      <div class="dash-barra" role="img" aria-label="${gasto}% do orçamento gasto"><i style="width:${Math.min(gasto,100)}%"></i></div>
      ${r.desvio!==null && r.desvio>2
        ? `<p class="dash-custo-nota alerta"><b>Previsto ${pctSinal(r.desvio)} acima do orçamento</b> (${brlCurto(r.excesso)}).</p>`
        : `<p class="dash-custo-nota ok">Previsto dentro do orçamento. ${gasto}% já gasto.</p>`}`;
  }
  const cont = SR_FASES.map(f=>lista.filter(p=>p.faseAtual===f).length);
  const maxF = Math.max(...cont, 1), semFase = total - cont.reduce((a,b)=>a+b,0);
  const fases = `<div class="dash-fases-l">${SR_FASES.map((f,i)=>`<div><span>${f}</span><div class="dash-barra"><i class="f${i}" style="width:${cont[i]/maxF*100}%"></i></div><b>${cont[i]}</b></div>`).join('')}</div>
    ${semFase?`<p class="dash-nota">${semFase===1?'1 projeto ainda sem fase definida.':semFase+' projetos ainda sem fase definida.'}</p>`:''}`;
  const bloco = (titulo, corpo) => `<section class="dash-bloco"><h2 class="dash-bloco-t">${titulo}</h2>${corpo}</section>`;
  return `<aside class="dash-lado" aria-label="Resumo do portfólio">${bloco('Portfólio', portfolio)}${bloco('Faróis', farois)}${bloco('Custos', custos)}${bloco('Fases', fases)}</aside>`;
}

function viewDashboard(){
  const empresas = [...new Set(getVisiblePortfolio().map(p=>p.emp||p.empresa).filter(Boolean))].sort();
  if(dashEmpresa && !empresas.includes(dashEmpresa)) dashEmpresa = '';
  const lista = dashBase();
  const r = resumoPortfolio(lista);
  const filtroEmp = empresas.length>1 ? `<div class="field flush dash-empresa"><label for="dashEmpresa">Empresa</label><select id="dashEmpresa"><option value="">Todas as empresas</option>${empresas.map(e=>`<option ${e===dashEmpresa?'selected':''}>${escapeHtml(e)}</option>`).join('')}</select></div>` : '';
  return `<div class="dash-grade">
      <div class="dash-principal">${dashSaudacao(r, filtroEmp)}${dashAtencao(lista)}${dashEntregas(lista)}</div>
      ${dashLado(lista, r)}
    </div>`;
}

/* ===================== LISTA DE PROJETOS (admin) ===================== */
function viewProjetosLista(){
  if(!isAdmin()) return '<div class="empty">Acesso restrito a administradores.</div>';
  const f = projetosFiltros;
  const semFarol = filtrarProjetos(portfolio, f, {ignorarFarol:true});
  const lista = filtrarProjetos(semFarol, {farol:f.farol});

  // Barra: visão, busca, farol, status, empresa e mais filtros. Tudo age na hora.
  const VISOES = [['kanban','Kanban','kanban'],['gantt','Gantt','gantt'],['tabela','Tabela','list']];
  const visoes = `<div class="proj-visoes" role="group" aria-label="Visão">${VISOES.map(([k,rot,ic])=>`<button type="button" data-action="projetos-visao" data-visao="${k}" aria-pressed="${projetosVisao===k}">${svgIcon(ic)}${rot}</button>`).join('')}</div>`;
  const conta = k => semFarol.filter(p=>farolDe(p)===k).length;
  const farois = ['', 'vermelho','amarelo','verde'].map(k=>`<button type="button" class="proj-chip" data-action="projetos-farol" data-farol="${k}" aria-pressed="${(f.farol||'')===k}">${k?`<span class="dot ${k}"></span>${STATUS_LABEL[k]}`:'Todos'} <span class="proj-chip-n">${k?conta(k):semFarol.length}</span></button>`).join('');
  const opcoes = (itens, val, todos) => `<option value="">${todos}</option>`+itens.map(o=>`<option value="${escapeHtml(o)}" ${o===val?'selected':''}>${escapeHtml(o)}</option>`).join('');
  const unicos = campo => [...new Set(portfolio.map(campo).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const ativos = filtrosAtivos(f);
  const noPainel = ativos.filter(a=>FILTROS_DO_PAINEL.includes(a.id)).length;
  const comFiltros = Boolean(f.busca || f.farol || f.empresa || noPainel);
  const alterado = comFiltros || f.status!==PROJETOS_FILTRO_INICIAL.status;
  // Campo com o rótulo dentro ("Status  Em andamento"); a borda destaca quando há valor escolhido.
  const campo = (id, filtro, rotulo, conteudo, valor) => `<label class="proj-sel${valor?' ativo':''}" for="${id}"><span>${rotulo}</span><select id="${id}" data-filtro="${filtro}">${conteudo}</select></label>`;
  // No Kanban por fase as colunas já separam as fases: o filtro de fase fica desligado.
  const faseNasColunas = projetosVisao==='kanban' && projetosAgrupar==='fase';
  const faixa = (id, rotulo, chave) => `<div class="field flush"><label for="proj${id}De">${rotulo}</label><div class="proj-faixa">
      <input type="date" id="proj${id}De" data-filtro="${chave}De" aria-label="${rotulo} a partir de" value="${escapeHtml(f[chave+'De']||'')}"><span>até</span>
      <input type="date" id="proj${id}Ate" data-filtro="${chave}Ate" aria-label="${rotulo} até" value="${escapeHtml(f[chave+'Ate']||'')}"></div></div>`;
  const barra = `<div class="proj-barra">
      <label class="proj-busca">${svgIcon('busca')}<input type="search" id="projBusca" data-filtro="busca" value="${escapeHtml(f.busca||'')}" placeholder="Buscar por nome, código ou responsável" aria-label="Buscar por nome, código ou responsável" autocomplete="off"></label>
      <div class="proj-modo">${visoes}
        ${projetosVisao==='kanban'?`<label class="proj-sel" for="projAgrupar"><span>Agrupar por</span><select id="projAgrupar"><option value="fase" ${projetosAgrupar==='fase'?'selected':''}>Fase</option><option value="status" ${projetosAgrupar==='status'?'selected':''}>Status</option></select></label>`:''}
      </div>
    </div>
    <div class="proj-barra">
      <div class="proj-chips" role="group" aria-label="Farol">${farois}</div>
      <span class="proj-divisor" aria-hidden="true"></span>
      ${campo('projStatus', 'status', 'Status', opcoes(STATUS_PROJETO, f.status, 'Todos'), f.status)}
      ${campo('projEmpresa', 'empresa', 'Empresa', opcoes(unicos(p=>p.emp||p.empresa), f.empresa, 'Todas'), f.empresa)}
      <button type="button" class="btn btn-ghost btn-sm proj-filtros" data-action="toggle-filtros-projetos" aria-expanded="${projetosFiltrosOpen}">${svgIcon('filtro')}Filtros${noPainel?` <span class="proj-filtros-n" aria-label="${noPainel} em uso">${noPainel}</span>`:''}</button>
    </div>
    ${projetosFiltrosOpen?`<div class="proj-mais">
      <div class="field flush"><label for="projResp">Responsável</label><select id="projResp" data-filtro="responsavel">${opcoes(unicos(p=>p.responsavel), f.responsavel, 'Todos')}</select></div>
      <div class="field flush"><label for="projFase">Fase</label><select id="projFase" data-filtro="fase" ${faseNasColunas?'disabled aria-describedby="projFaseObs"':''}>${opcoes(SR_FASES, f.fase, 'Todas')}</select>${faseNasColunas?'<div class="proj-obs" id="projFaseObs">No Kanban por fase, as colunas já separam as fases.</div>':''}</div>
      ${faixa('Ini', 'Início', 'inicio')}
      ${faixa('Fim', 'Término', 'fim')}
    </div>`:''}
    ${ativos.length||alterado?`<div class="proj-ativos">${ativos.length?'<span>Filtrando por</span>':''}
      ${ativos.map(a=>`<span class="proj-tag">${a.rotulo}: <b>${escapeHtml(a.valor)}</b><button type="button" data-action="tirar-filtro-projetos" data-chaves="${a.chaves.join(',')}" aria-label="Tirar filtro de ${a.rotulo.toLowerCase()}">${svgIcon('fechar')}</button></span>`).join('')}
      ${alterado?'<button type="button" class="proj-limpar" data-action="limpar-filtros-projetos">Limpar filtros</button>':''}
    </div>`:''}`;

  const vazio = `<div class="empty">Nenhum projeto com esses filtros.${alterado?' <button type="button" class="proj-limpar" data-action="limpar-filtros-projetos">Limpar filtros</button>':''}</div>`;
  let corpo;
  if(!lista.length) corpo = vazio;
  else if(projetosVisao==='kanban'){
    corpo = `<div class="proj-agrupar">${projetosAgrupar==='fase' && !isAdmin()?'<span class="proj-dica">Só a administração muda a fase do projeto.</span>':projetosAgrupar==='fase'?'<span class="proj-dica">Arraste um cartão para outra coluna, ou use as setas, para mudar a fase do projeto.</span>':'<span class="proj-dica">No agrupamento por status os cartões não se movem: o status muda pela tela do projeto.</span>'}</div>
      ${kanbanHtml(agruparKanban(lista, projetosAgrupar), {agrupar:projetosAgrupar, rotulos:STATUS_LABEL, podeMover:isAdmin()})}`;
  }
  else if(projetosVisao==='gantt'){
    const e = escalaGantt(lista, new Date());
    if(!e) corpo = '<div class="empty">Nenhum projeto com datas de início e fim. As datas vêm do cadastro de cada projeto.</div>';
    else {
      const nomeMes = (d,i) => d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','') + (i===0||d.getMonth()===0 ? ` ${String(d.getFullYear()).slice(2)}` : '');
      const classe = p => statusDe(p)==='Backlog' ? 'backlog' : (statusDe(p)==='Concluído'||statusDe(p)==='Cancelado') ? 'encerrado' : farolDe(p);
      corpo = `<div class="proj-gantt-scroll"><div class="proj-gantt" style="--meses:${e.meses.length}">
          <div class="proj-gantt-h">Projeto</div>
          <div class="proj-gantt-meses">${e.meses.map((d,i)=>`<span>${nomeMes(d,i)}</span>`).join('')}${e.hoje!==null?`<div class="proj-hoje" style="left:${e.hoje}%"><span>Hoje</span></div>`:''}</div>
          ${e.linhas.map(({p,esquerda,largura})=>`<div class="proj-gantt-linha" data-action="goto-project" data-id="${escapeHtml(p.id)}" role="link" aria-label="${escapeHtml(p.nome)}, de ${escapeHtml(p.dataInicio)} a ${escapeHtml(p.dataFim)}, ${STATUS_LABEL[farolDe(p)]}">
            <div class="proj-gantt-proj"><span class="dot ${statusDe(p)==='Em andamento'?farolDe(p):'cinza'}"></span><div><div class="proj-gantt-nome">${escapeHtml(p.nome)}</div><div class="proj-gantt-meta">${escapeHtml(p.codigo||'Sem código')}, ${escapeHtml(p.responsavel||'sem responsável')}</div></div></div>
            <div class="proj-gantt-tempo">${e.hoje!==null?`<div class="proj-hoje-linha" style="left:${e.hoje}%"></div>`:''}<div class="proj-barra-g ${classe(p)}" style="left:${esquerda}%;width:${largura}%">${escapeHtml(p.faseAtual||'')}</div></div>
          </div>`).join('')}
        </div></div>
        <div class="proj-legenda"><span><i class="verde"></i>No prazo</span><span><i class="amarelo"></i>Atenção</span><span><i class="vermelho"></i>Atrasado</span><span><i class="backlog"></i>Backlog</span><span><i class="encerrado"></i>Concluído ou cancelado</span></div>
        ${e.semDatas?`<p class="dash-nota">${e.semDatas===1?'1 projeto não aparece porque não tem datas de início e fim.':`${e.semDatas} projetos não aparecem porque não têm datas de início e fim.`}</p>`:''}`;
    }
  }
  else {
    const COLS = [['nome','Projeto'],['empresa','Empresa'],['responsavel','Responsável'],['fase','Fase'],['fim','Prazo'],['status','Status'],['farol','Farol']];
    const ordenada = ordenarProjetos(lista, projetosOrdem);
    const pageSize = 15, totalPages = Math.max(1, Math.ceil(ordenada.length/pageSize));
    projetosPage = Math.min(Math.max(projetosPage,0), totalPages-1);
    const pagina = ordenada.slice(projetosPage*pageSize, (projetosPage+1)*pageSize);
    const fases = p => { const n = SR_FASES.indexOf(p.faseAtual); return `<span class="proj-fases" aria-hidden="true">${SR_FASES.map((_,i)=>`<i class="${i<n?'feita':i===n?'atual':''}"></i>`).join('')}</span>`; };
    const th = ([c,rot]) => { const ativo = projetosOrdem.k===c; return `<th aria-sort="${ativo?(projetosOrdem.asc?'ascending':'descending'):'none'}"><button type="button" class="proj-ord" data-action="projetos-ordem" data-ordem="${c}">${rot}<span aria-hidden="true">${ativo?(projetosOrdem.asc?'↑':'↓'):'↕'}</span></button></th>`; };
    corpo = `<div class="panel flush-pad"><table class="list proj-tabela"><thead><tr>${COLS.map(th).join('')}</tr></thead><tbody>
      ${pagina.map(p=>`<tr class="clickable" data-action="goto-project" data-id="${escapeHtml(p.id)}">
        <td><div class="proj-nome">${escapeHtml(p.nome)}</div><div class="proj-cod">${escapeHtml(p.codigo||'Sem código')}</div></td>
        <td>${escapeHtml(p.emp||p.empresa||'—')}</td>
        <td>${pessoaHtml(p.responsavel)}</td>
        <td>${escapeHtml(p.faseAtual||'—')}${p.faseAtual?fases(p):''}</td>
        <td class="proj-prazo">${escapeHtml(p.dataFim||'—')}${p.dataInicio?`<span>desde ${escapeHtml(p.dataInicio)}</span>`:''}</td>
        <td>${statusHtml(p)}</td>
        <td>${farolHtml(p, STATUS_LABEL)}</td></tr>`).join('')}
      </tbody></table></div>
      ${totalPages>1?`<div class="spread mt-3"><span class="t-label muted">Página ${projetosPage+1} de ${totalPages}</span><div class="hstack">
        <button type="button" class="btn btn-ghost btn-sm" data-action="projetos-page-prev" ${projetosPage===0?'disabled':''}>Anterior</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="projetos-page-next" ${projetosPage>=totalPages-1?'disabled':''}>Próxima</button></div></div>`:''}`;
  }

  const qtd = lista.length===1 ? '1 projeto' : `${lista.length} projetos`;
  const recorte = f.status==='Em andamento' ? ' em andamento' : f.status ? ` com status ${f.status.toLowerCase()}` : ' no portfólio';
  return `<div class="dash-topo">
      <div><h1 class="view-title">Lista de projetos</h1><div class="view-sub flush">${qtd}${recorte}${comFiltros?', com filtros':''}.</div></div>
      <button type="button" class="btn btn-primary" data-action="goto" data-view="criar">${svgIcon('mais')}Criar projeto</button>
    </div>
    ${barra}
    ${corpo}`;
}

// Muda a fase de um projeto pelo Kanban (arrastando ou pelas setas) e oferece desfazer.
async function moverFaseProjeto(id, fase, {desfazendo=false}={}){
  const p = portfolio.find(x=>x.id===id);
  if(!p || !isAdmin() || !podeMoverPara(p, fase)) return;
  const anterior = p.faseAtual || '';
  try{ await api.entities.Projeto.update(p.id, {faseAtual:fase}); }
  catch(e){ toast('Não foi possível mudar a fase: '+(e.message||e)+'. Tente de novo.'); return; }
  p.faseAtual = fase;
  render();
  focarDepois(`.proj-card[data-id="${CSS.escape(id)}"] .proj-card-nome`);
  if(desfazendo) toast(`${p.nome} voltou para ${fase}.`);
  else toast(`${p.nome} passou para ${fase}.`, anterior && SR_FASES.includes(anterior) ? {rotulo:'Desfazer', acao:()=>moverFaseProjeto(id, anterior, {desfazendo:true})} : null);
}

/* ===================== VIEW SOLICITAR ===================== */
function viewSolicitar(){
  const d = formSolicitarDraft || {};
  const areasSel = d.areasImpactadas || [];
  const recursoRows = formRecursos.map((r,i)=>`
    <tr>
      <td><input type="text" value="${escapeHtml(r.nome||'')}" placeholder="Ex.: Robô de solda" oninput="window.__updRecurso(${i},'nome',this.value)"></td>
      <td><input type="number" min="1" step="1" value="${r.qtd||1}" oninput="window.__updRecurso(${i},'qtd',this.value)" class="in-pct num"></td>
      <td><input type="number" step="0.01" value="${r.valorUnit||0}" oninput="window.__updRecurso(${i},'valorUnit',this.value)" class="in-money num"></td>
      <td class="num strong t-small" id="rec-val-${i}">${fmtBRL(parseFloat(r.qtd||1)*parseFloat(r.valorUnit||0))}</td>
      <td><button type="button" class="btn-del" data-action="del-recurso" data-ridx="${i}" title="Remover">✕</button></td>
    </tr>`).join('');
  const total = formRecursos.reduce((s,r)=>s+parseFloat(r.qtd||1)*parseFloat(r.valorUnit||0),0);
  return `
    <div class="view-title">Solicitar criação de projeto</div>
    <div class="view-sub">Preencha o termo de abertura simplificado. Depois de enviada, a solicitação vai para aprovação do PMO.</div>
    <div class="panel">
      <form id="formSolicitar">
        <div class="field"><label>Nome do projeto <span class="req">*</span></label><input type="text" name="nome" value="${d.nome||''}" required></div>
        <div class="row2">
          <div class="field"><label>Empresa <span class="req">*</span></label><select name="empresa" required><option value="">Selecione</option><option ${d.empresa==='Empresa A'?'selected':''}>Empresa A</option><option ${d.empresa==='Empresa B'?'selected':''}>Empresa B</option></select></div>
          <div class="field"><label>Tipo de projeto <span class="req">*</span></label><select name="tipoProjeto" required><option value="">Selecione</option><option value="NEGOCIO" ${d.tipoProjeto==='NEGOCIO'?'selected':''}>Negócio</option><option value="TI" ${d.tipoProjeto==='TI'?'selected':''}>TI</option></select></div>
        </div>
        <div class="row2">
          <div class="field"><label>Nome do solicitante <span class="req">*</span></label><input type="text" name="solicitanteNome" value="${d.solicitanteNome||''}" required></div>
          <div class="field"><label>E-mail do solicitante <span class="req">*</span></label><input type="email" name="solicitanteEmail" value="${d.solicitanteEmail||''}" required></div>
        </div>
        <div class="field"><label>Área solicitante <span class="req">*</span></label><input type="text" name="areaSolicitante" value="${d.areaSolicitante||''}" required></div>
        <div class="field"><label>Objetivo do projeto <span class="req">*</span></label><textarea name="objetivo" required>${d.objetivo||''}</textarea></div>
        <div class="row2">
          <div class="field"><label>Escopo do projeto <span class="req">*</span></label><textarea name="escopo" required>${d.escopo||''}</textarea></div>
          <div class="field"><label>Fora de escopo do projeto</label><textarea name="foraEscopo">${d.foraEscopo||''}</textarea></div>
        </div>
        <div class="field">
          <label>Custo estimado do projeto</label>
          <table class="list cron-table mb-2">
            <tr><th>Recurso / Item</th><th class="in-short">Qtd</th><th class="in-date">Custo Unitário (R$)</th><th class="in-date">Valor Total (R$)</th><th></th></tr>
            ${recursoRows}
          </table>
          <div class="spread">
            <button type="button" class="btn btn-ghost btn-sm" data-action="add-recurso">+ Adicionar item</button>
            <div class="t-label">Total estimado: <b id="recursoTotalDisplay">${fmtBRL(total)}</b></div>
          </div>
        </div>
        <div class="field"><label>Justificativa / problema a resolver <span class="req">*</span></label><textarea name="justificativa" required>${d.justificativa||''}</textarea></div>
        <div class="field"><label>Critérios de aceitação do projeto <span class="req">*</span></label><textarea name="criterios" required>${d.criterios||''}</textarea></div>
        <div class="field">
          <label>Áreas impactadas</label>
          <div class="check-group">
            ${AREAS_LIST.map(a=>`<label class="check-row"><input type="checkbox" name="areasImpactadas" value="${a}" ${areasSel.includes(a)?'checked':''} class="in-auto"> ${a}</label>`).join('')}
          </div>
        </div>
        <button class="btn btn-primary" type="submit">Enviar solicitação</button>
      </form>
    </div>
  `;
}

function viewAprovar(){
  return `
    <div class="view-title">Aprovar criação de projeto</div>
    <div class="view-sub">${pendentes.length===1?'1 solicitação aguardando':pendentes.length+' solicitações aguardando'} sua aprovação.</div>
    ${pendentes.length ? pendentes.map(r=>`
      <div class="req-card">
        <div class="req-top"><div><div class="req-nome">${r.nome}</div>
          <div class="req-meta">${r.empresa} • ${r.tipoProjeto==='NEGOCIO'?'Negócio':'TI'} • Área: ${r.areaSolicitante} • Aberto em ${r.dataAbertura}</div>
          <div class="req-meta">Solicitante: ${r.solicitanteNome} (${r.solicitanteEmail})</div></div></div>
        <div class="req-body"><b>Objetivo:</b> ${r.objetivo}<br><b>Escopo:</b> ${r.escopo}<br><b>Justificativa:</b> ${r.justificativa}<br><b>Áreas:</b> ${(r.areasImpactadas||[]).join(', ')||'nenhuma'}</div>
        <div class="req-body"><b>Custo Estimado:</b>
          <table class="list mt-2">
            <tr><th>Item</th><th class="num">Qtd</th><th class="num">Unitário (R$)</th><th class="num">Total (R$)</th></tr>
            ${(r.recursos||[]).map(rec=>`<tr><td>${rec.nome}</td><td class="num">${rec.qtd||1}</td><td class="num">${fmtBRL(parseFloat(rec.valorUnit||rec.valor||0))}</td><td class="num">${fmtBRL(parseFloat(rec.qtd||1)*parseFloat(rec.valorUnit||rec.valor||0))}</td></tr>`).join('')}
            <tr><td colspan="3" class="strong">Total</td><td class="num strong">${fmtBRL(getCustoTotal(r))}</td></tr>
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
    <div class="view-title">Abertura de projeto pelo PMO</div>
    <div class="view-sub">${aprovados.length===1?'1 projeto aprovado aguardando':aprovados.length+' projetos aprovados aguardando'} a abertura formal.</div>
    ${aprovados.length ? aprovados.map(r=>{
      const st = aberturaState[r.id] || (aberturaState[r.id] = {codigo:'', prazo:1, impacto:1, aquisicao:1, pmoAprovador:'', equipe_id:'', status:'Backlog'});
      const custoTotal = getCustoTotal(r);
      const custoBand = bandaCustoAuto(custoTotal), areasBand = bandaAreasAuto((r.areasImpactadas||[]).length);
      const crit = calcularCriticidade({prazo:st.prazo, custo:custoBand, areas:areasBand, impacto:st.impacto, aquisicao:st.aquisicao});
      const critCor = crit.label==='Alta' ? 'var(--vermelho)' : crit.label==='Média' ? 'var(--amarelo)' : 'var(--verde)';
      return `<div class="req-card">
        <div class="req-top"><div><div class="req-nome">${r.nome}</div>
          <div class="req-meta">${r.empresa} • Aprovado por ${r.aprovador} em ${r.dataAprovacao}</div></div></div>
        <div class="row2 mt-4">
          <div class="field"><label>Código do projeto <span class="req">*</span></label><input type="text" placeholder="Ex.: PRJ-2026-XX" data-draft-id="${r.id}" data-draft-field="codigo" value="${st.codigo}"></div>
          <div class="field"><label>Nome do PMO aprovador <span class="req">*</span></label><input type="text" data-draft-id="${r.id}" data-draft-field="pmoAprovador" value="${st.pmoAprovador}"></div>
        </div>
        <div class="field"><label>Equipe</label><select data-draft-id="${r.id}" data-draft-field="equipe_id"><option value="">Nenhuma</option>${equipes.map(eq=>`<option value="${eq.id}" ${st.equipe_id===eq.id?'selected':''}>${eq.nome}</option>`).join('')}</select></div>
        <div class="field"><label>Status</label><select data-draft-id="${r.id}" data-draft-field="status"><option value="Backlog" ${st.status==='Backlog'?'selected':''}>Backlog</option><option value="Em andamento" ${st.status==='Em andamento'?'selected':''}>Em andamento</option><option value="Concluído" ${st.status==='Concluído'?'selected':''}>Concluído</option><option value="Cancelado" ${st.status==='Cancelado'?'selected':''}>Cancelado</option></select></div>
        <h3 class="section-title">Cálculo de criticidade</h3>
        <table class="list" style="font-size:12px;">
          <tr><th>Critério</th><th>Peso</th><th>Classificação</th></tr>
          <tr><td>Prazo total</td><td>20%</td><td><select data-draft-id="${r.id}" data-draft-field="prazo">${CRITICIDADE_CRITERIOS[0].opcoes.map(o=>`<option value="${o.v}" ${st.prazo==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
          <tr><td>Custo estimado</td><td>25%</td><td class="muted">${fmtBRL(custoTotal)} → automático</td></tr>
          <tr><td>Nº de áreas</td><td>20%</td><td class="muted">${(r.areasImpactadas||[]).length} área(s) → automático</td></tr>
          <tr><td>Impacto operacional</td><td>20%</td><td><select data-draft-id="${r.id}" data-draft-field="impacto">${CRITICIDADE_CRITERIOS[3].opcoes.map(o=>`<option value="${o.v}" ${st.impacto==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
          <tr><td>Aquisição externa</td><td>15%</td><td><select data-draft-id="${r.id}" data-draft-field="aquisicao">${CRITICIDADE_CRITERIOS[4].opcoes.map(o=>`<option value="${o.v}" ${st.aquisicao==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
        </table>
        <div class="mt-3 t-label">Criticidade: <b style="color:${critCor};">${crit.score.toFixed(2)} — ${crit.label}</b></div>
        <div class="req-actions">
          <button class="btn btn-primary btn-sm" data-action="abrir-projeto" data-id="${r.id}">Confirmar abertura</button>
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
      <td><input type="number" min="1" step="1" value="${r.qtd||1}" oninput="window.__updRecurso(${i},'qtd',this.value)" class="in-pct num"></td>
      <td><input type="number" step="0.01" value="${r.valorUnit||0}" oninput="window.__updRecurso(${i},'valorUnit',this.value)" class="in-money num"></td>
      <td class="num strong t-small">${fmtBRL(parseFloat(r.qtd||1)*parseFloat(r.valorUnit||0))}</td>
      <td><button type="button" class="btn-del" data-action="del-recurso" data-ridx="${i}" title="Remover">✕</button></td>
    </tr>`).join('');
  const totalRecursos = formRecursos.reduce((s,r)=>s+parseFloat(r.qtd||1)*parseFloat(r.valorUnit||0),0);
  const custoBand = bandaCustoAuto(totalRecursos), areasBand = bandaAreasAuto(areasSel.length);
  const crit = calcularCriticidade({prazo:st.prazo, custo:custoBand, areas:areasBand, impacto:st.impacto, aquisicao:st.aquisicao});
  const critCor = crit.label==='Alta' ? 'var(--vermelho)' : crit.label==='Média' ? 'var(--amarelo)' : 'var(--verde)';
  return `
    <div class="view-title">Criar projeto</div>
    <div class="view-sub">Cadastro direto pelo PMO, sem passar pela solicitação. Visível só para administradores.</div>
    <div class="panel">
      <form id="formCriar">
        <div class="field"><label>Nome do projeto <span class="req">*</span></label><input type="text" name="nome" value="${d.nome||''}" required></div>
        <div class="row2">
          <div class="field"><label>Empresa <span class="req">*</span></label><select name="empresa" required><option value="">Selecione</option><option ${d.empresa==='Empresa A'?'selected':''}>Empresa A</option><option ${d.empresa==='Empresa B'?'selected':''}>Empresa B</option></select></div>
          <div class="field"><label>Tipo <span class="req">*</span></label><select name="tipoProjeto" required><option value="">Selecione</option><option value="NEGOCIO" ${d.tipoProjeto==='NEGOCIO'?'selected':''}>Negócio</option><option value="TI" ${d.tipoProjeto==='TI'?'selected':''}>TI</option></select></div>
        </div>
        <div class="row2">
          <div class="field"><label>Responsável / solicitante <span class="req">*</span></label><input type="text" name="solicitanteNome" value="${d.solicitanteNome||''}" required></div>
          <div class="field"><label>E-mail <span class="req">*</span></label><input type="email" name="solicitanteEmail" value="${d.solicitanteEmail||''}" required></div>
        </div>
        <div class="field"><label>Área solicitante <span class="req">*</span></label><input type="text" name="areaSolicitante" value="${d.areaSolicitante||''}" required></div>
        <div class="field"><label>Objetivo do projeto <span class="req">*</span></label><textarea name="objetivo" required>${d.objetivo||''}</textarea></div>
        <div class="row2">
          <div class="field"><label>Escopo <span class="req">*</span></label><textarea name="escopo" required>${d.escopo||''}</textarea></div>
          <div class="field"><label>Fora de escopo</label><textarea name="foraEscopo">${d.foraEscopo||''}</textarea></div>
        </div>
        <div class="field">
          <label>Custo estimado</label>
          <table class="list cron-table mb-2">
            <tr><th>Item</th><th class="in-short">Qtd</th><th class="in-date">Custo Unitário (R$)</th><th class="in-date">Total (R$)</th><th></th></tr>
            ${recursoRows}
          </table>
          <div class="spread">
            <button type="button" class="btn btn-ghost btn-sm" data-action="add-recurso">+ Adicionar item</button>
            <div class="t-label">Total: <b id="recursoTotalDisplay">${fmtBRL(totalRecursos)}</b></div>
          </div>
        </div>
        <div class="field"><label>Justificativa <span class="req">*</span></label><textarea name="justificativa" required>${d.justificativa||''}</textarea></div>
        <div class="field"><label>Critérios de aceitação <span class="req">*</span></label><textarea name="criterios" required>${d.criterios||''}</textarea></div>
        <div class="field"><label>Áreas impactadas</label>
          <div class="check-group">
            ${AREAS_LIST.map(a=>`<label class="check-row"><input type="checkbox" name="areasImpactadas" value="${a}" ${areasSel.includes(a)?'checked':''} class="in-auto"> ${a}</label>`).join('')}
          </div>
        </div>
        <h3 class="section-title">Abertura do projeto (PMO)</h3>
        <div class="row2">
          <div class="field"><label>Código do projeto <span class="req">*</span></label><input type="text" placeholder="Ex.: PRJ-SEG-2026-XX" data-criar-field="codigo" value="${st.codigo}"></div>
          <div class="field"><label>Nome do PMO aprovador <span class="req">*</span></label><input type="text" data-criar-field="pmoAprovador" value="${st.pmoAprovador}"></div>
        </div>
        <div class="field"><label>Status</label><select data-criar-field="status"><option value="Backlog" ${st.status==='Backlog'?'selected':''}>Backlog</option><option value="Em andamento" ${st.status==='Em andamento'?'selected':''}>Em andamento</option><option value="Concluído" ${st.status==='Concluído'?'selected':''}>Concluído</option><option value="Cancelado" ${st.status==='Cancelado'?'selected':''}>Cancelado</option></select></div>
        <div class="field"><label>Equipe</label><select data-criar-field="equipe_id"><option value="">Nenhuma</option>${equipes.map(eq=>`<option value="${eq.id}" ${st.equipe_id===eq.id?'selected':''}>${eq.nome}</option>`).join('')}</select></div>
        <table class="list" style="font-size:12px;margin-top:12px;">
          <tr><th>Critério</th><th>Peso</th><th>Classificação</th></tr>
          <tr><td>Prazo total</td><td>20%</td><td><select data-criar-field="prazo">${CRITICIDADE_CRITERIOS[0].opcoes.map(o=>`<option value="${o.v}" ${st.prazo==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
          <tr><td>Custo</td><td>25%</td><td class="muted">${fmtBRL(totalRecursos)} → automático</td></tr>
          <tr><td>Nº de áreas</td><td>20%</td><td class="muted">${areasSel.length} área(s) → automático</td></tr>
          <tr><td>Impacto operacional</td><td>20%</td><td><select data-criar-field="impacto">${CRITICIDADE_CRITERIOS[3].opcoes.map(o=>`<option value="${o.v}" ${st.impacto==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
          <tr><td>Aquisição externa</td><td>15%</td><td><select data-criar-field="aquisicao">${CRITICIDADE_CRITERIOS[4].opcoes.map(o=>`<option value="${o.v}" ${st.aquisicao==o.v?'selected':''}>${o.l}</option>`).join('')}</select></td></tr>
        </table>
        <div class="mt-3 t-label">Criticidade: <b style="color:${critCor};">${crit.score.toFixed(2)} — ${crit.label}</b></div>
        <button class="btn btn-primary mt-4" type="submit">Criar projeto</button>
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
    <div class="view-sub">Modelos e formulários padrão do PMO para baixar.</div>
    ${docs.map(d=>`<div class="artefato-card"><div class="a-top"><span>${d.nome}</span><span class="a-code">${d.codigo}</span></div><div class="a-desc">${d.desc}</div></div>`).join('')}
  `;
}

async function loadUsers(){ try{ usersList = await api.entities.User.list(); }catch(e){ usersList = []; } }

function viewEquipes(){
  if(!isAdmin()) return '<div class="empty">Acesso restrito a administradores.</div>';
  return `
    <div class="view-title">Equipes</div>
    <div class="view-sub">Grupos de usuários. Por padrão, os membros de uma equipe veem os projetos vinculados a ela.</div>
    <div class="panel">
      <h3>Nova equipe</h3>
      <form id="formEquipe">
        <div class="row2">
          <div class="field"><label>Nome <span class="req">*</span></label><input type="text" name="nome" required></div>
          <div class="field"><label>Descrição</label><input type="text" name="descricao"></div>
        </div>
        <button class="btn btn-primary" type="button" data-action="criar-equipe">Criar equipe</button>
      </form>
    </div>
    ${equipes.length ? equipes.map(eq=>{
      const membros = equipeMembros[eq.id] || [];
      const projs = portfolio.filter(p => p.equipe_id === eq.id);
      return `<div class="panel">
        <div class="sr-head"><h3 class="flush">${escapeHtml(eq.nome)}</h3>
          <button class="btn-del" aria-label="Remover" data-action="del-equipe" data-eid="${eq.id}" title="Excluir equipe">✕</button>
        </div>
        ${eq.descricao ? `<div class="sr-sub">${escapeHtml(eq.descricao)}</div>` : ''}
        <div class="mt-3"><b class="section-title flush">Membros (${membros.length})</b>
          ${membros.length ? membros.map(email=>`<div class="doc-row"><span class="doc-name">${email}</span><button class="btn-del" aria-label="Remover" data-action="del-membro-equipe" data-eid="${eq.id}" data-email="${email}">✕</button></div>`).join('') : '<div class="empty left">Nenhum membro.</div>'}
          <div class="field" style="display:flex;gap:8px;align-items:flex-end;margin-top:10px;">
            <div class="grow"><label>Adicionar membro (e-mail)</label><input type="email" id="novoMembro-${eq.id}" placeholder="ex.: usuario@empresa.com"></div>
            <button class="btn btn-primary btn-sm" data-action="add-membro-equipe" data-eid="${eq.id}">Adicionar</button>
          </div>
        </div>
        <div class="mt-4"><b class="section-title flush">Projetos vinculados (${projs.length})</b>
          ${projs.length ? projs.map(p=>`<div class="doc-row clickable" data-action="goto-project" data-id="${p.id}"><span class="doc-name">${p.codigo||''} — ${p.nome}</span></div>`).join('') : '<div class="empty left">Nenhum projeto vinculado.</div>'}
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
    {k:'diario', l:'Diário de bordo'}, {k:'statusreport', l:'Status report'},
    {k:'custos', l:'Custos'}, {k:'calculo', l:'Cálculo'}, {k:'aumentocusto', l:'Aumento de custo'},
  ];
  return `
    <div class="view-title">Acesso de ${getRealName(u)}</div>
    <div class="view-sub">${u.email}, ${u.role==='admin'?'administrador com acesso total':'usuário comum'}.</div>
    ${u.role!=='admin' ? `
    <div class="panel">
      <h3>Nível de acesso</h3>
      <div class="field"><label>Papel</label><select id="cfgRole"><option value="user">Usuário Comum</option><option value="admin">Administrador</option></select></div>
      <div class="sr-sub">Promover a Administrador concede acesso total ao sistema. Não é possível alterar o nível de outro administrador.</div>
    </div>` : ''}
    <div class="panel">
      <h3>Visibilidade de projetos</h3>
      <label class="check-row">
        <input type="checkbox" id="cfgVerEquipe" ${verEquipe?'checked':''} class="in-auto"> Ver projetos da equipe (além dos próprios)
      </label>
      <div class="sr-sub mt-2">Desmarcado: o usuário vê apenas os projetos em que está alocado como participante.</div>
    </div>
    <div class="panel">
      <h3>Abas visíveis no projeto</h3>
      <div class="sr-sub">Marque as abas que este usuário pode ver. (Documentos é controlado por projeto, na aba Informação.)</div>
      <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px;">
        ${todasAbas.map(t=>`<label class="check-row"><input type="checkbox" class="cfgAba in-auto" value="${t.k}" ${abas.includes(t.k)?'checked':''}> ${t.l}</label>`).join('')}
      </div>
    </div>
    <div class="hstack">
      <button class="btn btn-primary" data-action="salvar-config-usuario" data-email="${u.email}">Salvar</button>
      <button class="btn btn-ghost" data-action="voltar-usuarios">Voltar</button>
    </div>
  `;
}

function viewConfiguracao(){
  if(!isAdmin()) return '<div class="empty">Acesso restrito a administradores.</div>';
  const c = siteConfig && Object.keys(siteConfig).length ? siteConfig : SEED_CONFIG;
  return `
    <div class="view-title">Configuração do site</div>
    <div class="view-sub">Parâmetros padrão do PMO Connect.</div>
    <div class="panel">
      <form id="formConfig">
        <div class="field"><label>Nome da organização</label><input type="text" name="nomeOrganizacao" value="${c.nomeOrganizacao||''}"></div>
        <div class="field"><label>Empresas (separadas por vírgula)</label><input type="text" name="empresas" value="${c.empresas||''}"></div>
        <div class="row2">
          <div class="field"><label>Moeda</label><input type="text" name="moeda" value="${c.moeda||'BRL'}"></div>
          <div class="field"><label>E-mail do PMO <span class="t-plain">(fase 2 do Aumento de Custo)</span></label><input type="email" name="emailPMO" value="${c.emailPMO||''}"></div>
        </div>
        <h3 class="section-title">E-mails de aprovação do aumento de custo</h3>
        <div class="row2">
          <div class="field"><label>E-mail da gerência <span class="t-plain">(fase 3)</span></label><input type="email" name="email_gerencia" value="${c.email_gerencia||''}"></div>
          <div class="field"><label>E-mail da diretoria <span class="t-plain">(fase 4)</span></label><input type="email" name="email_diretoria" value="${c.email_diretoria||''}"></div>
        </div>
        <div class="field"><label>E-mail do diretor geral <span class="t-plain">(fase 5)</span></label><input type="email" name="email_diretor_geral" value="${c.email_diretor_geral||''}"></div>
        <button class="btn btn-primary" type="button" data-action="salvar-config">Salvar configuração</button>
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
      <td class="nowrap">${bloqueado ? `<span style="font-size:11px;color:var(--vermelho);font-weight:bold;">Acesso Bloqueado</span> <button class="btn btn-ghost btn-sm" data-action="desbloquear-usuario" data-email="${u.email}" style="margin-left:6px;">Reativar</button>` : `<button class="btn btn-ghost btn-sm" data-action="config-usuario" data-email="${u.email}" style="margin-right:6px;">Configurar</button>${!isMe ? `<button class="btn btn-reject btn-sm" data-action="bloquear-usuario" data-email="${u.email}">Remover acesso</button>` : ''}`}</td>
    </tr>`;
  }).join('') : '<tr><td colspan="4" class="muted">Nenhum usuário carregado.</td></tr>';
  const pagControls = usersList.length > pageSize ? `
    <div class="spread mt-3">
      <span class="t-label muted">Página ${userPage+1} de ${totalPages}, ${usersList.length===1?'1 usuário':usersList.length+' usuários'}</span>
      <div class="hstack">
        <button class="btn btn-ghost btn-sm is-disabled" data-action="user-page-prev" ${userPage===0?'disabled':''}>← anterior</button>
        <button class="btn btn-ghost btn-sm" data-action="user-page-next" ${userPage>=totalPages-1?'disabled class="is-disabled"':''}>Próxima →</button>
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
          <span class="pend-lbl">Nível de acesso</span>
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
  </tr>`).join('') : '<tr><td colspan="4" class="muted">Nenhuma solicitação pendente.</td></tr>';
  return `
    <div class="view-title">Usuários e acessos</div>
    <div class="view-sub">Quem pode entrar no PMO Connect e com qual papel.</div>
    <div class="panel"><h3>Usuários com acesso (${usersList.length})</h3><table class="list"><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>Ação</th></tr>${userRows}</table>${pagControls}</div>
    <div class="panel">
      <h3>Adicionar usuário por e-mail</h3>
      <div class="sr-sub">Informe o e-mail do usuário para registrar uma solicitação de acesso em nome dele.</div>
      <form id="formSolicitarAcesso">
        <div class="row2">
          <div class="field"><label>Nome <span class="req">*</span></label><input type="text" name="nome" required></div>
          <div class="field"><label>E-mail <span class="req">*</span></label><input type="email" name="email" required></div>
        </div>
        <button class="btn btn-primary" type="button" data-action="add-solicitacao">Registrar solicitação</button>
      </form>
    </div>
    <div class="panel"><h3>Solicitações pendentes (${pendSol.length})</h3><table class="list"><tr><th>Nome</th><th>E-mail</th><th>Data</th><th>Ação</th></tr>${reqRows}</table></div>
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
  const tabLabels = {statusreport:'Status report', informacao:'Informação', documentos:'Documentos', custos:'Custos', cronograma:'Cronograma', calculo:'Cálculo', riscos:'Riscos', diario:'Diário de bordo', aumentocusto:'Aumento de custo'};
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
        <div class="meta-box"><div class="lbl">Status</div><div class="val">${isAdmin() ? `<select data-action="alterar-status" aria-label="Status do projeto" data-id="${p.id}" class="in-full"><option value="Backlog" ${p.status==='Backlog'?'selected':''}>Backlog</option><option value="Em andamento" ${p.status==='Em andamento'?'selected':''}>Em andamento</option><option value="Concluído" ${p.status==='Concluído'?'selected':''}>Concluído</option><option value="Cancelado" ${p.status==='Cancelado'?'selected':''}>Cancelado</option></select>` : escapeHtml(p.status||'Backlog')}</div></div>
        <div class="meta-box"><div class="lbl">Data Início</div><div class="val">${p.dataInicio}</div></div>
        <div class="meta-box"><div class="lbl">Data Fim</div><div class="val">${p.dataFim}</div></div>
        <div class="meta-box"><div class="lbl">Equipe</div><div class="val">${p.equipe_id ? (equipes.find(e=>e.id===p.equipe_id)||{}).nome || '—' : '—'}</div></div>
      </div>
      <div class="panel mt-2"><h3>OI e pedidos de compra</h3><div class="t-label">${numsOI}</div></div>
      ${typeof p.criticidade==='number' ? `<div class="panel"><h3>Abertura do projeto (PMO)</h3>
        <div style="font-size:12.5px;line-height:2;">
          Criticidade: <b style="color:${p.criticidadeLabel==='Alta'?'var(--vermelho)':p.criticidadeLabel==='Média'?'var(--amarelo)':'var(--verde)'};">${p.criticidade.toFixed(2)} — ${p.criticidadeLabel}</b><br>
          Código: <b>${p.codigo}</b><br>
          Aberto por: <b>${p.pmoAprovador||'a definir'}</b> em ${p.dataAberturaPMO||'a definir'}<br>
          Aprovado por: ${p.aprovadorSolicitacao||'a definir'} em ${p.dataAprovacaoSolicitacao||'a definir'}
        </div>
        <button class="btn btn-ghost btn-sm mt-3" data-action="exportar-tap" data-id="${p.id}">Exportar TAP (PDF)</button>
      </div>` : ''}
      ${isAdmin() ? `
      <div class="panel mt-2">
        <h3>Dados do projeto</h3>
        <div class="field"><label>Código</label><input type="text" id="editCodigo-${p.id}" value="${escapeHtml(p.codigo||'')}"></div>
        <button class="btn btn-primary btn-sm mt-2" data-action="salvar-dados-projeto" data-id="${p.id}">Salvar</button>
      </div>
      <div class="panel mt-2">
        <h3>Quem vê este projeto</h3>
        <div class="sr-sub">Usuários comuns veem apenas projetos em que participam.</div>
        ${(p.equipe||[]).length ? (p.equipe||[]).map(email=>`<div class="doc-row"><span class="doc-name">${email}</span><button class="btn-del" aria-label="Remover" data-action="del-equipe" data-id="${p.id}" data-email="${email}">✕</button></div>`).join('') : '<div class="empty left">Nenhum participante alocado.</div>'}
        <div class="field" style="display:flex;gap:8px;align-items:flex-end;margin-top:12px;">
          <div class="grow"><label>Adicionar e-mail do participante</label><input type="email" id="novaEquipe-${p.id}" placeholder="usuario@empresa.com"></div>
          <button class="btn btn-primary btn-sm" data-action="add-equipe" data-id="${p.id}">Adicionar</button>
        </div>
      </div>
      <div class="panel mt-2">
  <h3>Acesso à aba Documentos</h3>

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
    : '<div class="empty left">Nenhum acesso extra cadastrado.</div>'
  }

  <div class="field mt-3">
    <label for="novaDocAcesso-${p.id}">
      adicionar e-mail com acesso a documentos
    </label>

    <div style="display:flex;gap:8px;align-items:flex-end;">
      <input
        type="email"
        id="novaDocAcesso-${p.id}"
        placeholder="ex.: usuario@empresa.com"
        class="grow">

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
          <div class="sr-head"><h3 class="flush">Termo de abertura (TAP)</h3>
            <button class="btn btn-primary btn-sm" data-action="exportar-tap" data-id="${p.id}">Exportar TAP (PDF)</button>
          </div>
          <div style="font-size:12.5px;line-height:1.9;margin-top:12px;">
            <b>Objetivo:</b> ${p.objetivo||'—'}<br>
            <b>Justificativa:</b> ${p.justificativa||'—'}<br>
            <b>Escopo:</b> ${p.escopo||'—'}<br>
            <b>Fora de Escopo:</b> ${p.foraEscopo||'—'}<br>
            <b>Critérios de Aceitação:</b> ${p.criterios||'—'}<br>
            <b>Áreas Impactadas:</b> ${(p.areasImpactadas||[]).join(', ')||'—'}<br>
            <b>Solicitante:</b> ${p.solicitanteNome||p.responsavel||'—'}${p.solicitanteEmail?' ('+p.solicitanteEmail+')':''}<br>
            ${p.aprovadorSolicitacao ? `<b>Aprovado por:</b> ${p.aprovadorSolicitacao} em ${p.dataAprovacaoSolicitacao||'—'}<br>` : ''}
            ${p.pmoAprovador ? `<b>Abertura PMO:</b> ${p.pmoAprovador} em ${p.dataAberturaPMO||'—'}<br><b>Criticidade:</b> ${p.criticidadeLabel||'—'}<br>` : ''}
          </div>
          ${(p.recursos||[]).length ? `<table class="list" style="margin-top:10px;max-width:560px;"><tr><th>Item</th><th class="num">Qtd</th><th class="num">Unitário</th><th class="num">Total</th></tr>${(p.recursos||[]).map(r=>`<tr><td>${r.nome}</td><td class="num">${r.qtd||1}</td><td class="num">${fmtBRL(parseFloat(r.valorUnit||r.valor||0))}</td><td class="num">${fmtBRL(parseFloat(r.qtd||1)*parseFloat(r.valorUnit||r.valor||0))}</td></tr>`).join('')}<tr><td colspan="3" class="strong">Total</td><td class="num strong">${fmtBRL(getCustoTotal(p))}</td></tr></table>` : ''}
        </div>` : '';

      if(tpl){
        const fields = tpl.campos.map((c,i)=>{
          const input = c.tipo==='textarea' ? `<textarea data-docfield="${i}"></textarea>` : c.tipo==='numero' ? `<input type="number" step="0.01" data-docfield="${i}">` : c.tipo==='data' ? `<input type="date" data-docfield="${i}">` : `<input type="text" data-docfield="${i}">`;
          return `<div class="field"><label>${c.label}</label>${input}</div>`;
        }).join('');
        tabContent = `<div class="sr-head"><h3 class="flush">Criar documento: ${tpl.nome}</h3><button class="btn btn-ghost btn-sm" data-action="cancelar-doc">Cancelar</button></div>
          <form id="formDoc">${fields}<button type="button" class="btn btn-primary" data-action="salvar-doc" data-id="${p.id}" data-tpl="${tpl.id}">Salvar documento</button></form>`;
      } else {
        const docsList = docs.length ? docs.map(doc=>`
          <div class="doc-row">
            <div><span class="doc-name">${doc.templateNome}</span><br><span class="doc-meta">${doc.templateCodigo}, criado em ${doc.dataCriacao}${doc.criadoPor?' por '+doc.criadoPor:''}</span></div>
            <div class="hstack">
              <button class="btn btn-ghost btn-sm" data-action="ver-doc" data-doc="${doc.id}">Ver</button>
              ${isAdmin()?`<button class="btn-del" aria-label="Remover" data-action="del-doc" data-id="${p.id}" data-doc="${doc.id}">✕</button>`:''}
            </div>
          </div>`).join('') : '<div class="empty left">Nenhum documento criado ainda.</div>';

        // Anexos de documentos
        const anexosList = dAnexos.length ? dAnexos.map(a=>`
          <div class="doc-row">
            <div>${a.arquivo_id ? `<a class="doc-name doc-link" href="${api.anexos.urlDownload(a.id)}" download>${escapeHtml(a.nome)}</a>` : `<span class="doc-name">${escapeHtml(a.nome)}</span>`}<br><span class="doc-meta">${fmtBytes(a.tamanho)}, anexado em ${a.data}${a.arquivo_id ? '' : '. Registrado antes do envio real de arquivos, sem conteúdo para baixar'}</span></div>
            ${isAdmin()?`<button class="btn-del" aria-label="Remover" data-action="del-doc-anexo" data-id="${p.id}" data-aid="${a.id}">✕</button>`:''}
          </div>`).join('') : '<div class="empty left">Nenhum arquivo anexado.</div>';

        let viewBlock = '';
        const docView = docViewId ? docs.find(d=>d.id===docViewId) : null;
        if(docView){
          viewBlock = `<div class="panel mt-4"><div class="sr-head"><h3 class="flush">${docView.templateNome}</h3><button class="btn btn-ghost btn-sm" data-action="fechar-doc">Fechar</button></div>
            ${Object.entries(docView.valores).map(([k,v])=>`<div class="doc-row"><div class="strong">${k}</div><div style="font-size:12.5px;white-space:pre-wrap;max-width:60%;">${v||'—'}</div></div>`).join('')}</div>`;
        }
        tabContent = `
          ${tapBlock}
          <div class="sr-head mb-4"><h3 class="flush">Documentos do projeto</h3>
            ${isAdmin()?`<div class="hstack">
              <button class="btn btn-ghost btn-sm" data-action="criar-doc" data-tpl="${(templates.find(t=>t.codigo!=='DOC-003')||{}).id||''}">+ Criar documento</button>
              <label class="btn btn-ghost btn-sm">Anexar arquivo<input type="file" data-action-file="anexar-doc" data-id="${p.id}" class="hidden" multiple></label>
            </div>`:''}
          </div>
          <h3 class="section-title">Templates</h3>
          ${templates.filter(t=>t.codigo!=='DOC-003').map(t=>`<div class="artefato-card mb-2"><div class="a-top"><span>${t.nome}</span><span class="a-code">${t.codigo}</span></div><div class="a-desc">${t.descricao||''}</div>${isAdmin()?`<div class="mt-2"><button class="btn btn-primary btn-sm" data-action="criar-doc" data-tpl="${t.id}">Criar</button></div>`:''}</div>`).join('')}
          <h3 class="section-title">Documentos criados (${docs.length})</h3>
          ${docsList}
          <h3 class="section-title">Arquivos anexados (${dAnexos.length})</h3>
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
          <td><input type="text" value="${o.numero||''}" placeholder="Nº" data-cid="${p.id}" data-oid="${o.id}" data-field="numero" class="in-code"></td>
          <td><select data-cid="${p.id}" data-oid="${o.id}" data-field="controladoPMO"><option ${o.controladoPMO==='Sim'?'selected':''}>Sim</option><option ${o.controladoPMO==='Não'?'selected':''}>Não</option></select></td>
          <td><select data-cid="${p.id}" data-oid="${o.id}" data-field="status"><option ${o.status==='Aberta'?'selected':''}>Aberta</option><option ${o.status==='Fechada'?'selected':''}>Fechada</option><option ${o.status==='Cancelada'?'selected':''}>Cancelada</option></select></td>
          <td><input type="number" step="0.01" value="${o.tap||0}" data-cid="${p.id}" data-oid="${o.id}" data-field="tap" class="in-money num"></td>
          <td><input type="number" step="0.01" value="${o.atual||0}" data-cid="${p.id}" data-oid="${o.id}" data-field="atual" class="in-money num"></td>
          <td><input type="number" step="0.01" value="${o.realizado||0}" data-cid="${p.id}" data-oid="${o.id}" data-field="realizado" class="in-money num"></td>
          <td class="num">${fmtBRL(o.saldo)}</td>
          <td class="num">${o.aderencia===null?'—':Math.round(o.aderencia)+'%'}</td>
          <td class="num strong ${estCls?'farol-pill '+estCls:''}">${o.estouro===null?'—':(Math.round(o.estouro)>0?'+':'')+Math.round(o.estouro)+'%'}</td>
          <td><button class="btn-del" aria-label="Remover" data-action="del-oi" data-id="${p.id}" data-oid="${o.id}">✕</button></td>
        </tr>`;
      }).join('');
      const tapSum = ois.reduce((s,o)=>s+(o.tap||0),0);
      const atualSum = ois.reduce((s,o)=>s+(o.atual||0),0);
      const realSum = ois.reduce((s,o)=>s+(o.realizado||0),0);

      // Condições de pagamento
      const conds = condPagamento[p.id] || [];
      const condRows = conds.map(c=>`<tr>
        <td><input type="text" value="${escapeHtml(c.fornecedor||'')}" data-cid="${p.id}" data-condid="${c.id}" data-field="fornecedor" placeholder="Fornecedor"></td>
        <td><input type="number" step="0.01" min="0" max="100" value="${c.pct||0}" data-cid="${p.id}" data-condid="${c.id}" data-field="pct" class="in-pct num"> %</td>
        <td class="num">${fmtBRL(atualSum*(c.pct||0)/100)}</td>
        <td><input type="date" value="${c.dataPrevista||''}" data-cid="${p.id}" data-condid="${c.id}" data-field="dataPrevista" class="in-date"></td>
        <td><button class="btn-del" aria-label="Remover" data-action="del-cond" data-id="${p.id}" data-condid="${c.id}">✕</button></td>
      </tr>`).join('');

      tabContent = `
        <div class="sr-head"><h3 class="flush">Custos do projeto</h3><button class="btn btn-ghost btn-sm" data-action="add-oi" data-id="${p.id}">+ Novo custo</button></div>
        <div class="scroll-x">
          <table class="list cron-table">
            <tr><th>Tipo</th><th>Nº</th><th>PMO?</th><th>Status</th><th>TAP (R$)</th><th>Custo Previsto (R$)</th><th>Realizado (R$)</th><th>Saldo (R$)</th><th>% Aderência</th><th>Estouro previsto</th><th></th></tr>
            ${oiRows}
          </table>
        </div>
        <dl class="totais" aria-label="Totais de custo">
          <div><dt>Orçamento TAP</dt><dd>${fmtBRL(tapSum)}</dd></div>
          <div><dt>Custo previsto</dt><dd>${fmtBRL(atualSum)}</dd></div>
          <div><dt>Realizado</dt><dd>${fmtBRL(realSum)}</dd></div>
          <div><dt>Aderência total</dt><dd>${atualSum ? Math.round(realSum/atualSum*100)+'%' : '—'}</dd></div>
        </dl>
        <div class="sr-head mt-5"><h3 class="flush">Condições de pagamento</h3><button class="btn btn-ghost btn-sm" data-action="add-cond" data-id="${p.id}">+ Nova condição</button></div>
        <div class="sr-sub">Fornecedor, % do custo previsto, valor calculado e data prevista de pagamento.</div>
        <div class="scroll-x">
          <table class="list cron-table">
            <tr><th>Fornecedor</th><th>% Pagamento</th><th>Valor (R$)</th><th>Data Prevista</th><th></th></tr>
            ${condRows || '<tr><td colspan="5" class="muted">Nenhuma condição cadastrada.</td></tr>'}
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
        <td class="center nowrap"><span class="farol-pill ${farol}"><span class="dot ${farol}"></span>${spi!==null?spi.toFixed(2):'—'}</span></td>
        <td><input type="number" min="0" max="100" value="${a.progresso||0}" data-cid="${p.id}" data-aid="${a.id}" data-field="progresso" class="in-tiny"></td>
        <td class="center muted">${tp!==null?tp+'%':'—'}</td>
        <td class="center muted">${tc+'%'}</td>
        <td style="min-width:200px;"><input type="text" value="${escapeHtml(a.nome)}" data-cid="${p.id}" data-aid="${a.id}" data-field="nome"></td>
        <td><input type="date" value="${a.inicioCalc||''}" data-cid="${p.id}" data-aid="${a.id}" data-field="inicioManual" class="in-date"></td>
        <td><input type="date" value="${a.fimCalc||''}" data-cid="${p.id}" data-aid="${a.id}" data-field="terminoManual" class="in-date"></td>
        <td><input type="number" min="1" value="${a.duracao||1}" data-cid="${p.id}" data-aid="${a.id}" data-field="duracao" class="in-tiny"></td>
        <td style="min-width:140px;"><input type="text" value="${escapeHtml(a.responsavel||'')}" data-cid="${p.id}" data-aid="${a.id}" data-field="responsavel"></td>
        <td><input type="text" value="${escapeHtml(a.predecessoras||'')}" data-cid="${p.id}" data-aid="${a.id}" data-field="predecessoras" class="in-short"></td>
        <td><input type="date" value="${a.inicioLB||''}" data-cid="${p.id}" data-aid="${a.id}" data-field="inicioLB" class="in-date"></td>
        <td><input type="date" value="${a.terminoLB||''}" data-cid="${p.id}" data-aid="${a.id}" data-field="terminoLB" class="in-date"></td>
        <td><button class="btn-del" aria-label="Remover" data-action="del-atividade" data-id="${p.id}" data-aid="${a.id}">✕</button></td>
      </tr>`;
    }).join('');
    tabContent = `
      <div class="sr-head">
        <h3 class="flush">Cronograma do projeto</h3>
        <div class="hstack wrap">
          <label class="btn btn-ghost btn-sm">Importar Excel<input type="file" accept=".xlsx,.xls" data-action-file="anexar-cronograma" data-id="${p.id}" class="hidden"></label>
          <button class="btn btn-ghost btn-sm" data-action="exportar-cronograma" data-id="${p.id}">Exportar Excel</button>
          <button class="btn btn-ghost btn-sm" data-action="add-atividade" data-id="${p.id}">+ Atividade</button>
          <button class="btn btn-primary btn-sm" data-action="salvar-cronograma" data-id="${p.id}">Salvar cronograma</button>
        </div>
      </div>
      <div class="sr-sub">O farol de cada atividade vem do SPI: acima de 0,96 fica no prazo (verde), de 0,92 a 0,96 em risco de atraso (amarelo) e até 0,92 atrasado (vermelho). As colunas de trabalho planejado e concluído são calculadas.</div>
      ${anexo ? `<div class="gantt-fallback-note spread"><span>${anexo.arquivo_id ? `<a class="doc-link strong" href="${api.anexos.urlDownload(anexo.id)}" download>${escapeHtml(anexo.nome)}</a>` : `<b>${escapeHtml(anexo.nome)}</b>`} (${fmtBytes(anexo.tamanho)}), ${anexo.importado ? `importado em ${anexo.data} com ${anexo.qtdAtividades} atividades` : `anexado em ${anexo.data}`}.</span><button class="btn-del" aria-label="Remover" data-action="remover-anexo" data-id="${p.id}">✕</button></div>` : ''}
      <div class="scroll-x">
        <table class="list cron-table">
          <tr><th>#</th><th>Farol</th><th>% Concluída</th><th>% Trab. Plan.</th><th>% Trab. Conc.</th><th class="col-tarefa">Tarefa</th><th>Início</th><th>Término</th><th>Duração</th><th>Recursos</th><th>Pred.</th><th>Início LB</th><th>Término LB</th><th></th></tr>
          ${rows}
        </table>
      </div>
      <div class="gantt-container mt-5"><div id="gantt-${p.id}"></div></div>
    `;
  } else if(currentTab==='calculo'){
    if(!isAdmin()){ tabContent = '<div class="empty">Acesso restrito a administradores.</div>'; }
    else {
      const m = p._metricas;
      const farolCor = f => f==='vermelho'?'var(--vermelho)':f==='amarelo'?'var(--amarelo)':f==='verde'?'var(--verde)':'var(--cinza)';
      tabContent = `
        <div class="sr-head"><h3 class="flush">Cálculo de farol, prazo e custo</h3><button class="btn btn-primary btn-sm" data-action="calcular-projeto" data-id="${p.id}">Calcular</button></div>
        <div class="sr-note mb-4">Recalcula o farol a partir do cronograma e dos custos. O resultado vale para todo o sistema.</div>
        <h3 class="section-title">Prazo</h3>
        <div class="compare">
          <div class="c-label"><span>% Prevista x % Concluído (ponderada por duração)</span><b>${m.prevPond}% prev / ${m.realPond}% real</b></div>
          <div class="bar-track"><div class="bar-fill prev" style="width:${m.prevPond}%"></div></div>
          <div class="bar-track" style="margin-top:-14px;"><div class="bar-fill real" style="width:${m.realPond}%"></div></div>
        </div>
        <div class="sr-note">Delta: ${m.deltaPrazo>=0?'+':''}${m.deltaPrazo} p.p. → Farol Prazo: <b style="color:${farolCor(m.farolPrazo)};">${STATUS_LABEL[m.farolPrazo]}</b></div>
        <h3 class="section-title">Custo</h3>
        <div class="sr-cmp-row tap"><span>TAP</span><div class="sr-track"><div class="sr-fill" style="width:100%"></div></div><span class="sr-val">${brl(m.tapTotal||null)}</span></div>
        <div class="sr-cmp-row"><span>Custo Previsto</span><div class="sr-track"><div class="sr-fill" style="width:${m.tapTotal?Math.min(150,m.atualTotal/m.tapTotal*100):0}%"></div></div><span class="sr-val">${brl(m.qtdOIs ? m.atualTotal : null)}</span></div>
        <div class="sr-cmp-row real"><span>Realizado</span><div class="sr-track"><div class="sr-fill" style="width:${m.tapTotal?Math.min(150,m.realTotal/m.tapTotal*100):0}%"></div></div><span class="sr-val">${brl(m.qtdOIs ? m.realTotal : null)}</span></div>
        <div class="sr-note">Estouro previsto (custo previsto sobre o TAP): <b style="color:${farolCor(m.farolCusto)};">${m.estouroPct===null?'sem previsão':(m.estouroPct>0?'+':'')+Math.round(m.estouroPct)+'%'}</b>. Farol de custo: <b style="color:${farolCor(m.farolCusto)};">${STATUS_LABEL[m.farolCusto]}</b>.</div>
        <div class="sr-note">Consumo do orçamento (realizado sobre o TAP): <b>${m.consumoPct===null?'—':Math.round(m.consumoPct)+'%'}</b>.</div>
        <h3 class="section-title">Farol geral</h3>
        <div class="sr-cmp-row duas-colunas"><span>O mais crítico entre Prazo e Custo</span><span class="farol-pill ${m.farolGeral}"><span class="dot ${m.farolGeral}"></span>${STATUS_LABEL[m.farolGeral]}</span></div>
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
        <td class="strong center">R${String(i+1).padStart(2,'0')}</td>
        <td><input type="text" value="${escapeHtml(r.descricao||'')}" data-cid="${p.id}" data-rid="${r.id}" data-field="descricao" placeholder="Descrição"></td>
        <td><select data-cid="${p.id}" data-rid="${r.id}" data-field="tipo">${tipoOpts}</select></td>
        <td><input type="text" value="${escapeHtml(r.consequencia||'')}" data-cid="${p.id}" data-rid="${r.id}" data-field="consequencia"></td>
        <td><select data-cid="${p.id}" data-rid="${r.id}" data-field="nivel">${nivelOpts}</select></td>
        <td><select data-cid="${p.id}" data-rid="${r.id}" data-field="probabilidade">${probOpts}</select></td>
        <td style="text-align:center;font-weight:bold;background:${ci.bg};color:${ci.color};">${grau}</td>
        <td style="background:${ci.bg};color:${ci.color};font-weight:bold;font-size:11px;">${ci.label}</td>
        <td><select data-cid="${p.id}" data-rid="${r.id}" data-field="medida">${medidaOpts}</select></td>
        <td><input type="text" value="${escapeHtml(r.plano||'')}" data-cid="${p.id}" data-rid="${r.id}" data-field="plano"></td>
        <td><input type="number" step="0.01" value="${r.custo||''}" data-cid="${p.id}" data-rid="${r.id}" data-field="custo" class="in-money num"></td>
        <td><select data-cid="${p.id}" data-rid="${r.id}" data-field="status">${statusOpts}</select></td>
        <td><input type="text" value="${escapeHtml(r.obs||'')}" data-cid="${p.id}" data-rid="${r.id}" data-field="obs"></td>
        <td><button class="btn-del" aria-label="Remover" data-action="del-risco" data-id="${p.id}" data-rid="${r.id}">✕</button></td>
      </tr>`;
    }).join('');
    tabContent = `
      <div class="sr-head"><h3 class="flush">Registro de riscos</h3><button class="btn btn-ghost btn-sm" data-action="add-risco" data-id="${p.id}">+ Novo risco</button></div>
      <div class="sr-sub">O grau é nível × probabilidade: até 4 é não significativo, de 5 a 12 é importante e a partir de 15 é significativo.</div>
      ${lista.length ? `<div class="scroll-x"><table class="list cron-table">
        <tr><th>ID</th><th>Descrição</th><th>Tipo</th><th>Consequência</th><th>Nível</th><th>Prob.</th><th>Grau</th><th>Classif.</th><th>Medida</th><th>Plano</th><th>Custo (R$)</th><th>Status</th><th>Obs.</th><th></th></tr>
        ${rows}</table></div>
        <div class="mt-3 t-label">Custo total de mitigação: <b>${fmtBRL(lista.reduce((s,r)=>s+(parseFloat(r.custo)||0),0))}</b></div>` : '<div class="empty">Nenhum risco. Clique em "+ Novo Risco".</div>'}
    `;
  } else if(currentTab==='diario'){
    const entries = diarios[p.id] || [];
    tabContent = `
      ${entries.length ? entries.slice().reverse().map(e=>`<div class="diario-entry"><div class="de-meta">${e.data} — ${e.autor}</div>${e.texto}</div>`).join('') : '<div class="empty">Nenhum registro.</div>'}
      <div class="diario-form"><textarea id="diarioTexto" placeholder="Registrar novo apontamento..."></textarea><button class="btn btn-primary" data-action="add-diario" data-id="${p.id}">Registrar</button></div>
    `;
  } else if(currentTab==='statusreport'){
    const cur = SR_FASES.indexOf(p.faseAtual);
    const steps = SR_FASES.map((f,i)=>{ const cls = i<cur ? 'done' : (i===cur ? 'current' : ''); return `<div class="sr-tl-step ${cls}"><div class="sr-tl-dot">${i<cur?'✓':(i+1)}</div><div class="sr-tl-name">${f}</div>${i===cur?'<div class="sr-aqui">Fase atual</div>':''}</div>`; }).join('');
    const m = p._metricas || calcularMetricas(p);
    const temCustos = m.qtdOIs>0;
    const c = {tap:temCustos&&m.tapTotal?m.tapTotal:null, atual:temCustos?m.atualTotal:null, real:temCustos?m.realTotal:null};
    const nums = [c.tap,c.atual,c.real].filter(v=>typeof v==='number');
    const cmax = Math.max(...nums,1);
    const bar = (lbl,v,cls)=>`<div class="sr-cmp-row ${cls}"><span>${lbl}</span><div class="sr-track"><div class="sr-fill" style="width:${typeof v==='number'?v/cmax*100:0}%"></div></div><span class="sr-val">${brl(v)}</span></div>`;
    let verdict = '<div class="sr-verdict nd">Sem orçamento TAP cadastrado. Preencha a aba Custos para ver o veredito.</div>';
    if(typeof c.tap==='number' && c.tap>0){
      const consumo = Math.round((c.real||0)/c.tap*100);
      verdict = (m.estouroPct!==null && m.estouroPct>2)
        ? `<div class="sr-verdict estouro">Estouro previsto de +${Math.round(m.estouroPct)}% sobre o TAP. Já foram gastos ${consumo}% do orçamento.</div>`
        : `<div class="sr-verdict ok">Dentro do orçamento previsto. Já foram gastos ${consumo}% do TAP.</div>`;
    }
    const prox = (p.proximas&&p.proximas.length) ? p.proximas.map(a=>`<li><span class="sr-ad">${a.d}</span><span>${a.a}</span><span class="sr-ar">${a.resp||''}</span></li>`).join('') : '<li style="opacity:.6"><span>Nenhuma atividade cadastrada</span></li>';
    const atr = (p.atrasadas&&p.atrasadas.length) ? p.atrasadas.map(a=>`<li><span class="sr-ad">${a.d}</span><span>${a.a}</span><span class="sr-ar">${a.resp||''}</span></li>`).join('') : '<li style="opacity:.6"><span>Nenhuma atividade atrasada</span></li>';
    const rk = (p.riscos&&p.riscos.length) ? p.riscos.map(r=>`<div class="sr-risk-row"><span>${r.r}</span><span class="sr-sev ${r.sev}">${r.sev}</span></div>`).join('') : '<div class="sr-note">Sem riscos cadastrados.</div>';
    tabContent = `
      <div class="sr-head"><h3 class="flush">Status report: ${p.nome} (${p.codigo})</h3><button class="btn btn-primary btn-sm" data-action="exportar-pdf" data-id="${p.id}">Exportar PDF</button></div>
      <div id="statusReportContent-${p.id}">
        <div class="sr-head"><h3 class="flush">Linha do tempo</h3><span class="emp-badge">${p.emp}</span></div>
        <div class="sr-sub">Kick-off em <b class="accent">${p.kickoff}</b> e go-live em <b class="accent">${p.golive}</b>.</div>
        <div class="sr-tl">${steps}</div>
        <h3 class="section-title">Curva S</h3>
        ${curvaCombinada(p.curva||[])}
        <h3 class="section-title">Custos</h3>
        ${bar('TAP', c.tap, 'tap')}${bar('Custo Previsto', c.atual, '')}${bar('Realizado', c.real, 'real')}${verdict}
        <h3 class="section-title">Atividades</h3>
        <div class="row2"><div><b class="t-label">Próximas</b><ul class="sr-act-list mt-2">${prox}</ul></div><div><b class="t-label">Atrasadas</b><ul class="sr-act-list atrasada mt-2">${atr}</ul></div></div>
        <h3 class="section-title">Riscos</h3>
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
  main.removeAttribute('aria-busy');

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

    // Menu no celular: o botão abre e fecha; escolher um destino fecha o menu.
    const sidebarEl = document.getElementById('sidebar');
    const botaoMenu = document.querySelector('.menu-mobile');
    const fecharMenu = () => { if(sidebarEl) sidebarEl.classList.remove('menu-aberto'); if(botaoMenu) botaoMenu.setAttribute('aria-expanded','false'); };
    if(action==='toggle-mobile-menu'){
      const aberto = sidebarEl.classList.toggle('menu-aberto');
      botaoMenu.setAttribute('aria-expanded', String(aberto));
      return;
    }
    if(action==='goto' || action==='goto-project' || action==='logout') fecharMenu();

    if(action && action.startsWith('aumento-')){ await handleAumentoClick(action, el, {isAdmin:isAdmin(), currentUser, siteConfig, currentProjectId, toast}); render(); return; }

    if(action==='goto'){ currentView=el.dataset.view; if(currentView==='usuarios'&&isAdmin()){ userPage=0; await loadUsers(); await reloadSolicitacoes(); } if(currentView==='equipes'&&isAdmin()){ await reloadEquipes(); } render(); }
    else if(action==='user-page-prev'){ if(userPage>0) userPage--; render(); }
    else if(action==='user-page-next'){ const tp=Math.max(1,Math.ceil(usersList.length/10)); if(userPage<tp-1) userPage++; render(); }
    else if(action==='projetos-page-prev'){ if(projetosPage>0) projetosPage--; render(); }
    else if(action==='projetos-page-next'){ projetosPage++; render(); }
    else if(action==='toggle-filtros-projetos'){ projetosFiltrosOpen=!projetosFiltrosOpen; render(); focarDepois('[data-action="toggle-filtros-projetos"]'); }
    else if(action==='tirar-filtro-projetos'){ el.dataset.chaves.split(',').forEach(k=>{ projetosFiltros[k]=''; }); projetosPage=0; render(); focarDepois(document.querySelector('.proj-tag button')?'.proj-tag button':'#projBusca'); }
    else if(action==='limpar-filtros-projetos'){ projetosFiltros={...PROJETOS_FILTRO_INICIAL}; projetosPage=0; render(); focarDepois('#projBusca'); }
    else if(action==='projetos-visao'){ projetosVisao=el.dataset.visao; try{ localStorage.setItem('pmo_projetos_visao', projetosVisao); }catch(e){} render(); focarDepois(`[data-action="projetos-visao"][data-visao="${projetosVisao}"]`); }
    else if(action==='projetos-farol'){ projetosFiltros.farol=el.dataset.farol; projetosPage=0; render(); focarDepois(`[data-action="projetos-farol"][data-farol="${el.dataset.farol}"]`); }
    else if(action==='projeto-mover-fase'){ await moverFaseProjeto(el.dataset.id, el.dataset.fase); }
    else if(action==='projetos-ordem'){ const k=el.dataset.ordem; projetosOrdem = {k, asc: projetosOrdem.k===k ? !projetosOrdem.asc : true}; render(); focarDepois(`[data-action="projetos-ordem"][data-ordem="${k}"]`); }
    else if(action==='goto-project'){ currentView='detalhe'; currentProjectId=el.dataset.id; currentTab='informacao'; resetAumentoView(); render(); }
    else if(action==='toggle-group'){ const g=el.dataset.group; treeOpen[g]=!treeOpen[g]; renderNav(); }
    else if(action==='toggle-nav-grupo'){ const g=el.dataset.grupo; navGrupos[g]=!navGrupos[g]; renderNav(); }
    else if(action==='nav-ver-todos'){ navTodos=true; renderNav(); }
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
        toast('Solicitação aprovada. Agora ela aguarda a abertura pelo PMO.');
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
    else if(action==='alternar-tema'){ alternarTema(); }
    else if(action==='dash-farol'){ const k=el.dataset.farol; dashFarol = dashFarol===k ? '' : k; render(); const alvo=document.querySelector('.legend-filtro button[data-farol="'+k+'"]'); if(alvo) alvo.focus(); }
    else if(action==='calcular-projeto'){ const p=portfolio.find(x=>x.id===el.dataset.id); if(!p) return; const m=calcularMetricas(p); p._metricas=m; p.farol=m.farolGeral; try{ await api.entities.Projeto.update(p.id, {farol:m.farolGeral, custoPrevisto:m.tapTotal, custoRealizado:m.realTotal, prazoPrevisto:m.prevPond, prazoRealizado:m.realPond}); }catch(e){} toast('Farol: '+STATUS_LABEL[m.farolGeral]); render(); }
    else if(action==='salvar-dados-projeto'){ const p=portfolio.find(x=>x.id===el.dataset.id); if(!p) return; const codEl=document.getElementById('editCodigo-'+p.id); const newCode=(codEl?codEl.value:'').trim(); if(!newCode){ toast('Informe o Código.'); return; } if(portfolio.some(x=>x.id!==p.id && (x.codigo||'').trim().toLowerCase()===newCode.toLowerCase())){ toast('Código de projeto já existente'); return; } try{ await api.entities.Projeto.update(p.id, {codigo:newCode}); p.codigo=newCode; toast('Código do projeto salvo.'); }catch(e){ toast('Erro: '+(e.message||e)); } render(); }
    else if(action==='exportar-pdf'){ const p=portfolio.find(x=>x.id===el.dataset.id); if(p) await exportarStatusReportPDF(p); }
    else if(action==='exportar-tap'){ const p=portfolio.find(x=>x.id===el.dataset.id); if(p) exportarTAPPDF(p); }
    else if(action==='add-diario'){ const txt=(document.getElementById('diarioTexto')||{}).value||''; if(!txt.trim()) return; const pid=el.dataset.id; try{ const rec=await api.entities.DiarioBordo.create({projeto_id:pid, autor:currentUser?currentUser.name:'Usuário', autor_email:currentUser?currentUser.email:'', texto:txt, data:new Date().toLocaleDateString('pt-BR')}); diarios[pid]=diarios[pid]||[]; diarios[pid].push(rec); toast('Apontamento registrado.'); }catch(e){ toast('Erro: '+(e.message||e)); } render(); }
    else if(action==='add-atividade'){ const pid=el.dataset.id; const list=cronogramas[pid]||[]; const last=list[list.length-1]; try{ const rec=await api.entities.CronogramaAtividade.create({projeto_id:pid, nome:'Nova Atividade', pred:last?last.id:'', inicioManual:toISO(new Date()), duracao:5, responsavel:'', progresso:0}); list.push(rec); }catch(e){ list.push({id:guid(), projeto_id:pid, nome:'Nova Atividade', pred:last?last.id:'', inicioManual:toISO(new Date()), duracao:5, responsavel:'', progresso:0}); } cronogramas[pid]=list; render(); }
    else if(action==='del-atividade'){ const pid=el.dataset.id, aid=el.dataset.aid; const list=cronogramas[pid]||[]; try{ await api.entities.CronogramaAtividade.delete(aid); }catch(e){} const affected=list.filter(a=>a.pred===aid); for(const a of affected){ try{ await api.entities.CronogramaAtividade.update(a.id,{pred:''}); }catch(e){} } cronogramas[pid]=list.filter(a=>a.id!==aid).map(a=>a.pred===aid?{...a,pred:''}:a); toast('Atividade removida.'); render(); }
    else if(action==='remover-anexo'){ const pid=el.dataset.id; if(anexos[pid]){ try{ await api.anexos.remover(anexos[pid].id); }catch(e){ toast('Não foi possível remover: '+(e.message||e)); return; } } delete anexos[pid]; toast('Planilha removida.'); render(); }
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
    else if(action==='del-doc-anexo'){ const pid=el.dataset.id, aid=el.dataset.aid; try{ await api.anexos.remover(aid); }catch(e){ toast('Não foi possível remover: '+(e.message||e)); return; } docAnexos[pid]=(docAnexos[pid]||[]).filter(a=>a.id!==aid); toast('Arquivo removido.'); render(); }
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
        try{ toast('Importando…'); const qtd=await importarExcelCronograma(pid,file); const guardada = anexos[pid] && anexos[pid].nome===file.name; toast('Cronograma importado com '+qtd+' atividades.'+(guardada?'':' A planilha não foi guardada; tente anexar de novo.')); fileEl.value=''; render(); }
        catch(e){ console.error(e); toast('Erro ao importar: '+(e.message||e)); }
      } else if(fileEl.dataset.actionFile==='anexar-doc'){
        const allFiles = fileEl.files;
        docAnexos[pid] = docAnexos[pid] || [];
        const falhas = []; let enviados = 0;
        for(const f of allFiles){
          toast(`Enviando ${f.name}…`);
          try{ docAnexos[pid].push(await api.anexos.enviar(f, {projetoId:pid, tipo:'documento'})); enviados++; }
          catch(e){ falhas.push(`${f.name}: ${e.message||e}`); }
        }
        fileEl.value = '';
        if(falhas.length) toast(`${enviados ? enviados+' enviado(s). ' : ''}Não foi possível enviar ${falhas.join('; ')}`);
        else toast(enviados===1 ? 'Arquivo anexado.' : enviados+' arquivos anexados.');
        render();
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
  // Leitores de tela: liga cada <label> ao seu campo; em tabelas, o campo recebe o nome da coluna.
  let campoSeq = 0;
  const CAMPOS = 'input:not([type=hidden]),select,textarea';
  const rotularCampos = (raiz) => {
    raiz.querySelectorAll('label:not([for])').forEach(label => {
      if(label.querySelector(CAMPOS)) return;
      let alvo = label.nextElementSibling;
      while(alvo && !alvo.matches(CAMPOS) && !alvo.querySelector(CAMPOS) && alvo.tagName!=='LABEL') alvo = alvo.nextElementSibling;
      if(alvo && !alvo.matches(CAMPOS)) alvo = alvo.querySelector(CAMPOS);
      if(!alvo || (alvo.labels && alvo.labels.length)) return;
      if(!alvo.id) alvo.id = 'campo-' + (++campoSeq);
      label.htmlFor = alvo.id;
    });
    raiz.querySelectorAll(CAMPOS).forEach(campo => {
      if((campo.labels && campo.labels.length) || campo.hasAttribute('aria-label') || campo.closest('label')) return;
      const celula = campo.closest('td');
      const tabela = celula && celula.closest('table');
      const cabecalho = tabela && tabela.rows[0] && tabela.rows[0].cells[celula.cellIndex];
      const nome = (cabecalho && cabecalho.textContent.trim()) || campo.getAttribute('placeholder') || campo.getAttribute('title');
      if(nome) campo.setAttribute('aria-label', nome);
    });
  };
  const pmoRoot = document.querySelector('.pmo-root');
  const acessibilidade = () => { if(pmoRoot){ tornarFocaveis(pmoRoot); rotularCampos(pmoRoot); } };
  const observer = new MutationObserver(acessibilidade);
  if(pmoRoot){ acessibilidade(); observer.observe(pmoRoot, {childList:true, subtree:true}); }
  const keyHandler = (ev) => {
    if(ev.key!=='Enter' && ev.key!==' ') return;
    const el = ev.target.closest && ev.target.closest('[data-action]');
    if(!el || el !== ev.target || el.matches(NATIVOS)) return;
    ev.preventDefault();
    el.click();
  };
  document.addEventListener('keydown', keyHandler);

  // Busca de projetos no menu: filtra a cada letra.
  const buscaHandler = (ev) => {
    if(ev.target && ev.target.id==='navBusca'){ navBusca = ev.target.value; renderNav(); }
    if(ev.target && ev.target.id==='projBusca'){ projetosFiltros.busca = ev.target.value; projetosPage=0; render(); const b=document.getElementById('projBusca'); if(b){ b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }
  };
  document.addEventListener('input', buscaHandler);
  // Selects e datas da lista de projetos (data-filtro diz qual filtro) e o agrupamento do Kanban.
  const projetosFiltroHandler = (ev) => {
    const el = ev.target; if(!el || !el.closest || !el.closest('#main')) return;
    if(el.id==='projAgrupar'){ projetosAgrupar = el.value; render(); focarDepois('#projAgrupar'); return; }
    if(el.dataset && el.dataset.filtro && el.dataset.filtro!=='busca'){ projetosFiltros[el.dataset.filtro] = el.value; projetosPage=0; render(); focarDepois('#'+el.id); }
  };
  document.addEventListener('change', projetosFiltroHandler);
  // Kanban: arrastar um cartão para outra coluna de fase muda a fase do projeto.
  const limparAlvos = () => document.querySelectorAll('.proj-coluna.alvo').forEach(c=>c.classList.remove('alvo'));
  const arrastarInicio = (ev) => { const card = ev.target.closest && ev.target.closest('.proj-card[draggable="true"]'); if(!card) return; ev.dataTransfer.setData('text/plain', card.dataset.id); ev.dataTransfer.effectAllowed='move'; card.classList.add('arrastando'); };
  const arrastarSobre = (ev) => { const col = ev.target.closest && ev.target.closest('.proj-coluna[data-fase]'); if(!col) return; ev.preventDefault(); ev.dataTransfer.dropEffect='move'; if(!col.classList.contains('alvo')){ limparAlvos(); col.classList.add('alvo'); } };
  const arrastarSoltar = (ev) => { const col = ev.target.closest && ev.target.closest('.proj-coluna[data-fase]'); limparAlvos(); if(!col) return; ev.preventDefault(); const id = ev.dataTransfer.getData('text/plain'); if(id) moverFaseProjeto(id, col.dataset.fase); };
  const arrastarFim = () => { limparAlvos(); document.querySelectorAll('.proj-card.arrastando').forEach(c=>c.classList.remove('arrastando')); };
  document.addEventListener('dragstart', arrastarInicio);
  document.addEventListener('dragover', arrastarSobre);
  document.addEventListener('drop', arrastarSoltar);
  document.addEventListener('dragend', arrastarFim);
  const dashEmpresaHandler = (ev) => { if(ev.target && ev.target.id==='dashEmpresa'){ dashEmpresa = ev.target.value; render(); const sel=document.getElementById('dashEmpresa'); if(sel) sel.focus(); } };
  document.addEventListener('change', dashEmpresaHandler);
  const mqTema = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const temaSistemaHandler = () => renderUserBox();
  if(mqTema) mqTema.addEventListener('change', temaSistemaHandler);

  // Menu recolhido: o nome do item aparece ao lado (fora da área que rola, para não ser cortado).
  let dica = null;
  const mostrarDica = (ev) => {
    // Itens soltos do menu de ícones (Dashboard, Lista): o nome aparece ao lado, só no computador.
    const el = ev.target.closest && window.matchMedia('(min-width:861px)').matches && ev.target.closest('#navContainer > .nav-item[data-nome]');
    if(!el){ if(dica) dica.hidden = true; return; }
    const r = el.getBoundingClientRect();
    if(!dica){ dica = document.createElement('div'); dica.className = 'nav-dica'; dica.setAttribute('role','tooltip'); document.querySelector('.pmo-root').appendChild(dica); }
    dica.textContent = el.dataset.nome; dica.style.left = (r.right + 8) + 'px'; dica.style.top = (r.top + r.height/2) + 'px'; dica.hidden = false;
  };
  const esconderDica = () => { if(dica) dica.hidden = true; };
  document.addEventListener('mouseover', mostrarDica);
  document.addEventListener('focusin', mostrarDica);
  document.addEventListener('scroll', esconderDica, true);

  (async () => {
    await loadCurrentUser();
    await loadData();
  })();

  return () => {
    document.removeEventListener('click', clickHandler);
    document.removeEventListener('change', changeHandler);
    document.removeEventListener('keydown', keyHandler);
    document.removeEventListener('input', buscaHandler);
    document.removeEventListener('change', dashEmpresaHandler);
    document.removeEventListener('change', projetosFiltroHandler);
    document.removeEventListener('dragstart', arrastarInicio);
    document.removeEventListener('dragover', arrastarSobre);
    document.removeEventListener('drop', arrastarSoltar);
    document.removeEventListener('dragend', arrastarFim);
    if(mqTema) mqTema.removeEventListener('change', temaSistemaHandler);
    document.removeEventListener('mouseover', mostrarDica);
    document.removeEventListener('focusin', mostrarDica);
    document.removeEventListener('scroll', esconderDica, true);
    observer.disconnect();
    delete window.__updRecurso;
    destroyAumentoGlobals();
  };
}