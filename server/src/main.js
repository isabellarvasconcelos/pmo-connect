import mongoose from 'mongoose';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './config.js';
import { loadSchemas } from './schemas.js';
import { createGoogleIdentity } from './google.js';
import { createAuthIndexes } from './auth.js';
import { createAnexoIndexes } from './anexos.js';
import { createApp } from './app.js';
import { carregarDemo, gerarDadosDemo } from './demo.js';

const config = loadConfig();
const schemas = loadSchemas();

let mongoUri = config.mongoUri;
if (!mongoUri) {
  // Desenvolvimento sem MONGODB_URI: sobe um MongoDB local cujos dados ficam em server/.data.
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const dbPath = join(dirname(fileURLToPath(import.meta.url)), '..', '.data');
  mkdirSync(dbPath, { recursive: true });
  const mongod = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger', port: 27027 } });
  mongoUri = mongod.getUri('pmo-connect');
  console.log(`MongoDB local em ${mongoUri} (dados em server/.data)`);
  const stop = async () => {
    await mongoose.disconnect();
    await mongod.stop({ doCleanup: false });
    process.exit(0);
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

// O nome do banco vem de MONGODB_DB (padrão: pmo-connect), mesmo que o endereço não traga nenhum.
await mongoose.connect(mongoUri, { dbName: process.env.MONGODB_DB || 'pmo-connect' });
await createAuthIndexes();
await createAnexoIndexes();

// Em produção, um banco sem nenhum projeto recebe os dados de demonstração (server/src/demo.js), para
// quem visita o app ver o sistema funcionando. DADOS_DEMO=false desliga.
if (config.isProduction && process.env.DADOS_DEMO !== 'false') {
  const demo = await carregarDemo(mongoose.connection.db, gerarDadosDemo());
  if (demo.carregado) console.log(`Dados de demonstração carregados: ${Object.entries(demo.colecoes).map(([c, n]) => `${c} ${n}`).join(', ')}`);
}

if (!config.googleClientId) console.warn('Aviso: GOOGLE_CLIENT_ID não configurado. O login com Google não vai funcionar.');
const app = createApp({ config, schemas, identity: createGoogleIdentity(config.googleClientId) });
app.listen(config.port, () => console.log(`API do PMO Connect em http://localhost:${config.port}`));
