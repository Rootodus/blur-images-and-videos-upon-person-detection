// main.js - Final Production-Ready Version

window.postMessage({ type: 'HB_MAIN_READY' }, window.location.origin);

// --- 1. HELPER FUNCTION DEFINITIONS ---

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
        } catch (e) { /* Fallback is expected */ }
      }
      const session = await ort.InferenceSession.create(modelArrayBuffer, { ...sessionOptions, executionProviders: ['wasm'] });
      console.log('Human-Blur: session created with WASM');
      return session;
    } catch (err) { console.error('createSessionFromBytes final error', err); throw err; }
}

function setElementBlur(el, shouldBlur) {
    console.log(`Human-Blur: Setting blur=${shouldBlur} for element:`, el.src || el);
    try {
      const BLUR_VALUE = 'blur(12px)';
      if (shouldBlur) {
        if (!el.__hb_blurred__) { el.__hb_prev_filter__ = el.style.filter || ''; }
        el.style.setProperty('filter', BLUR_VALUE, 'important');
        el.style.setProperty('transition', 'filter 0.15s linear');
      } else {
        const prevFilter = el.__hb_prev_filter__ ?? 'none';
        el.style.setProperty('filter', prevFilter);
        if (prevFilter === 'none') el.style.removeProperty('filter');
      }
      el.__hb_blurred__ = !!shouldBlur;
    } catch (e) { /* Fail silently */ }
}

// --- 2. MAIN EXECUTION FUNCTION ---

async function main() {
    if (window.__HB_MAIN_RUNNING__) return;
    window.__HB_MAIN_RUNNING__ = true;
    
    try {
        console.log("Human-Blur: Main script waiting for final config...");
        const config = await waitForConfig();
        console.log("Human-Blur: Final config received. Starting session...");
        
        const { detectionsContainHuman, preprocessFrameToTensorData, parseDetections, throttle, MODEL_CONFIG } = window.__HB_UTILS__;
        if (!detectionsContainHuman) return;

        if (window.__HB_UI__) window.__HB_UI__.setLoading(true);

        const ort = await loadOrt(config);
        const modelBuffer = await requestModelBytes();
        const session = await createSessionFromBytes(ort, modelBuffer);
        
        console.log("Human-Blur: Session ready. Scanning page for media...");
        if (window.__HB_UI__) window.__HB_UI__.setLoading(false);

        const performInferenceCheck = async (el) => {
            if (!window.__HB_UI__ || !window.__HB_UI__.getEnabled()) {
                setElementBlur(el, false);
                return;
            }
            try {
                const pre = await preprocessFrameToTensorData(el, MODEL_CONFIG.MODEL_INPUT_SHAPE);
                if (!pre) return;
                const inputName = session.inputNames[0];
                const tensor = new ort.Tensor('float32', pre.data, pre.dims);
                const feeds = { [inputName]: tensor };
                const results = await session.run(feeds);
                const detections = parseDetections(results, { width: pre.drawnWidth, height: pre.drawnHeight });
                const human = detectionsContainHuman(detections);
                setElementBlur(el, human);
            } catch (err) {
                console.error("Inference failed for element:", el, err);
                setElementBlur(el, false);
            }
        };

        scanAndAttach(performInferenceCheck);

        window.addEventListener('hb-toggle', (ev) => {
            const isEnabled = ev?.detail?.enabled;
            document.querySelectorAll('[__hb_attached__]').forEach(el => {
                if (isEnabled) {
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

// --- 3. START EXECUTION ---
main();

// --- HELPER FUNCTION DEFINITIONS (Just scanAndAttach) ---
function scanAndAttach(performInferenceCheck) {
    const MIN_ELEMENT_SIZE = 60;
    const { throttle } = window.__HB_UTILS__;
    
    function isElementViable(el) {
        const rect = el.getBoundingClientRect();
        return rect.width > MIN_ELEMENT_SIZE && rect.height > MIN_ELEMENT_SIZE && rect.top < window.innerHeight && rect.bottom > 0;
    }

    function attachToElement(el) {
        if (el.__hb_attached__ || !isElementViable(el)) return;
        el.__hb_attached__ = true;
        
        console.log("Human-Blur: Attaching to element:", el.src || el);

        const throttledInferenceCheck = throttle(performInferenceCheck, 250);

        if (el.tagName === 'IMG') {
            const process = () => throttledInferenceCheck(el);
            if (!el.complete) { el.addEventListener('load', process, { once: true }); } 
            else { process(); }

            const observer = new MutationObserver((mutations) => {
                for (const mutation of mutations) {
                    if (mutation.attributeName === 'src') {
                        process();
                        break;
                    }
                }
            });
            observer.observe(el, { attributes: true });
        }
        if (el.tagName === 'VIDEO') {
            el.playsInline = true;
            const onFrame = () => {
                if (!el.paused && el.isConnected) {
                    throttledInferenceCheck(el);
                    requestAnimationFrame(onFrame);
                }
            };
            el.addEventListener('play', () => { if (el.isConnected) requestAnimationFrame(onFrame); }, { once: true });
        }
    }

    const mediaElements = document.querySelectorAll('img, video');
    console.log(`Human-Blur: Initial scan found ${mediaElements.length} media elements.`);
    mediaElements.forEach(attachToElement);

    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node instanceof Element) {
            if (node.matches('img, video')) attachToElement(node);
            node.querySelectorAll('img,video').forEach(attachToElement);
          }
        }
      }
    });
    mo.observe(document.documentElement || document.body, { childList: true, subtree: true });
}