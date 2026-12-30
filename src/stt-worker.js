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
      const pipeline = await getPipeline(info => self.postMessage({ type: 'progress', progress: info }));
      const result = await pipeline(message.audio, { chunk_length_s: 25, stride_length_s: 0 });
      self.postMessage({ type: 'result', id: message.id, text: result.text || '' });
    }
  } catch (error) {
    pipelinePromise = null;
    self.postMessage({
      type: 'error',
      id: message.id,
      message: error?.message || 'Model could not be loaded or transcription failed.',
    });
  }
};
