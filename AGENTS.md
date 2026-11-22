# AGENTS.md

## Contexto

App PMO Connect, extraído da plataforma antiga e migrado para backend próprio. Não há mais dependência da plataforma antiga (SDK, plugin do Vite ou CLI). Comece pelo `README.md`.

## Arquivos-chave

- `src/`: frontend React. A lógica principal está em `src/lib/pmo-app.js`.
- `src/api/client.js`: único ponto de acesso à API. Use `api.entities.X`, `api.auth`, `api.users`.
- `server/src/`: API Express. `entities.js` (CRUD genérico), `auth.js` (login só com Google, sessão em cookie + CSRF, convite), `google.js` (verificação do token), `anexos.js` (envio e download de arquivos no GridFS, com as mesmas regras de acesso das telas), `acesso.js` (quem vê cada projeto) e `permissoes.js` (quem grava cada entidade).
- `server/entities/*.jsonc`: esquemas das tabelas. Uma entidade nova é só um arquivo novo aqui, e só o admin grava nela até ganhar uma regra em `server/src/permissoes.js`.
- `server/.env`: configuração local. Nunca versionar nem exibir valores.

## Regras de trabalho

- Textos de interface e mensagens de erro da API em português.
- Antes de criar ou mudar uma tela, leia `docs/design-system.md` (direção Oceano). Use só os tokens semânticos de `src/index.css`, sem cores ou tamanhos soltos.
- Antes de concluir mudanças, rode `npm run lint`, `npm run build`, `npm test` (frontend) e `npm run test:server` (API).
- Lógica de tela que dá para separar da API e do DOM vai para um módulo próprio em `src/lib/` com teste ao lado (`*.test.js`, Vitest; use `// @vitest-environment jsdom` quando o teste montar HTML). Exemplo: `src/lib/projetos-lista.js`.
- Mudanças na API precisam de teste em `server/test/`.
- O login segue o do Kroma (`~/Documents/dev/kroma-crm`, módulo identity). Não reintroduzir senha nem token em localStorage.
- O filtro de entidades aceita só igualdade de valores simples. Não abra operadores do MongoDB para o cliente.
