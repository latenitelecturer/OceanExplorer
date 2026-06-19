# Deep Sea Explorer

An embodied, browser-only deep-sea exploration prototype. Pilot an ROV through a procedural midnight-zone digital twin, locate sonar contacts, scan species and anomalies, and build a narrated expedition log.

## Features

- Procedural Three.js ocean floor with particles, ROV lighting, fog, and six discoveries
- MoveNet body control: lean to steer, raise or lower wrists to change pitch, join wrists to scan
- COCO-SSD object detection shown over the local webcam feed
- Optional Gemma 3 270M narrator running locally through Transformers.js and WASM
- Immediate authored narration fallback, browser speech, keyboard controls, and discovery log
- No backend and no camera upload; inference runs in the browser

## Run locally

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal. Use `WASD` to pilot, `Q/E` to change depth, and `Space` to scan. Camera and model access are opt-in from the interface.

## Build and test

```bash
npm test
npm run build
```

## Research direction

The prototype supports a study comparing embodied control and contextual narration with conventional controls and static explanations. Candidate measures include time on task, discovery recall, spatial presence, control workload, and scientific misconception rate.

## Privacy and model downloads

Webcam frames stay in the page and are processed by TensorFlow.js. The optional narrator downloads a quantized model from Hugging Face on first use, then uses the browser cache. After that initial download, inference is local.

## License

MIT
