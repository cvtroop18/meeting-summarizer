# Meeting Summarizer v0.2.0

A static browser app for recording an in-person meeting, creating a timestamped transcript, and extracting a lightweight structured summary. It runs without a build step or app dependencies. The summary is deterministic extraction, not an LLM-generated interpretation.

## What it does

- Displays a prominent reminder to inform participants and obtain consent before recording, then shows a live recording indicator and timer. Browser and operating system microphone permission is still required and cannot be bypassed.
- Downloads Whisper tiny.en only after the user presses **Download Model**. The approximate download is 43 MB; Wi-Fi is recommended. After model caching, transcription can work offline when the browser retains cached files.
- Processes mono audio in the browser in roughly 25-second chunks, skips near-silence, and discards each audio chunk after transcription succeeds or fails.
- Saves timestamped transcript text in IndexedDB, restores it on reload, and provides a clear-local-data action. If IndexedDB is unavailable, the app shows a memory-only warning.
- Extracts decisions, actions, questions, and ranked key points. Change language marks relevant earlier items as possibly superseded; it does not silently replace them.
- Creates a multi-page PDF locally. Email is disabled by default. If a relay URL is deliberately configured, the app discloses that sending transfers the PDF and only reports success for a 2xx response.
- `?demo=1` runs a sample transcript pipeline without microphone or model access. Demo transcripts stay in memory and do not enter a real saved session.

## Platform limits

Desktop Chrome is the primary target. iPhone and iPad Safari need the app in the foreground with the screen on; background/lock recording is unreliable. Virtual meeting/tab audio is not implemented. Browser microphone permissions, audio worklets, model downloads, and performance vary by device. Capture tries its preferred constraints before plain audio constraints for selected device/constraint failures, and falls back to ScriptProcessor when AudioWorklet cannot start. A queue warning appears above four pending chunks; captured chunks are queued rather than silently dropped.

Whisper tiny.en is the chosen v1 fallback because its browser ONNX path is established. Moonshine Streaming Tiny was the first candidate, but its browser export path and artifact provenance were not verified for this build. The model is `Xenova/whisper-tiny.en` (MIT model license). Transformers.js is Apache-2.0. The app pins Transformers.js to `3.5.2` at `https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2/+esm` (the URL has been verified to exist) and pins the model repository revision to `79fb389fc764e7c395bd330e9531d9d32ada7049`. It uses q8 WASM, disables local model paths, and enables the browser cache. Model artifact hash verification is not done by the app, so download integrity remains unverified.

## Privacy and data flow

```text
Microphone → browser memory → 25-second audio chunk → local Whisper worker
                                              └── discarded after result/error
Local Whisper text → timestamped transcript → IndexedDB on this device
Transcript → deterministic summary → local PDF download
                                  └→ optional configured relay → Resend
```

No analytics, trackers, external fonts, or browser email secrets are included. The transcript and remembered recipient are local browser data, not encrypted vault storage. The PDF leaves the device only when Send is pressed and a relay is configured. The relay allowlist must be set to the intended recipient; do not deploy with a broad allowlist. The demo session is memory-only.

## Run locally

Use Python's static server from this directory:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/` or `http://localhost:8000/?demo=1`. Microphone and audio worklets require a secure context; localhost is treated as secure by modern browsers. `node --test` runs the built-in test suite; Node 24 is the specified runtime.

## Cloudflare Pages and email relay

Deploy this folder as a static Cloudflare Pages site. `_headers` sets CSP, frame, MIME, referrer, and permissions protections. CSP allows the pinned jsDelivr module and Hugging Face model fetch hosts. `worker-src 'self' blob:` supports the module worker, and `'wasm-unsafe-eval'` permits WebAssembly compilation used by the local inference runtime. This relaxation is limited to WASM and does not grant general `unsafe-eval`.

Email relay is optional and is off while `RELAY_URL` in `src/config.js` is empty. To deploy the relay separately:

1. Copy `wrangler.toml.example` to `wrangler.toml`, set the exact Pages origin, recipient allowlist, and verified Resend sender.
2. Install/use Wrangler separately (it is not an app dependency), then set `RESEND_API_KEY` with `wrangler secret put RESEND_API_KEY`.
3. Deploy the Worker and set its URL as `RELAY_URL` in `src/config.js` before deploying Pages again.
4. Keep the allowlist narrow. The Worker checks origin, recipient, subject/header injection, date, PDF size, and `%PDF` magic; it applies a best-effort five requests per IP per hour limit.

The in-memory rate limit is isolate-local and can reset or differ across Worker isolates, so it is not a global abuse-control mechanism. Worker responses avoid logging request content or recipient data. Cloudflare and Resend still process the request according to their own service behavior.

## Verification status

Automated Node tests cover extraction, PDF structure/escaping/pagination, relay validation, and microphone error guidance. The pinned Whisper tiny.en revision transcribed a known sample clip correctly via Transformers.js 3.5.2 q8 in Node (model load ~10 s including download, 11 s clip transcribed in ~4.3 s on the build VM). Earlier live GitHub Pages checks covered demo mode and model readiness; they did not verify microphone capture. Real-device microphone capture and device-specific performance remain unproven, as does email delivery. Browser/OS permission prompts remain mandatory and cannot be bypassed. Note GitHub Pages ignores _headers; deploy to Cloudflare Pages for the CSP headers. No deployment or email credentials are included.
