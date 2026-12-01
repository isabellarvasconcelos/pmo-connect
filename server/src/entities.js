import { Router } from 'express';
import mongoose from 'mongoose';
import { HttpError, toClient } from './http.js';
import { validate, applyDefaults } from './schemas.js';
import { users, publicUser } from './auth.js';
import { exigirPermissao } from './permissoes.js';
import { exigirAcesso, isAdmin, normEmail } from './acesso.js';

// Campos controlados pelo servidor, ignorados se vierem da tela.
const SYSTEM_FIELDS = ['id', '_id', 'created_date', 'updated_date', 'created_by'];
// Campos de User que o administrador pode alterar.
const USER_ADMIN_EDITABLE = ['role', 'full_name', 'verProjetosEquipe', 'abasVisiveis'];
const MAX_LIMIT = 5000;

// O sistema nunca fica sem administrador: ninguém muda o próprio papel, e o último admin não é rebaixado.
async function conferirMudancaDePapel(quem, _id, papel) {
  const alvo = await users().findOne({ _id });
  if (!alvo || alvo.role === papel) return;
  if (quem._id.equals(_id)) throw new HttpError(400, 'Você não pode mudar o próprio papel.');
  if (alvo.role === 'admin' && (await users().countDocuments({ role: 'admin' })) <= 1) {
    throw new HttpError(400, 'O sistema precisa de pelo menos um administrador.');
  }
}

function objectId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Registro não encontrado');
  return new mongoose.Types.ObjectId(id);
}

function cleanBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Corpo da requisição inválido');
  const data = { ...body };
  for (const field of SYSTEM_FIELDS) delete data[field];
  for (const key of Object.keys(data)) {
    if (key.startsWith('$') || key.includes('.')) throw new HttpError(400, `Nome de campo inválido: ${key}`);
  }
  return data;
}

// "-created_date" → { created_date: -1 }. Sem ordem informada, mantém a ordem de criação.
function parseSort(sort) {
  if (typeof sort !== 'string' || !sort) return { _id: 1 };
  const desc = sort.startsWith('-');
  const field = desc ? sort.slice(1) : sort;
  if (!/^[A-Za-z_][\w]*$/.test(field)) throw new HttpError(400, 'Ordenação inválida');
  return { [field === 'id' ? '_id' : field]: desc ? -1 : 1 };
}

function parseLimit(limit) {
  const n = Number(limit);
  return Number.isInteger(n) && n > 0 ? Math.min(n, MAX_LIMIT) : MAX_LIMIT;
}

// Filtro só por igualdade de valores simples, para impedir operadores do MongoDB vindos da tela.
function parseQuery(raw) {
  let query = raw;
  if (typeof raw === 'string') {
    try {
      query = JSON.parse(raw);
    } catch {
      throw new HttpError(400, 'Filtro inválido');
    }
  }
  if (query === undefined || query === null) return {};
  if (typeof query !== 'object' || Array.isArray(query)) throw new HttpError(400, 'Filtro inválido');
  const out = {};
  for (const [key, value] of Object.entries(query)) {
    if (!/^[A-Za-z_][\w]*$/.test(key)) throw new HttpError(400, `Campo de filtro inválido: ${key}`);
    if (value !== null && typeof value === 'object') throw new HttpError(400, `Valor de filtro inválido: ${key}`);
    if (key === 'id') out._id = objectId(value);
    else out[key] = value;
  }
  return out;
}

export function createEntitiesRouter({ schemas, requireAuth, requireAdmin }) {
  const router = Router();
  router.use(requireAuth, exigirAcesso);

  // ---- Pedidos de acesso: têm nome e e-mail; quem não é admin lê só o próprio ----
  router.get('/solicitacoesAcesso', async (req, res, next) => {
    if (isAdmin(req.user)) return next();
    const proprios = await mongoose.connection.collection('solicitacoesAcesso').find({}).toArray();
    res.json(proprios.filter((s) => normEmail(s.email) === normEmail(req.user.email)).map(toClient));
  });
  router.get('/solicitacoesAcesso/:id', async (req, res, next) => {
    if (isAdmin(req.user)) return next();
    const doc = await mongoose.connection.collection('solicitacoesAcesso').findOne({ _id: objectId(req.params.id) });
    if (!doc || normEmail(doc.email) !== normEmail(req.user.email)) throw new HttpError(404, 'Registro não encontrado');
    res.json(toClient(doc));
  });

  // ---- User: guardado na coleção "users", com regras próprias ----
  router.get('/User', requireAdmin, async (req, res) => {
    const docs = await users().find(parseQuery(req.query.q)).sort(parseSort(req.query.sort)).limit(parseLimit(req.query.limit)).toArray();
    res.json(docs.map(publicUser));
  });

  router.get('/User/:id', async (req, res) => {
    const _id = objectId(req.params.id);
    if (req.user.role !== 'admin' && !req.user._id.equals(_id)) throw new HttpError(403, 'Sem permissão');
    const doc = await users().findOne({ _id });
    if (!doc) throw new HttpError(404, 'Registro não encontrado');
    res.json(publicUser(doc));
  });

  router.put('/User/:id', requireAdmin, async (req, res) => {
    const _id = objectId(req.params.id);
    const body = cleanBody(req.body);
    const changes = {};
    for (const field of USER_ADMIN_EDITABLE) if (field in body) changes[field] = body[field];
    const errors = validate(schemas.User, changes, { partial: true });
    if (errors.length) throw new HttpError(400, errors.join('; '));
    if ('role' in changes) await conferirMudancaDePapel(req.user, _id, changes.role);
    changes.updated_date = new Date();
    const doc = await users().findOneAndUpdate({ _id }, { $set: changes }, { returnDocument: 'after' });
    if (!doc) throw new HttpError(404, 'Registro não encontrado');
    res.json(publicUser(doc));
  });

  router.all('/User{/*rest}', () => {
    throw new HttpError(405, 'Usuários são criados por cadastro ou convite');
  });

  // ---- Anexo: só leitura aqui; criar e remover passam por /api/anexos, junto com o arquivo ----
  router.post('/Anexo{/*rest}', () => { throw new HttpError(405, 'Envie anexos por /api/anexos'); });
  router.put('/Anexo/:id', () => { throw new HttpError(405, 'Anexos não são editados; envie de novo'); });
  router.delete('/Anexo/:id', () => { throw new HttpError(405, 'Remova anexos por /api/anexos'); });

  // ---- Demais entidades: CRUD genérico a partir do esquema ----
  router.param('entity', (req, _res, next, name) => {
    const schema = Object.hasOwn(schemas, name) ? schemas[name] : null;
    if (!schema) return next(new HttpError(404, `Entidade desconhecida: ${name}`));
    req.schema = schema;
    req.collection = mongoose.connection.collection(name);
    next();
  });

  router.get('/:entity', async (req, res) => {
    const docs = await req.collection
      .find(parseQuery(req.query.q))
      .sort(parseSort(req.query.sort))
      .limit(parseLimit(req.query.limit))
      .toArray();
    res.json(docs.map(toClient));
  });

  router.get('/:entity/:id', async (req, res) => {
    const doc = await req.collection.findOne({ _id: objectId(req.params.id) });
    if (!doc) throw new HttpError(404, 'Registro não encontrado');
    res.json(toClient(doc));
  });

  // Valida e confere a permissão antes de gravar; no lote, nada é gravado se um item for recusado.
  async function prepare(req, body) {
    const data = applyDefaults(req.schema, cleanBody(body));
    const errors = validate(req.schema, data, { partial: false });
    if (errors.length) throw new HttpError(400, errors.join('; '));
    await exigirPermissao(req.user, req.params.entity, 'criar', { dados: data });
    return data;
  }

  async function insert(req, data) {
    const now = new Date();
    const doc = { ...data, created_date: now, updated_date: now, created_by: req.user.email };
    const { insertedId } = await req.collection.insertOne(doc);
    return toClient({ ...doc, _id: insertedId });
  }

  async function findExisting(req) {
    const _id = objectId(req.params.id);
    const doc = await req.collection.findOne({ _id });
    if (!doc) throw new HttpError(404, 'Registro não encontrado');
    return doc;
  }

  // O código identifica o projeto em todo o app: não pode repetir, sem diferença de maiúsculas nem espaços.
  async function conferirCodigoDoProjeto(req, data, idAtual = null) {
    if (req.params.entity !== 'Projeto' || typeof data.codigo !== 'string' || !data.codigo.trim()) return;
    const codigo = data.codigo.trim();
    const igual = await req.collection.findOne(
      { codigo: { $regex: `^\\s*${codigo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, $options: 'i' }, ...(idAtual ? { _id: { $ne: idAtual } } : {}) },
      { projection: { _id: 1 } },
    );
    if (igual) throw new HttpError(409, `Já existe um projeto com o código ${codigo}.`);
  }

  router.post('/:entity', async (req, res) => {
    await conferirCodigoDoProjeto(req, req.body || {});
    res.status(201).json(await insert(req, await prepare(req, req.body)));
  });

  router.post('/:entity/bulk', async (req, res) => {
    if (!Array.isArray(req.body)) throw new HttpError(400, 'Envie uma lista de registros');
    const items = [];
    for (const item of req.body) items.push(await prepare(req, item));
    const created = [];
    for (const item of items) created.push(await insert(req, item));
    res.status(201).json(created);
  });

  router.put('/:entity/:id', async (req, res) => {
    const data = cleanBody(req.body);
    const errors = validate(req.schema, data, { partial: true });
    if (errors.length) throw new HttpError(400, errors.join('; '));
    const antes = await findExisting(req);
    await exigirPermissao(req.user, req.params.entity, 'alterar', { antes, dados: data });
    await conferirCodigoDoProjeto(req, data, antes._id);
    const doc = await req.collection.findOneAndUpdate(
      { _id: antes._id },
      { $set: { ...data, updated_date: new Date() } },
      { returnDocument: 'after' },
    );
    if (!doc) throw new HttpError(404, 'Registro não encontrado');
    res.json(toClient(doc));
  });

  router.delete('/:entity/:id', async (req, res) => {
    const antes = await findExisting(req);
    await exigirPermissao(req.user, req.params.entity, 'apagar', { antes });
    const { deletedCount } = await req.collection.deleteOne({ _id: antes._id });
    if (!deletedCount) throw new HttpError(404, 'Registro não encontrado');
    res.json({ success: true });
  });

  return router;
}
