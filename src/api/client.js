// Cliente da API própria do PMO Connect (pasta server/).
// Mantém a mesma forma do antigo SDK da plataforma antiga (api.entities.X.list/create/…, api.auth.…)
// para que as telas mudem o mínimo possível.
//
// A sessão fica num cookie HttpOnly que o JavaScript não lê. Nas requisições que alteram dados,
// vai junto o token CSRF recebido em /auth/session ou /auth/challenge (igual ao Kroma).

const API_URL = '/api';
let csrfToken = '';

export function setCsrfToken(token) {
  csrfToken = token || '';
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(method, path, body) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'same-origin',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(method !== 'GET' ? { 'X-CSRF-Token': csrfToken } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.message || 'Não foi possível concluir a operação.', response.status);
  return data;
}

function queryString(params) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') qs.set(key, value);
  }
  const s = qs.toString();
  return s ? `?${s}` : '';
}

function entity(name) {
  const base = `/entities/${encodeURIComponent(name)}`;
  return {
    list: (sort, limit) => request('GET', base + queryString({ sort, limit })),
    filter: (query, sort, limit) => request('GET', base + queryString({ q: JSON.stringify(query || {}), sort, limit })),
    get: (id) => request('GET', `${base}/${encodeURIComponent(id)}`),
    create: (data) => request('POST', base, data),
    bulkCreate: (items) => request('POST', `${base}/bulk`, items),
    update: (id, data) => request('PUT', `${base}/${encodeURIComponent(id)}`, data),
    delete: (id) => request('DELETE', `${base}/${encodeURIComponent(id)}`),
  };
}

const entityCache = {};

export const api = {
  // api.entities.Projeto, api.entities['Risco'] etc.
  entities: new Proxy({}, {
    get: (_target, name) => (typeof name === 'string' ? (entityCache[name] ||= entity(name)) : undefined),
  }),

  auth: {
    // Sessão atual. Também guarda o token CSRF para as próximas requisições.
    async session() {
      const session = await request('GET', '/auth/session');
      setCsrfToken(session.csrfToken);
      return session;
    },
    me: () => request('GET', '/auth/me'),
    // Desafio de login: devolve o nonce que vai para o botão do Google.
    async challenge() {
      const challenge = await request('GET', '/auth/challenge');
      setCsrfToken(challenge.csrfToken);
      return challenge;
    },
    loginWithGoogle: (credential) => request('POST', '/auth/google', { credential }),
    // Encerra a sessão no servidor; com redirectUrl, vai para essa página depois.
    async logout(redirectUrl) {
      try { await request('POST', '/auth/logout'); } catch { /* sessão já vencida */ }
      setCsrfToken('');
      if (redirectUrl) window.location.href = redirectUrl;
    },
    redirectToLogin() {
      if (window.location.pathname !== '/login') window.location.href = '/login';
    },
  },

  users: {
    inviteUser: (email, role) => request('POST', '/users/invite', { email, role }),
  },

  // Arquivos dos projetos. O corpo da requisição é o próprio arquivo (sem JSON nem formulário).
  anexos: {
    async enviar(file, { projetoId, tipo, importado, qtdAtividades }) {
      const qs = queryString({ projeto_id: projetoId, tipo, nome: file.name, importado: importado ? '1' : undefined, qtdAtividades });
      const response = await fetch(`${API_URL}/anexos${qs}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': file.type || 'application/octet-stream', 'X-CSRF-Token': csrfToken },
        body: file,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new ApiError(data.message || 'Não foi possível enviar o arquivo.', response.status);
      return data;
    },
    remover: (id) => request('DELETE', `/anexos/${encodeURIComponent(id)}`),
    // Link de download (o cookie de sessão vai junto, porque é o mesmo site).
    urlDownload: (id) => `${API_URL}/anexos/${encodeURIComponent(id)}/arquivo`,
  },
};
