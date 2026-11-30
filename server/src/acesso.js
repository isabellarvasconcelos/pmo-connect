import mongoose from 'mongoose';
import { HttpError } from './http.js';

// Quem vê cada projeto, com as mesmas regras das telas (getVisiblePortfolio e canViewDocs em pmo-app.js).
// A tela monta a equipe e o acesso a documentos a partir de EquipeProjeto e AcessoDocumento;
// as listas guardadas no próprio projeto (equipe, docAcessos) também valem.

const col = (nome) => mongoose.connection.collection(nome);

export const normEmail = (v) => String(v || '').toLowerCase().trim();
export const isAdmin = (user) => user?.role === 'admin';

export async function buscarProjeto(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return col('Projeto').findOne({ _id: new mongoose.Types.ObjectId(id) });
}

async function estaNaLista(projeto, listaDoProjeto, colecao, email) {
  if ((listaDoProjeto || []).map(normEmail).includes(email)) return true;
  const registros = await col(colecao).find({ projeto_id: String(projeto._id) }, { projection: { email: 1 } }).toArray();
  return registros.some((r) => normEmail(r.email) === email);
}

export async function veProjeto(user, projeto) {
  if (isAdmin(user)) return true;
  const email = normEmail(user.email);
  if (await estaNaLista(projeto, projeto.equipe, 'EquipeProjeto', email)) return true;
  if (user.verProjetosEquipe !== false && projeto.equipe_id) {
    const membros = await col('EquipeMembro').find({ equipe_id: projeto.equipe_id }, { projection: { email: 1 } }).toArray();
    return membros.some((m) => normEmail(m.email) === email);
  }
  return false;
}

export async function veDocumentos(user, projeto) {
  return isAdmin(user) || estaNaLista(projeto, projeto.docAcessos, 'AcessoDocumento', normEmail(user.email));
}

// Antes de qualquer rota de dados: quem foi bloqueado não usa nada; visitante só lê,
// e a única gravação dele é pedir acesso para o próprio e-mail.
export const MSG_VISITANTE = 'Modo visitante: você pode navegar, mas nada é gravado.';
const LEITURA = ['GET', 'HEAD', 'OPTIONS'];
const escapar = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function estaBloqueado(user) {
  const email = normEmail(user.email);
  if (!email) return false;
  return Boolean(await col('solicitacoesAcesso').findOne({ email: { $regex: `^${escapar(email)}$`, $options: 'i' }, bloqueado: true }));
}

export async function exigirAcesso(req, _res, next) {
  try {
    if (isAdmin(req.user)) return next();
    if (await estaBloqueado(req.user)) throw new HttpError(403, 'Seu acesso ao PMO Connect foi bloqueado pela administração.');
    const pedindoAcesso = req.method === 'POST' && req.baseUrl.endsWith('/entities') && req.path === '/solicitacoesAcesso';
    if (req.user.role === 'visitante' && !LEITURA.includes(req.method) && !pedindoAcesso) throw new HttpError(403, MSG_VISITANTE);
    next();
  } catch (err) {
    next(err);
  }
}
