export const PMO_STYLES = `
  /* Usa só os tokens do design system Oceano (src/index.css; regras em docs/design-system.md).
     Os nomes antigos abaixo (--ink-soft, --verde…) são apelidos usados pelo pmo-app.js:
     ficam só dentro de .pmo-root e apontam para os tokens semânticos. */
  .pmo-root{
    --bg:var(--color-page); --bg-soft:var(--color-surface-muted); --ink:var(--color-text); --ink-soft:var(--color-text-muted);
    --border:var(--color-border); --border-light:var(--color-border);
    --verde:var(--color-status-ok); --amarelo:var(--color-status-warn); --vermelho:var(--color-status-bad); --cinza:var(--color-status-none);
    --bs-primary:var(--color-primary); --bs-focus:color-mix(in srgb,var(--color-focus) 22%,transparent);
    --shadow-sm:none; --shadow:var(--shadow-overlay);
    --radius:var(--radius-panel); --radius-sm:var(--radius-control); --radius-lg:var(--radius-header);
  }
  .pmo-root *{box-sizing:border-box;}
  .pmo-root{margin:0;font:var(--text-body);color:var(--color-text);background:var(--color-page);-webkit-font-smoothing:antialiased;}
  .pmo-root #app{display:flex;min-height:100vh;background:var(--color-chrome);background-attachment:fixed;}
  .pmo-root :focus-visible{outline:2px solid var(--color-focus);outline-offset:2px;}

  /* ===== MOLDURA: BARRA SUPERIOR + MENU ===== */
  /* A moldura escura (tokens --color-chrome-*) envolve a tela; o conteúdo é uma folha clara com o canto arredondado. */
  .pmo-root .topo{display:none;}

  /* O menu redefine os tokens só dentro dele: tudo o que usa --color-* aqui sai claro sobre o marinho. */
  .pmo-root #sidebar{
    --color-surface:var(--color-chrome-surface); --color-surface-muted:var(--color-chrome-hover);
    --color-text:var(--color-chrome-text); --color-text-muted:var(--color-chrome-text-muted);
    --color-border:var(--color-chrome-border); --color-border-control:var(--color-chrome-control);
    --color-primary:var(--color-chrome-accent); --color-primary-soft:var(--color-chrome-active);
    --color-primary-soft-strong:var(--color-chrome-accent); --color-focus:var(--color-chrome-accent);
    width:256px;flex-shrink:0;background:transparent;color:var(--color-text);display:flex;flex-direction:column;position:sticky;top:0;height:100vh;
  }
  .pmo-root .brand{display:flex;align-items:center;justify-content:space-between;gap:var(--space-2);padding:var(--space-5) var(--space-3) var(--space-4) var(--space-5);}
  .pmo-root .brand-logo{height:32px;width:auto;max-width:100%;}
  .pmo-root #sidebar .logo-claro{display:none;} .pmo-root #sidebar .logo-escuro{display:inline-block;}
  .pmo-root .icone-btn{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;flex-shrink:0;border:0;border-radius:var(--radius-control);background:none;color:var(--color-text-muted);cursor:pointer;}
  .pmo-root .icone-btn:hover{background:var(--color-surface-muted);color:var(--color-text);}
  .pmo-root .icone-btn svg{width:18px;height:18px;transition:transform var(--motion-fast);}
  .pmo-root .menu-corpo{display:flex;flex-direction:column;flex:1;min-height:0;}
  .pmo-root nav{flex:1;min-height:0;overflow-y:auto;padding:var(--space-1) 0 var(--space-3);}

  .pmo-root .nav-item{display:flex;align-items:center;gap:var(--space-3);width:100%;padding:8px var(--space-5);border:0;border-left:3px solid transparent;background:none;font:var(--text-body);font-weight:600;color:var(--color-text-muted);cursor:pointer;text-align:left;position:relative;transition:background var(--motion-fast),color var(--motion-fast);}
  .pmo-root .nav-item:hover{background:var(--color-surface-muted);color:var(--color-text);}
  /* Selecionado: fundo azul, texto claro e traço ciano */
  .pmo-root .nav-item.active{background:var(--color-primary-soft);color:var(--color-text);border-left-color:var(--color-primary);font-weight:700;}
  .pmo-root .nav-item svg{width:18px;height:18px;flex-shrink:0;}
  .pmo-root .nav-item .rot{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  /* Contador de pendências: ciano (vermelho é só para atraso) */
  .pmo-root .nav-badge{min-width:22px;padding:0 7px;border-radius:var(--radius-pill);background:var(--color-chrome-accent);color:var(--color-chrome-on-accent);font:var(--text-small);font-weight:700;line-height:20px;text-align:center;}

  .pmo-root .nav-grupo{margin-top:var(--space-3);}
  .pmo-root .nav-grupo-tit{display:flex;align-items:center;justify-content:space-between;width:100%;padding:6px var(--space-4) 6px var(--space-5);border:0;background:none;font:var(--text-small);font-weight:700;color:var(--color-text-muted);cursor:pointer;text-align:left;}
  .pmo-root .nav-grupo-tit:hover{color:var(--color-text);}
  .pmo-root .nav-grupo-tit svg{width:14px;height:14px;transition:transform var(--motion-fast);}
  .pmo-root .nav-grupo.fechado .nav-grupo-tit svg{transform:rotate(-90deg);}
  .pmo-root .nav-grupo.fechado .nav-grupo-corpo{display:none;}
  /* Ícone do grupo e título do submenu: só no menu de ícones do computador */
  .pmo-root .nav-grupo-ico,.pmo-root .nav-grupo-flyout-tit{display:none;}

  .pmo-root .tree-item{display:flex;align-items:center;gap:9px;width:100%;padding:6px var(--space-5) 6px 34px;border:0;border-left:3px solid transparent;background:none;font:var(--text-label);color:var(--color-text);cursor:pointer;text-align:left;transition:background var(--motion-fast);}
  .pmo-root .tree-item:hover{background:var(--color-surface-muted);}
  .pmo-root .tree-item.active{background:var(--color-primary-soft);color:var(--color-text);border-left-color:var(--color-primary);font-weight:700;}
  .pmo-root .tree-item .nome{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .pmo-root .dot{width:8px;height:8px;border-radius:50%;flex-shrink:0;}
  .pmo-root .dot.verde{background:var(--color-lamp-ok);} .pmo-root .dot.amarelo{background:var(--color-lamp-warn);} .pmo-root .dot.vermelho{background:var(--color-lamp-bad);} .pmo-root .dot.cinza{background:var(--color-border-control);}
  .pmo-root .nav-busca{position:relative;margin:var(--space-1) var(--space-4) var(--space-2) var(--space-5);}
  .pmo-root .nav-busca svg{position:absolute;left:9px;top:50%;width:14px;height:14px;transform:translateY(-50%);color:var(--color-text-muted);pointer-events:none;}
  .pmo-root .nav-busca input[type="search"]{display:block;width:100%;padding:6px 10px 6px 30px;font:var(--text-label);border:1px solid var(--color-border-control);border-radius:var(--radius-control);background:var(--color-surface);color:var(--color-text);}
  .pmo-root .nav-subs{display:flex;flex-wrap:wrap;gap:0 var(--space-3);padding:2px var(--space-5) 0 34px;}
  .pmo-root .nav-sub,.pmo-root .nav-mais{border:0;background:none;padding:4px 0;font:var(--text-small);font-weight:600;cursor:pointer;text-align:left;}
  .pmo-root .nav-sub{color:var(--color-text-muted);text-decoration:underline;text-underline-offset:2px;}
  .pmo-root .nav-sub[aria-expanded="true"]{color:var(--color-text);}
  .pmo-root .nav-sub-lista{flex-basis:100%;margin:0 calc(var(--space-5) * -1) 0 -34px;}
  .pmo-root .nav-mais{color:var(--color-primary);padding:4px var(--space-5) 4px 34px;}
  .pmo-root .nav-vazio{font:var(--text-small);color:var(--color-text-muted);padding:4px var(--space-5) 4px 34px;}

  /* Conta: quem está usando, tema e sair (no computador, no canto direito da barra superior) */
  .pmo-root .user-box{display:flex;align-items:center;gap:var(--space-3);padding:var(--space-3) var(--space-3) var(--space-3) var(--space-4);border-top:1px solid var(--color-border);}
  .pmo-root .avatar{width:34px;height:34px;border-radius:50%;background:var(--color-chrome-accent);color:var(--color-chrome-on-accent);display:flex;align-items:center;justify-content:center;font:var(--text-label);font-weight:700;flex-shrink:0;}
  .pmo-root .user-box .quem{flex:1;min-width:0;}
  .pmo-root .user-box .name{font:var(--text-label);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .pmo-root .user-box .role{font:var(--text-small);color:var(--color-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .pmo-root .user-box .icone-btn+.icone-btn{margin-left:calc(var(--space-2) * -1);}

  /* Nome do item ao passar o mouse nos ícones soltos do menu */
  /* Mesmo visual do título do submenu dos grupos (.nav-grupo-flyout-tit), para todos os itens do menu de ícones serem iguais. */
  .pmo-root .nav-dica{position:fixed;z-index:60;transform:translateY(-50%);background:var(--color-chrome-surface);color:var(--color-chrome-title);font:var(--text-chrome-title);padding:var(--space-4) var(--space-5);border-radius:var(--radius-panel);white-space:nowrap;pointer-events:none;box-shadow:var(--shadow-flyout);}

  /* Computador: barra superior + menu de ícones; cada grupo abre um submenu ao passar o mouse ou com Tab */
  @media (min-width:861px){
    .pmo-root .topo{display:flex;align-items:center;gap:var(--space-4);position:sticky;top:0;z-index:20;height:var(--size-topbar);padding:0 var(--space-6);background:var(--color-chrome-top);}
    .pmo-root .topo-logo{height:36px;width:auto;}

    .pmo-root #app{min-height:calc(100vh - var(--size-topbar));}
    .pmo-root #sidebar{width:var(--size-rail);top:var(--size-topbar);height:calc(100vh - var(--size-topbar));z-index:30;}
    .pmo-root #sidebar .brand{display:none;}
    .pmo-root #sidebar nav{overflow:visible;padding-top:var(--space-4);}

    /* Ícones: itens soltos e títulos de grupo viram quadrados; o nome fica só para leitor de tela */
    .pmo-root #navContainer > .nav-item,.pmo-root #sidebar .nav-grupo-tit{justify-content:center;width:var(--size-rail-item);height:var(--size-rail-item);padding:0;margin:var(--space-1) auto;border:0;border-radius:var(--radius-card);color:var(--color-chrome-text);position:relative;}
    .pmo-root #navContainer > .nav-item svg,.pmo-root #sidebar .nav-grupo-ico svg{width:22px;height:22px;}
    .pmo-root #navContainer > .nav-item .rot,.pmo-root #sidebar .nav-grupo-nome{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}
    .pmo-root #sidebar .nav-grupo-tit > svg{display:none;}
    .pmo-root #sidebar .nav-grupo-ico{display:flex;}
    .pmo-root #sidebar .nav-grupo{position:relative;margin-top:0;}
    .pmo-root #navContainer > .nav-item .nav-badge{position:absolute;top:2px;right:0;min-width:18px;padding:0 4px;font-size:10px;line-height:16px;}
    /* Ativo (ou grupo que contém a tela atual): fundo azul e traço ciano encostado na borda do menu */
    .pmo-root #navContainer > .nav-item.active,.pmo-root #sidebar .nav-grupo:has(.active) > .nav-grupo-tit,
    .pmo-root #sidebar .nav-grupo:hover > .nav-grupo-tit,.pmo-root #sidebar .nav-grupo:focus-within > .nav-grupo-tit{background:var(--color-chrome-active);}
    .pmo-root #navContainer > .nav-item.active::before,.pmo-root #sidebar .nav-grupo:has(.active) > .nav-grupo-tit::before{content:"";position:absolute;left:calc(var(--space-4) * -1);top:var(--space-2);bottom:var(--space-2);width:4px;border-radius:0 4px 4px 0;background:var(--color-chrome-accent);}

    /* Submenu: aberto ou fechado no celular, aqui sempre aparece ao lado do ícone */
    .pmo-root #sidebar .nav-grupo .nav-grupo-corpo{display:none;position:absolute;left:68px;top:calc(var(--space-2) * -1);width:300px;max-height:calc(100vh - var(--size-topbar) - var(--space-8));overflow-y:auto;padding:var(--space-5) var(--space-2) var(--space-4);background:var(--color-chrome-surface);border-radius:var(--radius-panel);box-shadow:var(--shadow-flyout);}
    .pmo-root #sidebar .nav-grupo:hover .nav-grupo-corpo,.pmo-root #sidebar .nav-grupo:focus-within .nav-grupo-corpo{display:block;}
    .pmo-root #sidebar .nav-grupo-flyout-tit{display:block;padding:0 var(--space-4) var(--space-3);font:var(--text-chrome-title);color:var(--color-chrome-title);}
    .pmo-root #sidebar .nav-grupo-corpo .nav-item{border-left:0;border-radius:var(--radius-control);padding:10px var(--space-4);font-weight:700;color:var(--color-chrome-text);}
    .pmo-root #sidebar .nav-grupo-corpo .tree-item{border-left:0;border-radius:var(--radius-control);padding-left:var(--space-4);}
    .pmo-root #sidebar .nav-grupo-corpo .nav-busca{margin-left:var(--space-4);margin-right:var(--space-4);}
    .pmo-root #sidebar .nav-grupo-corpo .nav-subs,.pmo-root #sidebar .nav-grupo-corpo .nav-mais,.pmo-root #sidebar .nav-grupo-corpo .nav-vazio{padding-left:var(--space-4);}
    .pmo-root #sidebar .nav-grupo-corpo .nav-sub-lista{margin:0 calc(var(--space-5) * -1) 0 calc(var(--space-4) * -1);}

    .pmo-root #sidebar .user-box{position:fixed;top:0;right:var(--space-6);height:var(--size-topbar);max-width:360px;padding:0 0 0 var(--space-4);border-top:0;border-left:1px solid var(--color-chrome-divider);}
  }

  /* ===== ÁREA PRINCIPAL ===== */
  .pmo-root #main{flex:1;min-width:0;padding:var(--space-8) var(--space-10) 60px;background:var(--color-page);}
  @media (min-width:861px){ .pmo-root #main{border-top-left-radius:var(--radius-sheet);min-height:calc(100vh - var(--size-topbar));} }
  .pmo-root .view-title{font:var(--text-display);letter-spacing:-.015em;margin:0 0 var(--space-1);}
  .pmo-root .view-sub{font:var(--text-body);color:var(--color-text-muted);margin:0 0 var(--space-6);}

  .pmo-root .panel{background:var(--color-surface);border:1px solid var(--color-border);border-radius:var(--radius-panel);padding:var(--space-6);margin-bottom:var(--space-4);}
  .pmo-root .panel h3{font:var(--text-heading);color:var(--color-text);margin:0 0 var(--space-4);}

  /* ===== DASHBOARD ===== */
  .pmo-root .legend{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:var(--space-3);}
  .pmo-root .legend li{display:flex;align-items:center;gap:var(--space-2);}
  .pmo-root .muted{color:var(--color-text-muted);}
  .pmo-root .doc-row.clickable{cursor:pointer;border-radius:var(--radius-control);padding-left:var(--space-2);padding-right:var(--space-2);margin:0 calc(var(--space-2) * -1);}
  .pmo-root .doc-row.clickable:hover{background:var(--color-surface-muted);}

  /* ===== UTILITÁRIOS (só valores da escala; nada de estilo inline nas telas) ===== */
  .pmo-root .flush,.pmo-root .panel h3.flush{margin:0;}
  .pmo-root .num,.pmo-root table.list .num{text-align:right;}
  .pmo-root .strong{font-weight:700;}
  .pmo-root .center{text-align:center;}
  .pmo-root .nowrap{white-space:nowrap;}
  .pmo-root .pre{white-space:pre-wrap;}
  .pmo-root .grow{flex:1;min-width:0;}
  .pmo-root .hidden{display:none;}
  .pmo-root .scroll-x{overflow-x:auto;}
  .pmo-root .t-label{font:var(--text-label);}
  .pmo-root .t-small{font:var(--text-small);}
  .pmo-root .t-plain{font-weight:400;color:var(--color-text-muted);}
  .pmo-root .mt-2{margin-top:var(--space-2);} .pmo-root .mt-3{margin-top:var(--space-3);} .pmo-root .mt-4{margin-top:var(--space-4);} .pmo-root .mt-5{margin-top:var(--space-5);}
  .pmo-root .mb-2{margin-bottom:var(--space-2);}
  .pmo-root .hstack{display:flex;align-items:center;gap:var(--space-2);}
  .pmo-root .hstack.wrap{flex-wrap:wrap;}
  .pmo-root .hstack.end{align-items:flex-end;}
  .pmo-root .spread{display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);}
  .pmo-root .section-title,.pmo-root .panel .section-title{font:var(--text-heading);color:var(--color-text);margin:var(--space-6) 0 var(--space-3);}
  .pmo-root .empty.left{text-align:left;padding:var(--space-1) 0;}
  .pmo-root .mb-4{margin-bottom:var(--space-4);}
  .pmo-root .accent{color:var(--color-primary);}
  .pmo-root .readonly-val{font:var(--text-body);padding:var(--space-2) 0;color:var(--color-text);}
  .pmo-root .check-group{display:flex;flex-wrap:wrap;gap:var(--space-4);font:var(--text-label);}
  .pmo-root label.check-row,.pmo-root .check-row{display:flex;align-items:center;gap:var(--space-2);font:var(--text-label);color:var(--color-text);}
  .pmo-root .check-row input{width:auto;}
  .pmo-root .pending-icon{width:64px;height:64px;border-radius:50%;background:var(--color-primary-soft);color:var(--color-primary);display:flex;align-items:center;justify-content:center;margin:0 auto var(--space-6);}
  /* Campos dentro de tabelas */
  .pmo-root table select{width:auto;min-width:7.5rem;}
  .pmo-root input.in-money{width:7rem;} .pmo-root input.in-pct{width:4.5rem;} .pmo-root input.in-date{width:8.5rem;}
  .pmo-root input.in-code{width:6rem;} .pmo-root .in-short{width:4.5rem;} .pmo-root .in-tiny{width:3.5rem;}
  .pmo-root .in-auto{width:auto;} .pmo-root .in-full{width:100%;}
  .pmo-root .is-disabled{opacity:.5;cursor:not-allowed;}
  .pmo-root .info-lines{line-height:1.9;}
  .pmo-root .info-lines b{font-weight:600;}

  /* ===== CABEÇALHO DO PROJETO (elemento-assinatura: o farol) ===== */
  .pmo-root .proj-head{display:flex;gap:var(--space-5);align-items:center;background:var(--color-surface);border:1px solid var(--color-border);border-radius:var(--radius-header);padding:var(--space-5) var(--space-6);}
  .pmo-root .proj-head .titulo{flex:1;min-width:0;}
  .pmo-root .proj-head .view-title{margin:0;overflow-wrap:anywhere;}
  .pmo-root .proj-head .resumo{color:var(--color-text-muted);margin-top:2px;}
  .pmo-root .proj-head .farol-txt{font:var(--text-label);font-weight:600;}
  .pmo-root .farol{display:flex;flex-direction:column;gap:6px;background:var(--color-lamp-housing);padding:8px 7px;border-radius:12px;flex-shrink:0;}
  .pmo-root .farol span{width:16px;height:16px;border-radius:50%;background:var(--color-lamp-off);}
  .pmo-root .farol .on.vermelho{background:var(--color-lamp-bad);box-shadow:0 0 10px var(--color-lamp-bad);}
  .pmo-root .farol .on.amarelo{background:var(--color-lamp-warn);box-shadow:0 0 10px var(--color-lamp-warn);}
  .pmo-root .farol .on.verde{background:var(--color-lamp-ok);box-shadow:0 0 10px var(--color-lamp-ok);}
  .pmo-root .fases{display:flex;gap:var(--space-1);margin:var(--space-3) 0 var(--space-4);padding:0;list-style:none;}
  .pmo-root .fases li{flex:1;padding:var(--space-2) var(--space-3);border-radius:var(--radius-control);background:var(--color-surface);border:1px solid var(--color-border);font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .fases li.feita{background:var(--color-primary-soft);border-color:transparent;color:var(--color-primary);}
  .pmo-root .fases li.atual{background:var(--color-primary);border-color:var(--color-primary);color:var(--color-on-primary);font-weight:600;}

  .pmo-root table.list{width:100%;border-collapse:collapse;font:var(--text-body);}
  .pmo-root table.list th{text-align:left;font:var(--text-label);color:var(--color-text-muted);border-bottom:1px solid var(--color-border-control);padding:0 var(--space-3) var(--space-2);}
  .pmo-root table.list td{padding:var(--space-3);border-bottom:1px solid var(--color-border);vertical-align:middle;}
  .pmo-root table.list tr:last-child td{border-bottom:none;}
  .pmo-root table.list tr.clickable:hover{background:var(--color-surface-muted);cursor:pointer;}
  .pmo-root .farol-pill{display:inline-flex;align-items:center;gap:6px;font:var(--text-small);font-weight:600;padding:3px 10px;border-radius:var(--radius-pill);background:var(--color-status-none-bg);color:var(--color-status-none);}
  .pmo-root .farol-pill .dot{width:8px;height:8px;}
  .pmo-root .farol-pill.verde{color:var(--color-status-ok);background:var(--color-status-ok-bg);} .pmo-root .farol-pill.amarelo{color:var(--color-status-warn);background:var(--color-status-warn-bg);} .pmo-root .farol-pill.vermelho{color:var(--color-status-bad);background:var(--color-status-bad-bg);}

  .pmo-root .gauge-wrap{display:flex;flex-direction:column;align-items:center;gap:6px;}
  .pmo-root .gauge-wrap .g-label{font:var(--text-label);font-weight:700;}

  /* ===== BOTÕES ===== */
  .pmo-root .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid transparent;border-radius:var(--radius-button);padding:9px var(--space-4);font:var(--text-body);font-weight:700;cursor:pointer;transition:color var(--motion-fast),background-color var(--motion-fast),border-color var(--motion-fast);}
  .pmo-root .btn:disabled{opacity:.55;cursor:not-allowed;}
  .pmo-root .btn-primary{background:var(--color-primary);color:var(--color-on-primary);border-color:var(--color-primary);} .pmo-root .btn-primary:hover{background:var(--color-primary-hover);border-color:var(--color-primary-hover);}
  .pmo-root .btn-ghost{background:var(--color-surface);color:var(--color-text);border-color:var(--color-border-control);} .pmo-root .btn-ghost:hover{background:var(--color-surface-muted);}
  .pmo-root .btn-approve{background:var(--color-status-ok);color:var(--color-on-primary);border-color:var(--color-status-ok);} .pmo-root .btn-approve:hover{filter:brightness(.92);}
  .pmo-root .btn-reject{background:var(--color-surface);color:var(--color-status-bad);border-color:var(--color-status-bad);} .pmo-root .btn-reject:hover{background:var(--color-status-bad-bg);}
  .pmo-root .btn-sm{padding:6px var(--space-3);font:var(--text-label);font-weight:600;border-radius:var(--radius-control);}

  /* ===== CAMPOS ===== */
  .pmo-root .field{margin-bottom:var(--space-4);}
  .pmo-root label{display:block;font:var(--text-label);font-weight:600;color:var(--color-text);margin-bottom:6px;}
  .pmo-root label .req{color:var(--color-status-bad);}
  .pmo-root input[type="text"],.pmo-root input[type="search"],.pmo-root input[type="email"],.pmo-root input[type="number"],.pmo-root input[type="date"],.pmo-root input[type="password"],.pmo-root select,.pmo-root textarea,.pmo-root .bs-select{
    display:block;width:100%;padding:var(--space-2) var(--space-3);font:var(--text-body);color:var(--color-text);background-color:var(--color-surface);
    border:1px solid var(--color-border-control);border-radius:var(--radius-control);transition:border-color var(--motion-fast),box-shadow var(--motion-fast);
  }
  .pmo-root input::placeholder,.pmo-root textarea::placeholder{color:var(--color-text-muted);}
  .pmo-root input:focus,.pmo-root select:focus,.pmo-root textarea:focus,.pmo-root .bs-select:focus{border-color:var(--color-focus);outline:0;box-shadow:0 0 0 3px var(--bs-focus);}
  .pmo-root input:disabled,.pmo-root select:disabled,.pmo-root textarea:disabled,.pmo-root .bs-select:disabled{background-color:var(--color-surface-muted);color:var(--color-text-muted);}
  .pmo-root select,.pmo-root .bs-select{
    appearance:none;-webkit-appearance:none;-moz-appearance:none;
    background-image:url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%235B616B' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m2 5 6 6 6-6'/%3e%3c/svg%3e");
    background-repeat:no-repeat;background-position:right var(--space-3) center;background-size:14px 10px;padding-right:2.25rem;
  }
  .pmo-root textarea{resize:vertical;min-height:74px;}
  .pmo-root .row2{display:grid;grid-template-columns:1fr 1fr;gap:var(--space-4);}


  .pmo-root .req-card{border:1px solid var(--color-border);border-radius:var(--radius-panel);padding:var(--space-4) var(--space-5);margin-bottom:var(--space-4);background:var(--color-surface);}
  .pmo-root .req-card .req-top{display:flex;justify-content:space-between;align-items:flex-start;gap:var(--space-3);}
  .pmo-root .req-card .req-nome{font:var(--text-heading);}
  .pmo-root .req-card .req-meta{font:var(--text-small);color:var(--color-text-muted);margin-top:3px;}
  .pmo-root .req-card .req-body{margin-top:var(--space-3);line-height:1.6;}
  .pmo-root .req-card .req-body b{color:var(--color-text);}
  .pmo-root .req-actions{display:flex;gap:10px;margin-top:var(--space-4);}

  .pmo-root .empty{color:var(--color-text-muted);padding:var(--space-6) 0;text-align:center;}

  .pmo-root .detail-head{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--space-6);}
  .pmo-root .detail-head .codigo{font:var(--text-label);color:var(--color-text-muted);margin-top:2px;}
  .pmo-root .meta-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--space-4) var(--space-5);margin-bottom:var(--space-5);}
  .pmo-root .meta-box{padding:0;}
  .pmo-root .meta-box .lbl{font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .meta-box .val{font:var(--text-body);font-weight:600;margin-top:2px;}

  .pmo-root .tabs{display:flex;gap:2px;border-bottom:1px solid var(--color-border);margin-bottom:var(--space-5);flex-wrap:wrap;}
  .pmo-root .tab{padding:10px var(--space-4);font:var(--text-body);font-weight:600;cursor:pointer;color:var(--color-text-muted);border-bottom:2px solid transparent;margin-bottom:-1px;transition:color var(--motion-fast);}
  .pmo-root .tab:hover{color:var(--color-text);}
  .pmo-root .tab.active{color:var(--color-primary);border-bottom-color:var(--color-primary);}

  .pmo-root .doc-row{display:flex;justify-content:space-between;align-items:center;padding:var(--space-3) 0;border-bottom:1px solid var(--color-border);}
  .pmo-root .doc-row:last-child{border-bottom:none;}
  .pmo-root .doc-row .doc-name{font-weight:600;}
  .pmo-root .doc-link{color:var(--color-primary);text-decoration:underline;text-underline-offset:2px;}
  .pmo-root .doc-link:hover{color:var(--color-primary-hover);}
  .pmo-root .doc-row .doc-meta{color:var(--color-text-muted);font:var(--text-small);}

  .pmo-root .phase-row{display:grid;grid-template-columns:34px 1fr 110px;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--color-border);}
  .pmo-root .phase-row:last-child{border-bottom:none;}
  .pmo-root .phase-badge{font:var(--text-small);font-weight:600;padding:3px 10px;border-radius:var(--radius-pill);text-align:center;}
  .pmo-root .phase-badge.concluido{background:var(--color-status-ok-bg);color:var(--color-status-ok);}
  .pmo-root .phase-badge.andamento{background:var(--color-status-warn-bg);color:var(--color-status-warn);}
  .pmo-root .phase-badge.naoiniciado{background:var(--color-status-none-bg);color:var(--color-status-none);}
  .pmo-root .phase-badge.atrasado{background:var(--color-status-bad-bg);color:var(--color-status-bad);}

  /* Papéis (papeis.js): aviso do modo visitante, tela de acesso bloqueado e etiqueta do papel na lista de usuários */
  .pmo-root .aviso-visitante{margin-bottom:var(--space-4);padding:var(--space-3) var(--space-4);border:1px solid var(--color-primary);border-radius:var(--radius-card);background:var(--color-primary-soft);font:var(--text-small);color:var(--color-text);}
  .pmo-root .bloqueado{max-width:520px;margin:var(--space-10) auto;padding:var(--space-8);border:1px solid var(--color-border);border-radius:var(--radius-panel);background:var(--color-surface);text-align:center;}
  .pmo-root .bloqueado h1{margin:0 0 var(--space-3);font:var(--text-display);}
  .pmo-root .bloqueado p{margin:0 0 var(--space-5);color:var(--color-text-muted);line-height:1.6;}
  .pmo-root .papel-tag{display:inline-block;padding:var(--space-1) var(--space-2);border-radius:var(--radius-pill);font:var(--text-small);font-weight:700;line-height:1;white-space:nowrap;background:var(--color-surface-muted);color:var(--color-text);}
  .pmo-root .papel-tag.admin{background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root .papel-tag.visitante{background:var(--color-status-warn-bg);color:var(--color-status-warn);}

  /* Tela Configuração (configuracao.js): empresas, aprovadores do aumento de custo e limites do farol */
  .pmo-root .cf-pag{max-width:1080px;}
  .pmo-root .cf-cab{margin-bottom:var(--space-5);} .pmo-root .cf-cab .view-title{margin:0;}
  .pmo-root .cf-sec{margin-bottom:var(--space-4);}
  .pmo-root .cf-sec-t{display:flex;align-items:center;gap:var(--space-3);margin:0 0 var(--space-4);font:var(--text-heading);}
  .pmo-root .cf-ico{display:grid;place-items:center;flex-shrink:0;width:36px;height:36px;border-radius:var(--radius-control);background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root .cf-ico svg{width:18px;height:18px;}
  .pmo-root .cf-chips{display:flex;flex-wrap:wrap;gap:var(--space-2);align-items:center;}
  .pmo-root .cf-chip{display:inline-flex;align-items:center;gap:var(--space-1);padding:var(--space-1) var(--space-1) var(--space-1) var(--space-3);border:1px solid var(--color-border-control);border-radius:var(--radius-pill);font-weight:600;}
  .pmo-root .cf-chip button{display:grid;place-items:center;width:24px;height:24px;border:0;border-radius:50%;background:none;color:var(--color-text-muted);cursor:pointer;}
  .pmo-root .cf-chip button:hover{background:var(--color-status-bad-bg);color:var(--color-status-bad);} .pmo-root .cf-chip button:focus-visible{outline:2px solid var(--color-focus);}
  .pmo-root .cf-chip button svg{width:14px;height:14px;}
  .pmo-root .cf-add{display:inline-flex;gap:var(--space-2);align-items:center;} .pmo-root .cf-add input{width:200px;} .pmo-root .cf-add .btn svg{width:16px;height:16px;}
  .pmo-root .cf-aprov{list-style:none;margin:0;padding:0;}
  .pmo-root .cf-aprov li{display:grid;grid-template-columns:64px 200px minmax(0,1fr);gap:var(--space-3);align-items:center;padding:var(--space-2) 0;border-bottom:1px solid var(--color-border);}
  .pmo-root .cf-aprov li:last-child{border-bottom:0;}
  .pmo-root .cf-fase{font:var(--text-small);font-weight:700;color:var(--color-text-muted);}
  .pmo-root .cf-sel-wrap{position:relative;min-width:0;}
  .pmo-root .cf-sel{display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);width:100%;min-height:52px;padding:var(--space-1) var(--space-3);border:1px solid var(--color-border-control);border-radius:var(--radius-control);background:var(--color-surface);text-align:left;color:var(--color-text);font:inherit;cursor:pointer;}
  .pmo-root .cf-sel:hover,.pmo-root .cf-sel[aria-expanded="true"]{border-color:var(--color-primary);} .pmo-root .cf-sel:focus-visible{outline:2px solid var(--color-focus);outline-offset:2px;}
  .pmo-root .cf-sel > svg{flex-shrink:0;width:18px;height:18px;color:var(--color-text-muted);}
  .pmo-root .cf-pessoa{display:flex;align-items:center;gap:var(--space-2);min-width:0;} .pmo-root .cf-pessoa b{margin-right:var(--space-2);}
  .pmo-root .cf-pessoa small{display:block;font:var(--text-small);color:var(--color-text-muted);overflow-wrap:anywhere;}
  .pmo-root .cf-av{display:grid;place-items:center;flex-shrink:0;width:28px;height:28px;border-radius:50%;background:var(--color-primary-soft);color:var(--color-primary);font:var(--text-small);font-weight:800;}
  .pmo-root .cf-vazio{font:var(--text-small);font-weight:700;color:var(--color-status-bad);}
  .pmo-root .cf-tag{display:inline-block;padding:var(--space-1) var(--space-2);border-radius:var(--radius-pill);font:var(--text-small);font-weight:700;line-height:1;vertical-align:middle;}
  .pmo-root .cf-tag.atencao{background:var(--color-status-warn-bg);color:var(--color-status-warn);} .pmo-root .cf-tag.ruim{background:var(--color-status-bad-bg);color:var(--color-status-bad);}
  .pmo-root .cf-menu{position:absolute;top:calc(100% + var(--space-1));right:0;left:0;z-index:30;display:grid;gap:var(--space-1);max-height:340px;overflow-y:auto;padding:var(--space-3);border:1px solid var(--color-border);border-radius:var(--radius-card);background:var(--color-surface);box-shadow:var(--shadow-overlay);}
  .pmo-root .cf-menu .proj-busca{flex:none;}
  .pmo-root .cf-opcao,.pmo-root .cf-limpar{display:flex;align-items:center;padding:var(--space-2);border:0;border-radius:var(--radius-control);background:none;text-align:left;color:var(--color-text);font:inherit;cursor:pointer;}
  .pmo-root .cf-opcao:hover,.pmo-root .cf-opcao:focus-visible,.pmo-root .cf-opcao.atual{background:var(--color-primary-soft);outline:none;}
  .pmo-root .cf-limpar{font:var(--text-small);font-weight:700;color:var(--color-status-bad);} .pmo-root .cf-limpar:hover{background:var(--color-status-bad-bg);}
  .pmo-root .cf-menu-vazio{margin:0;padding:var(--space-2);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .cf-farois{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-6);}
  .pmo-root .cf-farol h4{margin:0 0 var(--space-3);font:var(--text-body);font-weight:700;}
  .pmo-root .cf-nums{display:flex;flex-wrap:wrap;gap:var(--space-3);margin-bottom:var(--space-3);}
  .pmo-root .cf-num{display:grid;gap:var(--space-1);font:var(--text-label);font-weight:700;color:var(--color-text-muted);}
  .pmo-root .cf-num .rk-din input{width:80px;border:0;box-shadow:none;text-align:right;}
  .pmo-root .cf-num .rk-din > span:last-child{padding:0 var(--space-3) 0 var(--space-1);}
  .pmo-root .cf-regua{display:flex;border-radius:var(--radius-control);overflow:hidden;font:var(--text-small);font-weight:700;}
  .pmo-root .cf-regua span{padding:var(--space-2);text-align:center;white-space:nowrap;}
  .pmo-root .cf-regua .verde{background:var(--color-status-ok-bg);color:var(--color-status-ok);} .pmo-root .cf-regua .amarelo{background:var(--color-status-warn-bg);color:var(--color-status-warn);} .pmo-root .cf-regua .vermelho{background:var(--color-status-bad-bg);color:var(--color-status-bad);}
  .pmo-root .cf-rodape{position:sticky;bottom:var(--space-4);z-index:20;display:flex;flex-wrap:wrap;gap:var(--space-3);align-items:center;justify-content:flex-end;padding:var(--space-3) var(--space-4);border:1px solid var(--color-border);border-radius:var(--radius-card);background:var(--color-surface);box-shadow:var(--shadow-overlay);}
  .pmo-root .cf-rodape[hidden]{display:none;} .pmo-root .cf-rodape span{margin-right:auto;font:var(--text-small);font-weight:700;color:var(--color-status-warn);}
  @media (max-width:860px){ .pmo-root .cf-aprov li{grid-template-columns:auto minmax(0,1fr);} .pmo-root .cf-aprov .cf-sel-wrap{grid-column:1/-1;} .pmo-root .cf-farois{grid-template-columns:minmax(0,1fr);} }
  @media (max-width:640px){ .pmo-root .cf-add,.pmo-root .cf-add input{width:100%;} .pmo-root .cf-regua span{white-space:normal;} }

  /* Tela Projetos (projetos-lista.js): abas de status, rótulo do menu e troca rápida no cabeçalho do projeto */
  .pmo-root .proj-abas{margin-bottom:var(--space-4);}
  .pmo-root button.tab{border:0;border-bottom:2px solid transparent;background:none;font:var(--text-body);font-weight:600;}
  .pmo-root button.tab.active{border-bottom-color:var(--color-primary);}
  .pmo-root button.tab:focus-visible{outline:2px solid var(--color-focus);outline-offset:-2px;border-radius:var(--radius-control);}
  .pmo-root .proj-aba-n{margin-left:var(--space-1);font-weight:400;color:var(--color-text-muted);}
  .pmo-root .nav-rotulo{padding:var(--space-1) var(--space-5) var(--space-1) 34px;font:var(--text-small);font-weight:700;color:var(--color-chrome-text-muted);}
  .pmo-root #sidebar .nav-grupo-corpo .nav-rotulo{padding-left:var(--space-4);}
  .pmo-root .troca{position:relative;}
  .pmo-root .troca-bt{display:inline-flex;align-items:center;gap:var(--space-2);max-width:100%;margin-left:calc(var(--space-2) * -1);padding:var(--space-1) var(--space-2);border:1px solid transparent;border-radius:var(--radius-control);background:none;color:var(--color-text);text-align:left;cursor:pointer;}
  .pmo-root .troca-bt:hover,.pmo-root .troca-bt[aria-expanded="true"]{border-color:var(--color-border-control);background:var(--color-surface);}
  .pmo-root .troca-bt:focus-visible{outline:2px solid var(--color-focus);outline-offset:2px;}
  .pmo-root .troca-bt .view-title{min-width:0;}
  .pmo-root .troca-bt svg{flex-shrink:0;width:20px;height:20px;color:var(--color-text-muted);}
  .pmo-root .troca-menu{position:absolute;top:calc(100% + var(--space-2));left:calc(var(--space-2) * -1);z-index:30;width:min(440px, calc(100vw - var(--space-8)));display:grid;gap:var(--space-2);padding:var(--space-3);border:1px solid var(--color-border);border-radius:var(--radius-card);background:var(--color-surface);box-shadow:var(--shadow-overlay);}
  .pmo-root .troca-menu .proj-busca{flex:none;}
  .pmo-root .troca-menu h2{margin:var(--space-1) 0 0;padding:0 var(--space-2);font:var(--text-small);font-weight:700;color:var(--color-text-muted);}
  .pmo-root .troca-lista{list-style:none;margin:0;padding:0;display:grid;gap:2px;max-height:320px;overflow-y:auto;}
  .pmo-root .troca-item{display:grid;grid-template-columns:10px minmax(0,1fr);gap:var(--space-3);align-items:start;width:100%;padding:var(--space-2);border:0;border-radius:var(--radius-control);background:none;text-align:left;color:var(--color-text);font:inherit;cursor:pointer;}
  .pmo-root .troca-item:hover,.pmo-root .troca-item:focus-visible{background:var(--color-primary-soft);outline:none;}
  .pmo-root .troca-item .dot{margin-top:6px;} .pmo-root .troca-item b{display:block;font-weight:600;overflow-wrap:anywhere;} .pmo-root .troca-item small{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .troca-vazio{margin:0;padding:var(--space-2);font:var(--text-small);color:var(--color-text-muted);}
  /* No celular o menu ocupa a largura do cabeçalho do projeto, para não passar da tela */
  @media (max-width:640px){ .pmo-root .proj-head{position:relative;} .pmo-root .troca{position:static;} .pmo-root .troca-menu{left:var(--space-3);right:var(--space-3);width:auto;} }
  .pmo-root .troca-todos{justify-self:start;padding:var(--space-2);border:0;background:none;font:var(--text-label);font-weight:700;color:var(--color-primary);cursor:pointer;text-decoration:underline;text-underline-offset:2px;}

  /* Aba Diário de bordo (projeto-diario.js): caixa de registro, filtros e linha do tempo por dia */
  .pmo-root .dj-novo{display:grid;gap:var(--space-3);padding:var(--space-4);border-radius:var(--radius-card);background:var(--color-card);}
  .pmo-root .dj-novo label,.pmo-root .dj-edit label{display:grid;gap:var(--space-1);font:var(--text-label);font-weight:700;color:var(--color-text-muted);}
  .pmo-root .dj-novo textarea,.pmo-root .dj-edit textarea{width:100%;resize:vertical;font:var(--text-body);color:var(--color-text);}
  .pmo-root .dj-novo-linha{display:flex;gap:var(--space-3);align-items:flex-end;flex-wrap:wrap;}
  .pmo-root .dj-novo-linha input[type="date"]{width:170px;} .pmo-root .dj-novo-linha select{min-width:200px;}
  .pmo-root .dj-novo-linha > .btn{margin-left:auto;}
  .pmo-root .dj-vazio{margin-top:var(--space-4);}
  .pmo-root .dj-tag{display:inline-block;padding:var(--space-1) var(--space-2);line-height:1;border-radius:var(--radius-pill);font:var(--text-small);font-weight:700;background:var(--color-surface-muted);color:var(--color-text);white-space:nowrap;}
  .pmo-root .dj-tag.dec{background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root .dj-tag.seg{background:var(--color-status-bad-bg);color:var(--color-status-bad);}
  .pmo-root .dj-tag.cro{background:var(--color-status-warn-bg);color:var(--color-status-warn);}
  .pmo-root .dj-tag.vazio{background:none;border:1px dashed var(--color-border-control);color:var(--color-text-muted);font-weight:400;}
  .pmo-root .dj-busca{display:flex;align-items:center;gap:var(--space-2);padding:0 var(--space-3);border:1px solid var(--color-border-control);border-radius:var(--radius-control);background:var(--color-surface);}
  .pmo-root .dj-busca:focus-within{border-color:var(--color-focus);box-shadow:0 0 0 3px var(--bs-focus);}
  .pmo-root .dj-busca svg{width:16px;height:16px;flex-shrink:0;color:var(--color-text-muted);}
  .pmo-root .dj-busca input{border:0;box-shadow:none;padding-left:0;width:220px;background:none;}
  .pmo-root .dj-dia{position:relative;margin-left:var(--space-2);padding:0 0 var(--space-4) var(--space-6);border-left:2px solid var(--color-border);}
  .pmo-root .dj-dia h4{position:relative;margin:0 0 var(--space-2);font:var(--text-label);font-weight:800;color:var(--color-text-muted);}
  .pmo-root .dj-dia h4::before{content:"";position:absolute;left:calc(-1 * var(--space-6) - 7px);top:2px;width:12px;height:12px;border-radius:50%;background:var(--color-surface);border:2px solid var(--color-primary);}
  .pmo-root .dj-item{margin-bottom:var(--space-2);padding:var(--space-3) var(--space-4);border:1px solid var(--color-border);border-radius:var(--radius-card);background:var(--color-surface);}
  .pmo-root .dj-item.editando{background:var(--color-primary-soft);border-color:var(--color-primary);}
  .pmo-root .dj-item-cab{display:flex;align-items:center;gap:var(--space-3);flex-wrap:wrap;}
  .pmo-root .dj-quem{font:var(--text-small);font-weight:700;color:var(--color-text-muted);}
  .pmo-root .dj-acoes{margin-left:auto;display:flex;gap:var(--space-4);}
  @media (hover:hover){ .pmo-root .dj-acoes{opacity:0;transition:opacity var(--motion-fast);} .pmo-root .dj-item:hover .dj-acoes,.pmo-root .dj-acoes:focus-within{opacity:1;} }
  .pmo-root .dj-corpo p{margin:var(--space-2) 0 0;line-height:1.55;overflow-wrap:anywhere;}
  .pmo-root .dj-edit{display:grid;gap:var(--space-3);}
  .pmo-root .dj-edit-acoes{margin-left:auto;display:flex;gap:var(--space-3);align-items:center;flex-wrap:wrap;}
  @media (max-width:640px){
    .pmo-root .dj-novo-linha > label,.pmo-root .dj-novo-linha input[type="date"],.pmo-root .dj-novo-linha select{width:100%;min-width:0;}
    .pmo-root .dj-novo-linha > .btn{width:100%;margin-left:0;}
    .pmo-root .dj-busca,.pmo-root .dj-busca input{width:100%;} .pmo-root .rk-cab-dir{width:100%;}
    .pmo-root .dj-dia{margin-left:var(--space-1);padding-left:var(--space-4);}
    .pmo-root .dj-dia h4::before{left:calc(-1 * var(--space-4) - 7px);}
    .pmo-root .dj-edit-acoes{margin-left:0;width:100%;justify-content:flex-end;}
  }

  .pmo-root .artefato-card{border:1px solid var(--color-border);border-radius:var(--radius-panel);padding:var(--space-4) var(--space-5);margin-bottom:14px;background:var(--color-surface);}
  .pmo-root .artefato-card .a-top{display:flex;justify-content:space-between;font:var(--text-heading);align-items:center;}
  .pmo-root .artefato-card .a-code{font:var(--text-small);color:var(--color-text-muted);font-weight:600;background:var(--color-surface-muted);padding:3px 9px;border-radius:var(--radius-pill);}
  .pmo-root .artefato-card .a-desc{color:var(--color-text-muted);margin-top:var(--space-2);line-height:1.55;}

  .pmo-root .toast{position:fixed;bottom:28px;right:28px;background:var(--color-text);color:var(--color-surface);padding:14px 22px;border-radius:var(--radius-button);font:var(--text-body);font-weight:600;box-shadow:var(--shadow-overlay);opacity:0;transform:translateY(12px);transition:opacity .25s,transform .25s;pointer-events:none;z-index:50;}
  .pmo-root .toast.show{opacity:1;transform:translateY(0);pointer-events:auto;}
  .pmo-root .toast{display:flex;align-items:center;gap:var(--space-4);}
  .pmo-root .toast-acao{border:0;background:none;padding:var(--space-1) var(--space-2);margin:calc(var(--space-1) * -1) calc(var(--space-2) * -1) calc(var(--space-1) * -1) 0;border-radius:var(--radius-control);font:inherit;font-weight:800;color:var(--color-primary-soft-strong);cursor:pointer;text-decoration:underline;text-underline-offset:2px;}
  .pmo-root .toast-acao:focus-visible{outline:2px solid var(--color-surface);}

  /* ===== TOTAIS E CRONOGRAMA ===== */
  .pmo-root .totais{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--space-4);margin:var(--space-5) 0 0;padding:var(--space-4) var(--space-5);background:var(--color-surface-muted);border-radius:var(--radius-panel);}
  .pmo-root .totais dt{font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .totais dd{margin:2px 0 0;font:var(--text-heading);}
  .pmo-root .cron-table th.col-tarefa{min-width:16rem;}
  @media (max-width:860px){ .pmo-root .totais{grid-template-columns:1fr 1fr;} }

  /* ===== MENU DO CELULAR, ESQUELETO E SEÇÕES ===== */
  .pmo-root .menu-mobile{display:none;}
  .pmo-root .menu-corpo{display:flex;flex-direction:column;flex:1;min-height:0;}
  .pmo-root .skeleton{display:flex;flex-direction:column;gap:var(--space-4);}
  .pmo-root .sk{background:var(--color-track);border-radius:var(--radius-control);}
  .pmo-root .sk-titulo{height:28px;width:220px;} .pmo-root .sk-linha{height:14px;width:320px;max-width:100%;}
  .pmo-root .sk-grade{display:grid;grid-template-columns:1fr 1fr;gap:var(--space-4);}
  .pmo-root .sk-painel{height:180px;border-radius:var(--radius-panel);}
  @media (prefers-reduced-motion:no-preference){ .pmo-root .sk{animation:pmo-pulso 1.4s ease-in-out infinite;} }
  @keyframes pmo-pulso{50%{opacity:.55;}}
  /* Painel dentro de painel vira seção: separada por linha e espaço, sem caixa */
  .pmo-root .panel .panel{border:0;border-top:1px solid var(--color-border);border-radius:0;background:transparent;padding:var(--space-5) 0 0;margin:var(--space-5) 0 0;}
  .pmo-root .panel .panel.soft{background:var(--color-card);border:0;border-radius:var(--radius-card);padding:var(--space-5);}

  /* Cabeçalho e subtítulo de seção (Equipes e Usuários) */
  .pmo-root .sr-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:6px;flex-wrap:wrap;}
  .pmo-root .sr-sub{font-size:var(--font-size-small);color:var(--ink-soft);margin-bottom:20px;}

  /* Aba Aumento de custo (projeto-aumento.js): lista com o TAP à esquerda, pedido aberto à direita */
  .pmo-root .ac-cab{margin-top:0;} .pmo-root .ac-cab .btn svg{width:16px;height:16px;}
  .pmo-root .ac-b{display:grid;grid-template-columns:300px minmax(0,1fr);gap:var(--space-6);}
  .pmo-root .ac-b-lista{display:grid;gap:var(--space-2);align-content:start;}
  .pmo-root .ac-tap{display:grid;gap:var(--space-1);padding:0 0 var(--space-3);margin-bottom:var(--space-2);border-bottom:1px solid var(--color-border);}
  .pmo-root .ac-tap small{font:var(--text-label);color:var(--color-text-muted);} .pmo-root .ac-tap b{font-size:var(--font-size-stat);}
  .pmo-root .ac-tap span{font:var(--text-small);color:var(--color-text-muted);} .pmo-root .ac-tap .ruim{color:var(--color-status-bad);font-weight:700;}
  .pmo-root .ac-item{display:grid;grid-template-columns:auto minmax(0,1fr);gap:var(--space-1) var(--space-3);padding:var(--space-3);border:1px solid var(--color-border);border-radius:var(--radius-card);background:var(--color-surface);text-align:left;cursor:pointer;color:var(--color-text);font:inherit;}
  .pmo-root .ac-item:hover{border-color:var(--color-primary);} .pmo-root .ac-item:focus-visible{outline:2px solid var(--color-focus);outline-offset:2px;}
  .pmo-root .ac-item.ativo{border-color:var(--color-primary);background:var(--color-primary-soft);}
  .pmo-root .ac-item small{grid-column:2;font:var(--text-small);color:var(--color-text-muted);} .pmo-root .ac-item .ac-st{grid-column:2;justify-self:start;}
  .pmo-root .ac-st{display:inline-block;padding:var(--space-1) var(--space-2);border-radius:var(--radius-pill);font:var(--text-small);font-weight:700;line-height:1;white-space:nowrap;vertical-align:middle;background:var(--color-surface-muted);color:var(--color-text);}
  .pmo-root .ac-st.andamento{background:var(--color-primary-soft);color:var(--color-primary);} .pmo-root .ac-st.ok{background:var(--color-status-ok-bg);color:var(--color-status-ok);}
  .pmo-root .ac-st.ruim{background:var(--color-status-bad-bg);color:var(--color-status-bad);} .pmo-root .ac-st.atencao{background:var(--color-status-warn-bg);color:var(--color-status-warn);}
  .pmo-root .ac-b-det{min-width:0;}
  .pmo-root .ac-det-cab h3{display:flex;flex-wrap:wrap;gap:var(--space-3);align-items:center;margin:0 0 var(--space-1);font:var(--text-heading);}
  .pmo-root .ac-det-cab .rk-nota{margin:0 0 var(--space-4);}
  .pmo-root .ac-linha{display:flex;list-style:none;margin:0 0 var(--space-5);padding:0;}
  .pmo-root .ac-linha li{flex:1;display:grid;justify-items:center;gap:var(--space-1);position:relative;font:var(--text-small);color:var(--color-text-muted);text-align:center;}
  .pmo-root .ac-linha li span{width:14px;height:14px;border-radius:50%;background:var(--color-border-control);z-index:1;}
  .pmo-root .ac-linha li::before{content:"";position:absolute;top:6px;left:-50%;width:100%;height:2px;background:var(--color-border-control);} .pmo-root .ac-linha li:first-child::before{display:none;}
  .pmo-root .ac-linha li.feita span{background:var(--color-status-ok);} .pmo-root .ac-linha li.atual{color:var(--color-text);font-weight:700;}
  .pmo-root .ac-linha li.atual span{background:var(--color-primary);box-shadow:0 0 0 4px var(--color-primary-soft);}
  .pmo-root .ac-valores{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-4);margin-bottom:var(--space-5);padding:var(--space-3) 0;border-top:1px solid var(--color-border);border-bottom:1px solid var(--color-border);}
  .pmo-root .ac-valores small{display:block;font:var(--text-label);color:var(--color-text-muted);} .pmo-root .ac-valores b{display:block;margin-top:var(--space-1);font-size:var(--font-size-stat);white-space:nowrap;}
  .pmo-root .ac-valores b.destaque{color:var(--color-primary);}
  .pmo-root .ac-acao{margin-bottom:var(--space-4);padding:var(--space-4);border:2px solid var(--color-primary);border-radius:var(--radius-card);background:var(--color-primary-soft);}
  .pmo-root .ac-acao h4,.pmo-root .ac-form h4{margin:0 0 var(--space-3);font:var(--text-heading);}
  .pmo-root .ac-campo{display:grid;gap:var(--space-1);font:var(--text-label);font-weight:700;color:var(--color-text-muted);}
  .pmo-root .ac-campo[hidden]{display:none;}
  .pmo-root .ac-campo textarea,.pmo-root .ac-campo input,.pmo-root .ac-campo select{width:100%;font:var(--text-body);color:var(--color-text);}
  .pmo-root .ac-campo > b{font-size:var(--font-size-stat);color:var(--color-primary);}
  .pmo-root .ac-botoes{display:flex;gap:var(--space-3);align-items:center;flex-wrap:wrap;margin-top:var(--space-3);} .pmo-root .ac-botoes .rk-link{margin-left:auto;}
  .pmo-root .ac-espera{margin:0 0 var(--space-4);padding:var(--space-3) var(--space-4);border-radius:var(--radius-card);border:1px solid var(--color-border);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .ac-espera.atencao{border-color:var(--color-status-warn);color:var(--color-status-warn);}
  .pmo-root .ac-bloco{margin-top:var(--space-4);padding:var(--space-3) var(--space-4);border:1px solid var(--color-border);border-radius:var(--radius-card);}
  .pmo-root .ac-bloco summary{cursor:pointer;font-weight:700;}
  .pmo-root .ac-dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-3) var(--space-5);margin:var(--space-3) 0 0;}
  .pmo-root .ac-dl .larga{grid-column:1/-1;} .pmo-root .ac-dl dt{font:var(--text-label);color:var(--color-text-muted);} .pmo-root .ac-dl dd{margin:var(--space-1) 0 0;line-height:1.5;overflow-wrap:anywhere;white-space:pre-line;}
  .pmo-root .ac-rodada h5{margin:var(--space-3) 0 var(--space-2);font:var(--text-label);font-weight:800;color:var(--color-text-muted);}
  .pmo-root .ac-hist{list-style:none;margin:0;padding:0;} .pmo-root .ac-hist li{display:grid;grid-template-columns:14px minmax(0,1fr);gap:var(--space-2);padding:var(--space-2) 0;}
  .pmo-root .ac-ev{width:10px;height:10px;margin-top:6px;border-radius:50%;background:var(--color-primary);}
  .pmo-root .ac-ev.ok{background:var(--color-status-ok);} .pmo-root .ac-ev.atencao{background:var(--color-status-warn);} .pmo-root .ac-ev.ruim{background:var(--color-status-bad);}
  .pmo-root .ac-quem{font:var(--text-small);color:var(--color-text-muted);} .pmo-root .ac-hist p{margin:var(--space-1) 0 0;font:var(--text-small);overflow-wrap:anywhere;}
  .pmo-root .ac-form{display:grid;gap:var(--space-4);}
  .pmo-root .ac-form-grade{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-3) var(--space-4);} .pmo-root .ac-form-grade.tres{grid-template-columns:repeat(3,minmax(0,1fr));}
  .pmo-root .ac-painel h3 span{font-weight:400;color:var(--color-text-muted);}
  .pmo-root .ac-painel ul{list-style:none;margin:0;padding:0;}
  .pmo-root .ac-painel li{display:grid;grid-template-columns:150px minmax(0,1fr) auto;gap:var(--space-3);align-items:baseline;padding:var(--space-3) 0;border-bottom:1px solid var(--color-border);}
  .pmo-root .ac-painel li:last-child{border-bottom:0;} .pmo-root .ac-painel li span{font:var(--text-small);color:var(--color-text-muted);}
  @media (max-width:1100px){ .pmo-root .ac-b{grid-template-columns:minmax(0,1fr);} }
  @media (max-width:640px){ .pmo-root .ac-valores,.pmo-root .ac-form-grade,.pmo-root .ac-form-grade.tres,.pmo-root .ac-dl{grid-template-columns:minmax(0,1fr);} .pmo-root .ac-painel li{grid-template-columns:minmax(0,1fr) auto;} .pmo-root .ac-painel li span{grid-column:1;} .pmo-root .ac-linha li{overflow-wrap:anywhere;} }

  /* Aba Status report (projeto-status.js): cartões, curva S, pontos de atenção e próximas atividades */
  .pmo-root .st-cab{margin-top:0;}
  .pmo-root .st-cab .btn svg{width:16px;height:16px;}
  .pmo-root .st-data{display:inline-flex;align-items:center;gap:var(--space-2);font:var(--text-label);font-weight:700;color:var(--color-text-muted);}
  .pmo-root .st-data input{width:auto;}
  .pmo-root .st-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--space-3);margin-bottom:var(--space-5);}
  .pmo-root .st-card{padding:var(--space-4);border-radius:var(--radius-card);background:var(--color-card);}
  .pmo-root .st-card small{display:block;font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .st-card b{display:block;margin:var(--space-1) 0;font-size:var(--font-size-stat);}
  .pmo-root .st-card span{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .st-card.ruim{background:var(--color-status-bad-bg);} .pmo-root .st-card.ruim b{color:var(--color-status-bad);}
  .pmo-root .st-card.atencao{background:var(--color-status-warn-bg);} .pmo-root .st-card.atencao b{color:var(--color-status-warn);}
  .pmo-root .st-grade{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:var(--space-4);margin-bottom:var(--space-4);}
  .pmo-root .st-bloco{min-width:0;padding:var(--space-5);border:1px solid var(--color-border);border-radius:var(--radius-card);}
  .pmo-root .st-bloco h3{margin:0 0 var(--space-3);font:var(--text-heading);} .pmo-root .st-bloco h3 span{font-weight:400;color:var(--color-text-muted);}
  .pmo-root .st-curva svg{display:block;width:100%;height:auto;}
  .pmo-root .st-curva .grade{stroke:var(--color-border);} .pmo-root .st-curva .eixo{font:var(--text-small);fill:var(--color-text-muted);}
  .pmo-root .st-curva .hoje{stroke:var(--color-text-muted);stroke-dasharray:2 3;}
  .pmo-root .st-curva polyline.prev{fill:none;stroke:var(--color-chart-plan-progress);stroke-width:2.5;stroke-dasharray:6 4;}
  .pmo-root .st-curva polyline.real{fill:none;stroke:var(--color-chart-real-progress);stroke-width:3;}
  .pmo-root .st-curva circle.real{fill:var(--color-chart-real-progress);}
  .pmo-root .st-curva .rot{font:var(--text-small);font-weight:700;} .pmo-root .st-curva .rot.prev{fill:var(--color-text-muted);} .pmo-root .st-curva .rot.real{fill:var(--color-chart-real-progress);}
  .pmo-root .st-leg{display:flex;flex-wrap:wrap;gap:var(--space-2) var(--space-5);margin-top:var(--space-2);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .st-leg i{display:inline-block;width:18px;margin-right:var(--space-2);vertical-align:middle;border-top:3px solid var(--color-chart-real-progress);}
  .pmo-root .st-leg i.prev{border-top-style:dashed;border-top-color:var(--color-chart-plan-progress);}
  .pmo-root .st-aten{list-style:none;margin:0;padding:0;}
  .pmo-root .st-aten li{display:grid;grid-template-columns:72px minmax(0,1fr);gap:var(--space-3);align-items:start;padding:var(--space-3) 0;border-bottom:1px solid var(--color-border);}
  .pmo-root .st-aten li:last-child{border-bottom:0;}
  .pmo-root .st-aten b{overflow-wrap:anywhere;} .pmo-root .st-aten small{display:block;font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .st-atraso,.pmo-root .st-data-item{justify-self:start;padding:var(--space-1) var(--space-2);border-radius:var(--radius-pill);font:var(--text-small);font-weight:700;white-space:nowrap;line-height:1;}
  .pmo-root .st-aten .rk-grau{justify-self:start;padding:0;}
  .pmo-root .st-atraso{background:var(--color-status-bad-bg);color:var(--color-status-bad);}
  .pmo-root .st-data-item{background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root .st-custo-linhas{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-3);}
  .pmo-root .st-custo-linhas > div{display:flex;flex-wrap:wrap;align-items:baseline;gap:var(--space-1) var(--space-3);padding:var(--space-3);border-radius:var(--radius-card);background:var(--color-card);}
  .pmo-root .st-custo-linhas small{min-width:80px;font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .st-custo-linhas b{font-size:var(--font-size-stat);} .pmo-root .st-custo-linhas span{font:var(--text-small);color:var(--color-text-muted);}
  /* Apresentar: o relatório cobre a tela inteira, por cima do app (e o navegador entra em tela cheia, se deixar) */
  .pmo-root .st-relatorio.apresentando{position:fixed;inset:0;z-index:40;overflow:auto;padding:var(--space-8) var(--space-10);background:var(--color-page);}
  .pmo-root .st-relatorio.apresentando .st-cab h3{font:var(--text-display);}
  @media (max-width:1100px){ .pmo-root .st-cards{grid-template-columns:repeat(2,minmax(0,1fr));} .pmo-root .st-grade{grid-template-columns:minmax(0,1fr);} }
  @media (max-width:640px){ .pmo-root .st-cards,.pmo-root .st-custo-linhas{grid-template-columns:minmax(0,1fr);} .pmo-root .st-bloco{padding:var(--space-4);} .pmo-root .st-cab .rk-cab-dir{width:100%;} }

  .pmo-root .panel{container-type:inline-size;}

  /* ===== GANTT (Frappe Gantt — MIT) ===== */
  /* Cores do Frappe Gantt ligadas aos tokens, para o claro e o escuro */
  .pmo-root .cron-table th, .pmo-root .cron-table td{white-space:nowrap;}
  .pmo-root .cron-table input, .pmo-root .cron-table select{border:1px solid transparent;background:transparent;font:inherit;font-size:var(--font-size-label);width:100%;padding:5px 7px;border-radius:var(--radius-control);color:var(--ink);transition:border-color .15s,background .15s;}
  .pmo-root .cron-table input:hover, .pmo-root .cron-table select:hover{border-color:var(--border);}
  .pmo-root .cron-table input:focus, .pmo-root .cron-table select:focus{border-color:var(--color-primary);background:var(--bg-soft);outline:none;box-shadow:0 0 0 .2rem var(--bs-focus);}
  .pmo-root .cron-table input[type="date"], .pmo-root .cron-table input[type="number"]{min-width:80px;}
  .pmo-root .btn-del{background:none;border:none;color:var(--vermelho);cursor:pointer;font-size:var(--font-size-body);padding:5px 9px;border-radius:var(--radius-sm);transition:background var(--motion-fast);}
  .pmo-root .btn-del:hover{background:var(--color-status-bad-bg);}

  /* ===== ABA RISCOS DO PROJETO (projeto-riscos.js) ===== */
  .pmo-root .rk-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-3);margin-bottom:var(--space-2);}
  .pmo-root .rk-card{padding:var(--space-4);border-radius:var(--radius-card);background:var(--color-card);}
  .pmo-root .rk-card small{display:block;font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .rk-card b{display:block;margin:var(--space-1) 0;font-size:var(--font-size-stat);}
  .pmo-root .rk-card span{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .rk-card.alerta{background:var(--color-status-bad-bg);} .pmo-root .rk-card.alerta b{color:var(--color-status-bad);}
  .pmo-root .rk-cab{display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);flex-wrap:wrap;margin:var(--space-5) 0 var(--space-3);}
  .pmo-root .rk-cab h3{margin:0;font:var(--text-heading);} .pmo-root .rk-cab h3 span{font-weight:400;color:var(--color-text-muted);}
  .pmo-root .rk-cab-dir{display:flex;align-items:center;gap:var(--space-3);flex-wrap:wrap;}
  .pmo-root .rk-cab .btn svg{width:16px;height:16px;}
  .pmo-root .rk-salvo{display:inline-flex;align-items:center;gap:var(--space-1);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .rk-salvo svg{width:16px;height:16px;color:var(--color-status-ok);}
  .pmo-root .rk-filtros{display:flex;align-items:center;gap:var(--space-3);flex-wrap:wrap;margin-bottom:var(--space-3);}
  .pmo-root .rk-filtros .proj-chip[aria-pressed="true"]{background:var(--color-primary-soft);border-color:var(--color-primary);color:var(--color-text);}
  .pmo-root .rk-so{display:inline-flex;align-items:center;gap:var(--space-2);font-size:var(--font-size-body);cursor:pointer;}
  .pmo-root .rk-so input{width:18px;height:18px;margin:0;accent-color:var(--color-primary);}
  .pmo-root .rk-tab{width:100%;border-collapse:collapse;font-size:var(--font-size-body);}
  .pmo-root .rk-tab th{padding:var(--space-3);text-align:left;font:var(--text-label);font-weight:700;color:var(--color-text-muted);border-bottom:1px solid var(--color-border);}
  .pmo-root .rk-tab td{padding:var(--space-3);border-bottom:1px solid var(--color-border);vertical-align:top;}
  .pmo-root .rk-tab .num{text-align:right;white-space:nowrap;}
  .pmo-root .rk-id{font:var(--text-label);font-weight:800;color:var(--color-text-muted);white-space:nowrap;}
  .pmo-root .rk-nome{display:flex;align-items:flex-start;gap:var(--space-2);padding:0;border:0;background:none;text-align:left;color:var(--color-text);cursor:pointer;}
  .pmo-root .rk-nome svg{flex-shrink:0;width:16px;height:16px;margin-top:2px;color:var(--color-text-muted);transition:transform var(--motion-fast);}
  .pmo-root .rk-nome[aria-expanded="true"] svg{transform:rotate(90deg);color:var(--color-primary);}
  .pmo-root .rk-nome b{display:block;}
  .pmo-root .rk-nome small,.pmo-root .rk-sub{display:block;margin-top:2px;font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .rk-plano{max-width:280px;}
  .pmo-root .rk-tipo,.pmo-root .rk-st{display:inline-block;padding:2px var(--space-2);border-radius:var(--radius-pill);font:var(--text-small);font-weight:700;background:var(--color-surface-muted);white-space:nowrap;}
  .pmo-root .rk-tipo.risco,.pmo-root .rk-st.aberto{background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root .rk-tipo.issue{background:var(--color-status-bad-bg);color:var(--color-status-bad);}
  .pmo-root .rk-tipo.oport{background:var(--color-status-ok-bg);color:var(--color-status-ok);}
  .pmo-root .rk-grau{display:inline-flex;align-items:center;gap:var(--space-2);padding:2px var(--space-2) 2px 2px;border-radius:var(--radius-pill);font:var(--text-small);font-weight:700;white-space:nowrap;}
  .pmo-root .rk-grau b{display:grid;place-items:center;min-width:26px;height:22px;border-radius:var(--radius-pill);color:var(--color-on-status);}
  .pmo-root .rk-grau.vermelho{background:var(--color-status-bad-bg);color:var(--color-status-bad);} .pmo-root .rk-grau.vermelho b{background:var(--color-status-bad);}
  .pmo-root .rk-grau.amarelo{background:var(--color-status-warn-bg);color:var(--color-status-warn);} .pmo-root .rk-grau.amarelo b{background:var(--color-status-warn);}
  .pmo-root .rk-grau.verde{background:var(--color-status-ok-bg);color:var(--color-status-ok);} .pmo-root .rk-grau.verde b{background:var(--color-status-ok);}
  .pmo-root .rk-linha.fechado > td{color:var(--color-text-muted);} .pmo-root .rk-linha.fechado .rk-nome b{text-decoration:line-through;}
  .pmo-root .rk-linha.aberta > td,.pmo-root .rk-det > td{background:var(--color-primary-soft);}
  .pmo-root .rk-linha.aberta > td{border-bottom-color:transparent;}
  .pmo-root .rk-form{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--space-3) var(--space-4);padding-bottom:var(--space-2);}
  .pmo-root .rk-form .field{margin:0;} .pmo-root .rk-form .field > label{display:grid;gap:var(--space-1);}
  .pmo-root .rk-form .larga{grid-column:span 3;} .pmo-root .rk-form .inteira{grid-column:1/-1;}
  .pmo-root .rk-din{display:flex;align-items:center;border:1px solid var(--color-border-control);border-radius:var(--radius-control);background:var(--color-surface);}
  .pmo-root .rk-din:focus-within{border-color:var(--color-focus);box-shadow:0 0 0 3px var(--bs-focus);}
  .pmo-root .rk-din > span{padding:0 var(--space-2) 0 var(--space-3);font-weight:400;color:var(--color-text-muted);}
  .pmo-root .rk-din input[type="text"]{border:0;box-shadow:none;text-align:right;}
  .pmo-root .rk-form-acoes{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;}
  .pmo-root .rk-link{border:0;background:none;padding:0;font:var(--text-label);font-weight:700;color:var(--color-primary);cursor:pointer;text-decoration:underline;text-underline-offset:2px;}
  .pmo-root .rk-link.perigo{color:var(--color-status-bad);}
  .pmo-root .rk-vazio{margin:0;padding:var(--space-5);border:1px dashed var(--color-border-control);border-radius:var(--radius-card);font-size:var(--font-size-body);color:var(--color-text-muted);}
  .pmo-root .rk-ocultos,.pmo-root .rk-nota{margin:var(--space-3) 0 0;font:var(--text-small);color:var(--color-text-muted);}
  @media (max-width:1100px){ .pmo-root .rk-form{grid-template-columns:repeat(2,minmax(0,1fr));} .pmo-root .rk-form .larga{grid-column:1/-1;} }
  @media (max-width:860px){
    .pmo-root .rk-cards{grid-template-columns:minmax(0,1fr);}
    .pmo-root .rk-tab thead{display:none;}
    .pmo-root .rk-tab,.pmo-root .rk-tab tbody{display:block;}
    .pmo-root .rk-tab tr.rk-linha{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 var(--space-2);padding:var(--space-2) 0;border-bottom:1px solid var(--color-border);}
    .pmo-root .rk-tab tr.rk-linha > td{border:0;padding:var(--space-1) var(--space-2);}
    .pmo-root .rk-tab tr.rk-linha > td:nth-child(n+3){grid-column:2;}
    .pmo-root .rk-tab tr.rk-linha > td.num{text-align:left;}
    .pmo-root .rk-tab tr.rk-det,.pmo-root .rk-tab tr.rk-det > td{display:block;} .pmo-root .rk-tab tr.rk-det > td:first-child{display:none;}
    .pmo-root .rk-form{grid-template-columns:minmax(0,1fr);}
    .pmo-root .rk-plano{max-width:none;}
  }

  /* ===== ABA CUSTOS DO PROJETO (projeto-custos.js) ===== */
  .pmo-root .ct-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--space-3);margin-bottom:var(--space-3);}
  .pmo-root .ct-card{padding:var(--space-4);border-radius:var(--radius-card);background:var(--color-card);}
  .pmo-root .ct-card small{display:block;font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .ct-card b{display:block;margin:var(--space-1) 0;font-size:var(--font-size-stat);}
  .pmo-root .ct-card > span{display:flex;align-items:center;gap:var(--space-2);flex-wrap:wrap;font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .ct-trilho{height:8px;margin-top:var(--space-2);border-radius:var(--radius-pill);background:var(--color-track);}
  .pmo-root .ct-trilho i{display:block;height:100%;border-radius:var(--radius-pill);background:var(--color-primary);}
  .pmo-root .ct-alerta{display:flex;align-items:center;gap:var(--space-3);padding:var(--space-3) var(--space-4);margin-bottom:var(--space-2);border:1px solid var(--color-status-bad);border-radius:var(--radius-card);background:var(--color-status-bad-bg);font-size:var(--font-size-body);}
  .pmo-root .ct-alerta.amarelo,.pmo-root .ct-alerta.verde{border-color:var(--color-status-warn);background:var(--color-status-warn-bg);}
  .pmo-root .ct-alerta > span:nth-child(2){flex:1;}
  .pmo-root .ct-ico{flex-shrink:0;display:grid;color:var(--color-status-bad);} .pmo-root .ct-alerta.amarelo .ct-ico,.pmo-root .ct-alerta.verde .ct-ico{color:var(--color-status-warn);}
  .pmo-root .ct-ico svg{width:20px;height:20px;}
  .pmo-root .ct-cab{display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);flex-wrap:wrap;margin:var(--space-5) 0 var(--space-3);}
  .pmo-root .ct-cab h3{margin:0;font:var(--text-heading);} .pmo-root .ct-cab h3 span{font-weight:400;color:var(--color-text-muted);}
  .pmo-root .ct-cab-dir{display:flex;align-items:center;gap:var(--space-3);flex-wrap:wrap;}
  .pmo-root .ct-cab .btn svg{width:16px;height:16px;}
  .pmo-root .ct-salvo{display:inline-flex;align-items:center;gap:var(--space-1);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .ct-salvo svg{width:16px;height:16px;color:var(--color-status-ok);}
  .pmo-root .ct-tab{width:100%;border-collapse:collapse;font-size:var(--font-size-body);}
  .pmo-root .ct-tab th{padding:var(--space-3);text-align:left;font:var(--text-label);font-weight:700;color:var(--color-text-muted);border-bottom:1px solid var(--color-border);}
  .pmo-root .ct-tab td{padding:var(--space-3);border-bottom:1px solid var(--color-border);vertical-align:middle;}
  .pmo-root .ct-tab .num{text-align:right;white-space:nowrap;}
  .pmo-root .ct-tab td small{display:block;margin-top:2px;font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .ct-tab tfoot td{font-weight:800;background:var(--color-surface-muted);border-bottom:0;}
  .pmo-root .ct-linha.aberta > td,.pmo-root .ct-det > td{background:var(--color-primary-soft);}
  .pmo-root .ct-linha.aberta > td{border-bottom-color:transparent;}
  .pmo-root .ct-nome{display:flex;align-items:flex-start;gap:var(--space-2);padding:0;border:0;background:none;text-align:left;color:var(--color-text);cursor:pointer;}
  .pmo-root .ct-nome svg{flex-shrink:0;width:16px;height:16px;margin-top:2px;color:var(--color-text-muted);transition:transform var(--motion-fast);}
  .pmo-root .ct-nome[aria-expanded="true"] svg{transform:rotate(90deg);color:var(--color-primary);}
  .pmo-root .ct-nome b{display:block;} .pmo-root .ct-nome small{display:block;margin-top:2px;font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .ct-chip{display:inline-block;margin:0 var(--space-1) var(--space-1) 0;padding:2px var(--space-2);border-radius:var(--radius-pill);background:var(--color-surface-muted);font:var(--text-small);font-weight:700;}
  .pmo-root .ct-chip.pmo{background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root .ct-form{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--space-3) var(--space-4);padding-bottom:var(--space-2);}
  .pmo-root .ct-form .field{margin:0;} .pmo-root .ct-form .field > label{display:grid;gap:var(--space-1);}
  .pmo-root .ct-din{display:flex;align-items:center;border:1px solid var(--color-border-control);border-radius:var(--radius-control);background:var(--color-surface);}
  .pmo-root .ct-din:focus-within{border-color:var(--color-focus);box-shadow:0 0 0 3px var(--bs-focus);}
  .pmo-root .ct-din > span{padding:0 var(--space-2) 0 var(--space-3);font-weight:400;color:var(--color-text-muted);}
  .pmo-root .ct-din input[type="text"]{border:0;box-shadow:none;text-align:right;}
  .pmo-root .ct-check{display:flex;align-items:center;gap:var(--space-2);align-self:end;min-height:38px;font-size:var(--font-size-body);}
  .pmo-root .ct-check input{width:18px;height:18px;margin:0;accent-color:var(--color-primary);}
  .pmo-root .ct-form-acoes{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;}
  .pmo-root .ct-link{border:0;background:none;padding:0;font:var(--text-label);font-weight:700;color:var(--color-primary);cursor:pointer;text-decoration:underline;text-underline-offset:2px;}
  .pmo-root .ct-link.perigo{color:var(--color-status-bad);}
  .pmo-root .ct-vazio{margin:0;padding:var(--space-5);border:1px dashed var(--color-border-control);border-radius:var(--radius-card);font-size:var(--font-size-body);color:var(--color-text-muted);}
  .pmo-root .ct-cond td{padding:var(--space-2) var(--space-3);}
  .pmo-root .ct-cond input[type="text"]{min-width:180px;}
  .pmo-root .ct-pct{display:inline-flex;align-items:center;gap:var(--space-1);} .pmo-root .ct-pct input{width:80px;text-align:right;}
  .pmo-root .ct-x-td{width:44px;}
  .pmo-root .ct-x{display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:none;color:var(--color-text-muted);cursor:pointer;}
  .pmo-root .ct-x:hover{background:var(--color-surface-muted);color:var(--color-text);} .pmo-root .ct-x svg{width:12px;height:12px;}
  .pmo-root .ct-falta{display:inline-flex;align-items:center;gap:var(--space-2);font:var(--text-small);font-weight:700;color:var(--color-status-warn);}
  .pmo-root .ct-falta svg{width:16px;height:16px;}
  .pmo-root .ct-fecha{font:var(--text-small);font-weight:700;color:var(--color-status-ok);}
  @media (max-width:1100px){ .pmo-root .ct-cards{grid-template-columns:repeat(2,minmax(0,1fr));} .pmo-root .ct-form{grid-template-columns:repeat(2,minmax(0,1fr));} }
  @media (max-width:860px){
    .pmo-root .ct-alerta{flex-wrap:wrap;}
    .pmo-root .ct-tab:not(.ct-cond) thead{display:none;}
    .pmo-root .ct-tab:not(.ct-cond) tbody,.pmo-root .ct-tab:not(.ct-cond) tfoot{display:block;}
    .pmo-root .ct-tab:not(.ct-cond) tr.ct-linha,.pmo-root .ct-tab:not(.ct-cond) tfoot tr{display:grid;grid-template-columns:minmax(0,1fr);border-bottom:1px solid var(--color-border);}
    .pmo-root .ct-tab:not(.ct-cond) td.num{display:flex;justify-content:space-between;align-items:baseline;gap:var(--space-3);} .pmo-root .ct-tab:not(.ct-cond) td.num small{margin:0;}
    .pmo-root .ct-tab:not(.ct-cond) tfoot td:nth-child(2){display:none;}
    .pmo-root .ct-tab:not(.ct-cond) tr.ct-linha > td,.pmo-root .ct-tab:not(.ct-cond) tfoot td{border:0;padding:var(--space-2) var(--space-3);text-align:left;}
    .pmo-root .ct-tab tr.ct-linha > td:first-child,.pmo-root .ct-tab tr.ct-linha > td:nth-child(2){grid-column:1/-1;}
    .pmo-root .ct-tab:not(.ct-cond) td.num[data-rotulo]::before{content:attr(data-rotulo);margin-right:auto;font-weight:400;color:var(--color-text-muted);}
    .pmo-root .ct-tab tr.ct-det,.pmo-root .ct-tab tr.ct-det > td{display:block;}
    .pmo-root .ct-cond{display:block;overflow-x:auto;}
    .pmo-root .ct-form{grid-template-columns:minmax(0,1fr);}
  }
  @media (max-width:640px){ .pmo-root .ct-cards{grid-template-columns:minmax(0,1fr);} }

  /* Tela Pedidos de projeto (pedidos-projeto.js): abas por situação, lista à esquerda e o pedido à direita, com a abertura. */
  .pmo-root .pp-abas{margin-bottom:var(--space-4);flex-wrap:wrap;}
  .pmo-root .pp-a{display:grid;grid-template-columns:340px minmax(0,1fr);gap:var(--space-4);align-items:start;} .pmo-root .pp-a > .panel{margin:0;}
  .pmo-root .pp-lista{display:grid;gap:var(--space-2);padding:var(--space-3);}
  .pmo-root .pp-item{display:grid;gap:var(--space-1);padding:var(--space-3);border:1px solid var(--color-border);border-radius:var(--radius-card);background:var(--color-surface);text-align:left;cursor:pointer;color:var(--color-text);font:var(--text-body);}
  .pmo-root .pp-item:hover{border-color:var(--color-border-control);} .pmo-root .pp-item > span{color:var(--color-text-muted);font:var(--text-small);}
  .pmo-root .pp-item.on{border-color:var(--color-primary);background:var(--color-primary-soft);}
  .pmo-root .pp-item-pe{display:flex;justify-content:space-between;gap:var(--space-2);align-items:baseline;} .pmo-root .pp-item-pe > span{font-weight:700;color:var(--color-text);font:var(--text-label);}
  .pmo-root .pp-item-pe small{color:var(--color-text-muted);font:var(--text-small);}
  .pmo-root .pp-det{display:grid;gap:var(--space-5);}
  .pmo-root .pp-det-cab .section-title{margin:0 0 var(--space-2);} .pmo-root .pp-situacao{display:flex;flex-wrap:wrap;gap:var(--space-2);align-items:center;}
  .pmo-root .pp-erro{padding:var(--space-3);border-radius:var(--radius-card);background:var(--color-status-bad-bg);color:var(--color-status-bad);font:var(--text-label);}
  .pmo-root .pp-dados{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--space-3);}
  .pmo-root .pp-dados > div{display:grid;gap:var(--space-1);align-content:start;padding:var(--space-4);border-radius:var(--radius-card);background:var(--color-card);min-width:0;}
  .pmo-root .pp-dados span,.pmo-root .pp-dados small{font:var(--text-small);color:var(--color-text-muted);overflow-wrap:anywhere;}
  .pmo-root .pp-textos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-4);}
  .pmo-root .pp-bloco span{font:var(--text-label);color:var(--color-text-muted);} .pmo-root .pp-bloco p{margin:var(--space-1) 0 0;white-space:pre-line;overflow-wrap:anywhere;}
  .pmo-root .pp-sub{margin:0;padding-top:var(--space-4);border-top:1px solid var(--color-border);font:var(--text-heading);}
  .pmo-root .pp-form{display:grid;gap:var(--space-4);}
  .pmo-root .pp-grade3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-4);}
  .pmo-root .pp-campo{display:grid;gap:var(--space-1);min-width:0;margin:0;} .pmo-root .pp-campo > span{font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .pp-campo input,.pmo-root .pp-campo select,.pmo-root .pp-campo textarea,.pmo-root .pp-crit-l select{width:100%;}
  .pmo-root .pp-det [aria-invalid="true"]{border-color:var(--color-status-bad);}
  .pmo-root .pp-seg{display:flex;padding:var(--space-1);border-radius:var(--radius-button);background:var(--color-surface-muted);gap:var(--space-1);}
  .pmo-root .pp-seg button{flex:1;padding:var(--space-2) var(--space-3);border:0;border-radius:var(--radius-control);background:none;font:var(--text-label);font-weight:700;color:var(--color-text-muted);cursor:pointer;}
  .pmo-root .pp-seg button.on{background:var(--color-surface);color:var(--color-text);box-shadow:0 0 0 1px var(--color-border);}
  .pmo-root .pp-crit{padding:var(--space-4);border:1px solid var(--color-border);border-radius:var(--radius-card);}
  .pmo-root .pp-crit-cab{display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--space-3);} .pmo-root .pp-crit-cab h3{margin:0;font:var(--text-label);font-weight:700;}
  .pmo-root .pp-crit-res{display:inline-flex;gap:var(--space-2);align-items:baseline;padding:var(--space-1) var(--space-3);border-radius:var(--radius-pill);font:var(--text-label);font-weight:700;}
  .pmo-root .pp-crit-res small{font-weight:400;}
  .pmo-root .pp-crit-res.verde{background:var(--color-status-ok-bg);color:var(--color-status-ok);} .pmo-root .pp-crit-res.amarelo{background:var(--color-status-warn-bg);color:var(--color-status-warn);}
  .pmo-root .pp-crit-res.vermelho{background:var(--color-status-bad-bg);color:var(--color-status-bad);}
  .pmo-root .pp-crit-grade{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-4) var(--space-3);}
  .pmo-root .pp-crit-l{display:grid;gap:var(--space-1);align-content:start;min-width:0;} .pmo-root .pp-crit-l > span,.pmo-root .pp-crit-l small{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .pp-rodape{display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);padding-top:var(--space-4);border-top:1px solid var(--color-border);}
  .pmo-root .pp-rodape .btn,.pmo-root .pp-reprovar .btn{display:inline-flex;align-items:center;gap:var(--space-2);} .pmo-root .pp-rodape svg,.pmo-root .pp-reprovar svg{width:16px;height:16px;flex:none;}
  .pmo-root .pp-acoes{display:flex;gap:var(--space-2);justify-content:flex-end;flex-wrap:wrap;}
  .pmo-root .pp-reprovar{display:grid;gap:var(--space-3);padding:var(--space-4);border-radius:var(--radius-card);background:var(--color-status-bad-bg);}
  .pmo-root .btn-perigo{background:var(--color-status-bad);color:var(--color-on-status);border:1px solid var(--color-status-bad);}
  .pmo-root .pp-motivo{padding:var(--space-4);border-radius:var(--radius-card);background:var(--color-status-bad-bg);color:var(--color-status-bad);}
  .pmo-root .pp-motivo p{margin:var(--space-1) 0 0;white-space:pre-line;}
  .pmo-root .pp-aberto{font:var(--text-label);}
  .pmo-root .sp-motivo{display:block;margin-top:var(--space-1);color:var(--color-status-bad);font:var(--text-small);white-space:pre-line;}
  @media (max-width:1100px){
    .pmo-root .pp-a{grid-template-columns:minmax(0,1fr);}
    .pmo-root .pp-dados{grid-template-columns:repeat(2,minmax(0,1fr));}
  }
  @media (max-width:640px){
    .pmo-root .pp-dados,.pmo-root .pp-textos,.pmo-root .pp-grade3,.pmo-root .pp-crit-grade{grid-template-columns:minmax(0,1fr);}
    .pmo-root .pp-rodape{flex-wrap:wrap;}
  }
  /* Tela Usuários e acessos (usuarios.js): pedidos no topo, filtros, busca e a pessoa aberta na linha. */
  .pmo-root .papel-tag.convidado{background:var(--color-surface-muted);color:var(--color-text-muted);border:1px dashed var(--color-border-control);}
  .pmo-root .papel-tag.sem-acesso{background:var(--color-status-bad-bg);color:var(--color-status-bad);}
  .pmo-root .us-pessoa{display:flex;align-items:center;gap:var(--space-3);min-width:0;}
  .pmo-root .us-pessoa > div:last-child{display:grid;min-width:0;} .pmo-root .us-pessoa span{color:var(--color-text-muted);font:var(--text-small);overflow-wrap:anywhere;}
  .pmo-root .us-av{width:32px;height:32px;font:var(--text-small);font-weight:700;background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root .us-mini{display:grid;gap:var(--space-1);margin:0;padding:0;border:0;min-width:0;}
  .pmo-root .us-mini > span,.pmo-root .us-mini > legend{padding:0;font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .us-mini legend{margin-bottom:var(--space-1);}
  .pmo-root .us-acoes{display:flex;gap:var(--space-2);justify-content:flex-end;align-items:center;flex-wrap:wrap;}
  .pmo-root .us-acoes .btn,.pmo-root .us-rodape .btn,.pmo-root .dash-topo .btn{display:inline-flex;align-items:center;gap:var(--space-2);}
  .pmo-root .us-acoes svg,.pmo-root .us-rodape svg,.pmo-root .dash-topo .btn svg{width:16px;height:16px;flex:none;}
  .pmo-root .us-destaque{border-color:var(--color-primary);}
  .pmo-root .us-destaque .section-title,.pmo-root .us-add .section-title{margin-top:0;}
  .pmo-root .us-pedido{display:grid;grid-template-columns:minmax(0,1.4fr) 180px 220px auto;gap:var(--space-4);align-items:end;padding:var(--space-4) 0;border-top:1px solid var(--color-border);}
  .pmo-root .us-pedido .us-pessoa{align-self:center;}
  .pmo-root .us-barra{display:flex;gap:var(--space-4);align-items:center;flex-wrap:wrap;margin-bottom:var(--space-4);}
  .pmo-root .us-busca{display:flex;align-items:center;gap:var(--space-2);flex:1;min-width:240px;padding:0 var(--space-3);border:1px solid var(--color-border-control);border-radius:var(--radius-control);background:var(--color-surface);}
  .pmo-root .us-busca:focus-within{outline:2px solid var(--color-focus);outline-offset:1px;}
  .pmo-root .us-busca svg{width:16px;height:16px;flex:none;color:var(--color-text-muted);}
  .pmo-root .us-busca input{border:0;flex:1;min-width:0;padding-left:0;background:none;outline:none;}
  .pmo-root .us-filtros{display:flex;gap:var(--space-2);flex-wrap:wrap;}
  .pmo-root .us-filtro{display:inline-flex;align-items:center;gap:var(--space-2);padding:var(--space-2) var(--space-3);border:1px solid var(--color-border-control);border-radius:var(--radius-pill);background:var(--color-surface);color:var(--color-text);font:var(--text-label);font-weight:700;cursor:pointer;}
  .pmo-root .us-filtro .ct-chip{margin:0;} .pmo-root .us-filtro.on{border-color:var(--color-primary);background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root .us-tabela td{vertical-align:middle;} .pmo-root .us-apagada .us-pessoa b{color:var(--color-text-muted);}
  .pmo-root .us-aberta td{border-bottom:0;background:var(--color-primary-soft);}
  .pmo-root .us-det td{background:var(--color-primary-soft);padding:0 var(--space-4) var(--space-4);}
  .pmo-root .us-config{display:grid;gap:var(--space-4);padding:var(--space-4);border-radius:var(--radius-card);background:var(--color-surface);border:1px solid var(--color-border);}
  .pmo-root .us-campos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-4);}
  .pmo-root .us-abas{display:flex;flex-wrap:wrap;gap:var(--space-2);}
  .pmo-root .us-aba{display:inline-flex;align-items:center;gap:var(--space-2);padding:var(--space-2) var(--space-3);border:1px solid var(--color-border-control);border-radius:var(--radius-pill);font:var(--text-label);color:var(--color-text);cursor:pointer;}
  .pmo-root .us-aba:has(input:checked){border-color:var(--color-primary);background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root .us-aba input{margin:0;width:auto;}
  .pmo-root .us-rodape{display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);padding-top:var(--space-4);border-top:1px solid var(--color-border);flex-wrap:wrap;}
  .pmo-root .us-perigo{color:var(--color-status-bad);}
  .pmo-root .us-add-campos{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) 170px 200px auto;gap:var(--space-4);align-items:end;}
  @media (max-width:1100px){
    .pmo-root .us-pedido,.pmo-root .us-add-campos{grid-template-columns:repeat(2,minmax(0,1fr));}
    .pmo-root .us-pedido .us-pessoa,.pmo-root .us-pedido .us-acoes,.pmo-root .us-add-campos .us-acoes{grid-column:1/-1;}
  }
  @media (max-width:860px){
    .pmo-root .us-campos,.pmo-root .us-pedido,.pmo-root .us-add-campos{grid-template-columns:minmax(0,1fr);}
    .pmo-root .us-busca{min-width:0;flex-basis:100%;}
    .pmo-root .us-tabela thead{display:none;}
    .pmo-root .us-tabela,.pmo-root .us-tabela tbody,.pmo-root .us-tabela tr,.pmo-root .us-tabela td{display:block;width:100%;}
    .pmo-root .us-tabela tr.us-linha{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:var(--space-1) var(--space-3);padding:var(--space-3) 0;border-bottom:1px solid var(--color-border);}
    .pmo-root .us-tabela tr.us-linha td{padding:0;border:0;}
    .pmo-root .us-tabela tr.us-linha td:first-child{grid-column:1/-1;}
    .pmo-root .us-tabela tr.us-linha td:nth-child(3),.pmo-root .us-tabela tr.us-linha td:nth-child(4){grid-column:1/-1;}
    .pmo-root .us-tabela tr.us-linha td:last-child{grid-column:2;grid-row:2;text-align:right;}
    .pmo-root .us-det td{padding:0 0 var(--space-3);}
  }
  /* Tela Solicitar projeto (solicitar-projeto.js): abas, etapas do pedido e Meus pedidos. */
  .pmo-root .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;}
  .pmo-root .sp-abas{display:flex;gap:var(--space-5);margin-bottom:var(--space-4);border-bottom:1px solid var(--color-border);}
  .pmo-root .sp-abas button{display:inline-flex;align-items:center;gap:var(--space-2);padding:var(--space-2) 0 var(--space-3);border:0;border-bottom:3px solid transparent;margin-bottom:-1px;background:none;color:var(--color-text-muted);font:var(--text-label);font-weight:700;cursor:pointer;}
  .pmo-root .sp-abas button.on{border-color:var(--color-primary);color:var(--color-primary);}
  .pmo-root .sp-abas .ct-chip{margin:0;}
  .pmo-root .sp-etapas{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:var(--space-2);list-style:none;margin:0 0 var(--space-6);padding:0;}
  .pmo-root .sp-etapas li,.pmo-root .sp-etapas button{display:flex;align-items:center;gap:var(--space-2);color:var(--color-text-muted);font:var(--text-label);}
  .pmo-root .sp-etapas li{padding-top:var(--space-3);border-top:3px solid var(--color-track);}
  .pmo-root .sp-etapas button{padding:0;border:0;background:none;cursor:pointer;color:var(--color-text);text-align:left;}
  .pmo-root .sp-etapas button:hover{color:var(--color-primary);}
  .pmo-root .sp-etapas li.feita,.pmo-root .sp-etapas li.atual{border-color:var(--color-primary);}
  .pmo-root .sp-etapas li.atual{color:var(--color-primary);font-weight:700;}
  .pmo-root .sp-num{display:inline-grid;place-items:center;flex:none;width:26px;height:26px;border-radius:var(--radius-pill);background:var(--color-primary-soft);color:var(--color-primary);font:var(--text-small);font-weight:700;}
  .pmo-root .sp-num svg{width:14px;height:14px;}
  .pmo-root .sp-etapas li:not(.feita):not(.atual) .sp-num{background:var(--color-surface-muted);color:var(--color-text-muted);}
  .pmo-root .sp-etapa{max-width:960px;}
  .pmo-root .sp-de{display:none;}
  .pmo-root .sp-etapa .field > label{display:grid;gap:var(--space-1);}
  .pmo-root .sp-rotulo{display:block;margin-bottom:var(--space-1);font:var(--text-label);}
  .pmo-root .sp-tres{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-4);}
  .pmo-root .sp-quem{display:flex;align-items:center;gap:var(--space-3);min-height:40px;padding:0 var(--space-3);border-radius:var(--radius-control);background:var(--color-surface-muted);}
  .pmo-root .sp-quem .avatar{width:28px;height:28px;font:var(--text-small);font-weight:700;}
  .pmo-root .sp-quem div{display:grid;min-width:0;} .pmo-root .sp-quem span{color:var(--color-text-muted);font:var(--text-small);overflow-wrap:anywhere;}
  .pmo-root .sp-trava{margin-left:auto;display:inline-flex;} .pmo-root .sp-trava svg{width:16px;height:16px;}
  .pmo-root .sp-erro{margin-bottom:var(--space-4);padding:var(--space-3);border-radius:var(--radius-card);background:var(--color-status-bad-bg);color:var(--color-status-bad);font:var(--text-label);}
  .pmo-root .sp-etapa [aria-invalid="true"]{border-color:var(--color-status-bad);}
  .pmo-root .sp-custo{width:100%;table-layout:fixed;} .pmo-root .sp-custo th:nth-child(1){width:46%;} .pmo-root .sp-custo th:nth-child(5){width:48px;}
  .pmo-root .sp-custo td{padding:var(--space-2);} .pmo-root .sp-custo input{width:100%;}
  .pmo-root .sp-custo .sp-qtd{max-width:90px;margin-left:auto;display:block;} .pmo-root .sp-custo .sp-rs{max-width:160px;margin-left:auto;display:block;}
  .pmo-root .sp-custo tfoot td{border-bottom:0;} .pmo-root .sp-total{font:var(--text-heading);}
  .pmo-root .sp-del svg{width:16px;height:16px;}
  .pmo-root .sp-areas{display:flex;flex-wrap:wrap;gap:var(--space-2);margin:0;padding:0;border:0;}
  .pmo-root .sp-area{display:inline-flex;align-items:center;gap:var(--space-2);padding:var(--space-2) var(--space-3);border:1px solid var(--color-border-control);border-radius:var(--radius-pill);font:var(--text-label);cursor:pointer;}
  .pmo-root .sp-area.on{border-color:var(--color-primary);background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root .sp-area input{margin:0;width:auto;}
  .pmo-root .sp-rodape{display:flex;align-items:center;justify-content:space-between;gap:var(--space-4);margin-top:var(--space-6);padding-top:var(--space-4);border-top:1px solid var(--color-border);}
  .pmo-root .sp-rodape .btn{display:inline-flex;align-items:center;gap:var(--space-2);} .pmo-root .sp-rodape .btn svg,.pmo-root .sp-custo .btn svg{width:16px;height:16px;}
  .pmo-root .sp-custo .btn{display:inline-flex;align-items:center;gap:var(--space-2);}
  .pmo-root .sp-sit{display:inline-flex;align-items:center;gap:var(--space-2);font:var(--text-small);font-weight:700;white-space:nowrap;}
  .pmo-root .sp-dot{width:8px;height:8px;border-radius:var(--radius-pill);background:var(--color-status-none);}
  .pmo-root .sp-sit.amarelo .sp-dot{background:var(--color-status-warn);} .pmo-root .sp-sit.verde .sp-dot{background:var(--color-status-ok);}
  .pmo-root .sp-sit.vermelho .sp-dot{background:var(--color-status-bad);} .pmo-root .sp-sit.azul .sp-dot{background:var(--color-primary);}
  @media (max-width:860px){
    .pmo-root .sp-etapas{grid-template-columns:minmax(0,1fr);margin-bottom:var(--space-4);}
    .pmo-root .sp-etapas li:not(.atual){display:none;}
    .pmo-root .sp-de{display:inline;margin-left:auto;color:var(--color-text-muted);font-weight:400;}
    .pmo-root .sp-tres{grid-template-columns:minmax(0,1fr);}
    .pmo-root .sp-custo,.pmo-root .sp-custo tbody,.pmo-root .sp-custo tr,.pmo-root .sp-custo td{display:block;width:100%;}
    .pmo-root .sp-custo thead{display:none;}
    .pmo-root .sp-custo tr{padding:var(--space-2) 0;border-bottom:1px solid var(--color-border);}
    .pmo-root .sp-custo .sp-qtd,.pmo-root .sp-custo .sp-rs{max-width:none;}
    .pmo-root .sp-custo tfoot{display:block;} .pmo-root .sp-custo tfoot tr{display:flex;justify-content:space-between;align-items:center;border:0;}
    .pmo-root .sp-custo tfoot td{width:auto;}
    .pmo-root .sp-rodape .ct-salvo{display:none;}
    .pmo-root .sp-meus td:nth-child(3){white-space:normal;}
  }

  /* ===== ABA CRONOGRAMA DO PROJETO (projeto-cronograma.js) ===== */
  .pmo-root .cg-resumo{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-3);margin-bottom:var(--space-3);}
  .pmo-root .cg-num{padding:var(--space-4);border-radius:var(--radius-card);background:var(--color-card);}
  .pmo-root .cg-num small{display:block;font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .cg-num b{display:block;margin:var(--space-1) 0;font-size:var(--font-size-stat);}
  .pmo-root .cg-num > span{display:flex;align-items:center;gap:var(--space-2);flex-wrap:wrap;font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .cg-trilho{position:relative;height:8px;margin-top:var(--space-2);border-radius:var(--radius-pill);background:var(--color-track);}
  .pmo-root .cg-trilho i{position:absolute;left:0;top:0;bottom:0;max-width:100%;border-radius:var(--radius-pill);background:var(--color-primary);}
  .pmo-root .cg-trilho em{position:absolute;top:-4px;width:2px;height:16px;margin-left:-1px;background:var(--color-text);}
  .pmo-root .cg-lb{display:flex;align-items:center;gap:var(--space-3);padding:var(--space-3) var(--space-4);margin-bottom:var(--space-4);border:1px dashed var(--color-status-warn);border-radius:var(--radius-card);background:var(--color-status-warn-bg);font-size:var(--font-size-body);}
  .pmo-root .cg-lb > span:nth-child(2){flex:1;}
  .pmo-root .cg-lb.ok{border-style:solid;border-color:var(--color-border);background:var(--color-surface-muted);}
  .pmo-root .cg-lb-ico{flex-shrink:0;display:grid;color:var(--color-status-warn);} .pmo-root .cg-lb.ok .cg-lb-ico{color:var(--color-status-ok);}
  .pmo-root .cg-lb-ico svg{width:20px;height:20px;}
  .pmo-root .cg-acoes{display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);flex-wrap:wrap;margin-bottom:var(--space-3);}
  .pmo-root .cg-acoes-dir{display:flex;align-items:center;gap:var(--space-2);flex-wrap:wrap;}
  .pmo-root .cg-acoes .btn svg{width:16px;height:16px;}
  .pmo-root .cg-visoes{display:inline-flex;gap:2px;padding:var(--space-1);border-radius:var(--radius-button);background:var(--color-card);}
  .pmo-root .cg-visoes button{display:inline-flex;align-items:center;gap:var(--space-2);height:32px;padding:0 var(--space-3);border:0;border-radius:var(--radius-control);background:none;font:var(--text-label);font-weight:700;color:var(--color-text-muted);cursor:pointer;}
  .pmo-root .cg-visoes button svg{width:16px;height:16px;} .pmo-root .cg-visoes button:hover{color:var(--color-text);}
  .pmo-root .cg-visoes button[aria-pressed="true"]{background:var(--color-surface);color:var(--color-text);}
  .pmo-root .cg-salvo{display:inline-flex;align-items:center;gap:var(--space-1);margin-right:var(--space-2);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .cg-salvo svg{width:16px;height:16px;color:var(--color-status-ok);}
  .pmo-root .cg-planilha{display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);margin-bottom:var(--space-3);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .cg-tab{width:100%;border-collapse:collapse;font-size:var(--font-size-body);}
  .pmo-root .cg-tab th{padding:var(--space-3);text-align:left;font:var(--text-label);font-weight:700;color:var(--color-text-muted);border-bottom:1px solid var(--color-border);}
  .pmo-root .cg-tab td{padding:var(--space-3);border-bottom:1px solid var(--color-border);vertical-align:middle;}
  .pmo-root .cg-tab td small{display:block;margin-top:2px;font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .cg-col-prog{width:30%;}
  .pmo-root .cg-n{width:32px;color:var(--color-text-muted);}
  .pmo-root .cg-linha.aberta > td,.pmo-root .cg-det > td{background:var(--color-primary-soft);}
  .pmo-root .cg-linha.aberta > td{border-bottom-color:transparent;}
  .pmo-root .cg-nome{display:flex;align-items:flex-start;gap:var(--space-2);padding:0;border:0;background:none;text-align:left;color:var(--color-text);cursor:pointer;}
  .pmo-root .cg-nome svg{flex-shrink:0;width:16px;height:16px;margin-top:2px;color:var(--color-text-muted);transition:transform var(--motion-fast);}
  .pmo-root .cg-nome[aria-expanded="true"] svg{transform:rotate(90deg);color:var(--color-primary);}
  .pmo-root .cg-nome b{display:block;} .pmo-root .cg-nome small{display:block;margin-top:2px;font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .cg-prog{display:flex;align-items:center;gap:var(--space-3);} .pmo-root .cg-prog .cg-trilho{flex:1;margin:0;}
  .pmo-root .cg-pct{display:inline-flex;align-items:center;gap:var(--space-1);font-weight:700;}
  .pmo-root .cg-pct input{width:68px;height:34px;text-align:right;font-weight:700;}
  .pmo-root .cg-form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-3) var(--space-4);padding-bottom:var(--space-2);}
  .pmo-root .cg-form .field{margin:0;} .pmo-root .cg-form .field label{display:grid;gap:var(--space-1);}
  .pmo-root .cg-dica{margin:var(--space-3) 0 0;font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .cg-form .cg-dica{grid-column:1/-1;margin:0;}
  .pmo-root .cg-form-acoes{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;}
  .pmo-root .cg-link{border:0;background:none;padding:0;font:var(--text-label);font-weight:700;color:var(--color-primary);cursor:pointer;text-decoration:underline;text-underline-offset:2px;}
  .pmo-root .cg-link.perigo{color:var(--color-status-bad);}
  .pmo-root .cg-vazio{display:grid;gap:var(--space-1);justify-items:center;padding:var(--space-8) var(--space-4);border:1px dashed var(--color-border-control);border-radius:var(--radius-card);text-align:center;font-size:var(--font-size-body);}
  .pmo-root .cg-vazio span{color:var(--color-text-muted);}
  .pmo-root .cg-gantt{border:1px solid var(--color-border);border-radius:var(--radius-card);overflow:hidden;}
  .pmo-root .cg-g-cab,.pmo-root .cg-g-linha{display:grid;grid-template-columns:300px minmax(0,1fr);}
  .pmo-root .cg-g-cab{background:var(--color-surface-muted);border-bottom:1px solid var(--color-border);}
  .pmo-root .cg-g-nome-cab{padding:var(--space-3) var(--space-4);font:var(--text-label);font-weight:700;color:var(--color-text-muted);border-right:1px solid var(--color-border);}
  .pmo-root .cg-g-escala{position:relative;height:52px;margin:0 var(--space-3);}
  .pmo-root .cg-g-escala span{position:absolute;top:var(--space-2);padding-left:var(--space-1);font:var(--text-small);font-weight:700;color:var(--color-text-muted);white-space:nowrap;}
  .pmo-root .cg-g-escala .cg-g-hoje-rot{top:auto;bottom:var(--space-2);transform:translateX(-50%);padding:0 var(--space-2);border-radius:var(--radius-pill);background:var(--color-primary);color:var(--color-on-primary);}
  .pmo-root .cg-g-linha{border-bottom:1px solid var(--color-border);}
  .pmo-root .cg-g-nome{display:flex;align-items:center;gap:var(--space-3);min-width:0;padding:var(--space-3) var(--space-4);border:0;border-right:1px solid var(--color-border);background:none;text-align:left;color:var(--color-text);cursor:pointer;}
  .pmo-root .cg-g-nome:hover{background:var(--color-primary-soft);}
  .pmo-root .cg-g-nome span{width:20px;font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .cg-g-nome b{flex:1;min-width:0;font-size:var(--font-size-body);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .pmo-root .cg-g-nome em{font-style:normal;font:var(--text-label);font-weight:700;}
  .pmo-root .cg-g-tempo{position:relative;height:48px;margin:0 var(--space-3);}
  .pmo-root .cg-g-mes{position:absolute;top:0;bottom:0;width:1px;background:var(--color-border);}
  .pmo-root .cg-g-hoje{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--color-primary);z-index:2;}
  .pmo-root .cg-g-barra{position:absolute;top:12px;height:20px;border-radius:var(--radius-control);background:var(--color-status-none-bg);box-shadow:inset 0 0 0 1.5px var(--color-status-none);overflow:hidden;z-index:1;}
  .pmo-root .cg-g-barra i{display:block;height:100%;max-width:100%;background:var(--color-status-none);}
  .pmo-root .cg-g-barra.verde{box-shadow:inset 0 0 0 1.5px var(--color-status-ok);} .pmo-root .cg-g-barra.verde i{background:var(--color-status-ok);}
  .pmo-root .cg-g-barra.amarelo{box-shadow:inset 0 0 0 1.5px var(--color-status-warn);} .pmo-root .cg-g-barra.amarelo i{background:var(--color-status-warn);}
  .pmo-root .cg-g-barra.vermelho{box-shadow:inset 0 0 0 1.5px var(--color-status-bad);} .pmo-root .cg-g-barra.vermelho i{background:var(--color-status-bad);}
  .pmo-root .cg-g-lb{position:absolute;top:36px;height:5px;border-radius:var(--radius-pill);background:var(--color-text-muted);opacity:.55;}
  .pmo-root .cg-g-legenda{display:flex;flex-wrap:wrap;gap:var(--space-5);padding:var(--space-3) var(--space-4);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .cg-g-legenda span{display:inline-flex;align-items:center;gap:var(--space-2);}
  .pmo-root .cg-lg-barra{width:18px;height:10px;border-radius:3px;background:var(--color-status-bad);}
  .pmo-root .cg-lg-lb{width:18px;height:4px;border-radius:2px;background:var(--color-text-muted);opacity:.55;}
  .pmo-root .cg-lg-hoje{width:2px;height:14px;background:var(--color-primary);}
  @media (max-width:860px){
    .pmo-root .cg-resumo{grid-template-columns:minmax(0,1fr);}
    .pmo-root .cg-lb{flex-wrap:wrap;}
    .pmo-root .cg-tab thead{display:none;}
    .pmo-root .cg-tab tr.cg-linha{display:grid;grid-template-columns:32px minmax(0,1fr);border-bottom:1px solid var(--color-border);}
    .pmo-root .cg-tab tr.cg-linha > td{border:0;padding:var(--space-2) var(--space-3);}
    .pmo-root .cg-tab tr.cg-linha > td:not(:first-child):not(:nth-child(2)){grid-column:2;}
    .pmo-root .cg-col-prog{width:auto;}
    .pmo-root .cg-tab tr.cg-det{display:block;} .pmo-root .cg-tab tr.cg-det > td{display:block;} .pmo-root .cg-tab tr.cg-det > td:first-child{display:none;}
    .pmo-root .cg-form{grid-template-columns:minmax(0,1fr);}
    .pmo-root .cg-pct input{min-height:44px;}
    .pmo-root .cg-g-cab,.pmo-root .cg-g-linha{grid-template-columns:140px minmax(0,1fr);}
    .pmo-root .cg-g-nome em{display:none;}
  }

  /* ===== ABA DOCUMENTOS DO PROJETO (projeto-documentos.js) ===== */
  .pmo-root .dc-topo{display:flex;justify-content:space-between;align-items:flex-end;gap:var(--space-6);margin-bottom:var(--space-4);}
  .pmo-root .dc-topo h3,.pmo-root .dc-titulo,.pmo-root .dc-form-cab h3{margin:0;font:var(--text-heading);}
  .pmo-root .dc-topo p{margin:var(--space-1) 0 0;font-size:var(--font-size-body);color:var(--color-text-muted);}
  .pmo-root .dc-prog{flex-shrink:0;min-width:200px;text-align:right;}
  .pmo-root .dc-prog b{font-size:var(--font-size-stat);} .pmo-root .dc-prog span{margin-left:var(--space-2);font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .dc-barra{height:6px;margin-top:var(--space-2);border-radius:var(--radius-pill);background:var(--color-track);overflow:hidden;}
  .pmo-root .dc-barra i{display:block;height:100%;background:var(--color-primary);}
  .pmo-root .dc-lista{display:grid;gap:var(--space-2);margin-bottom:var(--space-8);}
  .pmo-root .dc-modelo{display:flex;align-items:center;gap:var(--space-4);padding:var(--space-4) var(--space-5);border:1px solid var(--color-border);border-radius:var(--radius-card);}
  .pmo-root .dc-modelo.pendente{border-style:dashed;border-color:var(--color-primary);background:var(--color-primary-soft);}
  .pmo-root .dc-modelo.futuro{background:var(--color-surface-muted);border-color:transparent;}
  .pmo-root .dc-modelo.futuro .dc-info b{color:var(--color-text-muted);}
  .pmo-root .dc-marca{flex-shrink:0;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;border:2px solid var(--color-border-control);}
  .pmo-root .dc-modelo.pronto .dc-marca{border-color:var(--color-status-ok);background:var(--color-status-ok);color:var(--color-on-status);}
  .pmo-root .dc-modelo.futuro .dc-marca{border-style:dashed;}
  .pmo-root .dc-marca svg{width:16px;height:16px;}
  .pmo-root .dc-info{flex:1;min-width:0;}
  .pmo-root .dc-info small{display:block;margin-bottom:2px;font:var(--text-small);font-weight:700;color:var(--color-text-muted);}
  .pmo-root .dc-info b{display:block;font-size:var(--font-size-body);overflow-wrap:anywhere;}
  .pmo-root .dc-info > span{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .dc-acoes{display:flex;align-items:center;gap:var(--space-3);flex-shrink:0;}
  .pmo-root .dc-link{border:0;background:none;padding:0;font:var(--text-label);font-weight:700;color:var(--color-primary);cursor:pointer;text-decoration:underline;text-underline-offset:2px;}
  .pmo-root .dc-x{display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:none;color:var(--color-text-muted);cursor:pointer;}
  .pmo-root .dc-x:hover{background:var(--color-surface-muted);color:var(--color-text);}
  .pmo-root .dc-x svg{width:12px;height:12px;}
  .pmo-root .dc-aberto{margin:0 0 var(--space-2) calc(var(--space-5) + 28px + var(--space-4));display:grid;gap:var(--space-3);}
  .pmo-root .dc-campos{margin:0;display:grid;grid-template-columns:minmax(140px,220px) 1fr;gap:var(--space-3) var(--space-4);padding:var(--space-4);border-radius:var(--radius-card);background:var(--color-surface-muted);font-size:var(--font-size-body);}
  .pmo-root .dc-campos dt{font:var(--text-label);font-weight:700;color:var(--color-text-muted);}
  .pmo-root .dc-campos dd{margin:0;white-space:pre-wrap;line-height:1.5;}
  .pmo-root .dc-versoes{display:grid;gap:var(--space-2);font-size:var(--font-size-body);}
  .pmo-root .dc-versoes > b{font:var(--text-label);font-weight:700;color:var(--color-text-muted);}
  .pmo-root .dc-versao{display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);padding:var(--space-2) 0;border-bottom:1px solid var(--color-border);}
  .pmo-root .dc-vazio{margin:0;font-size:var(--font-size-body);color:var(--color-text-muted);font-style:italic;}
  .pmo-root .dc-titulo{margin-bottom:var(--space-3);} .pmo-root .dc-titulo span{font-weight:400;color:var(--color-text-muted);}
  .pmo-root .dc-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:var(--space-3);}
  .pmo-root .dc-solta{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--space-1);min-height:150px;padding:var(--space-4);border:2px dashed var(--color-border-control);border-radius:var(--radius-card);text-align:center;color:var(--color-primary);cursor:pointer;}
  .pmo-root .dc-solta:hover,.pmo-root .dc-solta.sobre{border-color:var(--color-primary);background:var(--color-primary-soft);}
  .pmo-root .dc-solta:focus-within{outline:2px solid var(--color-focus);outline-offset:2px;}
  .pmo-root .dc-solta svg{width:28px;height:28px;margin-bottom:var(--space-1);}
  .pmo-root .dc-solta b{font-size:var(--font-size-body);color:var(--color-text);} .pmo-root .dc-solta span{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .dc-arq{display:flex;flex-direction:column;gap:var(--space-1);min-height:150px;padding:var(--space-4);border-radius:var(--radius-card);background:var(--color-card);}
  .pmo-root .dc-ext{align-self:flex-start;margin-bottom:var(--space-2);padding:var(--space-1) var(--space-2);border-radius:var(--radius-control);background:var(--color-surface);font:var(--text-small);font-weight:800;color:var(--color-primary);}
  .pmo-root .dc-arq b{font-size:var(--font-size-body);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .pmo-root .dc-arq > span{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .dc-arq .dc-acoes{margin-top:auto;justify-content:space-between;}
  .pmo-root .dc-form-cab{display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);margin-bottom:var(--space-4);}
  @media (max-width:640px){
    .pmo-root .dc-topo{flex-direction:column;align-items:stretch;} .pmo-root .dc-prog{text-align:left;}
    .pmo-root .dc-modelo{flex-wrap:wrap;padding:var(--space-4);} .pmo-root .dc-acoes{width:100%;justify-content:flex-end;}
    .pmo-root .dc-aberto{margin-left:0;} .pmo-root .dc-campos{grid-template-columns:minmax(0,1fr);}
    .pmo-root .dc-x{width:44px;height:44px;} .pmo-root .dc-acoes .btn{min-height:44px;}
  }

  /* ===== ABA INFORMAÇÃO DO PROJETO (projeto-informacao.js) ===== */
  .pmo-root .inf{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:var(--space-6);align-items:start;}
  .pmo-root .inf-sec + .inf-sec{margin-top:var(--space-6);padding-top:var(--space-6);border-top:1px solid var(--color-border);}
  .pmo-root .inf-sec h3{font:var(--text-heading);margin:0 0 var(--space-4);}
  .pmo-root .inf-objetivo{font-size:var(--font-size-title);line-height:1.5;margin:0 0 var(--space-5);}
  .pmo-root .inf-campo{margin-bottom:var(--space-4);}
  .pmo-root .inf-campo .lbl{font:var(--text-label);font-weight:700;color:var(--color-text-muted);margin-bottom:var(--space-1);}
  .pmo-root .inf-campo p{margin:0;font-size:var(--font-size-body);line-height:1.6;white-space:pre-line;}
  .pmo-root .inf-2{display:grid;grid-template-columns:1fr 1fr;gap:var(--space-5);}
  .pmo-root .inf-areas,.pmo-root .inf-tags{display:flex;flex-wrap:wrap;gap:var(--space-2);}
  .pmo-root .inf-tags{margin-bottom:var(--space-3);}
  .pmo-root .inf-area,.pmo-root .inf-tag{padding:var(--space-1) var(--space-3);border-radius:var(--radius-pill);font:var(--text-label);}
  .pmo-root .inf-area{background:var(--color-card);}
  .pmo-root .inf-tag{background:var(--color-surface);font-weight:700;}
  .pmo-root .inf-vazio{margin:0;font-size:var(--font-size-body);color:var(--color-text-muted);}
  .pmo-root .inf-linha{list-style:none;margin:0 0 var(--space-4);padding:0;}
  .pmo-root .inf-linha li{position:relative;padding:0 0 var(--space-4) var(--space-6);font-size:var(--font-size-body);}
  .pmo-root .inf-linha li::before{content:"";position:absolute;left:var(--space-1);top:6px;width:10px;height:10px;border-radius:50%;background:var(--color-primary);}
  .pmo-root .inf-linha li:not(:last-child)::after{content:"";position:absolute;left:var(--space-2);top:18px;bottom:2px;width:2px;background:var(--color-border);}
  .pmo-root .inf-linha small{display:block;margin-top:var(--space-1);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .inf-lado{display:grid;gap:var(--space-4);}
  .pmo-root .inf-dados{margin:0;display:grid;grid-template-columns:auto 1fr;gap:var(--space-3) var(--space-4);align-items:center;font-size:var(--font-size-body);}
  .pmo-root .inf-dados dt{font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .inf-dados dd{margin:0;display:flex;justify-content:flex-end;align-items:center;flex-wrap:wrap;gap:var(--space-2);font-weight:700;text-align:right;}
  .pmo-root .inf-dados select{height:36px;width:auto;padding-top:0;padding-bottom:0;font-weight:700;}
  .pmo-root .inf-dados input{height:34px;width:160px;}
  .pmo-root .inf-link{border:0;background:none;padding:0;font:var(--text-label);font-weight:700;color:var(--color-primary);cursor:pointer;text-decoration:underline;text-underline-offset:2px;}
  .pmo-root .inf-nota{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .inf-sub{margin:0 0 var(--space-2);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .inf-acesso h4{margin:var(--space-5) 0 var(--space-1);font:var(--text-label);font-weight:700;}
  .pmo-root .inf-acesso > .inf-sub:first-of-type{margin-bottom:0;}
  .pmo-root .inf-acesso select{height:36px;}
  .pmo-root .inf-pessoa{display:flex;justify-content:space-between;align-items:center;gap:var(--space-2);padding:var(--space-2) 0;border-bottom:1px solid var(--color-border);font-size:var(--font-size-body);overflow-wrap:anywhere;}
  .pmo-root .inf-pessoa button{flex-shrink:0;display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:none;color:var(--color-text-muted);cursor:pointer;}
  .pmo-root .inf-pessoa button:hover{background:var(--color-surface);color:var(--color-text);}
  .pmo-root .inf-pessoa svg{width:12px;height:12px;}
  .pmo-root .inf-add{display:flex;gap:var(--space-2);margin-top:var(--space-2);}
  .pmo-root .inf-add input{height:34px;flex:1;min-width:0;}
  /* Em tela estreita: "Dados do projeto" no topo; os outros cartões depois do conteúdo. */
  @media (max-width:1100px){
    .pmo-root .inf{display:flex;flex-direction:column;gap:var(--space-5);}
    .pmo-root .inf-lado{display:contents;}
    .pmo-root .inf-lado > :first-child{order:-1;}
  }
  @media (max-width:640px){
    .pmo-root .inf-2{grid-template-columns:minmax(0,1fr);}
    .pmo-root .inf-pessoa button{width:44px;height:44px;} .pmo-root .inf-add input,.pmo-root .inf-add .btn{min-height:44px;}
  }

  /* ===== LISTA DE PROJETOS (Kanban, Gantt e tabela) ===== */
  .pmo-root .proj-barra{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2) var(--space-3);margin-bottom:var(--space-3);}
  .pmo-root .proj-barra select{height:38px;width:auto;}
  .pmo-root .proj-visoes{display:inline-flex;gap:2px;padding:var(--space-1);background:var(--color-card);border-radius:var(--radius-button);}
  .pmo-root .proj-visoes button{display:inline-flex;align-items:center;gap:var(--space-2);height:34px;padding:0 14px;border:0;border-radius:var(--radius-control);background:none;font:var(--text-label);font-weight:700;color:var(--color-text-muted);cursor:pointer;}
  .pmo-root .proj-visoes button svg{width:16px;height:16px;}
  .pmo-root .proj-visoes button:hover{color:var(--color-text);}
  .pmo-root .proj-visoes button[aria-pressed="true"]{background:var(--color-surface);color:var(--color-text);}
  .pmo-root .proj-busca{position:relative;flex:1 1 320px;}
  .pmo-root .proj-busca svg{position:absolute;left:12px;top:50%;width:16px;height:16px;transform:translateY(-50%);color:var(--color-text-muted);pointer-events:none;}
  .pmo-root .proj-busca input{height:38px;padding-left:36px;}
  .pmo-root .proj-chips{display:flex;flex-wrap:wrap;gap:var(--space-2);}
  .pmo-root .proj-chip{display:inline-flex;align-items:center;gap:var(--space-2);height:34px;padding:0 14px;border:1px solid var(--color-border-control);border-radius:var(--radius-pill);background:var(--color-surface);font:var(--text-label);font-weight:700;color:var(--color-text);cursor:pointer;white-space:nowrap;}
  .pmo-root .proj-chip:hover{border-color:var(--color-primary);}
  .pmo-root .proj-chip[aria-pressed="true"]{background:var(--color-primary-soft);border-color:var(--color-primary);color:var(--color-text);}
  .pmo-root .proj-chip-n{font-weight:600;opacity:.75;}
  .pmo-root .proj-barra .btn svg{width:16px;height:16px;}
  .pmo-root .proj-limpar{border:0;background:none;padding:var(--space-1) var(--space-2);font:var(--text-label);font-weight:700;color:var(--color-primary);cursor:pointer;text-decoration:underline;text-underline-offset:2px;}
  .pmo-root .proj-mais{display:grid;grid-template-columns:repeat(2,minmax(160px,1fr)) repeat(2,minmax(260px,1.4fr));gap:var(--space-4);padding:var(--space-4);margin-bottom:var(--space-3);background:var(--color-surface-muted);border-radius:var(--radius-card);}
  /* Barra: "como ver" (visão e agrupamento) na linha da busca; campos com o rótulo dentro; filtros em uso com ✕ */
  .pmo-root .proj-modo{display:flex;align-items:center;gap:var(--space-3);margin-left:auto;}
  .pmo-root .proj-divisor{width:1px;height:24px;background:var(--color-border);}
  .pmo-root .proj-sel{display:inline-flex;align-items:center;gap:var(--space-2);height:38px;padding-left:var(--space-3);border:1px solid var(--color-border-control);border-radius:var(--radius-control);background:var(--color-surface);font:var(--text-label);color:var(--color-text-muted);cursor:pointer;}
  .pmo-root .proj-sel.ativo{border-color:var(--color-primary);}
  .pmo-root .proj-sel:focus-within{border-color:var(--color-focus);box-shadow:0 0 0 3px var(--bs-focus);}
  .pmo-root .proj-barra .proj-sel select{height:36px;width:auto;padding-left:0;border:0;background-color:transparent;box-shadow:none;font-weight:700;color:var(--color-text);cursor:pointer;}
  .pmo-root .proj-filtros[aria-expanded="true"]{background:var(--color-primary-soft);border-color:var(--color-primary);}
  .pmo-root .proj-filtros-n{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 var(--space-2);border-radius:var(--radius-pill);background:var(--color-primary);color:var(--color-on-primary);font:var(--text-small);font-weight:800;}
  .pmo-root .proj-faixa{display:flex;align-items:center;gap:var(--space-2);}
  .pmo-root .proj-faixa input{flex:1;min-width:0;}
  .pmo-root .proj-faixa span,.pmo-root .proj-obs{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .proj-obs{margin-top:var(--space-2);}
  .pmo-root .proj-ativos{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2);margin-bottom:var(--space-4);font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .proj-tag{display:inline-flex;align-items:center;gap:var(--space-1);height:28px;padding:0 var(--space-1) 0 var(--space-3);border-radius:var(--radius-pill);background:var(--color-card);font:var(--text-label);color:var(--color-text);}
  .pmo-root .proj-tag b{font-weight:700;}
  .pmo-root .proj-tag button{display:grid;place-items:center;width:22px;height:22px;padding:0;border:0;border-radius:50%;background:none;color:var(--color-text-muted);cursor:pointer;}
  .pmo-root .proj-tag button:hover{background:var(--color-surface);color:var(--color-text);}
  .pmo-root .proj-tag svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.5;}
  .pmo-root .dash-topo .btn svg{width:16px;height:16px;}
  /* Kanban */
  .pmo-root .proj-agrupar{display:flex;justify-content:flex-end;align-items:center;gap:var(--space-2);margin:calc(var(--space-2) * -1) 0 var(--space-3);font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .proj-kanban{display:grid;grid-template-columns:repeat(var(--colunas),minmax(240px,1fr));gap:var(--space-4);align-items:start;overflow-x:auto;padding-bottom:var(--space-2);}
  .pmo-root .proj-coluna{background:var(--color-card);border-radius:var(--radius-panel);padding:14px;min-height:240px;}
  .pmo-root .proj-coluna-t{display:flex;align-items:center;gap:var(--space-2);margin:2px var(--space-1) var(--space-3);font:var(--text-heading);font-size:var(--font-size-body);}
  .pmo-root .proj-coluna-t i{width:10px;height:10px;border-radius:3px;background:var(--color-border-control);flex-shrink:0;}
  .pmo-root .proj-coluna-t i.f0{background:var(--color-phase-1);} .pmo-root .proj-coluna-t i.f1{background:var(--color-phase-2);}
  .pmo-root .proj-coluna-t i.f2{background:var(--color-phase-3);} .pmo-root .proj-coluna-t i.f3{background:var(--color-phase-4);}
  .pmo-root .proj-coluna-n{margin-left:auto;padding:2px 9px;border-radius:var(--radius-pill);background:var(--color-surface);font:var(--text-small);font-weight:700;color:var(--color-text-muted);}
  .pmo-root .proj-coluna-vazia{padding:var(--space-5) var(--space-3);border:2px dashed var(--color-surface);border-radius:var(--radius-card);text-align:center;font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .proj-card{display:flex;flex-direction:column;gap:var(--space-2);padding:14px;margin-bottom:10px;background:var(--color-surface);border-left:4px solid var(--color-border-control);border-radius:var(--radius-card);cursor:pointer;transition:box-shadow var(--motion-fast);}
  .pmo-root .proj-card:hover{box-shadow:var(--shadow-overlay);}
  .pmo-root .proj-card.vermelho{border-left-color:var(--color-lamp-bad);} .pmo-root .proj-card.amarelo{border-left-color:var(--color-lamp-warn);} .pmo-root .proj-card.verde{border-left-color:var(--color-lamp-ok);}
  .pmo-root .proj-card-l1,.pmo-root .proj-card-l3{display:flex;justify-content:space-between;align-items:center;gap:var(--space-2);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .proj-card-l3 > span:last-child{text-align:right;}
  .pmo-root .proj-card .farol-pill{white-space:nowrap;flex-shrink:0;}
  /* O nome é o botão que abre o projeto; o ::after estende o clique ao cartão inteiro, menos às setas */
  .pmo-root .proj-card{position:relative;}
  .pmo-root .proj-card-nome{padding:0;border:0;background:none;text-align:left;color:inherit;cursor:pointer;font:var(--text-heading);font-size:var(--font-size-body);line-height:1.35;}
  .pmo-root .proj-card-nome::after{content:"";position:absolute;inset:0;border-radius:inherit;}
  .pmo-root .proj-card-nome:focus-visible{outline:none;} .pmo-root .proj-card:has(.proj-card-nome:focus-visible){outline:2px solid var(--color-focus);outline-offset:2px;}
  .pmo-root .proj-card-l4{display:flex;justify-content:space-between;align-items:center;gap:var(--space-2);}
  .pmo-root .proj-movers{display:flex;gap:var(--space-1);position:relative;z-index:1;}
  .pmo-root .proj-mover{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:1px solid var(--color-border);border-radius:var(--radius-control);background:var(--color-surface);color:var(--color-text-muted);cursor:pointer;}
  .pmo-root .proj-mover:hover{border-color:var(--color-primary);color:var(--color-primary);}
  .pmo-root .proj-mover svg{width:16px;height:16px;}
  .pmo-root .proj-card[draggable="true"]{cursor:grab;}
  .pmo-root .proj-card.arrastando{opacity:.45;}
  .pmo-root .proj-coluna.alvo{box-shadow:inset 0 0 0 2px var(--color-primary);background:var(--color-primary-soft);}
  .pmo-root .proj-dica{margin-right:auto;font:var(--text-small);color:var(--color-text-muted);}
  /* Pessoa, fases e status (comuns às visões) */
  .pmo-root .proj-pessoa{display:inline-flex;align-items:center;gap:var(--space-2);white-space:nowrap;}
  .pmo-root .proj-av{width:26px;height:26px;border-radius:50%;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;background:var(--color-primary-soft);color:var(--color-primary);font:var(--text-small);font-size:11px;font-weight:800;}
  .pmo-root .proj-fases{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;width:96px;margin-top:var(--space-1);}
  .pmo-root .proj-fases i{height:5px;border-radius:3px;background:var(--color-track);}
  .pmo-root .proj-fases i.feita{background:var(--color-primary);} .pmo-root .proj-fases i.atual{background:var(--color-chrome-accent);}
  .pmo-root .proj-status{display:inline-flex;align-items:center;gap:6px;font:var(--text-label);font-weight:400;white-space:nowrap;}
  .pmo-root .proj-status svg{width:14px;height:14px;color:var(--color-text-muted);}
  /* Tabela */
  .pmo-root .panel.flush-pad{padding:0;overflow:hidden;}
  .pmo-root .proj-tabela{margin:0;}
  .pmo-root .proj-tabela th{background:var(--color-surface-muted);padding:0;}
  .pmo-root .proj-tabela td{padding:12px var(--space-4);}
  .pmo-root .proj-ord{display:flex;align-items:center;gap:6px;width:100%;padding:12px var(--space-4);border:0;background:none;font:var(--text-label);font-weight:600;color:var(--color-text-muted);cursor:pointer;text-align:left;white-space:nowrap;}
  .pmo-root .proj-ord span{opacity:.5;} .pmo-root th[aria-sort="ascending"] .proj-ord,.pmo-root th[aria-sort="descending"] .proj-ord{color:var(--color-text);} .pmo-root th[aria-sort="ascending"] .proj-ord span,.pmo-root th[aria-sort="descending"] .proj-ord span{opacity:1;color:var(--color-primary);}
  .pmo-root .proj-nome{font-weight:700;} .pmo-root .proj-cod{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .proj-prazo{white-space:nowrap;font-variant-numeric:tabular-nums;} .pmo-root .proj-prazo span{display:block;font:var(--text-small);color:var(--color-text-muted);}
  /* Gantt do portfólio */
  .pmo-root .proj-gantt-scroll{overflow-x:auto;border:1px solid var(--color-border);border-radius:var(--radius-panel);background:var(--color-surface);}
  .pmo-root .proj-gantt{display:grid;grid-template-columns:320px minmax(calc(var(--meses) * 64px),1fr);min-width:100%;}
  .pmo-root .proj-gantt-h,.pmo-root .proj-gantt-meses{padding:10px var(--space-4);background:var(--color-surface-muted);border-bottom:1px solid var(--color-border);font:var(--text-label);font-weight:600;color:var(--color-text-muted);}
  .pmo-root .proj-gantt-meses{display:grid;grid-template-columns:repeat(var(--meses),1fr);padding:10px 0;position:relative;}
  .pmo-root .proj-gantt-meses span{padding-left:var(--space-2);border-left:1px solid var(--color-border);}
  .pmo-root .proj-gantt-linha{display:contents;cursor:pointer;}
  .pmo-root .proj-gantt-proj{display:flex;align-items:center;gap:10px;min-width:0;height:58px;padding:0 var(--space-4);border-bottom:1px solid var(--color-border);}
  .pmo-root .proj-gantt-proj > div{min-width:0;}
  .pmo-root .proj-gantt-nome{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .pmo-root .proj-gantt-meta{font:var(--text-small);color:var(--color-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .pmo-root .proj-gantt-tempo{position:relative;border-bottom:1px solid var(--color-border);background-image:linear-gradient(to right,var(--color-border) 1px,transparent 1px);background-size:calc(100% / var(--meses)) 100%;}
  .pmo-root .proj-gantt-linha:hover > div,.pmo-root .proj-gantt-linha:focus-visible > div{background-color:var(--color-surface-muted);}
  .pmo-root .proj-gantt-linha:focus-visible{outline:none;} .pmo-root .proj-gantt-linha:focus-visible .proj-gantt-proj{box-shadow:inset 3px 0 0 var(--color-focus);}
  .pmo-root .proj-barra-g{position:absolute;top:50%;transform:translateY(-50%);height:24px;padding:0 10px;border-radius:var(--radius-pill);display:flex;align-items:center;overflow:hidden;white-space:nowrap;font:var(--text-small);font-weight:700;color:var(--color-on-status);}
  .pmo-root .proj-barra-g.verde{background:var(--color-status-ok);} .pmo-root .proj-barra-g.amarelo{background:var(--color-status-warn);} .pmo-root .proj-barra-g.vermelho{background:var(--color-status-bad);}
  .pmo-root .proj-barra-g.cinza{background:var(--color-status-none);}
  .pmo-root .proj-barra-g.backlog{background:repeating-linear-gradient(45deg,var(--color-status-none),var(--color-status-none) 6px,var(--color-border-control) 6px,var(--color-border-control) 12px);}
  .pmo-root .proj-barra-g.encerrado{background:var(--color-status-none-bg);color:var(--color-text-muted);}
  .pmo-root .proj-hoje{position:absolute;top:0;bottom:0;width:2px;transform:translateX(-1px);}
  .pmo-root .proj-hoje span{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);padding:3px 6px;border-radius:var(--radius-control);background:var(--color-primary);color:var(--color-on-primary);font:var(--text-small);font-size:11px;font-weight:700;white-space:nowrap;}
  .pmo-root .proj-hoje-linha{position:absolute;top:0;bottom:0;width:2px;transform:translateX(-1px);background:var(--color-primary);z-index:1;pointer-events:none;}
  .pmo-root .proj-legenda{display:flex;flex-wrap:wrap;gap:var(--space-2) var(--space-5);margin-top:var(--space-3);font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .proj-legenda span{display:inline-flex;align-items:center;gap:6px;}
  .pmo-root .proj-legenda i{width:22px;height:10px;border-radius:var(--radius-pill);}
  .pmo-root .proj-legenda i.verde{background:var(--color-status-ok);} .pmo-root .proj-legenda i.amarelo{background:var(--color-status-warn);} .pmo-root .proj-legenda i.vermelho{background:var(--color-status-bad);}
  .pmo-root .proj-legenda i.backlog{background:repeating-linear-gradient(45deg,var(--color-status-none),var(--color-status-none) 4px,var(--color-border-control) 4px,var(--color-border-control) 8px);}
  .pmo-root .proj-legenda i.encerrado{background:var(--color-status-none-bg);box-shadow:inset 0 0 0 1px var(--color-border);}
  @media (max-width:860px){
    .pmo-root .proj-busca{max-width:none;flex-basis:100%;}
    .pmo-root .proj-visoes{width:100%;} .pmo-root .proj-visoes button{flex:1;justify-content:center;min-height:44px;}
    .pmo-root .proj-chips{flex-wrap:nowrap;overflow-x:auto;width:100%;} .pmo-root .proj-chip{min-height:44px;}
    .pmo-root .proj-modo{margin-left:0;width:100%;flex-wrap:wrap;} .pmo-root .proj-divisor{display:none;}
    .pmo-root .proj-sel{flex:1 1 140px;min-height:44px;} .pmo-root .proj-barra .proj-sel select{flex:1;min-width:0;}
    .pmo-root .proj-mais{grid-template-columns:minmax(0,1fr);}
    .pmo-root .proj-tag{height:36px;} .pmo-root .proj-tag button{width:32px;height:32px;}
    .pmo-root .proj-gantt{grid-template-columns:200px minmax(calc(var(--meses) * 56px),1fr);}
    .pmo-root .proj-mover{width:44px;height:44px;}
    .pmo-root .proj-agrupar{flex-wrap:wrap;} .pmo-root .proj-dica{flex-basis:100%;}
  }

  /* ===== CELULAR (fica por último para vencer as regras base) ===== */
  /* ===== DASHBOARD (ação primeiro: coluna principal + coluna lateral com os números) ===== */
  .pmo-root .dash-grade{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:var(--space-6);align-items:start;}
  .pmo-root .dash-principal{min-width:0;}
  .pmo-root .dash-topo{display:flex;justify-content:space-between;align-items:flex-start;gap:var(--space-4);flex-wrap:wrap;margin-bottom:var(--space-6);}
  .pmo-root .view-sub.flush{margin:var(--space-1) 0 0;}
  .pmo-root .dash-empresa{min-width:200px;}
  .pmo-root .dash-resumo{display:flex;flex-wrap:wrap;gap:var(--space-2);margin-top:var(--space-3);}
  .pmo-root .dash-resumo-item{display:inline-flex;align-items:center;gap:var(--space-2);padding:6px var(--space-3);border:0;border-radius:var(--radius-pill);font:var(--text-label);font-weight:700;cursor:default;}
  .pmo-root button.dash-resumo-item{cursor:pointer;}
  .pmo-root .dash-resumo-item.vermelho{background:var(--color-status-bad-bg);color:var(--color-status-bad);}
  .pmo-root .dash-resumo-item.amarelo{background:var(--color-status-warn-bg);color:var(--color-status-warn);}
  .pmo-root .dash-resumo-item.info{background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root button.dash-resumo-item[aria-pressed="true"]{box-shadow:inset 0 0 0 2px currentColor;}
  .pmo-root .dash-h2{font:var(--text-heading);margin:0;}
  .pmo-root .dash-secao{margin-bottom:var(--space-6);}
  .pmo-root .dash-ph{display:flex;justify-content:space-between;align-items:center;gap:var(--space-2);flex-wrap:wrap;margin-bottom:var(--space-3);}
  .pmo-root .dash-qtd{font-weight:500;}
  .pmo-root .dash-chip{display:inline-flex;align-items:center;gap:6px;font:var(--text-small);font-weight:700;background:var(--color-primary-soft);color:var(--color-primary);border:0;border-radius:var(--radius-pill);padding:4px 10px;cursor:pointer;}
  .pmo-root .dash-chip:hover{background:var(--color-primary-soft-strong);}
  /* Cartão de atenção: faixa na cor do farol à esquerda, motivo e desvio de custo em destaque */
  .pmo-root .dash-alerta{display:flex;justify-content:space-between;gap:var(--space-5);padding:var(--space-4) var(--space-5);margin-bottom:var(--space-3);background:var(--color-surface);border:1px solid var(--color-border);border-left:4px solid var(--color-border-control);border-radius:var(--radius-card);cursor:pointer;transition:border-color var(--motion-fast),background var(--motion-fast);}
  .pmo-root .dash-alerta:hover{background:var(--color-surface-muted);}
  .pmo-root .dash-alerta.vermelho{border-left-color:var(--color-lamp-bad);}
  .pmo-root .dash-alerta.amarelo{border-left-color:var(--color-lamp-warn);}
  .pmo-root .dash-alerta.verde{border-left-color:var(--color-lamp-ok);}
  .pmo-root .dash-alerta-txt{min-width:0;}
  .pmo-root .dash-alerta-nome{font:var(--text-heading);font-size:var(--font-size-title);}
  .pmo-root .dash-alerta-motivo{font:var(--text-label);font-weight:400;color:var(--color-text-muted);margin-top:var(--space-1);}
  .pmo-root .dash-alerta-meta{display:flex;flex-wrap:wrap;gap:var(--space-1) var(--space-4);font:var(--text-small);color:var(--color-text-muted);margin-top:var(--space-2);}
  .pmo-root .dash-alerta-lado{display:flex;flex-direction:column;align-items:flex-end;gap:var(--space-1);flex-shrink:0;text-align:right;}
  .pmo-root .dash-alerta-desvio{font-size:var(--font-size-stat);font-weight:800;line-height:1.1;margin-top:var(--space-1);font-variant-numeric:tabular-nums;}
  .pmo-root .dash-alerta-desvio.ruim{color:var(--color-status-bad);} .pmo-root .dash-alerta-desvio.alerta{color:var(--color-status-warn);}
  .pmo-root .dash-alerta-rot{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .dash-nome{font-weight:700;}
  .pmo-root .dash-motivo{font:var(--text-small);color:var(--color-text-muted);margin-top:2px;}
  .pmo-root .dash-entrega{display:flex;gap:14px;align-items:center;padding:10px var(--space-2);margin:0 calc(var(--space-2) * -1);border-bottom:1px solid var(--color-border);border-radius:var(--radius-control);cursor:pointer;}
  .pmo-root .dash-entrega:last-child{border-bottom:0;}
  .pmo-root .dash-entrega:hover{background:var(--color-surface-muted);}
  .pmo-root .dash-data{width:52px;height:56px;flex-shrink:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--color-primary-soft);color:var(--color-primary);border-radius:var(--radius-card);line-height:1.1;}
  .pmo-root .dash-data b{font-size:var(--font-size-stat);font-weight:800;}
  .pmo-root .dash-data span{font:var(--text-small);font-weight:700;}
  .pmo-root .dash-entrega-o{flex:1;min-width:0;}
  .pmo-root .dash-entrega-o .dash-nome{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .pmo-root .dash-marco{font:var(--text-small);font-weight:700;padding:2px 10px;border-radius:var(--radius-pill);background:var(--color-primary-soft);color:var(--color-primary);white-space:nowrap;}
  .pmo-root .dash-marco.golive{background:var(--color-status-ok-bg);color:var(--color-status-ok);}
  .pmo-root .dash-quando{font:var(--text-small);color:var(--color-text-muted);white-space:nowrap;min-width:72px;text-align:right;}
  /* Coluna lateral: blocos cinza sem borda */
  .pmo-root .dash-lado{display:flex;flex-direction:column;gap:var(--space-4);}
  .pmo-root .dash-bloco{background:var(--color-card);border-radius:var(--radius-panel);padding:var(--space-5);}
  .pmo-root .dash-bloco-t{font:var(--text-heading);margin:0 0 var(--space-3);}
  .pmo-root .dash-numeros{display:grid;grid-template-columns:1fr 1fr;gap:var(--space-2);}
  .pmo-root .dash-num{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0;padding:var(--space-2);margin:calc(var(--space-2) * -1) 0 0 calc(var(--space-2) * -1);border:0;border-radius:var(--radius-control);background:none;font:inherit;color:inherit;text-align:left;}
  .pmo-root button.dash-num{cursor:pointer;} .pmo-root button.dash-num:hover{background:var(--color-surface);}
  .pmo-root .dash-num-v{font-size:var(--font-size-stat);font-weight:800;line-height:1.1;white-space:nowrap;}
  .pmo-root .dash-num-r{font:var(--text-small);color:var(--color-text-muted);}
  .pmo-root .dash-num-d{font:var(--text-small);font-weight:600;color:var(--color-text-muted);}
  .pmo-root .dash-num-d.ruim{color:var(--color-status-bad);} .pmo-root .dash-num-d.alerta{color:var(--color-status-warn);} .pmo-root .dash-num-d.bom{color:var(--color-status-ok);}
  .pmo-root .dash-farol-barra{display:flex;gap:3px;height:12px;border-radius:var(--radius-pill);overflow:hidden;margin-bottom:var(--space-3);}
  .pmo-root .dash-farol-barra i.vermelho{background:var(--color-lamp-bad);} .pmo-root .dash-farol-barra i.amarelo{background:var(--color-lamp-warn);}
  .pmo-root .dash-farol-barra i.verde{background:var(--color-lamp-ok);} .pmo-root .dash-farol-barra i.cinza{background:var(--color-border-control);}
  .pmo-root .legend-filtro{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:var(--space-1);}
  .pmo-root .legend-filtro button{display:flex;align-items:center;gap:var(--space-2);width:100%;font:var(--text-label);font-weight:400;color:inherit;background:none;border:0;border-radius:var(--radius-control);padding:6px var(--space-2);cursor:pointer;text-align:left;}
  .pmo-root .legend-filtro button:hover{background:var(--color-surface);}
  .pmo-root .legend-filtro button[aria-pressed="true"]{background:var(--color-surface);box-shadow:inset 0 0 0 1px var(--color-primary);}
  .pmo-root .dash-barra{height:10px;border-radius:var(--radius-pill);background:var(--color-surface);overflow:hidden;}
  .pmo-root .dash-barra i{display:block;height:100%;border-radius:inherit;background:var(--color-chart-actual);}
  .pmo-root .dash-custo-l{display:flex;justify-content:space-between;gap:var(--space-2);font:var(--text-label);margin-bottom:var(--space-2);}
  .pmo-root .dash-custo-nota{font:var(--text-small);margin:var(--space-3) 0 0;}
  .pmo-root .dash-custo-nota.alerta{color:var(--color-status-warn);} .pmo-root .dash-custo-nota.ok{color:var(--color-status-ok);}
  .pmo-root .dash-fases-l{display:grid;gap:var(--space-2);font:var(--text-label);font-weight:400;}
  .pmo-root .dash-fases-l > div{display:grid;grid-template-columns:96px minmax(0,1fr) 20px;align-items:center;gap:10px;}
  .pmo-root .dash-fases-l b{text-align:right;}
  .pmo-root .dash-fases-l i.f0{background:var(--color-phase-1);} .pmo-root .dash-fases-l i.f1{background:var(--color-phase-2);}
  .pmo-root .dash-fases-l i.f2{background:var(--color-phase-3);} .pmo-root .dash-fases-l i.f3{background:var(--color-phase-4);}
  .pmo-root .dash-nota{font:var(--text-small);color:var(--color-text-muted);margin:var(--space-3) 0 0;}
  /* Abaixo de 1100px a coluna lateral desce para baixo da principal */
  @media (max-width:1100px){ .pmo-root .dash-grade{grid-template-columns:minmax(0,1fr);} .pmo-root .dash-lado{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));} }
  @media (max-width:640px){ .pmo-root .dash-lado{grid-template-columns:minmax(0,1fr);} .pmo-root .dash-alerta{flex-direction:column;gap:var(--space-3);} .pmo-root .dash-alerta-lado{flex-direction:row;align-items:center;flex-wrap:wrap;text-align:left;} .pmo-root .dash-quando{display:none;} }

  @media (max-width:860px){
    .pmo-root #app{flex-direction:column;}
    .pmo-root #sidebar{width:100%;height:auto;background:var(--color-chrome-top);padding:0;position:sticky;top:0;z-index:20;max-height:100vh;overflow-y:auto;}
    .pmo-root #sidebar .brand{display:flex !important;align-items:center;justify-content:space-between;padding:var(--space-2) var(--space-4);}
    .pmo-root .brand-logo{height:28px;width:auto;}
    .pmo-root .menu-mobile{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:0 var(--space-4);border:1px solid var(--color-border-control);border-radius:var(--radius-button);background:var(--color-surface);color:var(--color-text);font:var(--text-body);font-weight:600;cursor:pointer;}
    .pmo-root #sidebar.menu-aberto .menu-mobile{background:var(--color-primary-soft);border-color:var(--color-primary);color:var(--color-primary);}
    .pmo-root .menu-corpo{display:none;}
    .pmo-root #sidebar.menu-aberto .menu-corpo{display:flex;padding-bottom:var(--space-4);}
    .pmo-root #sidebar .user-box{display:flex !important;}
    .pmo-root .menu-corpo,.pmo-root nav{flex:none;min-height:auto;}
    .pmo-root nav{overflow:visible;}
    .pmo-root .nav-busca input[type="search"]{font-size:16px;}
    .pmo-root .dash-empresa{width:100%;}
    .pmo-root .dash-empresa select{font-size:16px;min-height:44px;}
    .pmo-root .dash-entrega,.pmo-root .dash-alerta,.pmo-root .legend-filtro button,.pmo-root .dash-resumo-item{min-height:44px;}
    .pmo-root #main{padding:var(--space-5) var(--space-4) 48px;}
    .pmo-root .row2,.pmo-root .meta-grid,.pmo-root .sk-grade{grid-template-columns:minmax(0,1fr);}
    .pmo-root #main,.pmo-root .panel{min-width:0;max-width:100%;}
    .pmo-root .cron-table input,.pmo-root .cron-table select{min-width:4.5rem;}
    .pmo-root .panel{padding:var(--space-4);}
    .pmo-root .proj-head{padding:var(--space-4);gap:var(--space-4);}
    .pmo-root .fases{overflow-x:auto;}
    .pmo-root .fases li{min-width:max-content;}
    .pmo-root .tabs{flex-wrap:nowrap;overflow-x:auto;}
    .pmo-root .tab{white-space:nowrap;}
    /* Tabelas largas rolam dentro delas mesmas, não a página */
    .pmo-root table.list,.pmo-root table.cron-table{display:block;overflow-x:auto;max-width:100%;}
    .pmo-root .spread,.pmo-root .sr-head,.pmo-root .detail-head{flex-wrap:wrap;}
    /* Alvos de toque de pelo menos 44px */
    .pmo-root .nav-item,.pmo-root .tree-item,.pmo-root .nav-grupo-tit,.pmo-root .nav-sub,.pmo-root .nav-mais,.pmo-root .tab,.pmo-root .doc-row.clickable{min-height:44px;}
    .pmo-root .icone-btn{width:44px;height:44px;}
    .pmo-root .nav-item,.pmo-root .tree-item,.pmo-root .nav-grupo-tit{align-items:center;}
    .pmo-root .tab{display:flex;align-items:center;}
    .pmo-root .btn,.pmo-root .btn-sm{min-height:44px;}
    .pmo-root .btn-del{min-width:44px;min-height:44px;}
    .pmo-root input[type="text"],.pmo-root input[type="search"],.pmo-root input[type="email"],.pmo-root input[type="number"],.pmo-root input[type="date"],.pmo-root select,.pmo-root .bs-select{min-height:44px;}
    .pmo-root input[type="checkbox"],.pmo-root input[type="radio"]{width:22px;height:22px;}
    .pmo-root .check-row{min-height:44px;}
  }`;