import { fileURLToPath } from 'node:url';

// Configuração lida das variáveis de ambiente (arquivo server/.env em desenvolvimento).
const isProduction = process.env.NODE_ENV === 'production';

function required(name, devDefault) {
  const value = process.env[name];
  if (value) return value;
  if (!isProduction && devDefault !== undefined) return devDefault;
  throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
}

export function loadConfig() {
  return {
    isProduction,
    port: Number(process.env.PORT) || 3001,
    // Sem MONGODB_URI em desenvolvimento, main.js sobe um MongoDB local em server/.data.
    mongoUri: isProduction ? required('MONGODB_URI') : process.env.MONGODB_URI || null,
    // Segredo usado para gerar os tokens CSRF.
    sessionSecret: required('SESSION_SIGNING_SECRET', 'dev-secret-troque-em-producao'),
    // Endereço do frontend: as requisições que alteram dados só são aceitas vindas dele.
    appUrl: required('APP_URL', 'http://localhost:5173'),
    // ID do cliente OAuth do Google (termina em .apps.googleusercontent.com).
    googleClientId: required('GOOGLE_CLIENT_ID', ''),
    // Tamanho máximo de cada anexo, em MB.
    anexoMaxBytes: (Number(process.env.ANEXO_MAX_MB) || 10) * 1024 * 1024,
    // Pasta do site compilado. Em desenvolvimento quem serve o site é o Vite.
    staticDir: process.env.STATIC_DIR || (isProduction ? fileURLToPath(new URL('../../dist', import.meta.url)) : null),
  };
}
