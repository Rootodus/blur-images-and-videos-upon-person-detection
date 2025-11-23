// scripts/setup-onnx.js
// This script downloads the required onnxruntime-web files and places them in the /lib directory.

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

const ORT_VERSION = '1.16.3'; // Use a specific, stable version
const BASE_URL = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;
const FILES_TO_DOWNLOAD = [
  'ort.min.js',
  'ort-wasm.wasm',
  'ort-wasm-simd.wasm',
  'ort-wasm-threaded.wasm',
  'ort-wasm-simd-threaded.wasm'
];
const DEST_DIR = path.resolve(__dirname, '..', 'lib');

async function downloadFile(url, destPath) {
  console.log(`Downloading ${url}...`);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download ${url}: ${response.statusText}`);
  }
  const buffer = await response.buffer();
  fs.writeFileSync(destPath, buffer);
  console.log(`Saved to ${destPath}`);
}

async function main() {
  if (!fs.existsSync(DEST_DIR)) {
    fs.mkdirSync(DEST_DIR, { recursive: true });
  }

  for (const file of FILES_TO_DOWNLOAD) {
    const url = `${BASE_URL}${file}`;
    const destPath = path.join(DEST_DIR, file);
    await downloadFile(url, destPath);
  }

  console.log('\nONNX Runtime Web files downloaded successfully to /lib.');
}

main().catch(err => {
  console.error('Error during setup:', err);
  process.exit(1);
});