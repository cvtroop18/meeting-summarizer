import { TRANSFORMERS_URL, MODEL_ID, MODEL_REVISION } from './config.js';

let pipelinePromise;

async function getPipeline(progress) {
  if (!pipelinePromise) {
    pipelinePromise = import(TRANSFORMERS_URL).then(async transformers => {
      transformers.env.allowLocalModels = false;
      transformers.env.useBrowserCache = true;
      transformers.env.allowRemoteModels = true;
      return transformers.pipeline('automatic-speech-recognition', MODEL_ID, {
        dtype: 'q8',
        device: 'wasm',
        revision: MODEL_REVISION,
        progress_callback: progress,
      });
    });
  }
  return pipelinePromise;
}

self.onmessage = async event => {
  const message = event.data || {};
  try {
    if (message.type === 'load') {
      await getPipeline(info => self.postMessage({ type: 'progress', progress: info }));
      self.postMessage({ type: 'loaded' });
      return;
    }
    if (message.type === 'transcribe') {
      if (!(message.audio instanceof Float32Array) || message.audio.length === 0 || message.audio.length > 16000 * 30) {
        self.postMessage({ type: 'error', id: message.id, message: 'Invalid audio chunk rejected.' });
        return;
      }
      const pipeline = await getPipeline(info => self.postMessage({ type: 'progress', progress: info }));
      const result = await pipeline(message.audio, { chunk_length_s: 10, stride_length_s: 0 });
      self.postMessage({ type: 'result', id: message.id, text: result.text || '' });
    }
  } catch {
    pipelinePromise = null;
    self.postMessage({
      type: 'error',
      id: message.id,
      message: 'Model loading or transcription failed. Check your connection and try again.',
    });
  }
};
