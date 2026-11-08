export const PMO_STYLES = `
  :root{
    --bordo:#7c1d1f; --bordo-dark:#5c1618; --bordo-media:#D75B5E; --bordo-clara:#F26868;
    --bg:#F4F6F9; --bg-soft:#F8F9FA; --ink:#212529; --ink-soft:#6c757d;
    --border:#dee2e6; --border-light:#e9ecef;
    --verde:#2E7D46; --amarelo:#C6841F; --vermelho:#B23A2E; --cinza:#9B9490;
    --bs-primary:#7c1d1f; --bs-focus:rgba(124,29,31,.25);
    --shadow-sm:0 .125rem .25rem rgba(17,24,39,.06);
    --shadow:0 .25rem .5rem rgba(17,24,39,.08);
    --radius:.5rem; --radius-sm:.375rem; --radius-lg:.75rem;
  }
  .pmo-root *{box-sizing:border-box;}
  .pmo-root{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:var(--ink);background:var(--bg);font-size:14px;-webkit-font-smoothing:antialiased;}
  .pmo-root #app{display:flex;min-height:100vh;}

  /* ===== SIDEBAR ===== */
  .pmo-root #sidebar{width:264px;flex-shrink:0;background:linear-gradient(180deg,#7c1d1f 0%,#5c1618 100%);color:#fff;display:flex;flex-direction:column;padding:0 0 20px;transition:width .2s ease;overflow:hidden;box-shadow:var(--shadow);}
  .pmo-root .brand{padding:20px 22px 18px;border-bottom:1px solid rgba(255,255,255,.14);display:flex;flex-direction:column;align-items:center;}
  .pmo-root .brand-logo{max-width:160px;width:100%;height:auto;}

  .pmo-root .user-box{padding:16px 22px;border-bottom:1px solid rgba(255,255,255,.14);display:flex;align-items:center;gap:11px;}
  .pmo-root .avatar{width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;flex-shrink:0;letter-spacing:.02em;}
  .pmo-root .user-box .name{font-size:13px;font-weight:600;line-height:1.25;}
  .pmo-root .user-box .role{font-size:11px;opacity:.72;margin-top:1px;}

  .pmo-root nav{flex:1;overflow-y:auto;padding:12px 0;}
  .pmo-root .nav-item{display:flex;align-items:center;gap:11px;padding:11px 22px;font-size:13px;font-weight:500;letter-spacing:0;text-transform:none;cursor:pointer;opacity:.82;border-left:3px solid transparent;transition:background .15s,opacity .15s;}
  .pmo-root .nav-item:hover{background:rgba(255,255,255,.1);opacity:1;}
  .pmo-root .nav-item.active{background:rgba(255,255,255,.16);border-left-color:#fff;opacity:1;font-weight:600;}
  .pmo-root .nav-item svg{width:16px;height:16px;flex-shrink:0;}
  .pmo-root .nav-icon-btn{display:flex;align-items:center;justify-content:center;width:40px;height:40px;margin:4px auto;border-radius:var(--radius-sm);cursor:pointer;opacity:.8;color:#fff;transition:background .15s,opacity .15s;}
  .pmo-root .nav-icon-btn:hover,.pmo-root .nav-icon-btn.active{background:rgba(255,255,255,.16);opacity:1;}
  .pmo-root .nav-icon-btn svg{width:19px;height:19px;}
  .pmo-root .nav-badge{margin-left:auto;background:var(--vermelho);color:#fff;font-size:10.5px;border-radius:20px;padding:1px 8px;font-weight:700;}

  .pmo-root .tree{padding:2px 0 10px;}
  .pmo-root .tree-group{padding:8px 22px 4px 40px;font-size:10.5px;font-weight:700;letter-spacing:.06em;opacity:.6;cursor:pointer;display:flex;align-items:center;gap:6px;text-transform:uppercase;}
  .pmo-root .tree-item{padding:8px 22px 8px 48px;font-size:12.5px;cursor:pointer;display:flex;align-items:center;gap:9px;opacity:.88;border-radius:0;transition:background .15s,opacity .15s;}
  .pmo-root .tree-item:hover{background:rgba(255,255,255,.1);opacity:1;}
  .pmo-root .tree-item.active{background:rgba(255,255,255,.18);font-weight:600;opacity:1;}
  .pmo-root .dot{width:8px;height:8px;border-radius:50%;flex-shrink:0;}
  .pmo-root .dot.verde{background:var(--verde);} .pmo-root .dot.amarelo{background:var(--amarelo);} .pmo-root .dot.vermelho{background:var(--vermelho);} .pmo-root .dot.cinza{background:rgba(255,255,255,.45);}
  .pmo-root .dot.azul{background:#2563eb;} .pmo-root .dot.roxa{background:#7c3aed;}

  /* ===== MAIN ===== */
  .pmo-root #main{flex:1;min-width:0;padding:34px 40px 60px;}
  .pmo-root .view-title{font-size:24px;font-weight:700;margin:0 0 4px;letter-spacing:-.01em;}
  .pmo-root .view-sub{font-size:13px;color:var(--ink-soft);margin:0 0 28px;}

  .pmo-root .kpi-row{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-bottom:28px;}
  .pmo-root .kpi-card{background:#fff;border:1px solid var(--border);border-radius:var(--radius);padding:20px 20px 18px;box-shadow:var(--shadow-sm);transition:box-shadow .15s,transform .15s;}
  .pmo-root .kpi-card:hover{box-shadow:var(--shadow);transform:translateY(-1px);}
  .pmo-root .kpi-card .num{font-size:30px;font-weight:700;line-height:1;letter-spacing:-.02em;}
  .pmo-root .kpi-card .lbl{font-size:11px;color:var(--ink-soft);text-transform:uppercase;letter-spacing:.05em;margin-top:8px;font-weight:600;}
  .pmo-root .kpi-card.verde .num{color:var(--verde);} .pmo-root .kpi-card.amarelo .num{color:var(--amarelo);} .pmo-root .kpi-card.vermelho .num{color:var(--vermelho);}

  .pmo-root .panel{background:#fff;border:1px solid var(--border);border-radius:var(--radius);padding:22px 24px;margin-bottom:22px;box-shadow:var(--shadow-sm);}
  .pmo-root .panel h3{font-size:13px;text-transform:uppercase;letter-spacing:.05em;margin:0 0 18px;color:var(--bordo-dark);font-weight:700;}

  .pmo-root table.list{width:100%;border-collapse:collapse;font-size:13px;}
  .pmo-root table.list th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--ink-soft);border-bottom:2px solid var(--border);padding:0 12px 10px;font-weight:600;}
  .pmo-root table.list td{padding:13px 12px;border-bottom:1px solid var(--border-light);vertical-align:middle;}
  .pmo-root table.list tr:last-child td{border-bottom:none;}
  .pmo-root table.list tr.clickable:hover{background:var(--bg-soft);cursor:pointer;}
  .pmo-root .farol-pill{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;padding:3px 10px;border-radius:20px;background:var(--bg-soft);}
  .pmo-root .farol-pill .dot{width:9px;height:9px;}
  .pmo-root .farol-pill.verde{color:var(--verde);background:rgba(46,125,70,.1);} .pmo-root .farol-pill.amarelo{color:var(--amarelo);background:rgba(198,132,31,.1);} .pmo-root .farol-pill.vermelho{color:var(--vermelho);background:rgba(178,58,46,.1);} .pmo-root .farol-pill.cinza{color:var(--ink-soft);background:var(--bg-soft);}
  .pmo-root .farol-pill .dot.verde{background:var(--verde);} .pmo-root .farol-pill .dot.amarelo{background:var(--amarelo);} .pmo-root .farol-pill .dot.vermelho{background:var(--vermelho);} .pmo-root .farol-pill .dot.cinza{background:var(--cinza);}

  .pmo-root .gauge-wrap{display:flex;flex-direction:column;align-items:center;gap:6px;}
  .pmo-root .gauge-wrap .g-label{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;}

  /* ===== BUTTONS (Bootstrap 5) ===== */
  .pmo-root .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid transparent;border-radius:var(--radius-sm);padding:.45rem .9rem;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;line-height:1.4;transition:color .15s,background-color .15s,border-color .15s,box-shadow .15s;}
  .pmo-root .btn:focus{outline:0;box-shadow:0 0 0 .2rem var(--bs-focus);}
  .pmo-root .btn-primary{background:var(--bordo);color:#fff;border-color:var(--bordo);} .pmo-root .btn-primary:hover{background:var(--bordo-dark);border-color:var(--bordo-dark);}
  .pmo-root .btn-ghost{background:#fff;color:var(--bordo);border:1px solid var(--bordo);} .pmo-root .btn-ghost:hover{background:var(--bordo);color:#fff;}
  .pmo-root .btn-approve{background:var(--verde);color:#fff;border-color:var(--verde);} .pmo-root .btn-approve:hover{filter:brightness(.92);}
  .pmo-root .btn-reject{background:#fff;color:var(--vermelho);border:1px solid var(--vermelho);} .pmo-root .btn-reject:hover{background:var(--vermelho);color:#fff;}
  .pmo-root .btn-sm{padding:.32rem .65rem;font-size:12px;border-radius:calc(var(--radius-sm) - 1px);}

  /* ===== FORMS (Bootstrap 5 form-control / form-select) — aplica em todo o app ===== */
  .pmo-root .field{margin-bottom:18px;}
  .pmo-root label{display:block;font-size:12px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--ink);margin-bottom:7px;}
  .pmo-root label .req{color:var(--vermelho);}
  .pmo-root input[type="text"],.pmo-root input[type="email"],.pmo-root input[type="number"],.pmo-root input[type="date"],.pmo-root input[type="password"],.pmo-root select,.pmo-root textarea{
    display:block;width:100%;padding:.5rem .85rem;font-size:13.5px;font-weight:400;line-height:1.5;color:#212529;background-color:#fff;background-clip:padding-box;
    border:1px solid #ced4da;border-radius:var(--radius-sm);transition:border-color .15s ease-in-out,box-shadow .15s ease-in-out;font-family:inherit;
  }
  .pmo-root input::placeholder,.pmo-root textarea::placeholder{color:#adb5bd;}
  .pmo-root input:focus,.pmo-root select:focus,.pmo-root textarea:focus{color:#212529;background-color:#fff;border-color:#C9787A;outline:0;box-shadow:0 0 0 .25rem var(--bs-focus);}
  .pmo-root input:disabled,.pmo-root select:disabled,.pmo-root textarea:disabled{background-color:#e9ecef;opacity:1;}
  .pmo-root select{
    appearance:none;-webkit-appearance:none;-moz-appearance:none;
    background-image:url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%23495057' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m2 5 6 6 6-6'/%3e%3c/svg%3e");
    background-repeat:no-repeat;background-position:right .85rem center;background-size:16px 12px;padding-right:2.25rem;
  }
  .pmo-root textarea{resize:vertical;min-height:74px;}
  .pmo-root .row2{display:grid;grid-template-columns:1fr 1fr;gap:18px;}

  /* ===== Bootstrap 5 form-select (for selects outside <form>, e.g. action cells) ===== */
  .pmo-root .bs-select{display:block;width:100%;padding:.5rem .85rem;font-size:13.5px;font-weight:400;line-height:1.5;color:#212529;background-color:#fff;background-clip:padding-box;border:1px solid #ced4da;border-radius:var(--radius-sm);font-family:inherit;appearance:none;-webkit-appearance:none;-moz-appearance:none;background-image:url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%23495057' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m2 5 6 6 6-6'/%3e%3c/svg%3e");background-repeat:no-repeat;background-position:right .85rem center;background-size:16px 12px;padding-right:2.25rem;transition:border-color .15s ease-in-out,box-shadow .15s ease-in-out;}
  .pmo-root .bs-select:focus{color:#212529;background-color:#fff;border-color:#C9787A;outline:0;box-shadow:0 0 0 .25rem var(--bs-focus);}
  .pmo-root .bs-select:disabled{background-color:#e9ecef;opacity:1;}
  .pmo-root .pend-action{display:flex;flex-direction:column;gap:11px;min-width:240px;}
  .pmo-root .pend-field{display:flex;flex-direction:column;gap:6px;}
  .pmo-root .pend-lbl{font-size:10.5px;font-weight:700;color:var(--ink-soft);text-transform:uppercase;letter-spacing:.04em;}
  .pmo-root .pend-btns{display:flex;gap:8px;margin-top:4px;}

  .pmo-root .req-card{border:1px solid var(--border);border-radius:var(--radius);padding:18px 20px;margin-bottom:16px;background:#fff;box-shadow:var(--shadow-sm);}
  .pmo-root .req-card .req-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;}
  .pmo-root .req-card .req-nome{font-weight:700;font-size:15px;}
  .pmo-root .req-card .req-meta{font-size:12px;color:var(--ink-soft);margin-top:3px;}
  .pmo-root .req-card .req-body{font-size:13px;margin-top:12px;line-height:1.6;}
  .pmo-root .req-card .req-body b{color:var(--bordo-dark);}
  .pmo-root .req-actions{display:flex;gap:10px;margin-top:16px;}

  .pmo-root .empty{color:var(--ink-soft);font-size:13px;padding:24px 0;text-align:center;}

  .pmo-root .detail-head{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;}
  .pmo-root .detail-head .codigo{font-size:12px;color:var(--ink-soft);font-weight:600;letter-spacing:.02em;margin-top:2px;}
  .pmo-root .meta-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;margin-bottom:20px;}
  .pmo-root .meta-box{background:var(--bg-soft);border:1px solid var(--border-light);border-radius:var(--radius-sm);padding:14px 16px;}
  .pmo-root .meta-box .lbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--ink-soft);font-weight:600;}
  .pmo-root .meta-box .val{font-size:15px;font-weight:600;margin-top:4px;}

  .pmo-root .compare{margin-bottom:6px;}
  .pmo-root .compare .c-label{display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;}
  .pmo-root .compare .c-label b{font-size:13px;}
  .pmo-root .bar-track{height:10px;background:var(--bg-soft);border-radius:6px;overflow:hidden;margin-bottom:14px;}
  .pmo-root .bar-fill{height:100%;border-radius:6px;transition:width .3s;}
  .pmo-root .bar-fill.prev{background:var(--ink-soft);opacity:.35;}
  .pmo-root .bar-fill.real{background:var(--bordo);}

  .pmo-root .tabs{display:flex;gap:2px;border-bottom:1px solid var(--border);margin-bottom:20px;flex-wrap:wrap;}
  .pmo-root .tab{padding:10px 18px;font-size:13px;font-weight:600;text-transform:none;letter-spacing:0;cursor:pointer;color:var(--ink-soft);border-bottom:2px solid transparent;border-radius:var(--radius-sm) var(--radius-sm) 0 0;transition:color .15s,background .15s;}
  .pmo-root .tab:hover{color:var(--ink);}
  .pmo-root .tab.active{color:var(--bordo);border-bottom-color:var(--bordo);}

  .pmo-root .doc-row{display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid var(--border-light);font-size:13px;}
  .pmo-root .doc-row:last-child{border-bottom:none;}
  .pmo-root .doc-row .doc-name{font-weight:600;}
  .pmo-root .doc-row .doc-meta{color:var(--ink-soft);font-size:11.5px;}

  .pmo-root .phase-row{display:grid;grid-template-columns:34px 1fr 110px;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--border-light);font-size:13px;}
  .pmo-root .phase-row:last-child{border-bottom:none;}
  .pmo-root .phase-badge{font-size:10.5px;font-weight:600;padding:3px 10px;border-radius:20px;text-align:center;}
  .pmo-root .phase-badge.concluido{background:rgba(46,125,70,.12);color:var(--verde);}
  .pmo-root .phase-badge.andamento{background:rgba(198,132,31,.12);color:var(--amarelo);}
  .pmo-root .phase-badge.naoiniciado{background:var(--bg-soft);color:var(--ink-soft);}
  .pmo-root .phase-badge.atrasado{background:rgba(178,58,46,.12);color:var(--vermelho);}

  .pmo-root .diario-entry{padding:14px 0;border-bottom:1px solid var(--border-light);font-size:13px;line-height:1.55;}
  .pmo-root .diario-entry .de-meta{font-size:11.5px;color:var(--ink-soft);margin-bottom:5px;font-weight:600;}
  .pmo-root .diario-form{display:flex;gap:12px;margin-top:16px;align-items:flex-end;}
  .pmo-root .diario-form textarea{flex:1;}

  .pmo-root .artefato-card{border:1px solid var(--border);border-radius:var(--radius);padding:18px 20px;margin-bottom:14px;background:#fff;box-shadow:var(--shadow-sm);transition:box-shadow .15s;}
  .pmo-root .artefato-card:hover{box-shadow:var(--shadow);}
  .pmo-root .artefato-card .a-top{display:flex;justify-content:space-between;font-weight:700;font-size:14px;align-items:center;}
  .pmo-root .artefato-card .a-code{font-size:11.5px;color:var(--ink-soft);font-weight:600;background:var(--bg-soft);padding:3px 9px;border-radius:20px;}
  .pmo-root .artefato-card .a-desc{font-size:13px;color:var(--ink-soft);margin-top:8px;line-height:1.55;}

  .pmo-root .toast{position:fixed;bottom:28px;right:28px;background:rgba(33,37,41,.95);color:#fff;padding:14px 22px;border-radius:var(--radius);font-size:13px;font-weight:600;box-shadow:0 .5rem 1.5rem rgba(0,0,0,.28);opacity:0;transform:translateY(12px);transition:all .25s;pointer-events:none;z-index:50;backdrop-filter:blur(4px);}
  .pmo-root .toast.show{opacity:1;transform:translateY(0);}

  @media (max-width:860px){
    .pmo-root #app{flex-direction:column;}
    .pmo-root #sidebar{width:100%;}
    .pmo-root #main{padding:26px 18px 50px;}
    .pmo-root .kpi-row,.pmo-root .meta-grid,.pmo-root .row2{grid-template-columns:1fr 1fr;}
  }

  /* ===== STATUS REPORT TAB ===== */
  .pmo-root .sr-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:6px;flex-wrap:wrap;}
  .pmo-root .emp-badge{display:inline-block;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;padding:3px 10px;border-radius:20px;background:var(--bg-soft);color:var(--ink-soft);}
  .pmo-root .sr-sub{font-size:12px;color:var(--ink-soft);margin-bottom:20px;}

  .pmo-root .sr-tl{display:flex;align-items:flex-start;padding:6px 0 2px;}
  .pmo-root .sr-tl-step{flex:1;text-align:center;position:relative;}
  .pmo-root .sr-tl-step::before{content:"";position:absolute;top:14px;left:-50%;width:100%;height:3px;background:var(--border);z-index:0;}
  .pmo-root .sr-tl-step:first-child::before{display:none;}
  .pmo-root .sr-tl-step.done::before,.pmo-root .sr-tl-step.current::before{background:var(--bordo-media);}
  .pmo-root .sr-tl-dot{width:28px;height:28px;border-radius:50%;background:#fff;border:3px solid var(--border);margin:0 auto 9px;position:relative;z-index:1;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;}
  .pmo-root .sr-tl-step.done .sr-tl-dot{background:var(--bordo-media);border-color:var(--bordo-media);}
  .pmo-root .sr-tl-step.current .sr-tl-dot{background:var(--bordo);border-color:var(--bordo);box-shadow:0 0 0 5px rgba(124,29,31,.18);}
  .pmo-root .sr-tl-name{font-size:12px;font-weight:600;}
  .pmo-root .sr-aqui{position:relative;margin-top:7px;display:inline-block;font-size:9.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#fff;background:var(--bordo);border-radius:4px;padding:3px 9px;}
  .pmo-root .sr-marco-row{display:flex;gap:24px;justify-content:center;margin-top:14px;font-size:12px;flex-wrap:wrap;color:var(--ink-soft);}
  .pmo-root .sr-marco-row b{color:var(--bordo);}

  .pmo-root .sr-cmp-row{display:grid;grid-template-columns:120px 1fr 130px;align-items:center;gap:12px;font-size:12.5px;margin-bottom:13px;}
  .pmo-root .sr-cmp-row .sr-track{background:var(--bg-soft);border-radius:4px;height:22px;overflow:hidden;}
  .pmo-root .sr-cmp-row .sr-fill{height:100%;border-radius:4px;background:var(--bordo-media);}
  .pmo-root .sr-cmp-row.tap .sr-fill{background:var(--ink-soft);opacity:.4;}
  .pmo-root .sr-cmp-row.real .sr-fill{background:var(--bordo);}
  .pmo-root .sr-cmp-row .sr-val{font-size:12px;text-align:right;font-weight:600;}
  .pmo-root .sr-verdict{margin-top:8px;font-size:12.5px;font-weight:600;padding:10px 14px;border-radius:var(--radius-sm);}
  .pmo-root .sr-verdict.ok{background:rgba(46,125,70,.1);color:var(--verde);}
  .pmo-root .sr-verdict.estouro{background:rgba(178,58,46,.1);color:var(--vermelho);}
  .pmo-root .sr-verdict.nd{background:var(--bg-soft);color:var(--ink-soft);}

  .pmo-root .sr-act-list{list-style:none;margin:0;padding:0;}
  .pmo-root .sr-act-list li{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:baseline;padding:8px 0;border-bottom:1px dashed var(--border);font-size:12.5px;line-height:1.4;}
  .pmo-root .sr-act-list li:last-child{border-bottom:none;}
  .pmo-root .sr-act-list .sr-ad{font-size:11px;color:var(--bordo);white-space:nowrap;font-weight:600;}
  .pmo-root .sr-act-list .sr-ar{font-size:11px;color:var(--ink-soft);white-space:nowrap;}
  .pmo-root .sr-act-list.atrasada .sr-ad{color:var(--vermelho);}

  .pmo-root .sr-risk-row{display:grid;grid-template-columns:1fr auto;gap:10px;padding:10px 0;border-bottom:1px dashed var(--border);font-size:12.5px;}
  .pmo-root .sr-risk-row:last-child{border-bottom:none;}
  .pmo-root .sr-sev{font-size:10px;font-weight:700;text-transform:uppercase;padding:2px 9px;border-radius:4px;height:fit-content;white-space:nowrap;}
  .pmo-root .sr-sev.alta{background:rgba(178,58,46,.12);color:var(--vermelho);}
  .pmo-root .sr-sev.media{background:rgba(198,132,31,.14);color:var(--amarelo);}
  .pmo-root .sr-sev.baixa{background:rgba(46,125,70,.12);color:var(--verde);}

  .pmo-root .sr-legend{display:flex;gap:16px;flex-wrap:wrap;margin-top:12px;font-size:11.5px;align-items:center;color:var(--ink-soft);}
  .pmo-root .sr-note{font-size:11.5px;color:var(--ink-soft);margin-top:10px;line-height:1.55;}
  .pmo-root .sr-curve-svg text{font-family:inherit;font-size:9.5px;fill:var(--ink-soft);}

  /* ===== GANTT (Frappe Gantt — MIT) ===== */
  .pmo-root .gantt-container{border:1px solid var(--border);border-radius:var(--radius);overflow-x:auto;background:#fff;padding:8px;box-shadow:var(--shadow-sm);}
  .pmo-root .gantt-fallback-note{font-size:12px;color:var(--ink-soft);margin-bottom:14px;line-height:1.5;background:var(--bg-soft);padding:11px 16px;border-radius:var(--radius-sm);}
  .pmo-root .gantt-container, .pmo-root .gantt-container *, .pmo-root .gantt-popup-wrapper, .pmo-root .gantt-popup-wrapper *{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif !important;}
  .pmo-root .gantt-container .bar-label{fill:var(--ink);}
  .pmo-root .cron-table th, .pmo-root .cron-table td{white-space:nowrap;}
  .pmo-root .cron-table input, .pmo-root .cron-table select{border:1px solid transparent;background:transparent;font:inherit;font-size:12.5px;width:100%;padding:5px 7px;border-radius:4px;color:var(--ink);transition:border-color .15s,background .15s;}
  .pmo-root .cron-table input:hover, .pmo-root .cron-table select:hover{border-color:var(--border);}
  .pmo-root .cron-table input:focus, .pmo-root .cron-table select:focus{border-color:var(--bordo);background:var(--bg-soft);outline:none;box-shadow:0 0 0 .2rem var(--bs-focus);}
  .pmo-root .cron-table input[type="date"], .pmo-root .cron-table input[type="number"]{min-width:80px;}
  .pmo-root .btn-del{background:none;border:none;color:var(--vermelho);cursor:pointer;font-size:14px;padding:5px 9px;border-radius:var(--radius-sm);transition:background .15s;}
  .pmo-root .btn-del:hover{background:rgba(178,58,46,.1);}
  .pmo-root .bar-wrapper.gantt-done .bar-progress{fill:var(--verde);}
  .pmo-root .bar-wrapper.gantt-done .bar{fill:rgba(46,125,70,.15);stroke:var(--verde);}
  .pmo-root .bar-wrapper.gantt-red .bar-progress{fill:var(--vermelho);}
  .pmo-root .bar-wrapper.gantt-red .bar{fill:rgba(178,58,46,.15);stroke:var(--vermelho);}
  .pmo-root .bar-wrapper.gantt-yellow .bar-progress{fill:var(--amarelo);}
  .pmo-root .bar-wrapper.gantt-yellow .bar{fill:rgba(198,132,31,.15);stroke:var(--amarelo);}
  .pmo-root .bar-wrapper.gantt-green .bar-progress{fill:var(--verde);}
  .pmo-root .bar-wrapper.gantt-green .bar{fill:rgba(46,125,70,.15);stroke:var(--verde);}
  .pmo-root .bar-wrapper.gantt-pending .bar-progress{fill:var(--cinza);}
  .pmo-root .bar-wrapper.gantt-pending .bar{fill:var(--bg-soft);stroke:var(--border);}
`;