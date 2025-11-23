# Human Blur - ONNX (WebGPU / WASM) — Chrome/Edge Extension (Manifest V3)

This extension scans every page for images and videos, runs a client-side ONNX human-detection model, and blurs the entire element when a human is detected.

## Features

-   **Client-Side Inference:** All processing happens on your machine. No data is sent to a server.
-   **No Build Steps Required for Users:** All necessary libraries are included in the repository. Just download and install.
-   **Dynamic Content Support:** Works on modern, dynamic websites by observing changes to images.
-   **Video Processing:** Performs real-time, per-frame detection on videos.
-   **UI Toggle:** A simple button in the bottom-right corner allows you to enable or disable the blurring effect at any time.

---

## Installation (for Users)

If you just want to use the extension, no special tools or build steps are needed.

1.  **Download the Code:**
    *   Go to the main page of this repository.
    *   Click the green `<> Code` button and select **Download ZIP**.
    *   Unzip the downloaded file on your computer.

2.  **Install the Extension:**
    *   Open your Chrome-based browser (Chrome, Edge, Brave, etc.) and navigate to the extensions page (e.g., `chrome://extensions`).
    *   Enable **"Developer mode"** using the toggle switch.
    *   Click the **"Load unpacked"** button.
    *   In the file dialog that opens, select the **`chrome` folder** from the code you just unzipped.

The extension is now installed and active. You do not need to follow the developer setup below.

---

## Setup for Developers (Optional)

If you want to modify the code or update its dependencies, you will need Node.js.

The `chrome/lib/` and `node_modules/` directories are already included in this repository. The following steps are only necessary if you intend to **update** these libraries to newer versions.

**Prerequisites:**
*   You must have [Node.js](https://nodejs.org/) (which includes `npm`) installed.

**Steps:**

1.  **Install/Update build-time dependencies:**
    This command reads `package.json` and installs or updates the scripts in `node_modules`.
    ```bash
    npm install
    ```

2.  **Download the latest ONNX Runtime:**
    This command will fetch the latest `.js` and `.wasm` files and place them into the `chrome/lib/` folder, overwriting the existing ones.
    ```bash
    npm run setup
    ```

---

## Project Structure

The repository contains the extension source code as well as the development environment for maintaining it.

```
.
├── chrome/               <-- This is the extension's source code folder.
│   ├── background.js     # Service worker.
│   ├── contentScript.js  # Injects scripts into the page.
│   ├── main.js           # Core logic (runs in the page's main context).
│   ├── utils.js          # Model processing functions.
│   ├── ui.js             # UI toggle logic.
│   ├── manifest.json     # Extension manifest.
│   ├── styles.css
│   ├── lib/              # Pre-built ONNX Runtime library.
│   └── onnxModel/
│       └── human-detection.onnx
│
├── node_scripts/         # Contains the Node.js script for updating ONNX Runtime.
│   └── setup-onnx.js
│
├── node_modules/         # Contains dependencies for the setup script.
├── inspect_model.py      # Python script for inspecting ONNX model inputs/outputs.
├── package.json          # Defines Node.js dependencies and scripts.
├── LICENSE               # The full AGPL-3.0 license text.
└── README.md             # This file.
```

## How to Replace the ONNX Model

1.  Replace `chrome/onnxModel/human-detection.onnx` with your new model file.
2.  Open `chrome/utils.js` and update the `MODEL_CONFIG` object to match your model's properties (e.g., input shape, confidence threshold).
3.  You will likely need to rewrite the `parseDetections()` function in `utils.js` to correctly interpret the output of your new model. Use a tool like [Netron](https://netron.app) or the included `inspect_model.py` script to see your model's output names and shapes.

## License

This extension is licensed under the **GNU Affero General Public License v3.0**. A copy of the license is included in the `LICENSE` file.

This project incorporates the following third-party components:
-   **YOLOv8n Model:** by Ultralytics, licensed under AGPL-3.0.
-   **ONNX Runtime Web:** by Microsoft, licensed under the MIT License.

In compliance with the AGPL-3.0, the complete source code for this extension is made publicly available:
-   **Source Code:** `https://github.com/Rootodus/blur-images-and-videos-upon-person-detection`
```