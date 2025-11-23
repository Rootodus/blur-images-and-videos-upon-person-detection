// contentScript.js - Final Version (Coordinator)

(function() {
  if (window.hasInjectedHB) return;
  window.hasInjectedHB = true;

  try {
    const injectScript = (filePath) => {
      const s = document.createElement('script');
      s.src = chrome.runtime.getURL(filePath);
      (document.head || document.documentElement).appendChild(s);
      s.onload = () => s.remove();
    };

    injectScript('utils.js');
    injectScript('ui.js');
    injectScript('main.js');

    let uiReady = false;
    let mainReady = false;

    const sendConfigIfNeeded = () => {
      if (uiReady && mainReady) {
        console.log('ContentScript: UI and Main are ready. Sending config.');
        const config = {
          ortScriptUrl: chrome.runtime.getURL('lib/ort.min.js'),
          wasmPaths: { /* ... wasm paths ... */ }
        };
        config.wasmPaths = { 'ort-wasm.wasm': chrome.runtime.getURL('lib/ort-wasm.wasm'), 'ort-wasm-simd.wasm': chrome.runtime.getURL('lib/ort-wasm-simd.wasm'), 'ort-wasm-threaded.wasm': chrome.runtime.getURL('lib/ort-wasm-threaded.wasm'), 'ort-wasm-simd-threaded.wasm': chrome.runtime.getURL('lib/ort-wasm-simd-threaded.wasm') };
        window.postMessage({ type: 'HB_INIT_CONFIG', config }, window.location.origin);
      }
    };
    
    window.addEventListener('message', (event) => {
      if (event.source !== window) return;

      if (event.data?.type === 'HB_UI_READY') {
        uiReady = true;
        sendConfigIfNeeded();
      }
      
      if (event.data?.type === 'HB_MAIN_READY') {
        mainReady = true;
        sendConfigIfNeeded();
      }
      
      if (event.data?.type === 'HB_REQUEST_MODEL') {
        chrome.runtime.sendMessage({ type: 'GET_MODEL_BYTES' }, (resp) => {
          if (chrome.runtime.lastError || !resp?.success) {
            window.postMessage({ type: 'HB_MODEL_RESPONSE', success: false, error: chrome.runtime.lastError?.message || resp?.error }, window.location.origin);
            return;
          }
          const uint8Array = new Uint8Array(resp.modelBuffer);
          const properBuffer = uint8Array.buffer;
          window.postMessage({ type: 'HB_MODEL_RESPONSE', success: true, modelBuffer: properBuffer }, window.location.origin, [properBuffer]);
        });
      }
    });

  } catch (e) {
    console.error('Human-Blur: Failed to inject main world scripts.', e);
  }
})();