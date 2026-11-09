export const PMO_STYLES = `
  /* Usa só os tokens do design system Farol (src/index.css; regras em docs/design-system.md).
     Os nomes antigos abaixo (--bordo, --ink-soft…) são apelidos usados pelo pmo-app.js:
     ficam só dentro de .pmo-root e apontam para os tokens semânticos. */
  .pmo-root{
    --bordo:var(--color-primary); --bordo-dark:var(--color-primary-hover);
    --bordo-media:color-mix(in srgb,var(--color-primary) 60%,var(--color-surface));
    --bordo-clara:color-mix(in srgb,var(--color-primary) 35%,var(--color-surface));
    --bg:var(--color-page); --bg-soft:var(--color-surface-muted); --ink:var(--color-text); --ink-soft:var(--color-text-muted);
    --border:var(--color-border); --border-light:var(--color-border);
    --verde:var(--color-status-ok); --amarelo:var(--color-status-warn); --vermelho:var(--color-status-bad); --cinza:var(--color-status-none);
    --bs-primary:var(--color-primary); --bs-focus:color-mix(in srgb,var(--color-focus) 22%,transparent);
    --shadow-sm:none; --shadow:var(--shadow-overlay);
    --radius:var(--radius-panel); --radius-sm:var(--radius-control); --radius-lg:var(--radius-header);
  }
  .pmo-root *{box-sizing:border-box;}
  .pmo-root{margin:0;font:var(--text-body);color:var(--color-text);background:var(--color-page);-webkit-font-smoothing:antialiased;}
  .pmo-root #app{display:flex;min-height:100vh;}
  .pmo-root :focus-visible{outline:2px solid var(--color-focus);outline-offset:2px;}

  /* ===== MENU LATERAL ===== */
  .pmo-root #sidebar{width:264px;flex-shrink:0;background:var(--color-surface);color:var(--color-text);border-right:1px solid var(--color-border);display:flex;flex-direction:column;padding:0 0 var(--space-5);overflow:hidden;}
  .pmo-root #sidebar.collapsed{width:60px;}
  .pmo-root .brand{padding:var(--space-6) var(--space-5) var(--space-4);display:flex;}
  .pmo-root .brand-logo{width:128px;height:auto;}

  .pmo-root .user-box{margin:0 var(--space-3);padding:var(--space-3);border-radius:var(--radius-control);background:var(--color-surface-muted);display:flex;align-items:center;gap:var(--space-3);}
  .pmo-root .avatar{width:34px;height:34px;border-radius:50%;background:var(--color-primary-soft-strong);color:var(--color-primary);display:flex;align-items:center;justify-content:center;font:var(--text-label);font-weight:700;flex-shrink:0;}
  .pmo-root .user-box .name{font:var(--text-label);font-weight:600;}
  .pmo-root .user-box .role{font:var(--text-small);color:var(--color-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}

  .pmo-root nav{flex:1;overflow-y:auto;padding:var(--space-3) 0;}
  .pmo-root .nav-item{display:flex;align-items:center;gap:var(--space-3);padding:9px var(--space-5);font:var(--text-body);font-weight:500;color:var(--color-text-muted);cursor:pointer;border-left:3px solid transparent;transition:background var(--motion-fast),color var(--motion-fast);}
  .pmo-root .nav-item:hover{background:var(--color-surface-muted);color:var(--color-text);}
  .pmo-root .nav-item.active{background:var(--color-primary-soft);color:var(--color-primary);border-left-color:var(--color-primary);font-weight:600;}
  .pmo-root .nav-item svg{width:16px;height:16px;flex-shrink:0;}
  .pmo-root .nav-icon-btn{display:flex;align-items:center;justify-content:center;width:40px;height:40px;margin:var(--space-1) auto;border-radius:var(--radius-control);cursor:pointer;color:var(--color-text-muted);transition:background var(--motion-fast),color var(--motion-fast);}
  .pmo-root .nav-icon-btn:hover{background:var(--color-surface-muted);color:var(--color-text);}
  .pmo-root .nav-icon-btn.active{background:var(--color-primary-soft);color:var(--color-primary);}
  .pmo-root .nav-icon-btn svg{width:19px;height:19px;}
  .pmo-root .nav-badge{margin-left:auto;background:var(--color-status-bad);color:var(--color-on-primary);font:var(--text-small);font-weight:700;border-radius:var(--radius-pill);padding:1px 8px;}

  .pmo-root .tree{padding:2px 0 var(--space-2);}
  .pmo-root .tree-group{padding:var(--space-3) var(--space-5) var(--space-1) 44px;font:var(--text-small);font-weight:600;color:var(--color-text-muted);cursor:pointer;display:flex;align-items:center;gap:6px;}
  .pmo-root .tree-group:hover{color:var(--color-text);}
  .pmo-root .tree-item{padding:7px var(--space-5) 7px 44px;font:var(--text-label);color:var(--color-text);cursor:pointer;display:flex;align-items:center;gap:9px;border-left:3px solid transparent;transition:background var(--motion-fast);}
  .pmo-root .tree-item:hover{background:var(--color-surface-muted);}
  .pmo-root .tree-item.active{background:var(--color-primary-soft);color:var(--color-primary);border-left-color:var(--color-primary);font-weight:600;}
  .pmo-root .dot{width:8px;height:8px;border-radius:50%;flex-shrink:0;}
  .pmo-root .dot.verde{background:var(--color-lamp-ok);} .pmo-root .dot.amarelo{background:var(--color-lamp-warn);} .pmo-root .dot.vermelho{background:var(--color-lamp-bad);} .pmo-root .dot.cinza{background:var(--color-border-control);}

  /* ===== ÁREA PRINCIPAL ===== */
  .pmo-root #main{flex:1;min-width:0;padding:var(--space-8) var(--space-10) 60px;}
  .pmo-root .view-title{font:var(--text-display);letter-spacing:-.015em;margin:0 0 var(--space-1);}
  .pmo-root .view-sub{font:var(--text-body);color:var(--color-text-muted);margin:0 0 var(--space-6);}

  .pmo-root .kpi-row{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--space-4);margin-bottom:var(--space-6);}
  .pmo-root .kpi-card{background:var(--color-surface);border:1px solid var(--color-border);border-radius:var(--radius-panel);padding:var(--space-5);}
  .pmo-root .kpi-card .num{font-size:var(--font-size-number);font-weight:700;line-height:1;letter-spacing:-.02em;}
  .pmo-root .kpi-card .lbl{font:var(--text-label);color:var(--color-text-muted);margin-top:var(--space-2);}
  .pmo-root .kpi-card.verde .num{color:var(--color-status-ok);} .pmo-root .kpi-card.amarelo .num{color:var(--color-status-warn);} .pmo-root .kpi-card.vermelho .num{color:var(--color-status-bad);}

  .pmo-root .panel{background:var(--color-surface);border:1px solid var(--color-border);border-radius:var(--radius-panel);padding:var(--space-5) var(--space-6);margin-bottom:var(--space-4);}
  .pmo-root .panel h3{font:var(--text-heading);color:var(--color-text);margin:0 0 var(--space-4);}

  /* ===== DASHBOARD ===== */
  .pmo-root .donut-wrap{display:flex;align-items:center;gap:var(--space-8);flex-wrap:wrap;}
  .pmo-root .donut{width:150px;height:150px;border-radius:50%;position:relative;flex-shrink:0;}
  .pmo-root .donut-hole{position:absolute;inset:24px;background:var(--color-surface);border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;}
  .pmo-root .donut-num{font-size:var(--font-size-number);font-weight:700;line-height:1;}
  .pmo-root .donut-lbl{font:var(--text-small);color:var(--color-text-muted);margin-top:2px;}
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
  .pmo-root .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid transparent;border-radius:var(--radius-button);padding:9px var(--space-4);font:var(--text-body);font-weight:600;cursor:pointer;transition:color var(--motion-fast),background-color var(--motion-fast),border-color var(--motion-fast);}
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
  .pmo-root input[type="text"],.pmo-root input[type="email"],.pmo-root input[type="number"],.pmo-root input[type="date"],.pmo-root input[type="password"],.pmo-root select,.pmo-root textarea,.pmo-root .bs-select{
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

  .pmo-root .pend-action{display:flex;flex-direction:column;gap:11px;min-width:240px;}
  .pmo-root .pend-field{display:flex;flex-direction:column;gap:6px;}
  .pmo-root .pend-lbl{font:var(--text-label);color:var(--color-text-muted);}
  .pmo-root .pend-btns{display:flex;gap:var(--space-2);margin-top:var(--space-1);}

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

  .pmo-root .compare{margin-bottom:6px;}
  .pmo-root .compare .c-label{display:flex;justify-content:space-between;font:var(--text-label);margin-bottom:6px;}
  .pmo-root .bar-track{height:8px;background:var(--color-track);border-radius:var(--radius-control);overflow:hidden;margin-bottom:14px;}
  .pmo-root .bar-fill{height:100%;border-radius:var(--radius-control);transition:width .3s;}
  .pmo-root .bar-fill.prev{background:var(--color-border-control);}
  .pmo-root .bar-fill.real{background:var(--color-primary);}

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

  .pmo-root .diario-entry{padding:14px 0;border-bottom:1px solid var(--color-border);line-height:1.55;}
  .pmo-root .diario-entry .de-meta{font:var(--text-small);color:var(--color-text-muted);margin-bottom:5px;font-weight:600;}
  .pmo-root .diario-form{display:flex;gap:var(--space-3);margin-top:var(--space-4);align-items:flex-end;}
  .pmo-root .diario-form textarea{flex:1;}

  .pmo-root .artefato-card{border:1px solid var(--color-border);border-radius:var(--radius-panel);padding:var(--space-4) var(--space-5);margin-bottom:14px;background:var(--color-surface);}
  .pmo-root .artefato-card .a-top{display:flex;justify-content:space-between;font:var(--text-heading);align-items:center;}
  .pmo-root .artefato-card .a-code{font:var(--text-small);color:var(--color-text-muted);font-weight:600;background:var(--color-surface-muted);padding:3px 9px;border-radius:var(--radius-pill);}
  .pmo-root .artefato-card .a-desc{color:var(--color-text-muted);margin-top:var(--space-2);line-height:1.55;}

  .pmo-root .toast{position:fixed;bottom:28px;right:28px;background:var(--color-text);color:var(--color-surface);padding:14px 22px;border-radius:var(--radius-button);font:var(--text-body);font-weight:600;box-shadow:var(--shadow-overlay);opacity:0;transform:translateY(12px);transition:opacity .25s,transform .25s;pointer-events:none;z-index:50;}
  .pmo-root .toast.show{opacity:1;transform:translateY(0);}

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
  .pmo-root .panel .panel.soft{background:var(--color-surface-muted);border:0;border-radius:var(--radius-panel);padding:var(--space-5);}



  /* ===== STATUS REPORT TAB ===== */
  .pmo-root .sr-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:6px;flex-wrap:wrap;}
  .pmo-root .emp-badge{display:inline-block;font-size:var(--font-size-small);font-weight:600;padding:3px 10px;border-radius:var(--radius-pill);background:var(--bg-soft);color:var(--ink-soft);}
  .pmo-root .sr-sub{font-size:var(--font-size-small);color:var(--ink-soft);margin-bottom:20px;}

  .pmo-root .sr-tl{display:flex;align-items:flex-start;padding:6px 0 2px;}
  .pmo-root .sr-tl-step{flex:1;text-align:center;position:relative;}
  .pmo-root .sr-tl-step::before{content:"";position:absolute;top:14px;left:-50%;width:100%;height:3px;background:var(--border);z-index:0;}
  .pmo-root .sr-tl-step:first-child::before{display:none;}
  .pmo-root .sr-tl-step.done::before,.pmo-root .sr-tl-step.current::before{background:var(--bordo-media);}
  .pmo-root .sr-tl-dot{width:28px;height:28px;border-radius:50%;background:var(--color-surface);border:3px solid var(--border);margin:0 auto 9px;position:relative;z-index:1;display:flex;align-items:center;justify-content:center;font-size:var(--font-size-small);font-weight:700;color:var(--color-on-primary);}
  .pmo-root .sr-tl-step.done .sr-tl-dot{background:var(--bordo-media);border-color:var(--bordo-media);}
  .pmo-root .sr-tl-step.current .sr-tl-dot{background:var(--bordo);border-color:var(--bordo);box-shadow:0 0 0 5px var(--bs-focus);}
  .pmo-root .sr-tl-name{font-size:var(--font-size-small);font-weight:600;}
  .pmo-root .sr-aqui{position:relative;margin-top:7px;display:inline-block;font-size:var(--font-size-small);font-weight:700;color:var(--color-on-primary);background:var(--bordo);border-radius:var(--radius-control);padding:3px 9px;}
  .pmo-root .sr-marco-row{display:flex;gap:24px;justify-content:center;margin-top:14px;font-size:var(--font-size-small);flex-wrap:wrap;color:var(--ink-soft);}
  .pmo-root .sr-marco-row b{color:var(--bordo);}

  .pmo-root .sr-cmp-row{display:grid;grid-template-columns:120px 1fr 130px;align-items:center;gap:12px;font-size:var(--font-size-label);margin-bottom:13px;}
  .pmo-root .sr-cmp-row .sr-track{background:var(--color-track);border-radius:4px;height:8px;overflow:hidden;}
  .pmo-root .sr-cmp-row .sr-fill{height:100%;border-radius:4px;background:var(--bordo-media);}
  .pmo-root .sr-cmp-row.tap .sr-fill{background:var(--color-border-control);}
  .pmo-root .sr-cmp-row.real .sr-fill{background:var(--bordo);}
  .pmo-root .sr-cmp-row.duas-colunas{grid-template-columns:minmax(0,1fr) auto;}
  .pmo-root .sr-cmp-row .sr-val{font-size:var(--font-size-small);text-align:right;font-weight:600;}
  .pmo-root .sr-verdict{margin-top:8px;font-size:var(--font-size-label);font-weight:600;padding:10px 14px;border-radius:var(--radius-sm);}
  .pmo-root .sr-verdict.ok{background:var(--color-status-ok-bg);color:var(--verde);}
  .pmo-root .sr-verdict.estouro{background:var(--color-status-bad-bg);color:var(--vermelho);}
  .pmo-root .sr-verdict.nd{background:var(--bg-soft);color:var(--ink-soft);}

  .pmo-root .sr-act-list{list-style:none;margin:0;padding:0;}
  .pmo-root .sr-act-list li{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:baseline;padding:8px 0;border-bottom:1px dashed var(--border);font-size:var(--font-size-label);line-height:1.4;}
  .pmo-root .sr-act-list li:last-child{border-bottom:none;}
  .pmo-root .sr-act-list .sr-ad{font-size:var(--font-size-small);color:var(--bordo);white-space:nowrap;font-weight:600;}
  .pmo-root .sr-act-list .sr-ar{font-size:var(--font-size-small);color:var(--ink-soft);white-space:nowrap;}
  .pmo-root .sr-act-list.atrasada .sr-ad{color:var(--vermelho);}

  .pmo-root .sr-risk-row{display:grid;grid-template-columns:1fr auto;gap:10px;padding:10px 0;border-bottom:1px dashed var(--border);font-size:var(--font-size-label);}
  .pmo-root .sr-risk-row:last-child{border-bottom:none;}
  .pmo-root .sr-sev{font-size:var(--font-size-small);font-weight:700;padding:2px 9px;border-radius:var(--radius-control);height:fit-content;white-space:nowrap;}
  .pmo-root .sr-sev.alta{background:var(--color-status-bad-bg);color:var(--vermelho);}
  .pmo-root .sr-sev.media{background:var(--color-status-warn-bg);color:var(--amarelo);}
  .pmo-root .sr-sev.baixa{background:var(--color-status-ok-bg);color:var(--verde);}

  .pmo-root .sr-legend{display:flex;gap:16px;flex-wrap:wrap;margin-top:12px;font-size:var(--font-size-small);align-items:center;color:var(--ink-soft);}
  .pmo-root .sr-note{font-size:var(--font-size-small);color:var(--ink-soft);margin-top:10px;line-height:1.55;}
  .pmo-root .sr-curve-svg text{font-family:inherit;font-size:var(--font-size-small);fill:var(--ink-soft);}

  /* ===== GANTT (Frappe Gantt — MIT) ===== */
  .pmo-root .gantt-container{border:1px solid var(--border);border-radius:var(--radius);overflow-x:auto;background:var(--color-surface);padding:8px;box-shadow:var(--shadow-sm);}
  .pmo-root .gantt-fallback-note{font-size:var(--font-size-small);color:var(--ink-soft);margin-bottom:14px;line-height:1.5;background:var(--bg-soft);padding:11px 16px;border-radius:var(--radius-sm);}
  .pmo-root .gantt-container, .pmo-root .gantt-container *, .pmo-root .gantt-popup-wrapper, .pmo-root .gantt-popup-wrapper *{font-family:var(--font-sans) !important;}
  .pmo-root .gantt-container .bar-label{fill:var(--ink);}
  .pmo-root .cron-table th, .pmo-root .cron-table td{white-space:nowrap;}
  .pmo-root .cron-table input, .pmo-root .cron-table select{border:1px solid transparent;background:transparent;font:inherit;font-size:var(--font-size-label);width:100%;padding:5px 7px;border-radius:var(--radius-control);color:var(--ink);transition:border-color .15s,background .15s;}
  .pmo-root .cron-table input:hover, .pmo-root .cron-table select:hover{border-color:var(--border);}
  .pmo-root .cron-table input:focus, .pmo-root .cron-table select:focus{border-color:var(--bordo);background:var(--bg-soft);outline:none;box-shadow:0 0 0 .2rem var(--bs-focus);}
  .pmo-root .cron-table input[type="date"], .pmo-root .cron-table input[type="number"]{min-width:80px;}
  .pmo-root .btn-del{background:none;border:none;color:var(--vermelho);cursor:pointer;font-size:var(--font-size-body);padding:5px 9px;border-radius:var(--radius-sm);transition:background var(--motion-fast);}
  .pmo-root .btn-del:hover{background:var(--color-status-bad-bg);}
  .pmo-root .bar-wrapper.gantt-done .bar-progress{fill:var(--verde);}
  .pmo-root .bar-wrapper.gantt-done .bar{fill:var(--color-status-ok-bg);stroke:var(--verde);}
  .pmo-root .bar-wrapper.gantt-red .bar-progress{fill:var(--vermelho);}
  .pmo-root .bar-wrapper.gantt-red .bar{fill:var(--color-status-bad-bg);stroke:var(--vermelho);}
  .pmo-root .bar-wrapper.gantt-yellow .bar-progress{fill:var(--amarelo);}
  .pmo-root .bar-wrapper.gantt-yellow .bar{fill:var(--color-status-warn-bg);stroke:var(--amarelo);}
  .pmo-root .bar-wrapper.gantt-green .bar-progress{fill:var(--verde);}
  .pmo-root .bar-wrapper.gantt-green .bar{fill:var(--color-status-ok-bg);stroke:var(--verde);}
  .pmo-root .bar-wrapper.gantt-pending .bar-progress{fill:var(--cinza);}
  .pmo-root .bar-wrapper.gantt-pending .bar{fill:var(--bg-soft);stroke:var(--border);}

  /* ===== CELULAR (fica por último para vencer as regras base) ===== */
  @media (max-width:860px){
    .pmo-root #app{flex-direction:column;}
    .pmo-root #sidebar,.pmo-root #sidebar.collapsed{width:100%;border-right:0;border-bottom:1px solid var(--color-border);padding:0;position:sticky;top:0;z-index:20;max-height:100vh;overflow-y:auto;}
    .pmo-root #sidebar .brand,.pmo-root #sidebar.collapsed .brand{display:flex !important;align-items:center;justify-content:space-between;padding:var(--space-2) var(--space-4);}
    .pmo-root .brand-logo{width:88px;}
    .pmo-root .menu-mobile{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:0 var(--space-4);border:1px solid var(--color-border-control);border-radius:var(--radius-button);background:var(--color-surface);color:var(--color-text);font:var(--text-body);font-weight:600;cursor:pointer;}
    .pmo-root #sidebar.menu-aberto .menu-mobile{background:var(--color-primary-soft);border-color:var(--color-primary);color:var(--color-primary);}
    .pmo-root .menu-corpo{display:none;}
    .pmo-root #sidebar.menu-aberto .menu-corpo{display:flex;padding-bottom:var(--space-4);}
    .pmo-root #sidebar .user-box{display:flex !important;}
    .pmo-root [data-action="toggle-sidebar"]{display:none !important;}
    .pmo-root #main{padding:var(--space-5) var(--space-4) 48px;}
    .pmo-root .kpi-row,.pmo-root .row2,.pmo-root .meta-grid,.pmo-root .sk-grade{grid-template-columns:minmax(0,1fr);}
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
    .pmo-root .sr-tl{overflow-x:auto;}
    .pmo-root .sr-tl-step{min-width:84px;}
    .pmo-root .sr-cmp-row{grid-template-columns:minmax(0,1fr) auto;row-gap:var(--space-1);}
    .pmo-root .sr-cmp-row .sr-track{min-width:0;}
    .pmo-root .sr-cmp-row .sr-track{grid-column:1 / -1;grid-row:2;}
    .pmo-root .donut-wrap{gap:var(--space-5);}
    .pmo-root .spread,.pmo-root .sr-head,.pmo-root .detail-head{flex-wrap:wrap;}
    /* Alvos de toque de pelo menos 44px */
    .pmo-root .nav-item,.pmo-root .tree-item,.pmo-root .tree-group,.pmo-root .tab,.pmo-root .doc-row.clickable{min-height:44px;}
    .pmo-root .nav-item,.pmo-root .tree-item,.pmo-root .tree-group{align-items:center;}
    .pmo-root .tab{display:flex;align-items:center;}
    .pmo-root .btn,.pmo-root .btn-sm{min-height:44px;}
    .pmo-root .btn-del{min-width:44px;min-height:44px;}
    .pmo-root input[type="text"],.pmo-root input[type="email"],.pmo-root input[type="number"],.pmo-root input[type="date"],.pmo-root select,.pmo-root .bs-select{min-height:44px;}
    .pmo-root input[type="checkbox"],.pmo-root input[type="radio"]{width:22px;height:22px;}
    .pmo-root .check-row{min-height:44px;}
  }`;