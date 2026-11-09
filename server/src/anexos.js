import { Router } from 'express';
import mongoose from 'mongoose';
import { HttpError, toClient } from './http.js';

// Arquivos anexados aos projetos. O conteúdo fica no GridFS (bucket "arquivos") do próprio MongoDB;
// a coleção Anexo guarda os dados que a tela lista (nome, tamanho, data) e aponta para o arquivo.
// Anexos só nascem e morrem por estas rotas, para registro e arquivo nunca ficarem desencontrados.

const TIPOS = ['documento', 'cronograma'];
const NOME_MAX = 200;

const anexosCol = () => mongoose.connection.collection('Anexo');
const projetos = () => mongoose.connection.collection('Projeto');
const membros = () => mongoose.connection.collection('EquipeMembro');
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'arquivos' });

const normEmail = (v) => String(v || '').toLowerCase().trim();
const isAdmin = (user) => user.role === 'admin';

function objectId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Anexo não encontrado');
  return new mongoose.Types.ObjectId(id);
}

async function carregarProjeto(id) {
  const projeto = mongoose.isValidObjectId(id) ? await projetos().findOne({ _id: new mongoose.Types.ObjectId(id) }) : null;
  if (!projeto) throw new HttpError(404, 'Projeto não encontrado');
  return projeto;
}

// Mesmas regras das telas (getVisiblePortfolio e canViewDocs em pmo-app.js), agora também no servidor.
async function veProjeto(user, projeto) {
  if (isAdmin(user)) return true;
  const email = normEmail(user.email);
  if ((projeto.equipe || []).map(normEmail).includes(email)) return true;
  if (user.verProjetosEquipe !== false && projeto.equipe_id) {
    return Boolean(await membros().findOne({ equipe_id: projeto.equipe_id, email }));
  }
  return false;
}

function veDocumentos(user, projeto) {
  return isAdmin(user) || (projeto.docAcessos || []).map(normEmail).includes(normEmail(user.email));
}

async function podeAcessar(user, projeto, tipo) {
  return tipo === 'documento' ? veDocumentos(user, projeto) : veProjeto(user, projeto);
}

// Nome seguro para exibir e para o cabeçalho de download.
function limparNome(nome) {
  const limpo = String(nome || '').replace(/[\u0000-\u001f\u007f/\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, NOME_MAX);
  if (!limpo) throw new HttpError(400, 'Informe o nome do arquivo.');
  return limpo;
}

function tipoConteudo(valor) {
  const v = String(valor || '').split(';')[0].trim().toLowerCase();
  return /^[a-z0-9.+-]+\/[a-z0-9.+-]+$/.test(v) ? v : 'application/octet-stream';
}

// Recebe o corpo cru da requisição e grava direto no GridFS, sem guardar tudo na memória.
function gravar(req, { nome, contentType, maxBytes }) {
  return new Promise((resolve, reject) => {
    const upload = bucket().openUploadStream(nome, { metadata: { contentType } });
    let bytes = 0;
    let falhou = false;
    const falhar = (err) => {
      if (falhou) return;
      falhou = true;
      req.unpipe(upload);
      upload.abort().catch(() => {}).finally(() => reject(err));
      req.resume();
    };
    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > maxBytes) falhar(new HttpError(413, `O arquivo passa do limite de ${Math.round(maxBytes / 1024 / 1024)} MB.`));
    });
    req.on('aborted', () => falhar(new HttpError(400, 'O envio foi interrompido.')));
    upload.on('error', falhar);
    upload.on('finish', () => {
      if (falhou) return;
      if (!bytes) {
        falhou = true;
        bucket().delete(upload.id).catch(() => {});
        return reject(new HttpError(400, 'O arquivo está vazio.'));
      }
      resolve({ arquivoId: upload.id, bytes });
    });
    req.pipe(upload);
  });
}

async function apagarAnexo(doc) {
  await anexosCol().deleteOne({ _id: doc._id });
  if (doc.arquivo_id) await bucket().delete(new mongoose.Types.ObjectId(doc.arquivo_id)).catch(() => {});
}

export async function createAnexoIndexes() {
  await anexosCol().createIndex({ projeto_id: 1, tipo: 1 });
}

export function createAnexosRouter({ requireAuth, maxBytes }) {
  const router = Router();
  router.use(requireAuth);

  // POST /api/anexos?projeto_id=…&tipo=documento&nome=relatorio.pdf  (corpo = o arquivo)
  // Para tipo=cronograma também: importado=1&qtdAtividades=12. Substitui o anexo anterior do projeto.
  router.post('/', async (req, res) => {
    const tipo = String(req.query.tipo || '');
    if (!TIPOS.includes(tipo)) throw new HttpError(400, 'Tipo de anexo inválido.');
    const projeto = await carregarProjeto(String(req.query.projeto_id || ''));
    if (!(await podeAcessar(req.user, projeto, tipo))) throw new HttpError(403, 'Você não tem acesso aos anexos deste projeto.');
    const nome = limparNome(req.query.nome);
    const declarado = Number(req.get('content-length'));
    if (declarado > maxBytes) throw new HttpError(413, `O arquivo passa do limite de ${Math.round(maxBytes / 1024 / 1024)} MB.`);

    const contentType = tipoConteudo(req.get('content-type'));
    const { arquivoId, bytes } = await gravar(req, { nome, contentType, maxBytes });

    const now = new Date();
    const doc = {
      projeto_id: String(projeto._id),
      tipo,
      nome,
      tamanho: bytes,
      content_type: contentType,
      arquivo_id: String(arquivoId),
      data: now.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
      created_date: now,
      updated_date: now,
      created_by: req.user.email,
    };
    if (tipo === 'cronograma') {
      doc.importado = req.query.importado === '1';
      const qtd = Number(req.query.qtdAtividades);
      if (Number.isInteger(qtd) && qtd >= 0) doc.qtdAtividades = qtd;
      const anteriores = await anexosCol().find({ projeto_id: doc.projeto_id, tipo: 'cronograma' }).toArray();
      for (const antigo of anteriores) await apagarAnexo(antigo);
    }
    const { insertedId } = await anexosCol().insertOne(doc);
    res.status(201).json(toClient({ ...doc, _id: insertedId }));
  });

  // Baixa o arquivo. Sempre como download (nunca aberto como página), para um HTML enviado não rodar no sistema.
  router.get('/:id/arquivo', async (req, res) => {
    const doc = await anexosCol().findOne({ _id: objectId(req.params.id) });
    if (!doc) throw new HttpError(404, 'Anexo não encontrado');
    const projeto = await carregarProjeto(doc.projeto_id);
    if (!(await podeAcessar(req.user, projeto, doc.tipo))) throw new HttpError(403, 'Você não tem acesso a este arquivo.');
    if (!doc.arquivo_id) throw new HttpError(404, 'Este anexo foi registrado antes do envio real de arquivos e não tem conteúdo salvo.');

    const ascii = doc.nome.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
    res.set({
      'Content-Type': doc.content_type || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(doc.nome)}`,
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'private, no-store',
    });
    if (doc.tamanho) res.set('Content-Length', String(doc.tamanho));
    const leitura = bucket().openDownloadStream(new mongoose.Types.ObjectId(doc.arquivo_id));
    leitura.on('error', (err) => {
      if (!res.headersSent) res.status(404).json({ message: 'Arquivo não encontrado.' });
      else res.destroy(err);
    });
    leitura.pipe(res);
  });

  router.delete('/:id', async (req, res) => {
    const doc = await anexosCol().findOne({ _id: objectId(req.params.id) });
    if (!doc) throw new HttpError(404, 'Anexo não encontrado');
    const projeto = await carregarProjeto(doc.projeto_id);
    // Documentos: só administradores removem (igual à tela). Cronograma: quem vê o projeto.
    const pode = doc.tipo === 'documento' ? isAdmin(req.user) : await veProjeto(req.user, projeto);
    if (!pode) throw new HttpError(403, 'Você não pode remover este anexo.');
    await apagarAnexo(doc);
    res.json({ success: true });
  });

  return router;
}
