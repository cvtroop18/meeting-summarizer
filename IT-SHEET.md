# LocalMinutes v0.4.3 — IT Review Sheet

## Purpose

LocalMinutes records in-person meetings in the browser, transcribes speech locally with Whisper tiny.en, extracts a lightweight deterministic summary, and creates downloadable PDF or DOCX notes. It has no account, backend, email function, analytics, or telemetry.

Each transcription request may include the latest 40 transcript words (up to 600 characters) as a Whisper context prompt. Transcript segments receive a small set of conservative, context-gated homophone corrections before they are stored and displayed; ambiguous forms remain unchanged.

## Architecture and data flow

```text
Microphone
  → browser audio memory (mono, 10-second chunks)
  → local module worker running Whisper tiny.en
  → transcript text held in page memory and IndexedDB
  → deterministic summary in page memory
  → user-triggered PDF/DOCX downloads to the device

Audio chunk → transferred to worker → discarded after transcription result/error
```

The transcription queue has no depth cap, so it does not skip chunks merely because the model is behind. The UI warns when more than four chunks are pending. Keep the page in the foreground and allow the queue to drain before closing it. Only the latest 200 segments are shown in the transcript panel; the full transcript is stored locally. Summary extraction runs immediately through 1,000 segments, then at most once every two seconds, and updates immediately after the queue drains at Stop. PDF and DOCX exports contain only the summary.

## Data leaving the device

Audio, transcript text, summaries, and exports do not leave the device through the application. The only cross-origin traffic is downloading the pinned Transformers.js module and the pinned Whisper model artifacts from jsDelivr and Hugging Face infrastructure. The service worker caches only same-origin app shell files. It does not cache model downloads or transcript data.

| Endpoint | Purpose | Pinning |
| --- | --- | --- |
| `cdn.jsdelivr.net` | Transformers.js ESM library | `@huggingface/transformers@3.5.2` |
| `huggingface.co`, `*.huggingface.co` | Model metadata and artifacts | `Xenova/whisper-tiny.en` revision `79fb389fc764e7c395bd330e9531d9d32ada7049` |
| `cdn-lfs.huggingface.co`, `*.xethub.hf.co` | Hugging Face large model artifact delivery | Artifact references resolve from the pinned model revision |
| Same origin | App shell, JS modules, service worker, and local launch server | Release files in this repository |

## Local storage and footprint

Transcript text is stored unencrypted in browser IndexedDB on the device. The Clear local data button deletes the saved transcript. Expected transcript footprint is approximately **100 KB per hour**; actual size varies with speaking pace and vocabulary. The browser also holds the transcript in page memory. Audio buffers remain as 10-second chunks only while awaiting transcription and are discarded after worker completion.

## Permissions and browser controls

- **Microphone:** requested only after the user selects Start Listening. Browser and OS consent prompts apply.
- **No camera or location permission.** Permissions-Policy disables both.
- CSP restricts scripts, styles, connections, workers, manifest, images, fonts, media, objects, base URI, and form submissions. WebAssembly compilation is allowed with `wasm-unsafe-eval` for local inference. The response-header policy additionally blocks framing.
- Service worker registers only on HTTPS or localhost. It uses a versioned cache, network-first for `index.html`, cache-first for same-origin static shell assets, and `skipWaiting`/`clients.claim` on updates.

## Deployment and support

For a local session, `start.command` (macOS) or `start.bat` (Windows) starts Python's static server bound to **127.0.0.1:8000** and opens the app. The server is not exposed on the network interface. Hosted deployment requires HTTPS for microphone access and service-worker installation. Desktop Chrome is the primary target; macOS Safari has a passed microphone test. iOS Safari supports foreground use only: the app must remain open with the screen on. Virtual meeting/tab audio and speaker diarization are not supported.

## Supply-chain residual risk

The app pins the Transformers.js version and model repository revision but does not perform in-app cryptographic hash verification of downloaded library or model artifacts. Review of the pinned upstream packages and delivery infrastructure remains part of deployment risk assessment. The PWA cache may retain same-origin app-shell files until the browser evicts them or a newer version replaces the cache.

## Verification status

Version: **0.4.3**. Real microphone test **PASSED MacBook Safari, Dec 31 2026**. The automated suite includes context-gated correction coverage. The v0.4.3 implementation checks are run with `node --test` and `node --check` for every JavaScript file, including `sw.js` and `src/app.js`.
