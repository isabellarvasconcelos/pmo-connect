import mongoose from 'mongoose';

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
