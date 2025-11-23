// main.js - Final Production-Ready Version

// --- MAIN EXECUTION FUNCTION ---
async function main() {
    if (window.__HB_MAIN_RUNNING__) return;
    window.__HB_MAIN_RUNNING__ = true;
    
    try {
        const config = await waitForConfig();
        if (!config) return;
        
        const { detectionsContainHuman, preprocessFrameToTensorData, parseDetections, throttle, MODEL_CONFIG } = window.__HB_UTILS__;
        if (!detectionsContainHuman) return;

        if (window.__HB_UI__) window.__HB_UI__.setLoading(true);

        const ort = await loadOrt(config);
        const modelBuffer = await requestModelBytes();
        const session = await createSessionFromBytes(ort, modelBuffer);
        
        if (window.__HB_UI__) window.__HB_UI__.setLoading(false);

        const performInferenceCheck = async (el) => {
            if (!window.__HB_UI__ || !window.__HB_UI__.getEnabled()) {
                setElementBlur(el, false);
                return;
            }
            try {
                const pre = await preprocessFrameToTensorData(el, MODEL_CONFIG.MODEL_INPUT_SHAPE);
                if (!pre) { 
                    setElementBlur(el, false);
                    return; 
                }
                const inputName = session.inputNames[0];
                const tensor = new ort.Tensor('float32', pre.data, pre.dims);
                const feeds = { [inputName]: tensor };
                const results = await session.run(feeds);
                const detections = parseDetections(results, { width: pre.drawnWidth, height: pre.drawnHeight });
                const human = detectionsContainHuman(detections);
                
                if (!human) {
                    setElementBlur(el, false);
                }

            } catch (err) {
                setElementBlur(el, false);
            }
        };

        scanAndAttach(performInferenceCheck);

        window.addEventListener('hb-toggle', (ev) => {
            const isEnabled = ev?.detail?.enabled;
            document.querySelectorAll('[__hb_attached__]').forEach(el => {
                if (isEnabled) {
                    setElementBlur(el, true);
                    performInferenceCheck(el);
                } else {
                    setElementBlur(el, false);
                }
            });
        });

    } catch (err) {
        console.error('Human-Blur: A fatal error occurred during setup.', err);
        if (window.__HB_UI__) {
            window.__HB_UI__.setLoading(false);
            window.__HB_UI__.setEnabled(false);
        }
    }
}

// --- START EXECUTION & HELPER DEFINITIONS ---
main();

function waitForConfig() {
  return new Promise((resolve) => {
    const listener = (event) => {
      if (event.source === window && event.data?.type === 'HB_INIT_CONFIG') {
        window.removeEventListener('message', listener);
        resolve(event.data.config);
      }
    };
    window.addEventListener('message', listener);
  });
}

function setElementBlur(el, shouldBlur) {
    try {
      const BLUR_VALUE = 'blur(12px)';
      if (shouldBlur) {
        el.style.setProperty('filter', BLUR_VALUE, 'important');
      } else {
        el.style.setProperty('filter', 'none', 'important');
      }
    } catch (e) { /* Fail silently */ }
}

function scanAndAttach(performInferenceCheck) { /* ... same as previous correct version ... */ }
function requestModelBytes() { /* ... same as previous correct version ... */ }
async function loadOrt(config) { /* ... same as previous correct version ... */ }
async function createSessionFromBytes(ort, modelArrayBuffer) { /* ... same as previous correct version ... */ }

// --- PASTE UNCHANGED FUNCTIONS HERE ---
function requestModelBytes() {
  return new Promise((resolve, reject) => {
    const listener = (event) => {
      if (event.source === window && event.data?.type === 'HB_MODEL_RESPONSE') {
        window.removeEventListener('message', listener);
        if (event.data.success) { resolve(event.data.modelBuffer); } 
        else { reject(new Error(event.data.error || 'Failed to get model.')); }
      }
    };
    window.addEventListener('message', listener);
    window.postMessage({ type: 'HB_REQUEST_MODEL' }, window.location.origin);
  });
}
async function loadOrt(config) {
    if (window.ort) return window.ort;
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = config.ortScriptUrl;
      s.onload = resolve;
      s.onerror = (e) => reject(new Error('Failed to load ORT script.'));
      (document.head || document.documentElement).appendChild(s);
      s.remove();
    });
    if (!window.ort) throw new Error('ort not available after script load');
    window.ort.env.wasm.wasmPaths = config.wasmPaths;
    return window.ort;
}
async function createSessionFromBytes(ort, modelArrayBuffer) {
    const sessionOptions = { executionProviders: ['webgpu', 'wasm'], graphOptimizationLevel: 'all' };
    try {
      if (navigator.gpu) {
        try {
          const session = await ort.InferenceSession.create(modelArrayBuffer, { ...sessionOptions, executionProviders: ['webgpu'] });
          console.log('Human-Blur: session created with WebGPU');
          return session;
        } catch (e) {
            console.warn('Human-Blur: WebGPU session failed, falling back to WASM. Reason:', e);
        }
      }
      const session = await ort.InferenceSession.create(modelArrayBuffer, { ...sessionOptions, executionProviders: ['wasm'] });
      console.log('Human-Blur: session created with WASM');
      return session;
    } catch (err) { console.error('createSessionFromBytes final error', err); throw err; }
}
function scanAndAttach(performInferenceCheck) {
    const MIN_ELEMENT_SIZE = 40;
    const { throttle } = window.__HB_UTILS__;
    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                const el = entry.target;
                const throttledCheck = throttle(performInferenceCheck, 300);
                throttledCheck(el);
                observer.unobserve(el);
            }
        }
    }, { rootMargin: '500px 0px' });

    function attachToElement(el) {
        if (el.__hb_attached__) return;
        const width = el.clientWidth || el.width;
        const height = el.clientHeight || el.height;
        if ((width > 0 && width < MIN_ELEMENT_SIZE) || (height > 0 && height < MIN_ELEMENT_SIZE)) {
            setElementBlur(el, false);
            return;
        }
        el.__hb_attached__ = true;
        observer.observe(el);
        if (el.tagName === 'IMG') {
            new MutationObserver(() => {
                observer.unobserve(el);
                observer.observe(el);
            }).observe(el, { attributes: true, attributeFilter: ['src'] });
        }
    }
    document.querySelectorAll('img, video').forEach(attachToElement);
    new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node instanceof Element) {
            if (node.matches('img, video')) attachToElement(node);
            node.querySelectorAll('img,video').forEach(attachToElement);
          }
        }
      }
    }).observe(document.documentElement || document.body, { childList: true, subtree: true });
}