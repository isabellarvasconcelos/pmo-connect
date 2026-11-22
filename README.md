# PMO Connect

Sistema de escritório de projetos (PMO): portfólio, cronograma, riscos, custos, documentos e controle de acesso.

Backend próprio:

| Parte | Tecnologia | Pasta |
|---|---|---|
| Frontend | React + Vite + Tailwind | `src/` |
| API | Node.js + Express + MongoDB (Mongoose) | `server/` |
| Esquemas das tabelas | JSON, um arquivo por entidade | `server/entities/` |

## Rodar localmente

Requer Node.js 22 ou superior.

```bash
npm install                 # dependências do frontend
npm --prefix server install # dependências da API
```

Em dois terminais:

```bash
npm run dev:server   # API em http://localhost:3001
npm run dev          # frontend em http://localhost:5173
```

Sem configurar banco, a API sobe um MongoDB local cujos dados ficam em `server/.data`. Esse banco é só de desenvolvimento e não vai para o git.

## Login

O login: **só com Google**, sem senha. Funciona assim:

1. A tela pede um desafio à API (`GET /api/auth/challenge`), que devolve um `nonce` e um token CSRF.
2. O botão oficial do Google devolve um token assinado que contém esse `nonce`.
3. A API confere o token com o Google (`POST /api/auth/google`) e cria a sessão num cookie HttpOnly, que o JavaScript não consegue ler.
4. Toda requisição que altera dados precisa vir do endereço do frontend e trazer o cabeçalho `X-CSRF-Token`.

A sessão vale 7 dias, fica guardada como hash na coleção `credentials` e é apagada no logout.

**Primeiro acesso:** a primeira pessoa que entrar vira administradora. As seguintes entram como usuárias comuns e pedem acesso pela própria tela. Quando o admin aprova, o papel definido por ele fica valendo no e-mail da pessoa.

**Quem grava o quê** (conferido no servidor, em `server/src/permissoes.js`):

- O admin grava tudo.
- Quem vê o projeto (está na equipe dele ou na equipe vinculada) cria, altera e apaga atividades do cronograma e riscos, cria anotações no diário de bordo e pede aumento de custo.
- O aumento de custo é editado só por quem pediu, no próprio nome, enquanto está em rascunho ou devolvido para ajuste. Depois, só avança de fase pelo e-mail que a Configuração indica para aquela fase.
- No Kanban de projetos, só o admin arrasta os cartões para mudar a fase.
- Qualquer pessoa logada pede um projeto novo (que entra como pendente) e pede acesso para o próprio e-mail.
- Projetos, custos, equipes, documentos, modelos, configuração e aprovações são só do admin.

### Configurar o Google (uma vez)

1. No [Google Cloud Console](https://console.cloud.google.com/apis/credentials), crie um **ID do cliente OAuth** do tipo "Aplicativo da Web".
2. Em "Origens JavaScript autorizadas", adicione `http://localhost:5173` (e o endereço de produção, quando houver).
3. Copie o ID (termina em `.apps.googleusercontent.com`) para:
   - `.env.local` na raiz → `VITE_GOOGLE_CLIENT_ID=...` (veja `.env.example`)
   - `server/.env` → `GOOGLE_CLIENT_ID=...` (veja `server/.env.example`)
4. Reinicie a API e o frontend.

## Configuração

Em produção (`NODE_ENV=production`), `MONGODB_URI`, `SESSION_SIGNING_SECRET`, `APP_URL` e `GOOGLE_CLIENT_ID` são obrigatórias.

## Testes

```bash
npm run test:server  # testes da API, com MongoDB temporário em memória
npm run lint
npm run build
```

## Como o frontend fala com a API

`src/api/client.js` expõe `api.entities.<Entidade>.list/filter/get/create/update/delete`, `api.auth.*` (sessão, desafio, login com Google, logout), `api.users.inviteUser` e `api.anexos` (enviar, remover e link de download), com a mesma forma do antigo SDK da plataforma antiga. Em desenvolvimento, o Vite repassa `/api` para a porta 3001.

Para criar uma tabela nova, adicione um `.jsonc` em `server/entities/` e reinicie a API. As rotas `/api/entities/<Nome>` passam a existir automaticamente.

## Anexos

Os arquivos ficam no próprio MongoDB (GridFS, bucket `arquivos`) e a coleção `Anexo` guarda nome, tamanho e data. Envio, download e remoção passam por `/api/anexos`; a rota genérica `/api/entities/Anexo` só lê. O limite é de 10 MB por arquivo (`ANEXO_MAX_MB`). O download sai sempre como arquivo baixado, nunca aberto como página.

Quem acessa: anexos de documentos seguem a aba Documentos (admin ou e-mails em "Acesso à aba Documentos") e só admins removem; a planilha do cronograma segue a visibilidade do projeto. No plano gratuito do Atlas o banco inteiro tem 512 MB, arquivos incluídos.
