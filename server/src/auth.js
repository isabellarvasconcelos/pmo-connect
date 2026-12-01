import { Router } from 'express';
import { randomBytes, createHash, createHmac, timingSafeEqual } from 'node:crypto';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { HttpError, toClient } from './http.js';
import { estaBloqueado } from './acesso.js';

// Login só com Google, com desafio (nonce) de uso único, sessão opaca
// guardada como hash no banco, cookie HttpOnly e token CSRF nas requisições que alteram dados.

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const LOGIN_COOKIE = 'pmo_login';
const SESSION_COOKIE = 'pmo_session';
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

// Campos que nunca saem do servidor.
const PRIVATE_FIELDS = ['google_subject', 'password_hash', 'otp', 'reset'];

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');
const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');
const isEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export function users() {
  return mongoose.connection.collection('users');
}

function credentials() {
  return mongoose.connection.collection('credentials');
}

export async function createAuthIndexes() {
  await users().createIndex({ email: 1 }, { unique: true });
  await users().createIndex({ google_subject: 1 }, { unique: true, sparse: true });
  await credentials().createIndex({ hash: 1 }, { unique: true });
  // O MongoDB apaga sozinho desafios e sessões vencidos.
  await credentials().createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 });
}

export function publicUser(doc) {
  const user = toClient(doc);
  for (const field of PRIVATE_FIELDS) delete user[field];
  // Quem foi convidado e ainda não entrou com o Google não tem conta ligada.
  user.entrou = Boolean(doc.google_subject);
  return user;
}

function matchesSecret(value, expected) {
  const supplied = Buffer.from(value);
  const correct = Buffer.from(expected);
  return supplied.length === correct.length && timingSafeEqual(supplied, correct);
}

// identity: objeto com verify(credential, nonce) → { subject, email, name } (ver google.js).
export function createAuth({ config, identity }) {
  const csrf = (token) => createHmac('sha256', config.sessionSecret).update(token).digest('base64url');

  const cookieOptions = {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'lax',
    path: '/api',
  };

  // Requisições do navegador que alteram dados precisam vir do frontend e trazer o token CSRF.
  function checkBrowserMutation(req, token) {
    const origin = req.get('origin');
    if (origin !== new URL(config.appUrl).origin || !matchesSecret(req.get('x-csrf-token') ?? '', csrf(token))) {
      throw new HttpError(403, 'Recarregue a página antes de tentar de novo.');
    }
  }

  async function findLive(hash, kind) {
    const credential = await credentials().findOne({ hash, kind });
    if (!credential || credential.expires_at <= new Date()) return null;
    return credential;
  }

  // Exige sessão válida e coloca o usuário em req.user.
  async function requireAuth(req, _res, next) {
    try {
      const token = req.cookies?.[SESSION_COOKIE] ?? '';
      const session = token ? await findLive(sha256(token), 'session') : null;
      if (!session) throw new HttpError(401, 'Entre novamente.');
      const user = await users().findOne({ _id: session.user_id });
      if (!user) throw new HttpError(401, 'Entre novamente.');
      if (!SAFE_METHODS.includes(req.method)) checkBrowserMutation(req, token);
      req.user = user;
      req.sessionToken = token;
      next();
    } catch (err) {
      next(err);
    }
  }

  function requireAdmin(req, _res, next) {
    if (req.user?.role !== 'admin') return next(new HttpError(403, 'Apenas administradores podem fazer isso'));
    next();
  }

  // Encontra o usuário pela conta Google ou, se for o primeiro login, pelo e-mail
  // (caso de quem foi convidado pelo admin antes de entrar). Senão, cria.
  async function upsertGoogleUser({ subject, email, name }) {
    const now = new Date();
    const existing = (await users().findOne({ google_subject: subject })) ?? (await users().findOne({ email }));
    if (existing?.google_subject && existing.google_subject !== subject) {
      throw new HttpError(409, 'Este e-mail já está ligado a outra conta Google.');
    }
    if (existing) {
      const changes = { google_subject: subject, email, updated_date: now };
      if (!existing.full_name) changes.full_name = name;
      await users().updateOne({ _id: existing._id }, { $set: changes });
      return { ...existing, ...changes };
    }
    // Enquanto não houver admin, quem entra primeiro vira admin. Depois, quem entra sem convite
    // vira visitante: lê tudo e não grava nada (exigirAcesso em acesso.js).
    const hasAdmin = await users().findOne({ role: 'admin' });
    const doc = { email, full_name: name, google_subject: subject, role: hasAdmin ? 'visitante' : 'admin', created_date: now, updated_date: now };
    const { insertedId } = await users().insertOne(doc);
    return { ...doc, _id: insertedId };
  }

  const router = Router();
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: config.isProduction ? 60 : 1000, standardHeaders: true, legacyHeaders: false });

  router.get('/challenge', limiter, async (_req, res) => {
    const token = newToken();
    const nonce = newToken();
    await credentials().insertOne({ kind: 'challenge', hash: sha256(token), nonce, expires_at: new Date(Date.now() + CHALLENGE_TTL_MS) });
    res.cookie(LOGIN_COOKIE, token, { ...cookieOptions, maxAge: CHALLENGE_TTL_MS });
    res.set('Cache-Control', 'no-store');
    res.json({ nonce, csrfToken: csrf(token) });
  });

  router.post('/google', limiter, async (req, res) => {
    const challengeToken = req.cookies?.[LOGIN_COOKIE] ?? '';
    checkBrowserMutation(req, challengeToken);
    const credential = req.body?.credential;
    if (typeof credential !== 'string' || !credential) throw new HttpError(400, 'Credencial do Google ausente');

    // O desafio é consumido na hora: não pode ser reaproveitado.
    const challenge = await credentials().findOneAndDelete({ hash: sha256(challengeToken), kind: 'challenge' });
    if (!challenge || challenge.expires_at <= new Date()) throw new HttpError(401, 'Entre novamente.');

    let identityInfo;
    try {
      identityInfo = await identity.verify(credential, challenge.nonce);
    } catch {
      throw new HttpError(401, 'Não foi possível confirmar o login com o Google.');
    }
    const email = normalizeEmail(identityInfo.email);
    const user = await upsertGoogleUser({ subject: identityInfo.subject, email, name: identityInfo.name || email });

    const token = newToken();
    await credentials().insertOne({ kind: 'session', hash: sha256(token), user_id: user._id, expires_at: new Date(Date.now() + SESSION_TTL_MS) });
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_TTL_MS });
    res.clearCookie(LOGIN_COOKIE, cookieOptions);
    res.set('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  // Sessão atual + token CSRF que o frontend manda nas requisições que alteram dados.
  // A sessão diz se a pessoa foi bloqueada: bloqueada, ela não lê mais nada além disto.
  const comBloqueio = async (user) => ({ ...publicUser(user), bloqueado: user.role !== 'admin' && (await estaBloqueado(user)) });

  router.get('/session', requireAuth, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ user: await comBloqueio(req.user), csrfToken: csrf(req.sessionToken) });
  });

  router.get('/me', requireAuth, async (req, res) => res.json(await comBloqueio(req.user)));

  router.post('/logout', requireAuth, async (req, res) => {
    await credentials().deleteOne({ hash: sha256(req.sessionToken), kind: 'session' });
    res.clearCookie(SESSION_COOKIE, cookieOptions);
    res.json({ ok: true });
  });

  // Admin libera um e-mail ao aprovar uma solicitação de acesso. A pessoa entra com o Google
  // usando esse e-mail e já recebe o papel definido aqui.
  async function invite(req, res) {
    const email = normalizeEmail(req.body?.email);
    const role = req.body?.role === 'admin' ? 'admin' : 'user';
    const nome = String(req.body?.nome ?? '').trim();
    if (!isEmail(email)) throw new HttpError(400, 'E-mail inválido');
    const now = new Date();
    let result = await users().findOneAndUpdate(
      { email },
      { $set: { role, updated_date: now }, $setOnInsert: { email, full_name: nome, created_date: now, invited_by: req.user.email } },
      { upsert: true, returnDocument: 'after' },
    );
    if (nome && !result.full_name) result = await users().findOneAndUpdate({ _id: result._id }, { $set: { full_name: nome } }, { returnDocument: 'after' });
    res.status(201).json(publicUser(result));
  }

  return { router, requireAuth, requireAdmin, invite };
}
