# Design system Farol

Leia antes de criar ou mudar uma tela do PMO Connect. Os tokens ficam em `src/index.css`; os componentes da área logada, em `src/lib/pmo-styles.js`.

## Direção

O PMO Connect é o sistema do escritório de projetos. A equipe do PMO cadastra e acompanha projetos, os gerentes atualizam os seus e a diretoria acompanha faróis, custos e status report.

A identidade vem do próprio vocabulário do PMO: **farol, fases e status**. O bordô da marca (`#7C1D1F`) é fixo e aparece só onde importa: ação principal, item selecionado e fase atual. O resto é claro e calmo, porque as pessoas voltam a essas telas todo dia.

- **Elemento-assinatura:** o farol de três luzes no cabeçalho do projeto (`.farol`). Só a luz do status atual acende. Ele é o único elemento escuro da tela, então não crie outro destaque escuro.
- **Layout previsível:** menu lateral claro, conteúdo em painéis com borda (sem sombra), uma ação principal por tela.
- **Tipografia:** uma família, Schibsted Grotesk, instalada pelo pacote `@fontsource/schibsted-grotesk` (nunca pelo Google Fonts, que a política de segurança de produção bloqueia).

## Tokens

Três camadas em `src/index.css`:

1. **Primitivos** (`--bordo-700`, `--cinza-600`, `--lampada-verde`…): valores crus. Só os semânticos usam.
2. **Semânticos** (`--color-*`, `--text-*`, `--space-*`, `--radius-*`, `--motion-*`): é o que telas e componentes usam.
3. **Compatibilidade com Tailwind/shadcn** (`--primary`, `--background`…): os mesmos valores em HSL, para as telas em React (login, privacidade, `components/ui`).

Regras:

- Componente e tela nunca usam hex, rgb ou px de cor ou fonte soltos. Se faltar um valor, crie um token semântico.
- Nomes antigos (`--bordo`, `--ink-soft`, `--verde`…) existem só dentro de `.pmo-root`, como apelidos para os semânticos, porque o `pmo-app.js` ainda os usa. Código novo usa os nomes `--color-*`.
- Espaçamento: sempre a escala `--space-1` a `--space-10` (base de 4px).
- Raio cresce com a hierarquia: campo e aba `--radius-control` (6px), botão `--radius-button` (8px), painel `--radius-panel` (10px), cabeçalho do projeto `--radius-header` (12px), etiqueta `--radius-pill`.
- Sombra só no que flutua (toast, menus): `--shadow-overlay`. Painéis usam borda.

### Status

| Farol | Texto e etiqueta | Fundo da etiqueta | Luz (farol e pontos) |
| :--- | :--- | :--- | :--- |
| No prazo | `--color-status-ok` | `--color-status-ok-bg` | `--color-lamp-ok` |
| Atenção | `--color-status-warn` | `--color-status-warn-bg` | `--color-lamp-warn` |
| Atrasado | `--color-status-bad` | `--color-status-bad-bg` | `--color-lamp-bad` |
| A definir | `--color-status-none` | `--color-status-none-bg` | `--color-border-control` |

As cores "luz" são vivas e servem só para pontos e para o farol. Para texto, use as cores de status, que passam no contraste mínimo (4,5:1).

## Componentes

| Componente | Classe | Quando usar |
| :--- | :--- | :--- |
| Cabeçalho do projeto | `.proj-head` + `.farol` | Só no topo da tela de um projeto. |
| Fases | `ol.fases` com `li.feita` / `li.atual` | Logo abaixo do cabeçalho do projeto. |
| Painel | `.panel` + `h3` | Agrupar um assunto. Título em frase normal ("Riscos abertos"), nunca em maiúsculas. |
| Botão principal | `.btn.btn-primary` | Uma ação principal por tela. |
| Botão secundário | `.btn.btn-ghost` | Demais ações. |
| Aprovar / recusar | `.btn-approve` / `.btn-reject` | Só em fluxos de aprovação. |
| Etiqueta de farol | `.farol-pill.<verde/amarelo/vermelho/cinza>` | Status em listas e tabelas. |
| Abas | `.tabs` + `.tab.active` | Seções de um mesmo projeto. |
| Dados do projeto | `.meta-grid` + `.meta-box` (`.lbl` e `.val`) | Pares rótulo e valor. |

Utilitários (em `pmo-styles.js`, só valores da escala): `.flush`, `.num`, `.strong`, `.muted`, `.t-label`, `.t-small`, `.mt-2` a `.mt-5`, `.mb-2`, `.mb-4`, `.hstack`, `.spread`, `.grow`, `.scroll-x`, `.section-title`, `.check-row`, e larguras de campo em tabela (`.in-money`, `.in-pct`, `.in-date`, `.in-code`). Use-os no lugar de `style="..."`. Estilo inline só para valor calculado na hora, como a largura de uma barra.

Estados: todo controle tem `:hover`, `:focus-visible` (contorno bordô de 2px), desabilitado e, quando se aplica, selecionado (`.active`). Ao criar um componente, desenhe todos esses estados.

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
