# LocalMinutes v0.3.0

A static browser app for recording an in-person meeting, creating a timestamped transcript, and extracting a lightweight structured summary. It runs without a build step or app dependencies. The summary is deterministic extraction, not an LLM-generated interpretation.

## What it does

- Displays a prominent reminder to inform participants and obtain consent before recording, then shows a live recording indicator and timer. Browser and operating system microphone permission is still required and cannot be bypassed.
- Downloads Whisper tiny.en only after the user presses **Download Model**. The approximate download is 43 MB; Wi-Fi is recommended. After model caching, transcription can work offline when the browser retains cached files.
- Processes mono audio in the browser in roughly 25-second chunks, skips near-silence, and discards each audio chunk after transcription succeeds or fails.
- Saves timestamped transcript text in IndexedDB, restores it on reload, and provides a clear-local-data action. If IndexedDB is unavailable, the app shows a memory-only warning.
- Extracts decisions, actions, questions, and ranked key points. Change language marks relevant earlier items as possibly superseded; it does not silently replace them.
- Creates a multi-page PDF and a DOCX locally. Sharing is download-only; email relay sending has been removed from the app.
- `?demo=1` runs a sample transcript pipeline without microphone or model access. Demo transcripts stay in memory and do not enter a real saved session.

## Platform limits

Desktop Chrome is the primary target. iPhone and iPad Safari need the app in the foreground with the screen on; background/lock recording is unreliable. Virtual meeting/tab audio is not implemented. Browser microphone permissions, audio worklets, model downloads, and performance vary by device. Capture tries its preferred constraints before plain audio constraints for selected device/constraint failures, and falls back to ScriptProcessor when AudioWorklet cannot start. A queue warning appears above four pending chunks; captured chunks are queued rather than silently dropped.

Whisper tiny.en is the chosen v1 fallback because its browser ONNX path is established. Moonshine Streaming Tiny was the first candidate, but its browser export path and artifact provenance were not verified for this build. The model is `Xenova/whisper-tiny.en` (MIT model license). Transformers.js is Apache-2.0. The app pins Transformers.js to `3.5.2` at `https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2/+esm` (the URL has been verified to exist) and pins the model repository revision to `79fb389fc764e7c395bd330e9531d9d32ada7049`. It uses q8 WASM, disables local model paths, and enables the browser cache. Model artifact hash verification is not done by the app, so download integrity remains unverified.

## Security and privacy

The app sets a Content-Security-Policy in both an HTML meta tag and `_headers`. The meta policy covers script, style, connection, worker, image, font, media, object, base URI, and form submission sources; the response header additionally sets `frame-ancestors 'none'` and `upgrade-insecure-requests`, which cannot be expressed by a meta policy. A no-referrer policy is set in both places. GitHub Pages ignores `_headers`, so the meta policy and referrer tag protect that deployment; hosts that support `_headers` also get the header-only directives. The page has no inline scripts or styles.

The Whisper model revision and Transformers.js version are pinned, but the app does not verify downloaded artifacts with hashes. Transcript text is stored in unencrypted IndexedDB on this device. Audio is processed locally and discarded after each transcription result or error. There is no backend, analytics, tracker, or email sending.

## Privacy and data flow

```text
Microphone → browser memory → 25-second audio chunk → local Whisper worker
                                              └── discarded after result/error
Local Whisper text → timestamped transcript → IndexedDB on this device
Transcript → deterministic summary → local PDF or DOCX download
```

PDF and DOCX files are generated on this device. Email relay code remains unused in the repository under `worker/`. The demo session is memory-only.

## Run locally

Use Python's static server from this directory:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/` or `http://localhost:8000/?demo=1`. Microphone and audio worklets require a secure context; localhost is treated as secure by modern browsers. `node --test` runs the built-in test suite; Node 24 is the specified runtime.

## Cloudflare Pages

Deploy this folder as a static Cloudflare Pages site. `_headers` sets CSP, frame, MIME, referrer, and permissions protections; the HTML meta policy covers hosts that ignore `_headers`. CSP allows the pinned jsDelivr module and Hugging Face model fetch hosts. `worker-src 'self' blob:` supports the module worker, and `'wasm-unsafe-eval'` permits WebAssembly compilation used by the local inference runtime. This relaxation is limited to WASM and does not grant general `unsafe-eval`.

The email relay Worker source and configuration examples remain in the repository, but the app no longer calls them. No deployment or email credentials are included.

## Verification status

Automated Node tests cover extraction, PDF structure/escaping/pagination, DOCX package structure/escaping, retained worker validation, and microphone error guidance. The pinned Whisper tiny.en revision transcribed a known sample clip correctly via Transformers.js 3.5.2 q8 in Node (model load ~10 s including download, 11 s clip transcribed in ~4.3 s on the build VM). Real microphone test **PASSED Dec 31 2026 on MacBook Safari**: exact transcript was captured and the correct summary groups appeared. Browser/OS permission prompts remain mandatory and cannot be bypassed. Note GitHub Pages ignores _headers; deploy to Cloudflare Pages for the CSP headers. No deployment or email credentials are included.
