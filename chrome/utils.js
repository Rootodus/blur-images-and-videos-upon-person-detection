// utils.js - Final Production-Ready Version

const MODEL_CONFIG = {
  MODEL_INPUT_SHAPE: [640, 640],
  DATA_LAYOUT: 'NCHW',
  CONFIDENCE_THRESHOLD: 0.01, // A sane default; tune based on logs.
  IOU_THRESHOLD: 0.45,
};

async function preprocessFrameToTensorData(element, modelInputShape = MODEL_CONFIG.MODEL_INPUT_SHAPE) {
  const [H, W] = modelInputShape;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let imageSource = element;
  if (element.tagName === 'IMG' && element.src && !element.src.startsWith('data:')) {
    try {
        const response = await fetch(element.src, { mode: 'cors' });
        if (!response.ok) return null;
        const blob = await response.blob();
        imageSource = await createImageBitmap(blob);
    } catch (e) {
        if (element.crossOrigin !== "anonymous") element.crossOrigin = "anonymous";
        imageSource = element;
    }
  }
  const elWidth = imageSource.videoWidth || imageSource.naturalWidth || imageSource.width;
  const elHeight = imageSource.videoHeight || imageSource.naturalHeight || imageSource.height;
  if (!elWidth || !elHeight) return null;
  const scale = Math.min(W / elWidth, H / elHeight);
  const sw = Math.round(elWidth * scale);
  const sh = Math.round(elHeight * scale);
  const dx = Math.floor((W - sw) / 2);
  const dy = Math.floor((H - sh) / 2);
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(imageSource, dx, dy, sw, sh);
  const imd = ctx.getImageData(0, 0, W, H);
  const floatData = new Float32Array(3 * H * W);
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < H * W; i++) {
      floatData[c * H * W + i] = imd.data[i * 4 + c] / 255.0;
    }
  }
  return { data: floatData, dims: [1, 3, H, W], drawnWidth: sw, drawnHeight: sh };
}

function parseDetections(rawOutputs, canvasDims) {
  const outputTensor = Object.values(rawOutputs)[0];
  if (!outputTensor || !outputTensor.data) return [];
  const [boxCount] = [outputTensor.dims[2]];
  
  const allDetections = [];
  for (let i = 0; i < boxCount; i++) {
    const score = outputTensor.data[4 * boxCount + i];
    const w = outputTensor.data[2 * boxCount + i];
    const h = outputTensor.data[3 * boxCount + i];
    if (w <= 0 || h <= 0) continue;
    const cx = outputTensor.data[0 * boxCount + i];
    const cy = outputTensor.data[1 * boxCount + i];
    const x1 = ((cx - w / 2) / MODEL_CONFIG.MODEL_INPUT_SHAPE[1]) * canvasDims.width;
    const y1 = ((cy - h / 2) / MODEL_CONFIG.MODEL_INPUT_SHAPE[0]) * canvasDims.height;
    const x2 = ((cx + w / 2) / MODEL_CONFIG.MODEL_INPUT_SHAPE[1]) * canvasDims.width;
    const y2 = ((cy + h / 2) / MODEL_CONFIG.MODEL_INPUT_SHAPE[0]) * canvasDims.height;
    allDetections.push({ score, bbox: [x1, y1, x2, y2] });
  }

  const detectionsPassingThreshold = allDetections.filter(d => d.score >= MODEL_CONFIG.CONFIDENCE_THRESHOLD);
  const finalDetections = nonMaxSuppression(detectionsPassingThreshold, MODEL_CONFIG.IOU_THRESHOLD);

  // DEFINITIVE FIX: The detailed diagnostic log with confidence scores.
  if (allDetections.length > 0) {
    const topScores = allDetections.map(d => d.score).sort((a, b) => b - a).slice(0, 5);
    console.log(
        `Detections - Top Scores: [${topScores.map(s => s.toFixed(3)).join(', ')}] | ` +
        `Thresh: ${MODEL_CONFIG.CONFIDENCE_THRESHOLD.toFixed(2)} | ` +
        `Passed: ${detectionsPassingThreshold.length} | ` +
        `Final (NMS): ${finalDetections.length}`
    );
  }
  
  return finalDetections;
}

function nonMaxSuppression(detections, iouThreshold) {
    const sortedDetections = [...detections].sort((a, b) => b.score - a.score);
    const result = [];
    const isSuppressed = new Array(sortedDetections.length).fill(false);
    for (let i = 0; i < sortedDetections.length; i++) {
        if (isSuppressed[i]) continue;
        result.push(sortedDetections[i]);
        isSuppressed[i] = true;
        for (let j = i + 1; j < sortedDetections.length; j++) {
            if (isSuppressed[j]) continue;
            if (calculateIoU(sortedDetections[i].bbox, sortedDetections[j].bbox) > iouThreshold) {
                isSuppressed[j] = true;
            }
        }
    }
    return result;
}

function calculateIoU(box1, box2) {
  const [x1, y1, x2, y2] = box1;
  const [x1_b, y1_b, x2_b, y2_b] = box2;
  const interX1 = Math.max(x1, x1_b);
  const interY1 = Math.max(y1, y1_b);
  const interX2 = Math.min(x2, x2_b);
  const interY2 = Math.min(y2, y2_b);
  const interArea = Math.max(0, interX2 - interX1) * Math.max(0, interY2 - interY1);
  const box1Area = (x2 - x1) * (y2 - y1);
  const box2Area = (x2_b - x1_b) * (y2_b - y1_b);
  const unionArea = box1Area + box2Area - interArea;
  return unionArea > 0 ? interArea / unionArea : 0;
}

function detectionsContainHuman(detections) {
  return detections && detections.length > 0;
}

function throttle(fn, limitMs) {
  let lastRun = 0;
  return (...args) => {
    const now = Date.now();
    if (now - lastRun >= limitMs) {
      lastRun = now;
      fn(...args);
    }
  };
}

window.__HB_UTILS__ = {
  preprocessFrameToTensorData,
  parseDetections,
  detectionsContainHuman,
  throttle,
  MODEL_CONFIG
};