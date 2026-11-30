# PMO Connect

Sistema de escritório de projetos (PMO) para acompanhar um portfólio do pedido ao encerramento: quem pede um projeto, quem aprova, como anda o cronograma, quanto custa, quais riscos estão abertos e o que dizer à empresa no status report.

Entre com a sua conta Google. Quem não foi convidado entra como **visitante**: navega por todo o sistema, com dados de demonstração, e nada do que faz é gravado.

## O que o sistema faz

- **Dashboard:** os projetos que pedem atenção, as próximas entregas, os faróis e os custos do portfólio, e os pedidos de aumento de custo que esperam a sua decisão.
- **Projetos:** a lista do portfólio em Kanban, Gantt ou Tabela, com abas por status, busca e filtros. Dentro de um projeto, o nome troca rapidamente para outro projeto.
- **Tela do projeto**, em abas:
  - **Informação:** objetivo, escopo e dados do projeto, com o TAP (Termo de Abertura) em PDF.
  - **Documentos:** checklist dos documentos de cada fase e arquivos anexados.
  - **Cronograma:** atividades, linha de base, desempenho de prazo e Gantt.
  - **Custos:** TAP, previsto, realizado, estouro e condições de pagamento, em reais.
  - **Riscos:** riscos, issues e oportunidades, priorizados pelo grau.
  - **Diário de bordo:** ocorrências do dia a dia, por classificação.
  - **Status report:** o status do projeto para apresentar à empresa, com curva S, atividades atrasadas e riscos, sem custos por padrão, e PDF.
  - **Aumento de custo:** pedidos que passam por PMO, gerência, diretoria e diretor geral, com histórico por rodada.
- **Entrada de projetos:** solicitar, aprovar e abrir projetos.
- **Administração:** usuários e acessos, equipes, modelos de documentos e configuração (empresas, aprovadores e limites do farol).

## Como é feito

| Parte | Tecnologia | Onde fica |
| :--- | :--- | :--- |
| Frontend | React e Vite, com o design system "Oceano" (temas claro e escuro) | `src/`, `docs/design-system.md` |
| API | Node.js, Express e MongoDB (Mongoose) | `server/` |
| Tabelas | Um esquema JSON por entidade, que gera as rotas `/api/entities/<Nome>` | `server/entities/` |
| PDFs | jsPDF, desenhados em vetor (TAP e status report) | `src/lib/tap-pdf.js`, `src/lib/status-pdf.js` |
| Testes | Vitest no frontend e na API, com MongoDB em memória | `src/lib/*.test.js`, `server/test/` |

A lógica de cada tela fica num módulo de `src/lib/` com teste ao lado, sem depender da API nem do navegador. A API confere no servidor quem pode ler e gravar cada registro, com as mesmas regras que as telas mostram.

O histórico de cada melhoria está nos [pull requests](https://github.com/isabellarvasconcelos/pmo-connect/pulls?q=is%3Apr): o que mudou, por quê, as decisões tomadas e como foi testado.

## Papéis e acesso

O login é **só com Google**, sem senha:

1. A tela pede um desafio à API (`GET /api/auth/challenge`), que devolve um `nonce` e um token CSRF.
2. O botão oficial do Google devolve um token assinado que contém esse `nonce`.
3. A API confere o token com o Google (`POST /api/auth/google`) e cria a sessão num cookie HttpOnly, que o JavaScript não lê.
4. Toda requisição que altera dados precisa vir do endereço do frontend e trazer o cabeçalho `X-CSRF-Token`.

A sessão vale 7 dias, fica guardada como hash na coleção `credentials` e é apagada no logout.

Cada pessoa tem um papel, conferido pela API em `server/src/acesso.js` e `server/src/permissoes.js`:

- **Administrador:** grava tudo. A primeira pessoa que entra no sistema vira administradora.
- **Usuário comum:** quem a administração convidou ou aprovou. Vê os projetos da sua equipe. Grava cronograma e riscos desses projetos, registra no diário de bordo (e edita e apaga o que registrou) e pede aumento de custo.
- **Visitante:** quem entra sem convite. Lê tudo e não grava nada; a única gravação permitida é pedir acesso para o próprio e-mail.
- **Bloqueado:** quem a administração bloqueou. A API recusa tudo, menos entrar e sair.

Outras regras: no aumento de custo, cada aprovador só registra a decisão da própria fase, e o pedido segue a ordem das fases. A lista de usuários e os pedidos de acesso, que têm nomes e e-mails, só a administração lê.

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

Sem `MONGODB_URI`, a API sobe um MongoDB local cujos dados ficam em `server/.data`. Esse banco é só de desenvolvimento e não vai para o git.

### Configurar o Google (uma vez)

1. No [Google Cloud Console](https://console.cloud.google.com/apis/credentials), crie um **ID do cliente OAuth** do tipo "Aplicativo da Web".
2. Em "Origens JavaScript autorizadas", adicione `http://localhost:5173` e o endereço de produção, quando houver.
3. Copie o ID, que termina em `.apps.googleusercontent.com`, para:
   - `.env.local` na raiz, como `VITE_GOOGLE_CLIENT_ID` (modelo em `.env.example`);
   - `server/.env`, como `GOOGLE_CLIENT_ID` (modelo em `server/.env.example`).
4. Reinicie a API e o frontend.

### Variáveis de ambiente

Em produção (`NODE_ENV=production`), `MONGODB_URI`, `SESSION_SIGNING_SECRET`, `APP_URL` e `GOOGLE_CLIENT_ID` são obrigatórias. O limite de cada anexo é `ANEXO_MAX_MB` (10 MB, se não for definido).

### Dados de demonstração

Em produção, se o banco não tiver nenhum projeto, a API grava na subida 10 projetos fictícios gerados por `server/src/demo.js`: um em cada momento do ciclo de vida (iniciação, planejamento, execução, encerramento, backlog e concluído), com cronograma e linha de base, custos, condições de pagamento, riscos, diário, medições da curva S, documentos de encerramento, pedidos de aumento de custo e pedidos de projeto para aprovar. As datas são calculadas a partir do dia da carga. Um banco que já tem projetos não é tocado, e `DADOS_DEMO=false` desliga o carregamento.

## Testes

```bash
npm test             # módulos do frontend
npm run test:server  # API, com MongoDB temporário em memória
npm run lint
npm run build
```

## Como o frontend fala com a API

`src/api/client.js` expõe `api.entities.<Entidade>.list/filter/get/create/update/delete`, `api.auth.*` (sessão, desafio, login com Google e logout), `api.users.inviteUser` e `api.anexos` (enviar, remover e link de download). Em desenvolvimento, o Vite repassa `/api` para a porta 3001.

Para criar uma tabela nova, adicione um `.jsonc` em `server/entities/` e reinicie a API. As rotas `/api/entities/<Nome>` passam a existir sozinhas, e só a administração grava nelas até a entidade ganhar uma regra em `server/src/permissoes.js`.

## Anexos

Os arquivos ficam no próprio MongoDB (GridFS, bucket `arquivos`), e a coleção `Anexo` guarda nome, tamanho e data. Envio, download e remoção passam por `/api/anexos`; a rota genérica `/api/entities/Anexo` só lê. O download sai sempre como arquivo baixado, nunca aberto como página.

Anexos de documentos seguem o acesso da aba Documentos (administração ou e-mails liberados no projeto), e só a administração remove. A planilha do cronograma segue quem vê o projeto. No plano gratuito do MongoDB Atlas, o banco inteiro tem 512 MB, arquivos incluídos.
