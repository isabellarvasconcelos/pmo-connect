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
      <div id="app">
        <aside id="sidebar">
          <div className="brand" id="brandArea">
            <img src="https://media.legacy.example.com/images/public/6a4fd04ecc366b54123d73d5/bfe692ef1_6af789ae6_generated_image.png" alt="PMC — Escritório de Projetos" className="brand-logo" id="brandLogo" />
          </div>
          <div className="user-box" id="userBox">
            <div className="avatar">··</div>
            <div><div className="name">Carregando...</div><div className="role">—</div></div>
          </div>
          <nav id="navContainer"></nav>
        </aside>
        <main id="main"></main>
      </div>
      <div className="toast" id="toast"></div>
    </div>
  );
}