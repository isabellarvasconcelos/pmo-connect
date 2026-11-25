// Tela de Configuração: empresas, aprovadores do aumento de custo e limites do farol, com o rascunho
// que só vai para o banco ao salvar. Também os cálculos do farol pelos limites configurados, usados
// pelo resto do app. Sem depender da tela nem da API, para poder ser testada sozinha (configuracao.test.js).
import { escapeHtml } from './projetos-lista.js';

export const LIMITES_PADRAO = { verdeCusto: 2, amareloCusto: 10, verdePrazo: 5, amareloPrazo: 15 };
// Fases do aumento de custo que têm aprovador configurado (iguais a projeto-aumento.js).
const FASES = [[2, 'Ciência do PMO', 'emailPMO'], [3, 'Gerência da área', 'email_gerencia'], [4, 'Diretoria da área', 'email_diretoria'], [5, 'Diretor geral', 'email_diretor_geral']];

const norm = (e) => String(e || '').toLowerCase().trim();
const semAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const numero = (v, padrao) => { const n = Number(v); return Number.isFinite(n) ? n : padrao; };
const lerNumero = (t) => { const s = String(t ?? '').trim().replace(',', '.'); return s === '' ? NaN : Number(s); };

export function empresasDe(config = {}) {
  const lista = Array.isArray(config.empresas) ? config.empresas : String(config.empresas || '').split(',');
  const unicas = [];
  for (const e of lista.map((x) => String(x).trim()).filter(Boolean)) if (!unicas.some((u) => norm(u) === norm(e))) unicas.push(e);
  return unicas;
}

// O prazo fica guardado como atraso negativo (limiteVerdePrazo -5); na tela e aqui, em pontos de atraso.
export function limitesDe(config = {}) {
  return {
    verdeCusto: numero(config.limiteVerdeCusto, LIMITES_PADRAO.verdeCusto),
    amareloCusto: numero(config.limiteAmareloCusto, LIMITES_PADRAO.amareloCusto),
    verdePrazo: Math.abs(numero(config.limiteVerdePrazo, -LIMITES_PADRAO.verdePrazo)),
    amareloPrazo: Math.abs(numero(config.limiteAmareloPrazo, -LIMITES_PADRAO.amareloPrazo)),
  };
}

// estouro: % do custo previsto acima do TAP; null quando não há TAP para comparar.
export function farolCusto(estouro, l = LIMITES_PADRAO) {
  if (estouro === null || estouro === undefined) return 'cinza';
  return estouro <= l.verdeCusto ? 'verde' : estouro <= l.amareloCusto ? 'amarelo' : 'vermelho';
}
// delta: % realizado menos % previsto do cronograma (negativo é atraso).
export const farolPrazo = (delta, l = LIMITES_PADRAO) => (delta >= -l.verdePrazo ? 'verde' : delta >= -l.amareloPrazo ? 'amarelo' : 'vermelho');

// ---------- rascunho da tela
export function rascunhoDe(config = {}) {
  const l = limitesDe(config);
  return {
    empresas: empresasDe(config),
    aprovadores: Object.fromEntries(FASES.map(([f, , campo]) => [f, norm(config[campo])])),
    limites: Object.fromEntries(Object.entries(l).map(([k, v]) => [k, String(v).replace('.', ',')])),
  };
}

export function validarRascunho(r) {
  if (!r.empresas.length) return 'Mantenha pelo menos uma empresa.';
  const l = Object.fromEntries(Object.entries(r.limites).map(([k, v]) => [k, lerNumero(v)]));
  for (const [tipo, verde, amarelo] of [['custo', l.verdeCusto, l.amareloCusto], ['prazo', l.verdePrazo, l.amareloPrazo]]) {
    if (![verde, amarelo].every((n) => Number.isFinite(n) && n >= 0)) return `Preencha os limites do farol de ${tipo} com números de 0 em diante.`;
    if (verde >= amarelo) return `No farol de ${tipo}, o limite verde precisa ser menor que o amarelo.`;
  }
  return null;
}

export function paraGravar(r) {
  const l = Object.fromEntries(Object.entries(r.limites).map(([k, v]) => [k, lerNumero(v)]));
  return {
    empresas: r.empresas.join(','),
    ...Object.fromEntries(FASES.map(([f, , campo]) => [campo, norm(r.aprovadores[f])])),
    limiteVerdeCusto: l.verdeCusto, limiteAmareloCusto: l.amareloCusto, limiteVerdePrazo: -l.verdePrazo, limiteAmareloPrazo: -l.amareloPrazo,
  };
}

export const mudou = (r, config) => JSON.stringify(paraGravar(r)) !== JSON.stringify(paraGravar(rascunhoDe(config)));

export function adicionarEmpresa(lista, nome) {
  const e = String(nome || '').trim();
  if (!e) return { erro: 'Escreva o nome da empresa.' };
  if (lista.some((x) => norm(x) === norm(e))) return { erro: `${e} já está na lista.` };
  return { lista: [...lista, e] };
}

export function pessoasPara(usuarios, busca = '') {
  const t = semAcento(busca);
  return usuarios
    .filter((u) => !t || semAcento(`${u.full_name} ${u.email}`).includes(t))
    .sort((a, b) => semAcento(a.full_name || a.email).localeCompare(semAcento(b.full_name || b.email)));
}

// ---------- tela
const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE = {
  predio: I('<path d="M4 21V5l8-3v19M12 9h8v12M8 9h.01M8 13h.01M8 17h.01M16 13h.01M16 17h.01"/>'),
  pessoa: I('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  farol: I('<rect x="8" y="2" width="8" height="20" rx="3"/><circle cx="12" cy="7" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="17" r="1.5"/>'),
  x: I('<path d="M6 6l12 12M18 6L6 18"/>'), mais: I('<path d="M12 5v14M5 12h14"/>'), baixo: I('<path d="M6 9l6 6 6-6"/>'),
  lupa: I('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
};
const iniciais = (nome, email) => (nome ? nome.split(/\s+/).slice(0, 2).map((p) => p[0]).join('') : (email || '?')[0]).toUpperCase();

function pessoaHtml(email, usuarios) {
  if (!email) return '<span class="cf-vazio">Ninguém escolhido. Os pedidos param nesta fase.</span>';
  const u = usuarios.find((x) => norm(x.email) === email);
  const tag = !u ? '<span class="cf-tag ruim">Fora dos usuários</span>' : !u.full_name ? '<span class="cf-tag atencao">Convite pendente</span>' : '';
  return `<span class="cf-pessoa"><span class="cf-av">${escapeHtml(iniciais(u?.full_name, email))}</span><span><b>${escapeHtml(u?.full_name || email)}</b>${tag}${u?.full_name ? `<small>${escapeHtml(email)}</small>` : ''}</span></span>`;
}

function seletorHtml(f, email, { usuarios, aberto, busca }) {
  const on = aberto === f;
  const menu = on ? `<div class="cf-menu" role="dialog" aria-label="Escolher aprovador">
      <label class="proj-busca">${ICONE.lupa}<input type="search" id="cfBuscaPessoa" name="busca-pessoa" value="${escapeHtml(busca)}" placeholder="Buscar por nome ou e-mail" aria-label="Buscar pessoa" autocomplete="off" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other"></label>
      ${pessoasPara(usuarios, busca).map((u) => `<button type="button" class="cf-opcao${norm(u.email) === email ? ' atual' : ''}" data-action="config-escolher" data-fase="${f}" data-email="${escapeHtml(norm(u.email))}">${pessoaHtml(norm(u.email), usuarios)}</button>`).join('') || '<p class="cf-menu-vazio">Ninguém com esse nome ou e-mail em Usuários.</p>'}
      ${email ? `<button type="button" class="cf-limpar" data-action="config-escolher" data-fase="${f}" data-email="">Deixar a fase sem aprovador</button>` : ''}
    </div>` : '';
  return `<div class="cf-sel-wrap"><button type="button" class="cf-sel" data-action="config-aprovador" data-fase="${f}" aria-expanded="${on}" aria-haspopup="true">${pessoaHtml(email, usuarios)}${ICONE.baixo}</button>${menu}</div>`;
}

export function reguaHtml(tipo, verde, amarelo) {
  const custo = tipo === 'custo';
  const v = String(verde), a = String(amarelo);
  const faixas = custo ? [`até ${v}%`, `de ${v}% a ${a}%`, `acima de ${a}%`] : [`até ${v} pontos`, `de ${v} a ${a} pontos`, `mais de ${a} pontos`];
  const largura = (x) => Math.max(1, lerNumero(x) || 0);
  const pesos = [largura(v), Math.max(1, largura(a) - largura(v)), Math.max(4, largura(a) * 0.6)];
  return `<div class="cf-regua" aria-hidden="true">${['verde', 'amarelo', 'vermelho'].map((c, i) => `<span class="${c}" style="flex:${pesos[i]}">${faixas[i]}</span>`).join('')}</div>`;
}

function limitesHtml(l) {
  const campo = (chave, rotulo, sufixo) => `<label class="cf-num"><span>${rotulo}</span><span class="rk-din"><input type="text" inputmode="decimal" data-limite="${chave}" value="${escapeHtml(l[chave])}"><span>${sufixo}</span></span></label>`;
  const bloco = (titulo, tipo, sufixo) => `<section class="cf-farol"><h4>${titulo}</h4>
    <div class="cf-nums">${campo(`verde${tipo}`, 'Verde até', sufixo)}${campo(`amarelo${tipo}`, 'Amarelo até', sufixo)}</div>
    ${reguaHtml(tipo.toLowerCase(), l[`verde${tipo}`], l[`amarelo${tipo}`])}</section>`;
  return `<div class="cf-farois">${bloco('Farol de custo', 'Custo', '%')}${bloco('Farol de prazo', 'Prazo', 'pontos')}</div>`;
}

export function configuracaoHtml({ rascunho, usuarios = [], aberto = null, busca = '', alterado = false, novaEmpresa = '' } = {}) {
  const secao = (icone, titulo, corpo) => `<section class="panel cf-sec"><h3 class="cf-sec-t"><span class="cf-ico">${icone}</span>${titulo}</h3>${corpo}</section>`;
  const empresas = `<div class="cf-chips">${rascunho.empresas.map((e) => `<span class="cf-chip">${escapeHtml(e)}<button type="button" data-action="config-tirar-empresa" data-empresa="${escapeHtml(e)}" aria-label="Tirar ${escapeHtml(e)}">${ICONE.x}</button></span>`).join('')}
    <span class="cf-add"><input type="text" id="cfNovaEmpresa" value="${escapeHtml(novaEmpresa)}" placeholder="Nova empresa" aria-label="Nova empresa"><button type="button" class="btn btn-secondary btn-sm" data-action="config-add-empresa">${ICONE.mais}Adicionar</button></span></div>`;
  const aprov = `<ol class="cf-aprov">${FASES.map(([f, nome]) => `<li><span class="cf-fase">Fase ${f}</span><b class="cf-fase-n">${nome}</b>${seletorHtml(f, rascunho.aprovadores[f], { usuarios, aberto, busca })}</li>`).join('')}</ol>`;
  return `<div class="cf-pag">
    <div class="cf-cab"><h1 class="view-title">Configuração</h1></div>
    ${secao(ICONE.predio, 'Empresas', empresas)}
    ${secao(ICONE.pessoa, 'Aprovação do aumento de custo', aprov)}
    ${secao(ICONE.farol, 'Limites do farol', limitesHtml(rascunho.limites))}
    <div class="cf-rodape"${alterado ? '' : ' hidden'}><span>Há alterações não salvas.</span>
      <button type="button" class="btn btn-secondary" data-action="config-descartar">Descartar</button>
      <button type="button" class="btn btn-primary" data-action="salvar-config">Salvar alterações</button></div>
  </div>`;
}
