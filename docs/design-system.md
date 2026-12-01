# Design system Oceano

Leia antes de criar ou mudar uma tela do PMO Connect. Os tokens ficam em `src/index.css`; os componentes da área logada, em `src/lib/pmo-styles.js`.

## Direção

O PMO Connect é o sistema do escritório de projetos. A equipe do PMO cadastra e acompanha projetos, os gerentes atualizam os seus e a diretoria acompanha faróis, custos e status report.

A identidade vem do próprio vocabulário do PMO: **farol, fases e status**, dentro de uma moldura marinho. O azul da marca (`#0078B2`) é a cor de ação: botão principal, link, item selecionado e fase atual. O marinho (`#002436`) forma a moldura, e o ciano (`#06DBFE`) só aparece sobre ela, como destaque. O conteúdo fica numa folha clara e calma, porque as pessoas voltam a essas telas todo dia.

- **Moldura:** barra superior e menu de ícones em marinho (tokens `--color-chrome-*`), iguais nos dois temas. O conteúdo é uma folha clara com o canto superior esquerdo arredondado (`--radius-sheet`). Não crie outras áreas escuras dentro da folha.
- **Elemento-assinatura:** o farol de três luzes no cabeçalho do projeto (`.farol`). Só a luz do status atual acende.
- **Layout previsível:** indicadores em cartões cinza sem borda (`--color-card`), assuntos em painéis brancos com borda e cantos de 16px (sem sombra), uma ação principal por tela.
- **Tipografia:** uma família, Nunito Sans, instalada pelo pacote `@fontsource/nunito-sans` (nunca pelo Google Fonts, que a política de segurança de produção bloqueia). Títulos em 800, texto em 400.

## Logo

Símbolo do anel de progresso: um anel de conclusão aberto (que também lembra o "C" de Connect) com três barras de cronograma subindo até um marco. Ao lado, "PMO" em Nunito Sans ExtraBold e "Connect" em Nunito Sans Regular, com o texto já convertido em desenho.

- **Fundo escuro** (`logo-branco.svg`): anel, última barra e marco em ciano (`#06DBFE`), demais barras e "PMO" em branco, "Connect" em ciano.
- **Fundo claro** (`logo.svg`): anel, última barra e marco em azul (`#0078B2`), demais barras e "PMO" em marinho (`#002436`), "Connect" em azul.
- **Ícone** (`icone.svg`): a versão de fundo escuro dentro de um quadrado marinho com cantos de 16px.

| Arquivo | Uso |
| :--- | :--- |
| `public/logo.svg` | Logo horizontal em fundo claro (menu, login, páginas públicas). |
| `public/logo-branco.svg` | Logo horizontal em fundo marinho ou escuro (barra superior, barra do celular). |
| `public/icone.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icone-192.png`, `icone-512.png` | Ícone da aba, da tela inicial do celular e do `manifest.json`. |

Não estique, não troque as cores por outras além das descritas acima e mantenha ao redor um respiro de pelo menos metade da altura do símbolo. Na barra superior o logo tem 36px de altura e fica sozinho, sem texto ao lado; na barra do celular, 28px. Os PNGs saem do `icone.svg` (no Mac: `qlmanage -t -s 512` e `sips -z`).

## Tokens

Três camadas em `src/index.css`:

1. **Primitivos** (`--marinho-950`, `--azul-600`, `--ciano-500`, `--cinza-600`, `--lampada-verde`…): valores crus. Só os semânticos usam.
2. **Semânticos** (`--color-*`, `--text-*`, `--space-*`, `--radius-*`, `--motion-*`): é o que telas e componentes usam.
3. **Compatibilidade com Tailwind/shadcn** (`--primary`, `--background`…): os mesmos valores em HSL, para as telas em React (login, privacidade, `components/ui`).

Regras:

- Componente e tela nunca usam hex, rgb ou px de cor ou fonte soltos. Se faltar um valor, crie um token semântico.
- Nomes antigos (`--ink-soft`, `--verde`…) existem só dentro de `.pmo-root`, como apelidos para os semânticos, porque o `pmo-app.js` ainda os usa. Código novo usa os nomes `--color-*`.
- Espaçamento: sempre a escala `--space-1` a `--space-10` (base de 4px).
- Raio cresce com a hierarquia: campo e aba `--radius-control` (6px), botão `--radius-button` (10px), cartão cinza e ícone do menu `--radius-card` (12px), painel, submenu e cabeçalho do projeto `--radius-panel`/`--radius-header` (16px), folha de conteúdo `--radius-sheet` (24px), etiqueta `--radius-pill`.
- Sombra só no que flutua: toast e menus em `--shadow-overlay`, submenu do menu de ícones em `--shadow-flyout`. Painéis usam borda.
- Moldura: `--color-chrome` (degradê do menu, de Marinho 950 a Azul 700 no claro e de Marinho 950 a Marinho 900 no escuro), `--color-chrome-top` (barra superior), `--color-chrome-surface` (submenu), `--color-chrome-active` (item selecionado), `--color-chrome-accent` (traço e contadores em ciano), `--color-chrome-title` (título do submenu). Os efeitos de passar o mouse, bordas e divisórias da moldura são o branco da tabela com transparência (`color-mix`). O fundo atrás de janelas é `--color-overlay`. Medidas em `--size-topbar`, `--size-rail` e `--size-rail-item`.
- Gráficos: na curva S, prazo previsto em marinho e realizado em azul; custo previsto em cinza e realizado em roxo. Nas barras de custo, orçamento TAP em `--color-chart-budget` (cinza), custo previsto em `--color-chart-forecast` (azul claro) e realizado em `--color-chart-actual` (azul da marca).

### Status

| Farol | Texto e etiqueta | Fundo da etiqueta | Luz (farol e pontos) |
| :--- | :--- | :--- | :--- |
| No prazo | `--color-status-ok` | `--color-status-ok-bg` | `--color-lamp-ok` |
| Atenção | `--color-status-warn` | `--color-status-warn-bg` | `--color-lamp-warn` |
| Atrasado | `--color-status-bad` | `--color-status-bad-bg` | `--color-lamp-bad` |
| A definir | `--color-status-none` | `--color-status-none-bg` | `--color-border-control` |

As cores "luz" são vivas e servem só para pontos e para o farol. Para texto, use as cores de status, que passam no contraste mínimo (4,5:1).

## Modo escuro

- **Como liga:** segue o sistema da pessoa (`prefers-color-scheme`). O botão de sol/lua ao lado do nome (barra superior no computador, menu no celular) troca o tema e guarda a escolha neste navegador (`localStorage` `pmo_tema`). A escolha vence o sistema e fica no `<html data-theme="dark|light">`. Um script em `index.html` aplica a escolha antes da página aparecer, para a tela não piscar em claro.
- **Como funciona:** só os tokens semânticos (`--color-*`) e os de compatibilidade com Tailwind trocam de valor, em `src/index.css`. Os valores vêm dos primitivos `--noite-*` (fundos e textos em azul-acinzentado, nunca preto puro) e `--azul-noite-*` (azul clareado para ler sobre o escuro). A moldura fica em marinho, mais escura que no claro: a barra superior em Marinho 950, e o menu de Marinho 950 a Marinho 900, para se destacar do fundo Noite 950 (`--color-chrome`, `--color-chrome-top`). Telas e componentes não mudam: quem usa token já funciona nos dois temas.
- **Marca no escuro:** o azul vira `#4DBDF0`, e o texto em cima dele fica escuro (`--color-on-primary`). Botões primários ficam claros com texto escuro.
- **Lâmpadas do farol** não mudam: são luzes e continuam iguais nos dois temas.
- **Logo:** na moldura (barra superior e barra do celular) entra sempre `logo-branco.svg`. Nas telas claras (login, privacidade), as duas imagens ficam no HTML com as classes `logo-claro` e `logo-escuro`, e o CSS mostra a certa.
- **Gantt:** o do portfólio e o da aba Cronograma são desenhados pelo próprio app, em HTML com os tokens; não há biblioteca de Gantt nem script de CDN.
- **PDF:** a exportação troca para o tema claro durante a captura, para o documento sair sempre em fundo branco.
- **TAP em PDF** (`src/lib/tap-pdf.js`): desenhado em vetor, sempre claro. Faixa marinho no topo com `logo-branco.svg`, quadro cinza com a identificação, títulos de seção no azul da marca, custo e aprovações em tabela, três linhas de assinatura e rodapé com código, data e "Página X de Y". Como o PDF não lê variáveis de CSS, as cores ficam em `src/lib/pdf-base.js`, copiadas dos tokens do tema claro; se um token mudar, atualize lá também.
- **Status report em PDF** (`src/lib/status-pdf.js`): mesma base do TAP (`src/lib/pdf-base.js`: faixa, títulos, tabela com quebra de página e rodapé numerado). Traz os quatro números da aba, a curva S desenhada (previsto tracejado em marinho, realizado contínuo em azul), as tabelas de atividades atrasadas, riscos abertos e próximas atividades. A seção de custos, marcada "para uso interno", só entra com "Mostrar custos".
- **Regra:** nunca use cor fixa (`#hex`, `white`, `bg-white`, `text-slate-*`) nem primitivo direto em tela. Se faltar um token, crie o semântico com valor para os dois temas.
- **Contraste:** azul da marca sobre branco 4,8:1 e branco sobre ele 4,8:1; texto secundário (`#4A5E67`) 6,6:1 no claro. No escuro, texto 13,9:1; texto secundário 7,2:1; verde, âmbar e vermelho sobre o fundo de status de 5,4 a 6,7:1.

## Componentes

| Componente | Classe | Quando usar |
| :--- | :--- | :--- |
| Barra superior | `.topo` | Só no computador: logo branco à esquerda, sem texto ao lado; nome, tema e "Sair" no canto direito. |
| Menu de ícones | `#sidebar`, `.nav-item`, `.nav-grupo`, `.nav-grupo-corpo`, `.nav-rotulo`, `.tree-item`, `.nav-badge` | No computador: ícones de 48px; o Dashboard mostra o nome ao passar o mouse. Cada grupo (Projetos, Entrada de projetos, Administração) leva a uma tela ao clicar e abre um submenu ao passar o mouse ou com Tab. O grupo Projetos leva à tela Projetos, para todos, e o submenu mostra os quatro projetos abertos recentemente (guardados no navegador; sem recentes, os em andamento) e "Todos os projetos". Selecionado: fundo azul e traço ciano. No celular vira uma lista que abre no botão "Menu", e o título do grupo abre e fecha o grupo. |
| Dashboard (ação primeiro) | `.dash-grade` (`.dash-principal` + `.dash-lado`) | Coluna principal com a saudação, o que pede atenção e as próximas entregas; coluna lateral de 360px com os números do portfólio. Abaixo de 1100px a lateral desce para baixo da principal. |
| Resumo do topo | `.dash-resumo`, `.dash-resumo-item` (`.vermelho`, `.amarelo`, `.info`) | Contagens do que pede atenção logo abaixo da saudação. Atrasados e em atenção são botões que filtram a lista de atenção pelo farol. |
| Cartão de atenção | `.dash-alerta` (`.vermelho`, `.amarelo`, `.verde`) | Um por projeto que pede ação: faixa de 4px na cor do farol à esquerda, nome, motivo, responsável, fase e fim; à direita, etiqueta do farol e desvio de custo em destaque. O cartão inteiro abre o projeto. |
| Bloco lateral | `.dash-bloco` + `.dash-bloco-t` | Cartão cinza (`--color-card`) sem borda para números de resumo: portfólio (`.dash-numeros`, `.dash-num`), faróis (`.dash-farol-barra` + `.legend-filtro`), custos e fases (`.dash-barra`). Número em `--font-size-stat`. Só vira botão (`button.dash-num`) quando leva a outra tela. |
| Aviso com ação | `.toast` + `.toast-acao` | `toast(msg, {rotulo, acao})` mostra um botão no aviso (ex.: "Desfazer") e o mantém por 8 segundos. Sem ação, some em 2,6 segundos. |
| Tela Projetos | `.proj-abas` (abas `.tab` com `.proj-aba-n`), `.proj-barra`, `.proj-modo`, `.proj-visoes`, `.proj-chip`, `.proj-sel`, `.proj-mais`, `.proj-faixa`, `.proj-ativos`, `.proj-tag` | A mesma tela para todos: a administração vê o portfólio inteiro e o botão "Criar projeto"; as equipes veem só os projetos delas. No topo, abas de status com contagem (Em andamento, Backlog, Encerrados, que junta concluídos e cancelados, e Todos); a aba não é filtro e "Limpar filtros" a mantém. Abaixo, duas linhas. Na primeira, a busca e o modo de ver: visão (Kanban, Gantt, Tabela) e, no Kanban, "Agrupar por". Na segunda, os filtros: botões de farol com contagem, empresa (`.proj-sel`, campo com o rótulo dentro e borda azul quando há valor) e o botão "Filtros", que abre o painel de responsável, fase e intervalos de início e término (`.proj-faixa`) e mostra quantos estão em uso. Logo abaixo, "Filtrando por" lista cada filtro em uso numa etiqueta com ✕ (`.proj-tag`) e "Limpar filtros". O farol escolhido usa o fundo suave (`--color-primary-soft`), para o azul cheio ficar só no "Criar projeto". No Kanban por fase, o filtro de fase fica desligado. Os filtros agem na hora, sem botão de aplicar, e valem para as três visões. Abre nos projetos em andamento; a visão escolhida fica guardada no navegador. |
| Tela Configuração | `.cf-sec` com `.cf-sec-t` e `.cf-ico`, `.cf-chip` + `.cf-add`, `.cf-aprov` com `.cf-sel` e `.cf-menu`, `.cf-pessoa` + `.cf-tag`, `.cf-farois` com `.cf-num` e `.cf-regua`, `.cf-rodape` | Montada em `src/lib/configuracao.js`, só para a administração, em três seções sem legendas: Empresas (etiquetas com ✕ e "Nova empresa"; alimentam o campo Empresa de Solicitar e Criar projeto), Aprovação do aumento de custo (uma pessoa por fase, escolhida entre os usuários cadastrados, com busca; "Convite pendente" para quem ainda não entrou e "Fora dos usuários" para e-mail antigo que não está lá; fase vazia avisa em vermelho) e Limites do farol (verde e amarelo de custo, em %, e de prazo, em pontos de atraso, com a régua das faixas). As mudanças ficam num rascunho; o rodapé fixo com "Descartar" e "Salvar alterações" aparece quando há alteração. Os limites valem no farol de cada projeto, nas cores da aba Custos, no Status report e no Dashboard. |
| Papéis | `.aviso-visitante`, `.bloqueado`, `.papel-tag` (`.admin`, `.visitante`) | Montados em `src/lib/papeis.js`. O visitante vê no topo de cada tela que está no modo visitante e que nada é gravado. Quem foi bloqueado vê só a tela "Acesso bloqueado", com "Sair". Na lista de usuários, o papel é uma etiqueta: Administrador em azul, Visitante em âmbar e Usuário comum em cinza; o vermelho fica só para problema. |
| Kanban | `.proj-kanban`, `.proj-coluna`, `.proj-card` | Uma coluna cinza por fase (ou por status, em "Agrupar por"), com a contagem. Cartão branco com faixa de 4px na cor do farol à esquerda. No celular as colunas rolam para o lado. Agrupado por fase, o cartão se arrasta para outra coluna (ou usa as setas ← →, para teclado e toque) e muda a fase do projeto na hora, com aviso e "Desfazer". Agrupado por status, nada se move. O nome do cartão é o botão que abre o projeto. |
| Gantt do portfólio | `.proj-gantt`, `.proj-barra-g`, `.proj-hoje` | Uma barra por projeto, do início ao fim, na cor do status do farol (texto em `--color-on-status`); backlog listrado e encerrados em cinza claro; linha azul de hoje. Projetos sem datas ficam de fora, com um aviso. |
| Status do projeto | `.proj-status` | Texto neutro com ícone (relógio, tracejado, visto, x). Nunca usa as cores do farol, para não competir com ele. |
| Cabeçalho do projeto | `.proj-head` + `.farol`, troca rápida `.troca` (`.troca-bt`, `.troca-menu`, `.troca-item`) | Só no topo da tela de um projeto. O nome do projeto é um botão que abre a troca rápida: busca por nome ou código, os projetos abertos recentemente e "Ver todos os projetos". Setas andam pela lista, Enter na busca abre o primeiro encontrado, Esc ou clique fora fecham. |
| Fases | `ol.fases` com `li.feita` / `li.atual` | Logo abaixo do cabeçalho do projeto. |
| Aba Informação do projeto | `.inf` (conteúdo + `.inf-lado`), `.inf-sobre`, `.inf-linha`, `.inf-dados`, `.inf-acesso` | Montada em `src/lib/projeto-informacao.js`. À esquerda, o que o projeto é (objetivo, motivo, escopo, critérios e áreas do TAP; campos vazios ficam de fora) e a linha do tempo da origem. À direita, cartões cinza: dados curtos (`dl.inf-dados`, rótulo à esquerda e valor à direita), OI e pedidos, e "Quem acessa" só para o admin (equipe vinculada, participantes e acesso a documentos). O farol fica só no cabeçalho. Abaixo de 1100px vira uma coluna, com "Dados do projeto" no topo. |
| Aba Documentos do projeto | `.dc-topo` + `.dc-prog`, `.dc-lista` com `.dc-modelo` (`.pronto`, `.pendente`, `.futuro`), `.dc-aberto`, `.dc-grade` com `.dc-solta` e `.dc-arq` | Montada em `src/lib/projeto-documentos.js`. Checklist dos documentos do PMO por fase: Iniciação, o TAP gerado do cadastro; Planejamento, o cronograma (pronto quando tem linha de base ou planilha importada); Encerramento, o Termo de encerramento e as Lições aprendidas (formulários editáveis, um documento por modelo) (o mais recente vale; os outros aparecem como versões anteriores). Pronto tem visto verde, "Ver" e "Editar"; o que já é devido e falta fica tracejado em azul, com "Preencher"; modelo de fase futura fica neutro e não conta no progresso. O documento abre logo abaixo do item. Arquivos numa grade com área para soltar (só o admin anexa e apaga). A fase vem do campo `fase` do modelo. Os modelos padrão ficam em `SEED_TEMPLATES` e os que faltam no banco são gravados quando um admin abre o app. Ficam fora o TAP manual, o Plano de Projeto e o aumento de custo; documentos já preenchidos deles aparecem em "Outros documentos". |
| Aba Cronograma do projeto | `.cg-resumo` (`.cg-num`, `.cg-trilho`), `.cg-lb`, `.cg-acoes` + `.cg-visoes`, `.cg-tab` com `.cg-linha` e `.cg-det`, `.cg-gantt` | Montada em `src/lib/projeto-cronograma.js`, que também tem os cálculos de previsto, desempenho e farol. Resumo com realizado contra o previsto para hoje (marca preta no trilho), desempenho e término previsto. Aviso de linha de base com "Definir linha de base com as datas atuais" (confirma antes de trocar datas que já existiam). Troca "Tabela \| Gantt", lembrada no navegador. Tabela de cinco colunas que cabe na tela: o % concluído edita na linha; clicar na atividade abre o formulário logo abaixo. Cada campo grava ao sair, e uma falha aparece em aviso. No Gantt, a linha de base fica em cinza sob a barra. No celular, cada atividade vira um bloco. |
| Aba Custos do projeto | `.ct-cards` + `.ct-card`, `.ct-alerta`, `.ct-tab` com `.ct-linha` e `.ct-det`, `.ct-din`, `.ct-cond` | Montada em `src/lib/projeto-custos.js`, que também tem os cálculos por custo e do projeto e a leitura de valores em reais ("480.000,00"). Cartões com TAP, previsto (estouro sobre o TAP), realizado (% do previsto já gasto) e saldo. Quando o previsto passa o TAP, um aviso na cor do estouro (até 2% verde, até 10% amarelo, acima vermelho) leva à aba Aumento de custo. Tabela com o número inteiro da OI ou PC, tipo e descrição, situação, valores em reais e linha de total; clicar no custo abre o formulário logo abaixo, com os valores em campos de reais. Condições de pagamento com valor calculado, situação (pago ou a pagar) e quanto falta para 100% do previsto. No celular, cada valor fica numa linha com o rótulo. Só a administração vê a aba. |
| Aba Riscos do projeto | `.rk-cards` + `.rk-card`, `.rk-filtros`, `.rk-tab` com `.rk-linha` e `.rk-det`, `.rk-grau`, `.rk-tipo`, `.rk-st` | Montada em `src/lib/projeto-riscos.js`, com o grau (impacto × probabilidade) e a classificação: até 4 não significativo (verde), de 5 a 12 importante (amarelo), a partir de 15 significativo (vermelho). Cartões com os abertos por tipo, os significativos e o custo das respostas. Filtro por tipo e "Só abertos" (ligado ao abrir; avisa quantos fechados ficaram escondidos). Tabela com abertos primeiro, do maior grau para o menor; o ID (R01, R02…) segue a ordem de criação. Descrição com a consequência, grau com impacto e probabilidade, resposta com o plano, custo em reais e situação; fechados esmaecidos e riscados. Clicar no registro abre o formulário logo abaixo. Registro novo nasce com a descrição "Novo registro" selecionada. |
| Aba Diário de bordo do projeto | `.dj-novo`, `.dj-busca`, `.dj-dia`, `.dj-item` (`.editando`), `.dj-tag` (`.dec`, `.seg`, `.cro`, `.vazio`) | Montada em `src/lib/projeto-diario.js`, nos campos do modelo oficial: data, ocorrência, responsável pelo registro e classificação (Decisão, Técnica, Segurança, Cronograma, Custo, Comercial, Outros). A caixa de registro fica no topo e a data pode ser de outro dia. Abaixo, a busca (texto e autor, sem ligar para acento), um filtro por classificação usada com a contagem e a linha do tempo agrupada por dia ("Hoje", "Ontem", dia da semana), dos mais recentes para os mais antigos. Decisão em azul, Segurança em vermelho, Cronograma e Custo em amarelo, as outras em cinza; registros antigos aparecem como "Sem classificação". O texto é sempre escapado e mantém parágrafos e quebras de linha. Editar e Apagar aparecem ao passar o mouse (sempre, em telas de toque) só para quem registrou e para a administração, mesma regra da API; a edição acontece no próprio cartão, e apagar pede confirmação. |
| Aba Status report do projeto | `.st-cards` + `.st-card` (`.ruim`, `.atencao`), `.st-grade`, `.st-bloco`, `.st-curva`, `.st-leg`, `.st-atrasadas`, `.st-riscos`, `.st-proximas` (listas em `.st-aten`), `.st-atraso`, `.st-data-item`, `.st-custo-linhas`, `.st-relatorio:fullscreen` | Montada em `src/lib/projeto-status.js` para apresentar o status à empresa, com os dados do Cronograma e da aba Riscos (o Diário de bordo fica de fora, por ser interno). Quatro cartões: farol de prazo (desempenho do cronograma), prazo (realizado contra previsto), atividades atrasadas e riscos abertos. Na primeira linha, a curva S e as atividades atrasadas; na segunda, os riscos abertos e as próximas atividades. Curva S com o previsto pela linha de base, mês a mês, e o realizado das medições gravadas (`MedicaoProjeto`, uma por dia, a cada mudança no Cronograma). As atividades atrasadas mostram os dias de atraso, o fim previsto e o % concluído; os riscos e issues abertos (sem oportunidades) vêm do maior grau para o menor, com o ID e a resposta da aba Riscos. Próximas atividades são as que terminam nos 15 dias seguintes. Os custos ficam escondidos ao abrir a aba e só aparecem com "Mostrar custos": o cartão de atrasadas vira o de custo previsto e entra a seção "Custos, uso interno", em linha inteira no fim; a escolha não fica guardada. "Apresentar" abre o relatório em tela cheia, sem os controles. A data do relatório muda a referência de previsto, atrasadas e próximas. |
| Aba Aumento de custo do projeto | `.ac-b` (`.ac-b-lista` + `.ac-b-det`), `.ac-tap`, `.ac-item` (`.ativo`), `.ac-st` (`.andamento`, `.ok`, `.ruim`, `.atencao`), `.ac-linha`, `.ac-valores`, `.ac-acao`, `.ac-espera`, `.ac-bloco`, `.ac-hist`, `.ac-form`; no Dashboard, `.ac-painel` | Montada em `src/lib/projeto-aumento.js`. À esquerda, o TAP do projeto (soma do TAP da aba Custos mais os aumentos aprovados, com quanto o previsto passa dele) e os pedidos, os em andamento primeiro; à direita, o pedido aberto. O pedido mostra a linha das cinco fases (solicitação, PMO, gerência, diretoria e diretor geral), os valores em reais, a caixa de decisão só para quem decide a fase atual (comentário obrigatório), os detalhes e o histórico por rodada. Valores e TAP ficam sem fundo, separados por linhas. Quem pediu edita o rascunho ou o pedido devolvido no próprio lugar, com o valor original vindo do TAP atual. Quando o diretor geral aprova, o valor a mais entra no TAP: no cartão da aba Custos, no farol de custo e no Dashboard. O quadro "Aguardando sua aprovação" aparece no Dashboard para quem tem pedido esperando a sua decisão, e essa pessoa passa a ver o projeto e a aba enquanto a decisão estiver pendente. |
| Painel | `.panel` + `h3` | Agrupar um assunto. Título em frase normal ("Riscos abertos"), nunca em maiúsculas. |
| Botão principal | `.btn.btn-primary` | Uma ação principal por tela. |
| Botão secundário | `.btn.btn-ghost` | Demais ações. |
| Aprovar / recusar | `.btn-approve` / `.btn-reject` | Só em fluxos de aprovação. |
| Etiqueta de farol | `.farol-pill.<verde/amarelo/vermelho/cinza>` | Status em listas e tabelas. |
| Abas | `.tabs` + `.tab.active` | Seções de um mesmo projeto. |
| Dados do projeto | `.meta-grid` + `.meta-box` (`.lbl` e `.val`) | Pares rótulo e valor. |

Utilitários (em `pmo-styles.js`, só valores da escala): `.flush`, `.num`, `.strong`, `.muted`, `.t-label`, `.t-small`, `.mt-2` a `.mt-5`, `.mb-2`, `.mb-4`, `.hstack`, `.spread`, `.grow`, `.scroll-x`, `.section-title`, `.check-row`, e larguras de campo em tabela (`.in-money`, `.in-pct`, `.in-date`, `.in-code`). Use-os no lugar de `style="..."`. Estilo inline só para valor calculado na hora, como a largura de uma barra.

Estados: todo controle tem `:hover`, `:focus-visible` (contorno de 2px na cor da marca), desabilitado e, quando se aplica, selecionado (`.active`). Ao criar um componente, desenhe todos esses estados.

- **Faça:** uma etiqueta de farol por linha de tabela.
- **Não faça:** colorir o texto inteiro da linha pelo status.

## Texto da interface

- Escreva em português, em frase normal ("Projetos ativos"), sem palavras inteiras em maiúsculas.
- Sem rótulos em caixa-alta e sem metadados separados por "·": escreva uma frase ("PRJ-014, sob responsabilidade de Marina").
- O botão diz o que acontece ("Aprovar projeto", não "Enviar"). A confirmação repete o verbo ("Projeto aprovado").
- Erro diz o que houve e como resolver, sem pedir desculpas. Tela vazia convida à próxima ação.

## Qualidade mínima

- Contraste AA: texto ≥ 4,5:1, bordas de controle ≥ 3:1. Os pares do design system já passam.
- Tudo acessível pelo teclado, com foco visível.
- Sem rolagem horizontal da página até 320px. Abas e fases rolam dentro da própria faixa.
- Movimento respeita `prefers-reduced-motion` (o token `--motion-fast` vira 0).
