// Aba Aumento de custo da tela do projeto: regras do fluxo de cinco fases (quem decide, decisões,
// envio e histórico por rodada), o TAP com os aumentos aprovados, as pendências de quem aprova e a
// tela (lista ao lado do pedido). Sem depender da tela nem da API, para poder ser testada sozinha
// (projeto-aumento.test.js). A API confere as mesmas regras em server/src/permissoes.js.
import { escapeHtml } from './projetos-lista.js';
import { lerReais, reais } from './projeto-custos.js';

export const FASES = {
  1: { nome: 'Solicitação', papel: 'solicitante' },
  2: { nome: 'Ciência do PMO', papel: 'PMO', email: 'emailPMO' },
  3: { nome: 'Gerência da área', papel: 'gerência da área', email: 'email_gerencia' },
  4: { nome: 'Diretoria da área', papel: 'diretoria da área', email: 'email_diretoria' },
  5: { nome: 'Diretor geral', papel: 'diretor geral', email: 'email_diretor_geral' },
};
const DEVOLVER = { acao: 'Devolveu para ajuste', botao: 'Devolver para ajuste', status: 'Devolvida para ajuste', proxima: 1 };
const REPROVAR = { acao: 'Reprovou', botao: 'Reprovar', status: 'Reprovada', proxima: null };
// As mesmas de DECISOES em server/src/permissoes.js.
export const DECISOES = {
  2: [{ acao: 'Ciente', botao: 'Ciente, enviar à gerência', status: 'Aguardando Gerência', proxima: 3 }, DEVOLVER],
  3: [{ acao: 'Aprovou', botao: 'Aprovar e enviar à diretoria', status: 'Aguardando Diretoria', proxima: 4 }, DEVOLVER, REPROVAR],
  4: [{ acao: 'Aprovou', botao: 'Aprovar e enviar ao diretor geral', status: 'Aguardando Diretor Geral', proxima: 5 }, DEVOLVER, REPROVAR],
  5: [{ acao: 'Aprovou', botao: 'Aprovar o aumento', status: 'Aprovada', proxima: null }, DEVOLVER, REPROVAR],
};
const SITUACAO = {
  Rascunho: ['Rascunho', ''], 'Aguardando PMO': ['Aguardando PMO', 'andamento'], 'Aguardando Gerência': ['Aguardando gerência', 'andamento'],
  'Aguardando Diretoria': ['Aguardando diretoria', 'andamento'], 'Aguardando Diretor Geral': ['Aguardando diretor geral', 'andamento'],
  'Devolvida para ajuste': ['Devolvido para ajuste', 'atencao'], Aprovada: ['Aprovado', 'ok'], Reprovada: ['Reprovado', 'ruim'],
};
// Decisões gravadas antes do histórico, nos campos de cada fase.
const ACAO_ANTIGA = { Ciente: 'Ciente', Aprovar: 'Aprovou', Reprovar: 'Reprovou', 'Devolver para ajuste': 'Devolveu para ajuste' };
const SIM_NAO = ['Sim', 'Não'];
const NATUREZA = ['Mão de obra externa (terceirizada)', 'Somente material', 'Ambos'];
const TOTALIDADE = ['Contempla integralmente', 'Há risco de custo adicional futuro'];
const RISCO_FUTURO = 'Há risco de custo adicional futuro';

const norm = (e) => String(e || '').toLowerCase().trim();
const encerrado = (p) => p.status === 'Aprovada' || p.status === 'Reprovada';
const numero = (p) => `#${String(p.numero || 0).padStart(3, '0')}`;
const dataBR = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
// Data do evento: ISO nos novos, texto pt-BR nos antigos.
function quando(data) {
  const d = /^\d{4}-\d{2}-\d{2}T/.test(data || '') ? new Date(data) : null;
  if (!d || Number.isNaN(d.getTime())) return data || '';
  return `${dataBR(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// ---------- histórico
// Pedidos criados antes do histórico guardam as decisões nos campos de cada fase (faseN_*). Um pedido
// novo começa o histórico com o envio; um antigo que recebeu decisão nova mostra as antigas antes.
export function historicoDe(p) {
  const novos = Array.isArray(p.historico) ? p.historico : [];
  if (novos[0]?.acao === 'Enviou o pedido') return novos;
  return [...historicoAntigo(p), ...novos];
}
function historicoAntigo(p) {
  if (p.status === 'Rascunho' && !p.fase2_por) return [];
  const eventos = [{ rodada: 1, fase: 1, acao: 'Enviou o pedido', por: p.solicitante || '', data: p.data_solicitacao || '', comentario: '' }];
  for (let f = 2; f <= 5; f += 1) {
    if (p[`fase${f}_por`]) {
      eventos.push({ rodada: 1, fase: f, acao: ACAO_ANTIGA[p[`fase${f}_acao`]] || p[`fase${f}_acao`] || '', por: p[`fase${f}_por`], data: p[`fase${f}_data`] || '', comentario: p[`fase${f}_comentario`] || '' });
    }
  }
  return eventos;
}
export const rodadaAtual = (p) => Math.max(1, ...(p.historico || []).map((e) => Number(e.rodada) || 1));

// ---------- quem age
export const quemDecide = (fase, config = {}) => norm(config[FASES[fase]?.email]);
export function podeDecidir(p, user, config) {
  if (!p || !user || encerrado(p) || p.fase_atual < 2) return false;
  const email = quemDecide(p.fase_atual, config);
  return Boolean(email) && email === norm(user.email);
}
export function podeEditar(p, user) {
  if (!p) return true;
  return p.fase_atual === 1 && ['Rascunho', 'Devolvida para ajuste'].includes(p.status) && norm(p.solicitante_email) === norm(user?.email);
}

const novoEvento = (p, { fase, acao, user, agora, comentario = '', rodada }) => [
  ...(p?.historico || []),
  { rodada: rodada ?? (p ? rodadaAtual(p) : 1), fase, acao, por: user?.name || '', por_email: norm(user?.email), data: agora.toISOString(), comentario },
];

export function decisao(p, { acao, comentario, user, agora = new Date() }) {
  const fase = p.fase_atual;
  const regra = (DECISOES[fase] || []).find((d) => d.acao === acao);
  if (!regra) return { erro: 'Essa decisão não existe nesta fase.' };
  const texto = String(comentario || '').trim();
  if (!texto) return { erro: 'Escreva um comentário: ele fica no histórico do pedido.' };
  const dados = { status: regra.status, historico: novoEvento(p, { fase, acao, user, agora, comentario: texto }) };
  if (regra.proxima !== null) dados.fase_atual = regra.proxima;
  return { dados };
}

// Campos do formulário, limpando o que não se aplica às respostas dadas.
function camposDoForm(f) {
  const t = (v) => String(v ?? '').trim();
  const noTap = f.contemplado_no_tap === 'Sim';
  const original = lerReais(f.valor_original), adicional = lerReais(f.valor_adicional);
  return {
    area_solicitante: t(f.area_solicitante), contemplado_no_tap: t(f.contemplado_no_tap),
    item_ja_comprado: noTap ? t(f.item_ja_comprado) : '',
    onde_previsto_custo_original: noTap && f.item_ja_comprado === 'Não' ? t(f.onde_previsto_custo_original) : '',
    houve_mudanca_escopo: t(f.houve_mudanca_escopo), descricao_mudanca: f.houve_mudanca_escopo === 'Sim' ? t(f.descricao_mudanca) : '',
    natureza_recurso: t(f.natureza_recurso), contempla_totalidade: t(f.contempla_totalidade),
    estimativa_adicional: f.contempla_totalidade === RISCO_FUTURO ? t(f.estimativa_adicional) : '',
    justificativa: t(f.justificativa),
    valor_original_aprovado: original, valor_adicional_solicitado: adicional, novo_valor_total: original + adicional,
  };
}

export function envio(p, form, { modo, user, projetoId, numero: num, agora = new Date() }) {
  const dados = camposDoForm(form);
  if (modo === 'enviar') {
    if (!dados.area_solicitante) return { erro: 'Informe a área solicitante.' };
    if (!dados.justificativa) return { erro: 'Escreva a justificativa do aumento.' };
    if (!(dados.valor_adicional_solicitado > 0)) return { erro: 'Informe o valor a mais pedido.' };
  }
  if (!p) Object.assign(dados, { projeto_id: projetoId, numero: num, solicitante: user?.name || '', solicitante_email: norm(user?.email), data_solicitacao: dataBR(agora) });
  if (modo === 'enviar') {
    const devolvido = p?.status === 'Devolvida para ajuste';
    Object.assign(dados, {
      status: 'Aguardando PMO', fase_atual: 2,
      historico: novoEvento(p, { fase: 1, acao: devolvido ? 'Reenviou o pedido' : 'Enviou o pedido', user, agora, rodada: devolvido ? rodadaAtual(p) + 1 : undefined }),
    });
  } else Object.assign(dados, { status: 'Rascunho', fase_atual: 1 });
  return { dados };
}

// ---------- TAP e pendências
export function tapDoProjeto(tapCustos, pedidos) {
  const aumentos = pedidos.filter((p) => p.status === 'Aprovada').reduce((s, p) => s + (Number(p.valor_adicional_solicitado) || 0), 0);
  return { custos: tapCustos, aumentos, total: tapCustos + aumentos };
}

const desde = (p) => historicoDe(p).at(-1)?.data || '';
// projetos: quando vem, deixa de fora os pedidos de projetos que não existem mais.
export function pendentesDe(user, config, pedidos, { projetos = null } = {}) {
  const existe = (p) => !projetos || projetos.some((x) => x.id === p.projeto_id);
  return pedidos.filter((p) => existe(p) && podeDecidir(p, user, config)).sort((a, b) => String(desde(a)).localeCompare(String(desde(b))));
}

// ---------- tela
const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const MAIS = I('<path d="M12 5v14M5 12h14"/>');
export const etiquetaSituacao = (st) => { const [rot, cls] = SITUACAO[st] || [st || 'Sem situação', '']; return `<span class="ac-st ${cls}">${escapeHtml(rot)}</span>`; };

function linhaDasFases(p) {
  return `<ol class="ac-linha" aria-label="Fases do pedido">${[1, 2, 3, 4, 5].map((f) => {
    const cls = encerrado(p) ? (f <= p.fase_atual ? 'feita' : '') : f < p.fase_atual ? 'feita' : f === p.fase_atual ? 'atual' : '';
    return `<li class="${cls}"${cls === 'atual' ? ' aria-current="step"' : ''}><span></span>${FASES[f].nome}</li>`;
  }).join('')}</ol>`;
}

function valoresHtml(p) {
  return `<div class="ac-valores"><div><small>Valor original</small><b>${reais(p.valor_original_aprovado)}</b></div>
    <div><small>Valor a mais</small><b class="destaque">${reais(p.valor_adicional_solicitado)}</b></div>
    <div><small>Novo total</small><b>${reais(p.novo_valor_total ?? (p.valor_original_aprovado || 0) + (p.valor_adicional_solicitado || 0))}</b></div></div>`;
}

function detalhesHtml(p) {
  const item = (rot, v, larga = false) => `<div${larga ? ' class="larga"' : ''}><dt>${rot}</dt><dd>${escapeHtml(v || 'Não informado')}</dd></div>`;
  const noTap = p.contemplado_no_tap === 'Sim' ? `Sim${p.item_ja_comprado ? `; item já comprado: ${p.item_ja_comprado.toLowerCase()}` : ''}${p.onde_previsto_custo_original ? `; previsto em ${p.onde_previsto_custo_original}` : ''}` : p.contemplado_no_tap;
  const escopo = p.houve_mudanca_escopo === 'Sim' && p.descricao_mudanca ? `Sim: ${p.descricao_mudanca}` : p.houve_mudanca_escopo;
  const total = p.contempla_totalidade === RISCO_FUTURO && p.estimativa_adicional ? `${p.contempla_totalidade}, estimado em ${p.estimativa_adicional}` : p.contempla_totalidade;
  return `<dl class="ac-dl">${item('Área solicitante', p.area_solicitante)}${item('Contemplado no TAP', noTap)}${item('Mudança de escopo', escopo)}
    ${item('Natureza do recurso', p.natureza_recurso)}${item('Cobre o custo todo', total, true)}${item('Justificativa', p.justificativa, true)}</dl>`;
}

function historicoHtml(p) {
  const eventos = historicoDe(p);
  if (!eventos.length) return '<p class="rk-nota">Ainda não enviado.</p>';
  const rodadas = [...new Set(eventos.map((e) => Number(e.rodada) || 1))].sort((a, b) => b - a);
  const cor = (a) => (a === 'Aprovou' || a === 'Ciente' ? 'ok' : a === 'Reprovou' ? 'ruim' : a === 'Devolveu para ajuste' ? 'atencao' : '');
  return rodadas.map((r) => `<section class="ac-rodada"><h5>Rodada ${r}${r === rodadas[0] && rodadas.length > 1 ? ' (atual)' : ''}</h5><ul class="ac-hist">
    ${eventos.filter((e) => (Number(e.rodada) || 1) === r).reverse().map((e) => `<li><span class="ac-ev ${cor(e.acao)}"></span><div><b>${escapeHtml(e.acao)}</b>
      <span class="ac-quem">${escapeHtml(e.por || 'Sem nome')}, ${FASES[e.fase]?.papel || ''}, em ${escapeHtml(quando(e.data))}</span>${e.comentario ? `<p>${escapeHtml(e.comentario)}</p>` : ''}</div></li>`).join('')}
  </ul></section>`).join('');
}

function decisaoHtml(p, user, config) {
  if (encerrado(p) || p.fase_atual < 2) return '';
  const fase = FASES[p.fase_atual];
  if (!podeDecidir(p, user, config)) {
    const email = quemDecide(p.fase_atual, config);
    return `<p class="ac-espera">Aguardando a decisão da ${fase.papel}${email ? ` (${escapeHtml(email)})` : ''}.${email ? '' : ' Nenhum e-mail foi configurado para essa fase em Configuração.'}</p>`;
  }
  const botoes = DECISOES[p.fase_atual].map((d) => `<button type="button" class="${d.acao === 'Reprovou' ? 'rk-link perigo' : d.acao === 'Devolveu para ajuste' ? 'btn btn-secondary' : 'btn btn-primary'}" data-action="aumento-decidir" data-sid="${escapeHtml(p.id)}" data-acao="${d.acao}">${d.botao}</button>`).join('');
  return `<section class="ac-acao"><h4>Sua decisão como ${fase.papel}</h4>
    <label class="ac-campo"><span>Comentário</span><textarea rows="2" id="acComentario" placeholder="Obrigatório. Fica no histórico do pedido."></textarea></label>
    <div class="ac-botoes">${botoes}</div></section>`;
}

function formHtml(p, { tapAtual }) {
  const v = p || {};
  const sel = (campo, opcoes, atual) => `<select data-ac="${campo}"><option value="">Escolha</option>${opcoes.map((o) => `<option${o === atual ? ' selected' : ''}>${escapeHtml(o)}</option>`).join('')}</select>`;
  const txt = (campo, atual) => `<input type="text" data-ac="${campo}" value="${escapeHtml(atual || '')}">`;
  const campo = (rot, html, { grupo = '', mostrar = true } = {}) => `<label class="ac-campo"${grupo ? ` data-ac-grupo="${grupo}"` : ''}${mostrar ? '' : ' hidden'}><span>${rot}</span>${html}</label>`;
  const original = p ? v.valor_original_aprovado : tapAtual;
  return `<div class="ac-form" data-ac-form>
    <h4>Diagnóstico</h4>
    <div class="ac-form-grade">
      ${campo('Área solicitante', txt('area_solicitante', v.area_solicitante))}
      ${campo('Contemplado no TAP?', sel('contemplado_no_tap', SIM_NAO, v.contemplado_no_tap))}
      ${campo('O item já foi comprado?', sel('item_ja_comprado', SIM_NAO, v.item_ja_comprado), { grupo: 'comprado', mostrar: v.contemplado_no_tap === 'Sim' })}
      ${campo('Onde estava previsto no custo original?', txt('onde_previsto_custo_original', v.onde_previsto_custo_original), { grupo: 'onde', mostrar: v.contemplado_no_tap === 'Sim' && v.item_ja_comprado === 'Não' })}
      ${campo('Houve mudança de escopo?', sel('houve_mudanca_escopo', SIM_NAO, v.houve_mudanca_escopo))}
      ${campo('Qual mudança?', txt('descricao_mudanca', v.descricao_mudanca), { grupo: 'mudanca', mostrar: v.houve_mudanca_escopo === 'Sim' })}
      ${campo('Natureza do recurso', sel('natureza_recurso', NATUREZA, v.natureza_recurso))}
      ${campo('O valor cobre o custo todo?', sel('contempla_totalidade', TOTALIDADE, v.contempla_totalidade))}
      ${campo('Estimativa do custo futuro', txt('estimativa_adicional', v.estimativa_adicional), { grupo: 'estimativa', mostrar: v.contempla_totalidade === RISCO_FUTURO })}
    </div>
    <h4>Valores</h4>
    <div class="ac-form-grade tres">
      <label class="ac-campo"><span>Valor original aprovado</span><span class="rk-din"><span>R$</span><input type="text" inputmode="decimal" data-ac="valor_original" value="${reais(original, { simbolo: false })}"></span></label>
      <label class="ac-campo"><span>Valor a mais</span><span class="rk-din"><span>R$</span><input type="text" inputmode="decimal" data-ac="valor_adicional" value="${v.valor_adicional_solicitado ? reais(v.valor_adicional_solicitado, { simbolo: false }) : ''}"></span></label>
      <div class="ac-campo"><span>Novo total</span><b id="acNovoTotal">${reais((original || 0) + (v.valor_adicional_solicitado || 0))}</b></div>
    </div>
    <label class="ac-campo"><span>Justificativa</span><textarea rows="4" data-ac="justificativa">${escapeHtml(v.justificativa || '')}</textarea></label>
    <div class="ac-botoes">
      <button type="button" class="btn btn-primary" data-action="aumento-enviar" data-sid="${escapeHtml(p?.id || '')}">Enviar</button>
      <button type="button" class="btn btn-secondary" data-action="aumento-salvar-rascunho" data-sid="${escapeHtml(p?.id || '')}">Salvar rascunho</button>
      ${p ? '' : '<button type="button" class="rk-link" data-action="aumento-cancelar">Cancelar</button>'}
    </div></div>`;
}

function detalheHtml(p, { user, config, tapAtual }) {
  if (!p) {
    return `<div class="ac-det-cab"><h3>Novo pedido</h3><p class="rk-nota">O pedido vai ao PMO e depois à gerência, à diretoria e ao diretor geral. Quando o diretor geral aprova, o valor a mais entra no TAP do projeto.</p></div>${formHtml(null, { tapAtual })}`;
  }
  const ultimo = historicoDe(p).filter((e) => e.fase === 1).at(-1);
  const sub = `Pedido por ${escapeHtml(p.solicitante || 'Sem nome')}${ultimo ? `, ${ultimo.acao === 'Reenviou o pedido' ? 'reenviado' : 'enviado'} em ${escapeHtml(quando(ultimo.data))}` : ', ainda não enviado'}.`;
  const cab = `<div class="ac-det-cab"><h3>Pedido ${numero(p)} ${etiquetaSituacao(p.status)}</h3><p class="rk-nota">${sub}</p></div>`;
  if (podeEditar(p, user)) {
    const aviso = p.status === 'Devolvida para ajuste' ? '<p class="ac-espera atencao">Devolvido para ajuste. Veja o comentário no histórico, corrija e reenvie.</p>' : '';
    return `${cab}${aviso}${formHtml(p, { tapAtual })}<details open class="ac-bloco"><summary>Histórico</summary>${historicoHtml(p)}</details>`;
  }
  return `${cab}${linhaDasFases(p)}${valoresHtml(p)}${decisaoHtml(p, user, config)}
    <details open class="ac-bloco"><summary>Detalhes do pedido</summary>${detalhesHtml(p)}</details>
    <details open class="ac-bloco"><summary>Histórico${new Set(historicoDe(p).map((e) => e.rodada || 1)).size > 1 ? `, em ${new Set(historicoDe(p).map((e) => e.rodada || 1)).size} rodadas` : ''}</summary>${historicoHtml(p)}</details>`;
}

// Abre no pedido escolhido; sem escolha, no primeiro em andamento (ou no mais recente).
const ordenados = (pedidos) => pedidos.slice().sort((a, b) => Number(encerrado(a)) - Number(encerrado(b)) || (b.numero || 0) - (a.numero || 0));

export function aumentoHtml(p, { pedidos = [], selecionadoId = null, novo = false, user = null, config = {}, tapCustos = 0, previsto = 0 } = {}) {
  const tap = tapDoProjeto(tapCustos, pedidos);
  const lista = ordenados(pedidos);
  const aberto = novo ? null : lista.find((x) => x.id === selecionadoId) || lista[0] || null;
  const acima = previsto - tap.total;
  const tapBloco = `<div class="ac-tap"><small>TAP do projeto</small><b>${reais(tap.total)}</b>
    ${tap.aumentos ? `<span>${reais(tap.custos)} dos custos e ${reais(tap.aumentos)} em aumentos aprovados</span>` : ''}
    ${acima > 0 ? `<span class="ruim">Previsto ${reais(acima)} acima</span>` : ''}</div>`;
  const itens = lista.map((x) => `<button type="button" class="ac-item${aberto && x.id === aberto.id ? ' ativo' : ''}" data-action="aumento-ver" data-sid="${escapeHtml(x.id)}"${aberto && x.id === aberto.id ? ' aria-current="true"' : ''}>
    <span class="rk-id">${numero(x)}</span><b>${reais(x.valor_adicional_solicitado)}</b><small>${encerrado(x) ? 'Encerrado' : FASES[x.fase_atual]?.nome || ''}</small>${etiquetaSituacao(x.status)}</button>`).join('');
  const cab = `<div class="rk-cab ac-cab"><h3>Aumento de custo</h3><button type="button" class="btn btn-primary" data-action="aumento-novo" data-id="${escapeHtml(p.id)}">${MAIS}Novo pedido</button></div>`;
  const direita = novo || aberto
    ? detalheHtml(aberto, { user, config, tapAtual: tap.total })
    : '<p class="rk-vazio">Nenhum pedido de aumento de custo neste projeto. Use "Novo pedido" quando o previsto passar o TAP.</p>';
  return `${cab}<div class="ac-b"><aside class="ac-b-lista" aria-label="Pedidos">${tapBloco}${itens}</aside><article class="ac-b-det">${direita}</article></div>`;
}

// Quadro do Dashboard para quem aprova: pedidos esperando a decisão dessa pessoa.
export function pendenciasHtml(pendentes, projetos) {
  if (!pendentes.length) return '';
  const nome = (pid) => projetos.find((x) => x.id === pid)?.nome || 'Projeto';
  return `<section class="panel ac-painel"><h3>Aguardando sua aprovação <span>${pendentes.length}</span></h3><ul>
    ${pendentes.map((x) => `<li><b>${reais(x.valor_adicional_solicitado)}</b><span>${escapeHtml(nome(x.projeto_id))}, pedido ${numero(x)}, aguardando ${FASES[x.fase_atual].papel}${desde(x) ? `, desde ${escapeHtml(quando(desde(x)).slice(0, 10))}` : ''}</span>
      <button type="button" class="rk-link" data-action="abrir-aumento" data-id="${escapeHtml(x.projeto_id)}" data-sid="${escapeHtml(x.id)}">Abrir</button></li>`).join('')}
  </ul></section>`;
}
