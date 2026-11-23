// Aba Informação da tela do projeto: o que o projeto é (TAP), dados curtos, origem e, para o admin,
// quem acessa. Sem depender da tela nem da API, para poder ser testada sozinha (projeto-informacao.test.js).
// As ações (data-action) são tratadas em pmo-app.js.
import { escapeHtml, STATUS } from './projetos-lista.js';

const COR_CRITICIDADE = { Alta: 'vermelho', 'Média': 'amarelo', Baixa: 'verde' };
const FECHAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

export function criticidade(p) {
  if (typeof p.criticidade !== 'number') return null;
  return {
    rotulo: p.criticidadeLabel || 'A definir',
    nota: `${p.criticidade.toFixed(2).replace('.', ',')} de 3`,
    cor: COR_CRITICIDADE[p.criticidadeLabel] || 'cinza',
  };
}

// Passos de como o projeto começou; ficam de fora os que não têm registro.
export function origemProjeto(p) {
  const passos = [];
  if (p.solicitanteNome) {
    passos.push({
      texto: `Pedido por ${p.solicitanteNome}${p.areaSolicitante ? `, da área de ${p.areaSolicitante}` : ''}`,
      destaque: p.solicitanteNome, detalhe: p.solicitanteEmail || '',
    });
  }
  if (p.aprovadorSolicitacao) {
    passos.push({ texto: `Aprovado por ${p.aprovadorSolicitacao}${p.dataAprovacaoSolicitacao ? ` em ${p.dataAprovacaoSolicitacao}` : ''}`, destaque: p.aprovadorSolicitacao });
  }
  if (p.pmoAprovador) {
    const c = criticidade(p);
    passos.push({
      texto: `Aberto pelo PMO por ${p.pmoAprovador}${p.dataAberturaPMO ? ` em ${p.dataAberturaPMO}` : ''}${c ? `, com criticidade ${c.rotulo.toLowerCase()}` : ''}`,
      destaque: p.pmoAprovador,
    });
  }
  return passos;
}

// Texto do passo com o nome em negrito, escapando tudo o que vem do cadastro.
function passoHtml({ texto, destaque, detalhe }) {
  const i = texto.indexOf(destaque);
  const corpo = escapeHtml(texto.slice(0, i)) + `<b>${escapeHtml(destaque)}</b>` + escapeHtml(texto.slice(i + destaque.length));
  return `<li>${corpo}${detalhe ? `<small>${escapeHtml(detalhe)}</small>` : ''}</li>`;
}

const campo = (rotulo, valor) => (valor ? `<div class="inf-campo"><div class="lbl">${rotulo}</div><p>${escapeHtml(valor)}</p></div>` : '');

function sobreHtml(p) {
  const areas = (p.areasImpactadas || []).filter(Boolean);
  const escopo = campo('Escopo', p.escopo) + campo('Fora do escopo', p.foraEscopo);
  const corpo = (p.objetivo ? `<p class="inf-objetivo">${escapeHtml(p.objetivo)}</p>` : '')
    + campo('Por que o projeto existe', p.justificativa)
    + (escopo ? `<div class="inf-2">${escopo}</div>` : '')
    + campo('Critérios de aceitação', p.criterios)
    + (areas.length ? `<div class="inf-campo"><div class="lbl">Áreas impactadas</div><div class="inf-areas">${areas.map((a) => `<span class="inf-area">${escapeHtml(a)}</span>`).join('')}</div></div>` : '');
  return `<section class="inf-sec inf-sobre"><h3>Sobre o projeto</h3>${corpo || '<p class="inf-vazio">O TAP deste projeto ainda não foi preenchido.</p>'}</section>`;
}

function origemHtml(p) {
  const passos = origemProjeto(p);
  const exportar = criticidade(p) ? `<button type="button" class="btn btn-ghost btn-sm" data-action="exportar-tap" data-id="${escapeHtml(p.id)}">Exportar TAP (PDF)</button>` : '';
  if (!passos.length && !exportar) return '';
  return `<section class="inf-sec"><h3>Como o projeto começou</h3>${passos.length ? `<ol class="inf-linha">${passos.map(passoHtml).join('')}</ol>` : ''}${exportar}</section>`;
}

function dadosHtml(p, { admin, editandoCodigo }) {
  const id = escapeHtml(p.id);
  const status = p.status || 'Backlog';
  const statusVal = admin
    ? `<select data-action="alterar-status" aria-label="Status do projeto" data-id="${id}">${STATUS.map((s) => `<option value="${s}" ${s === status ? 'selected' : ''}>${s}</option>`).join('')}</select>`
    : escapeHtml(status);
  let codigo = `<span>${escapeHtml(p.codigo || 'Sem código')}</span>`;
  if (admin && editandoCodigo) {
    codigo = `<input type="text" id="editCodigo-${id}" value="${escapeHtml(p.codigo || '')}" aria-label="Código do projeto"><button type="button" class="inf-link" data-action="salvar-dados-projeto" data-id="${id}">Salvar</button>`;
  } else if (admin) {
    codigo += `<button type="button" class="inf-link" data-action="editar-codigo" aria-label="Editar o código do projeto">Editar</button>`;
  }
  const periodo = p.dataInicio || p.dataFim ? `${escapeHtml(p.dataInicio || 'a definir')} a ${escapeHtml(p.dataFim || 'a definir')}` : 'A definir';
  const c = criticidade(p);
  const linhas = [
    ['Status', statusVal],
    ['Responsável', escapeHtml(p.responsavel || 'A definir')],
    ['Empresa', escapeHtml(p.empresa || p.emp || 'A definir')],
    ['Código', codigo],
    ['Período', periodo],
    ['Kickoff', escapeHtml(p.kickoff || 'A definir')],
    ['Go-live', escapeHtml(p.golive || 'A definir')],
    ['Criticidade', c ? `<span class="farol-pill ${c.cor}"><span class="dot ${c.cor}"></span>${escapeHtml(c.rotulo)}</span><span class="inf-nota">${c.nota}</span>` : 'A definir'],
  ];
  return `<div class="dash-bloco"><h3 class="dash-bloco-t">Dados do projeto</h3>
    <dl class="inf-dados">${linhas.map(([rotulo, valor]) => `<dt>${rotulo}</dt><dd>${valor}</dd>`).join('')}</dl></div>`;
}

function custosHtml(ois, { admin }) {
  const tags = ois.map((o) => `<span class="inf-tag">${escapeHtml(o.numero || `${o.tipoCusto === 'PC' ? 'PC' : 'OI'} sem número`)}</span>`).join('');
  return `<div class="dash-bloco"><h3 class="dash-bloco-t">OI e pedidos de compra</h3>
    ${tags ? `<div class="inf-tags">${tags}</div>` : '<p class="inf-vazio">Nenhuma OI cadastrada.</p>'}
    ${admin ? '<button type="button" class="inf-link" data-action="switch-tab" data-tab="custos">Ver custos</button>' : ''}</div>`;
}

function listaEmails(p, emails, { acaoRemover, vazio, rotuloRemover }) {
  if (!emails.length) return `<p class="inf-vazio">${vazio}</p>`;
  return emails.map((email) => `<div class="inf-pessoa"><span>${escapeHtml(email)}</span><button type="button" data-action="${acaoRemover}" data-id="${escapeHtml(p.id)}" data-email="${escapeHtml(email)}" aria-label="${rotuloRemover} ${escapeHtml(email)}">${FECHAR}</button></div>`).join('');
}

function acessoHtml(p, equipes) {
  const id = escapeHtml(p.id);
  const adicionar = (campoId, acao, rotulo) => `<div class="inf-add"><input type="email" id="${campoId}-${id}" placeholder="usuario@empresa.com" aria-label="${rotulo}"><button type="button" class="btn btn-ghost btn-sm" data-action="${acao}" data-id="${id}">Adicionar</button></div>`;
  return `<div class="dash-bloco inf-acesso"><h3 class="dash-bloco-t">Quem acessa</h3>
    <p class="inf-sub">Só a administração vê e muda este bloco.</p>
    <h4><label for="equipeVinculada-${id}">Equipe vinculada</label></h4>
    <p class="inf-sub">Quem é da equipe vê o projeto.</p>
    <select id="equipeVinculada-${id}" data-equipe-projeto="${id}"><option value="">Nenhuma</option>${equipes.map((e) => `<option value="${escapeHtml(e.id)}" ${e.id === p.equipe_id ? 'selected' : ''}>${escapeHtml(e.nome)}</option>`).join('')}</select>
    <h4>Participantes</h4>
    <p class="inf-sub">Pessoas de fora da equipe que também veem o projeto.</p>
    ${listaEmails(p, p.equipe || [], { acaoRemover: 'del-equipe', vazio: 'Nenhum participante.', rotuloRemover: 'Remover' })}
    ${adicionar('novaEquipe', 'add-equipe', 'E-mail do participante')}
    <h4>Acesso a documentos</h4>
    <p class="inf-sub">Além da administração, quem vê a aba Documentos.</p>
    ${listaEmails(p, p.docAcessos || [], { acaoRemover: 'del-doc-acesso', vazio: 'Só a administração.', rotuloRemover: 'Tirar o acesso de' })}
    ${adicionar('novaDocAcesso', 'add-doc-acesso', 'E-mail com acesso a documentos')}
  </div>`;
}

export function informacaoHtml(p, { admin = false, equipes = [], ois = [], editandoCodigo = false } = {}) {
  return `<div class="inf">
    <div>${sobreHtml(p)}${origemHtml(p)}</div>
    <aside class="inf-lado">${dadosHtml(p, { admin, editandoCodigo })}${custosHtml(ois, { admin })}${admin ? acessoHtml(p, equipes) : ''}</aside>
  </div>`;
}
