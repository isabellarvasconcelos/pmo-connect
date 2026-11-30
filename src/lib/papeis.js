// Papéis de quem usa o PMO Connect, como a API os define (server/src/acesso.js):
// administração grava tudo; usuário comum grava o que as regras deixam; visitante só lê.
// Sem depender da tela nem da API, para poder ser testado sozinho (papeis.test.js).
import { escapeHtml } from './projetos-lista.js';

export const PAPEIS = [['user', 'Usuário comum'], ['admin', 'Administrador'], ['visitante', 'Visitante']];
export const rotuloPapel = (role) => (PAPEIS.find(([v]) => v === role) || PAPEIS[0])[1];
export const ehVisitante = (u) => Boolean(u && u.role === 'visitante');

// A mesma frase da API (MSG_VISITANTE em server/src/acesso.js). As telas montam avisos como
// "Não foi possível registrar: <erro>. Tente de novo."; para o visitante, fica só a frase.
export const MSG_VISITANTE = 'Modo visitante: você pode navegar, mas nada é gravado.';
export const mensagemParaVisitante = (msg) => (String(msg ?? '').includes(MSG_VISITANTE) ? MSG_VISITANTE : msg);

export const avisoVisitanteHtml = () => `<div class="aviso-visitante" role="status">
  <b>Modo visitante.</b> Você pode navegar por todo o PMO Connect, com dados de demonstração, mas nada é gravado.</div>`;

export const bloqueadoHtml = (nome) => `<div class="bloqueado">
  <h1>Acesso bloqueado</h1>
  <p>Olá, ${escapeHtml(nome || '')}. A administração bloqueou o seu acesso ao PMO Connect. Se acha que isso é um engano, fale com o escritório de projetos.</p>
  <button type="button" class="btn btn-secondary" data-action="logout">Sair</button></div>`;
