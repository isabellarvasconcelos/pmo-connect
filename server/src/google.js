import { OAuth2Client } from 'google-auth-library';

// Confere o token que o botão do Google devolve ao navegador (mesma lógica do Kroma).
export function createGoogleIdentity(clientId) {
  const client = new OAuth2Client();
  return {
    async verify(credential, expectedNonce) {
      if (!clientId) throw new Error('GOOGLE_CLIENT_ID não configurado.');
      const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email || !payload.email_verified) throw new Error('Identidade sem e-mail verificado.');
      if (payload.nonce !== expectedNonce) throw new Error('Nonce não confere.');
      return { subject: payload.sub, email: payload.email, name: payload.name ?? payload.email };
    },
  };
}
