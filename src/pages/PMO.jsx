import { useEffect, useRef } from 'react';
import { initPMOApp } from '@/lib/pmo-app';
import { PMO_STYLES } from '@/lib/pmo-styles';

export default function PMO() {
  const rootRef = useRef(null);

  useEffect(() => {
    // Inject scoped styles
    const styleEl = document.createElement('style');
    styleEl.textContent = PMO_STYLES;
    document.head.appendChild(styleEl);

    // Load Frappe Gantt script if not already present
    let scriptEl = null;
    let linkEl = null;
    const ganttLoaded = typeof window.Gantt !== 'undefined';

    if (!ganttLoaded) {
      linkEl = document.createElement('link');
      linkEl.rel = 'stylesheet';
      linkEl.href = 'https://cdnjs.cloudflare.com/ajax/libs/frappe-gantt/1.2.1/frappe-gantt.min.css';
      document.head.appendChild(linkEl);

      scriptEl = document.createElement('script');
      scriptEl.src = 'https://cdnjs.cloudflare.com/ajax/libs/frappe-gantt/1.2.1/frappe-gantt.umd.min.js';
      document.head.appendChild(scriptEl);
    }

    // Initialize the vanilla PMO app
    let cleanup = () => {};
    // Small delay to ensure container is rendered
    const timer = setTimeout(() => {
      cleanup = initPMOApp();
    }, 0);

    return () => {
      clearTimeout(timer);
      cleanup();
      document.head.removeChild(styleEl);
      if (linkEl) document.head.removeChild(linkEl);
      if (scriptEl) document.head.removeChild(scriptEl);
    };
  }, []);

  return (
    <div className="pmo-root" ref={rootRef}>
      {/* Identidade Oceano: barra superior, só aparece com ?identidade=oceano (src/identidade-oceano.css) */}
      <header className="oceano-topo">
        <img src="/logo-branco.svg" alt="PMO Connect" className="oceano-topo-logo" />
        <span className="oceano-topo-sep" aria-hidden="true" />
        <span className="oceano-topo-produto">Portfólio de projetos</span>
      </header>
      <div id="app">
        <aside id="sidebar">
          <div className="brand" id="brandArea">
            <img src="/logo.svg" alt="PMO Connect" className="brand-logo logo-claro" />
            <img src="/logo-branco.svg" alt="PMO Connect" className="brand-logo logo-escuro" />
            {/* Computador: recolhe o menu para só ícones */}
            <button type="button" className="icone-btn recolher-btn" data-action="toggle-sidebar" aria-label="Recolher menu" title="Recolher menu" aria-expanded="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 17l-5-5 5-5M18 17l-5-5 5-5" /></svg>
            </button>
            {/* Celular: abre e fecha o menu */}
            <button type="button" className="menu-mobile" data-action="toggle-mobile-menu" aria-expanded="false" aria-controls="menuMobile">
              Menu
            </button>
          </div>
          <div className="menu-corpo" id="menuMobile">
            <nav id="navContainer" aria-label="Menu principal"></nav>
            <div className="user-box" id="userBox">
              <div className="avatar" aria-hidden="true">··</div>
              <div className="quem"><div className="name">Carregando…</div></div>
            </div>
          </div>
        </aside>
        <main id="main" aria-busy="true">
          <div className="skeleton" aria-label="Carregando o portfólio">
            <div className="sk sk-titulo" />
            <div className="sk sk-linha" />
            <div className="sk-grade"><div className="sk sk-painel" /><div className="sk sk-painel" /></div>
            <div className="sk sk-painel" />
          </div>
        </main>
      </div>
      <div className="toast" id="toast"></div>
    </div>
  );
}