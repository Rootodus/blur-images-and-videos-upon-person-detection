// background.js - service worker

const DEFAULT_MODEL_RELATIVE = 'onnxModel/human-detection.onnx';
const MODEL_STORAGE_KEY = 'human_blur_model_path';

let cachedModelBytes = null;
let cachedModelPath = null;

async function getConfiguredModelPath() { /* ... unchanged ... */ }
async function fetchModelBytes(path) { /* ... unchanged ... */ }
async function ensureModelCached() { /* ... unchanged ... */ }

// --- UNCHANGED FUNCTIONS FOR BREVITY ---
async function getConfiguredModelPath() {
  return new Promise((resolve) => {
    chrome.storage.sync.get([MODEL_STORAGE_KEY], (res) => {
      resolve(res[MODEL_STORAGE_KEY] || chrome.runtime.getURL(DEFAULT_MODEL_RELATIVE));
    });
  });
}
async function fetchModelBytes(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(`Failed to fetch model: ${r.status}`);
  return await r.arrayBuffer();
}
async function ensureModelCached() {
  const path = await getConfiguredModelPath();
  if (cachedModelBytes && cachedModelPath === path) return cachedModelBytes;
  cachedModelBytes = await fetchModelBytes(path);
  cachedModelPath = path;
  return cachedModelBytes;
}
// ---

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message?.type === 'GET_MODEL_BYTES') {
        const bytes = await ensureModelCached();
        
        // **DEFINITIVE FIX**: Manually serialize the ArrayBuffer into a plain array of numbers.
        // This prevents data corruption when passing it to the content script.
        const byteArray = Array.from(new Uint8Array(bytes));
        
        sendResponse({ success: true, modelBuffer: byteArray });
      } else {
         // other message types...
      }
    } catch (err) {
      console.error('background handler error', err);
      sendResponse({ success: false, error: err.message || String(err) });
    }
  })();
  return true;
});

(async () => {
  try {
    await ensureModelCached();
    console.log('background: model prefetched');
  } catch (e) {
    console.warn('background: model prefetch failed', e);
  }
})();