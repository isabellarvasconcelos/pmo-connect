import mongoose from 'mongoose';
import { HttpError } from './http.js';
import { buscarProjeto, isAdmin, normEmail, veProjeto } from './acesso.js';

// Quem pode gravar pela rota genérica /api/entities. Admin grava tudo. Os demais só gravam
// as entidades e operações abaixo, do jeito que as telas usam; o resto é só de admin.
// Cada regra recebe { user, antes, dados }: antes é o registro atual (alterar e apagar);
// dados é o que veio da tela (em criar, já com os valores padrão do esquema).

const FASE_EMAIL = { 2: 'emailPMO', 3: 'email_gerencia', 4: 'email_diretoria', 5: 'email_diretor_geral' };
// O que quem pede o aumento de custo pode definir: rascunho ou envio ao PMO. Decidir as fases é dos aprovadores.
const STATUS_DO_SOLICITANTE = ['Rascunho', 'Aguardando PMO'];
const FASES_DO_SOLICITANTE = [1, 2];
// Como na tela (pmo-aumento-custo.js): quem pediu só edita enquanto o pedido está com ela, na fase 1.
const STATUS_EDITAVEIS = ['Rascunho', 'Devolvida para ajuste'];

async function noProjetoVisivel(user, projetoId) {
  const projeto = await buscarProjeto(projetoId);
  return Boolean(projeto && (await veProjeto(user, projeto)));
}

// Registro de um projeto que a pessoa vê, sem poder levá-lo para outro que ela não vê.
async function daEquipe({ user, antes, dados }) {
  if (antes && !(await noProjetoVisivel(user, antes.projeto_id))) return false;
  if (dados && 'projeto_id' in dados) return noProjetoVisivel(user, dados.projeto_id);
  return Boolean(antes);
}

// Diário de bordo: a equipe registra no próprio nome; editar e apagar é só de quem registrou.
const registrouNoProprioNome = (user, dados) => !('autor_email' in dados) || normEmail(dados.autor_email) === normEmail(user.email);
const foiQuemRegistrou = (user, antes) => normEmail(antes.created_by) === normEmail(user.email);
const semTrocarAutoria = (dados) => !('autor' in dados) && !('autor_email' in dados);

function soEtapaDoSolicitante(dados) {
  if ('solicitante_email' in dados) return false;
  if ('status' in dados && !STATUS_DO_SOLICITANTE.includes(dados.status)) return false;
  if ('fase_atual' in dados && !FASES_DO_SOLICITANTE.includes(dados.fase_atual)) return false;
  return !Object.keys(dados).some((campo) => /^fase\d+_/.test(campo));
}

const ehSolicitante = (user, pedido) => normEmail(pedido.solicitante_email) === normEmail(user.email);

// Histórico do pedido (como em src/lib/projeto-aumento.js): cada gravação acrescenta um evento, sem mexer nos anteriores.
// Decisões de cada fase: evento registrado, situação e fase seguintes (null = o pedido para ali).
const DECISOES = {
  2: [['Ciente', 'Aguardando Gerência', 3], ['Devolveu para ajuste', 'Devolvida para ajuste', 1]],
  3: [['Aprovou', 'Aguardando Diretoria', 4], ['Reprovou', 'Reprovada', null], ['Devolveu para ajuste', 'Devolvida para ajuste', 1]],
  4: [['Aprovou', 'Aguardando Diretor Geral', 5], ['Reprovou', 'Reprovada', null], ['Devolveu para ajuste', 'Devolvida para ajuste', 1]],
  5: [['Aprovou', 'Aprovada', null], ['Reprovou', 'Reprovada', null], ['Devolveu para ajuste', 'Devolvida para ajuste', 1]],
};
const ENVIOS = ['Enviou o pedido', 'Reenviou o pedido'];
const rodadaAtual = (historico) => Math.max(1, ...(historico || []).map((e) => Number(e.rodada) || 1));

// O evento acrescentado no fim do histórico, se o resto ficou igual; null se o histórico foi mexido.
function eventoNovo(antes = [], depois) {
  if (!Array.isArray(depois) || depois.length !== antes.length + 1) return null;
  if (JSON.stringify(depois.slice(0, -1)) !== JSON.stringify(antes)) return null;
  const evento = depois.at(-1);
  return evento && typeof evento === 'object' && !Array.isArray(evento) ? evento : null;
}
const doProprio = (user, evento) => normEmail(evento.por_email) === normEmail(user.email);

// Quem aprova a fase atual só registra a própria decisão: o evento, a situação e a fase seguintes e os campos da fase.
function decisaoDaFase(user, antes, dados) {
  const fase = antes.fase_atual;
  const permitidos = new Set(['status', 'fase_atual', 'historico', ...['por', 'data', 'comentario', 'acao'].map((c) => `fase${fase}_${c}`)]);
  if (Object.keys(dados).some((campo) => !permitidos.has(campo))) return false;
  const evento = eventoNovo(antes.historico, dados.historico);
  if (!evento || evento.fase !== fase || evento.rodada !== rodadaAtual(antes.historico) || !doProprio(user, evento)) return false;
  if (!String(evento.comentario || '').trim()) return false;
  const regra = (DECISOES[fase] || []).find(([acao]) => acao === evento.acao);
  if (!regra) return false;
  const [, status, proxima] = regra;
  const faseCerta = proxima === null ? !('fase_atual' in dados) || dados.fase_atual === fase : dados.fase_atual === proxima;
  return dados.status === status && faseCerta;
}

// Enviar (ou reenviar) registra o envio no histórico, no nome de quem pediu; devolvido, abre uma rodada nova.
function envioDoSolicitante(user, antes, dados) {
  const enviando = dados.status === 'Aguardando PMO';
  if (!('historico' in dados)) return !enviando;
  const historicoAntes = antes?.historico || [];
  const evento = eventoNovo(historicoAntes, dados.historico);
  if (!enviando || !evento || evento.fase !== 1 || !ENVIOS.includes(evento.acao) || !doProprio(user, evento)) return false;
  const rodada = antes?.status === 'Devolvida para ajuste' ? rodadaAtual(historicoAntes) + 1 : rodadaAtual(historicoAntes);
  return evento.rodada === rodada;
}
const comSolicitante = (pedido) => pedido.fase_atual === 1 && STATUS_EDITAVEIS.includes(pedido.status);

// Quem a configuração indica para a fase em que o pedido está (como em pmo-aumento-custo.js).
async function aprovadorDaFase(user, pedido) {
  const campo = FASE_EMAIL[pedido.fase_atual];
  if (!campo) return false;
  const config = await mongoose.connection.collection('Configuracao').findOne({}, { sort: { _id: 1 } });
  const email = normEmail(config?.[campo]);
  return Boolean(email) && email === normEmail(user.email);
}

const REGRAS = {
  CronogramaAtividade: { criar: daEquipe, alterar: daEquipe, apagar: daEquipe },
  Risco: { criar: daEquipe, alterar: daEquipe, apagar: daEquipe },
  // Medições da curva S: gravadas pela tela quando o cronograma muda; apagar é só do admin.
  MedicaoProjeto: { criar: daEquipe, alterar: daEquipe },
  DiarioBordo: {
    criar: async (ctx) => registrouNoProprioNome(ctx.user, ctx.dados) && daEquipe(ctx),
    alterar: async (ctx) => foiQuemRegistrou(ctx.user, ctx.antes) && semTrocarAutoria(ctx.dados) && daEquipe(ctx),
    apagar: async (ctx) => foiQuemRegistrou(ctx.user, ctx.antes) && daEquipe(ctx),
  },
  SolicitacaoAumentoCusto: {
    criar: async ({ user, dados }) => {
      const { solicitante_email: email, ...resto } = dados;
      return normEmail(email) === normEmail(user.email) && soEtapaDoSolicitante(resto) && envioDoSolicitante(user, null, dados) && daEquipe({ user, dados });
    },
    alterar: async (ctx) =>
      ((await aprovadorDaFase(ctx.user, ctx.antes)) && decisaoDaFase(ctx.user, ctx.antes, ctx.dados)) ||
      (ehSolicitante(ctx.user, ctx.antes) && comSolicitante(ctx.antes) && soEtapaDoSolicitante(ctx.dados) && envioDoSolicitante(ctx.user, ctx.antes, ctx.dados) && daEquipe(ctx)),
  },
  // Quem pede o projeto pede no próprio nome, e o pedido nasce aguardando aprovação.
  SolicitacaoProjeto: { criar: ({ user, dados }) => dados.status === 'pendente' && normEmail(dados.solicitanteEmail) === normEmail(user.email) },
  solicitacoesAcesso: {
    criar: ({ user, dados }) => normEmail(dados.email) === normEmail(user.email) && !dados.aprovado && !dados.bloqueado && !dados.recusado,
  },
};

export async function exigirPermissao(user, entidade, operacao, { antes, dados } = {}) {
  if (isAdmin(user)) return;
  const regra = Object.hasOwn(REGRAS, entidade) ? REGRAS[entidade][operacao] : null;
  if (!regra || !(await regra({ user, antes, dados }))) throw new HttpError(403, 'Você não tem permissão para alterar este registro.');
}
