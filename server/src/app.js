import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createAuth } from './auth.js';
import { createEntitiesRouter } from './entities.js';
import { createAnexosRouter } from './anexos.js';
import { errorHandler, HttpError } from './http.js';

// Política de segurança do navegador: só o próprio site, o login do Google e o CDN do gráfico de Gantt.
const GOOGLE_GSI = 'https://accounts.google.com/gsi/';
const CDNJS = 'https://cdnjs.cloudflare.com';
const contentSecurityPolicy = {
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", `${GOOGLE_GSI}client`, CDNJS],
    // As telas do PMO usam oninput="..." no HTML que geram.
    scriptSrcAttr: ["'unsafe-inline'"],
    styleSrc: ["'self'", "'unsafe-inline'", `${GOOGLE_GSI}style`, CDNJS],
    frameSrc: [GOOGLE_GSI],
    connectSrc: ["'self'", GOOGLE_GSI],
    imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
    fontSrc: ["'self'", 'data:', 'https:'],
  },
};

export function createApp({ config, schemas, identity }) {
  const app = express();
  app.set('trust proxy', 1);
  // O popup do Google precisa conversar com a página que o abriu.
  app.use(helmet({ contentSecurityPolicy, crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' } }));
  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));

  const auth = createAuth({ config, identity });

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', auth.router);
  app.post('/api/users/invite', auth.requireAuth, auth.requireAdmin, auth.invite);
  app.use('/api/anexos', createAnexosRouter({ requireAuth: auth.requireAuth, maxBytes: config.anexoMaxBytes ?? 10 * 1024 * 1024 }));
  app.use('/api/entities', createEntitiesRouter({ schemas, requireAuth: auth.requireAuth, requireAdmin: auth.requireAdmin }));

  app.use('/api', () => {
    throw new HttpError(404, 'Rota não encontrada');
  });

  // Em produção, o mesmo servidor entrega o site (pasta dist/ gerada por npm run build).
  if (config.staticDir && existsSync(join(config.staticDir, 'index.html'))) {
    app.use(express.static(config.staticDir, { index: false, maxAge: '1h' }));
    // Qualquer outro endereço (/login, /qa…) abre o app React, que cuida da rota.
    app.get('/{*path}', (_req, res) => res.sendFile(join(config.staticDir, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
