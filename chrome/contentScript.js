// contentScript.js - Final Production-Ready Version

(function() {
  if (window.hasInjectedHB) return;
  window.hasInjectedHB = true;

  // Promise-based script injector
  const injectScript = (filePath) => {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = chrome.runtime.getURL(filePath);
      s.onload = () => {
        s.remove();
        resolve();
      };
      s.onerror = (e) => reject(new Error(`Failed to inject script: ${filePath}`));
      (document.head || document.documentElement).appendChild(s);
    });
  };

  // Main coordinator logic
  async function initialize() {
    try {
      // 1. Inject scripts in the correct order and wait for each to complete.
      await injectScript('utils.js');
      await injectScript('ui.js');
      await injectScript('main.js');
      
      // 2. Now that all scripts are loaded, send the final configuration.
      const config = {
        ortScriptUrl: chrome.runtime.getURL('lib/ort.min.js'),
        wasmPaths: {
          'ort-wasm.wasm': chrome.runtime.getURL('lib/ort-wasm.wasm'),
          'ort-wasm-simd.wasm': chrome.runtime.getURL('lib/ort-wasm-simd.wasm'),
          'ort-wasm-threaded.wasm': chrome.runtime.getURL('lib/ort-wasm-threaded.wasm'),
          'ort-wasm-simd-threaded.wasm': chrome.runtime.getURL('lib/ort-wasm-simd-threaded.wasm')
        }
      };
      window.postMessage({ type: 'HB_INIT_CONFIG', config }, window.location.origin);

    } catch (e) {
      console.error('Human-Blur: Failed to inject main world scripts.', e);
    }
  }

  initialize();

  // The model proxy listener remains the same.
  window.addEventListener('message', (event) => {
    if (event.source === window && event.data?.type === 'HB_REQUEST_MODEL') {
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

})();