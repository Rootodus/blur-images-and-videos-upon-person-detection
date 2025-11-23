// ui.js - Final Version with Pause Symbol

(function () {
  if (window.__HB_UI_INJECETED__) return;
  window.__HB_UI_INJECTED__ = true;

  // --- All style and element creation from before ---
  const styleId = 'hb-toggle-styles'; if (!document.getElementById(styleId)) { const s = document.createElement('style'); s.id = styleId; s.textContent = `.hb-toggle { position: fixed; right: 12px; bottom: 12px; z-index: 2147483647; width: 42px; height: 42px; border-radius: 10px; display: grid; place-items: center; box-shadow: 0 2px 8px rgba(0,0,0,0.3); backdrop-filter: blur(6px); background: rgba(255,255,255,0.9); cursor: pointer; } .hb-toggle[data-enabled="true"] { background: rgba(90, 200, 150, 0.95); } .hb-spinner { width:18px;height:18px;border-radius:50%;border:2px solid rgba(0,0,0,0.15);border-top-color:rgba(0,0,0,0.6);animation: hb-spin 1s linear infinite;display:none; } .hb-spinner.show { display:block; } @keyframes hb-spin { to { transform: rotate(360deg); } }`; document.head.appendChild(s); }
  const toggle = document.createElement('div'); toggle.className = 'hb-toggle'; toggle.title = 'Human blur: toggle'; toggle.setAttribute('role', 'button'); toggle.dataset.enabled = 'true';
  const spinner = document.createElement('div'); spinner.className = 'hb-spinner show'; toggle.appendChild(spinner);
  const dot = document.createElement('div'); dot.style.cssText = 'width:12px;height:12px;border-radius:50%;background:rgba(0,0,0,0.6);display:none;'; toggle.appendChild(dot);
  
  // --- NEW: Create the pause symbol ---
  const pauseSymbol = document.createElement('div');
  pauseSymbol.style.cssText = 'display:none; width: 14px; height: 14px; align-items: center; justify-content: space-between;';
  const pauseBar1 = document.createElement('div');
  pauseBar1.style.cssText = 'width: 4px; height: 100%; background: rgba(0,0,0,0.6); border-radius: 1px;';
  const pauseBar2 = document.createElement('div');
  pauseBar2.style.cssText = 'width: 4px; height: 100%; background: rgba(0,0,0,0.6); border-radius: 1px;';
  pauseSymbol.appendChild(pauseBar1);
  pauseSymbol.appendChild(pauseBar2);
  toggle.appendChild(pauseSymbol);

  document.body.appendChild(toggle);

  window.__HB_STATE__ = window.__HB_STATE__ || { enabled: true, loading: true };

  // --- MODIFIED: Update the UI logic ---
  function refreshUI() {
    toggle.dataset.enabled = window.__HB_STATE__.enabled ? 'true' : 'false';
    spinner.classList.toggle('show', !!window.__HB_STATE__.loading);
    // When not loading, show the dot if enabled, otherwise show the pause symbol.
    dot.style.display = (!window.__HB_STATE__.loading && window.__HB_STATE__.enabled) ? 'block' : 'none';
    pauseSymbol.style.display = (!window.__HB_STATE__.loading && !window.__HB_STATE__.enabled) ? 'flex' : 'none';
  }
  refreshUI();

  // --- Unchanged event listeners ---
  toggle.addEventListener('click', () => { window.__HB_STATE__.enabled = !window.__HB_STATE__.enabled; window.__HB_STATE__.loading = false; refreshUI(); window.dispatchEvent(new CustomEvent('hb-toggle', { detail: { enabled: window.__HB_STATE__.enabled } })); });
  window.addEventListener('hb-set-loading', (ev) => { window.__HB_STATE__.loading = !!(ev?.detail?.loading); refreshUI(); });
  window.__HB_UI__ = { setLoading: (isLoading) => window.dispatchEvent(new CustomEvent('hb-set-loading', { detail: { loading: !!isLoading } })), setEnabled: (val) => { window.__HB_STATE__.enabled = !!val; refreshUI(); window.dispatchEvent(new CustomEvent('hb-toggle', { detail: { enabled: window.__HB_STATE__.enabled } })); }, getEnabled: () => !!window.__HB_STATE__.enabled };
  
  window.postMessage({ type: 'HB_UI_READY' }, window.location.origin);
})();