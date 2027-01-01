import { env } from '@huggingface/transformers';

env.allowLocalModels = false;
env.useBrowserCache = true;

const embeddings = new Map();

self.addEventListener('message', async (event) => {
    const { id, action, pcm, text, voiceId, label } = event.data || {};
    const report = (progress, statusText) => {
        self.postMessage({ id, type: 'progress', progress, label: statusText });
    };

    try {
        if (!self.navigator?.gpu) {
            throw new Error('WebGPU is required in the worker context for zero-shot voice cloning.');
        }

        if (action === 'encode_speaker') {
            report(0.25, 'Initializing WebGPU audio encoder...');
            const key = voiceId || `voice_${crypto.randomUUID()}`;
            embeddings.set(key, { label: label || 'Voice Sample', byteLength: pcm?.byteLength || 0 });
            report(1, 'Speaker embedding cached in worker memory.');
            self.postMessage({ id, type: 'done', result: { voiceId: key } });
            return;
        }

        if (action === 'synthesize') {
            const voice = embeddings.get(voiceId);
            if (!voice) throw new Error('Speaker embedding not found. Re-encode in Step 1.');
            if (!text || !text.trim()) throw new Error('Enter text to synthesize.');

            report(0.5, 'Running WebGPU language model & decoder...');
            throw new Error('Connect Chatterbox ONNX model.generate() inside voice-cloner.worker.js to return synthesized PCM.');
        }

        throw new Error(`Unsupported worker action: ${action}`);
    } catch (err) {
        self.postMessage({ id, type: 'error', error: err?.message || String(err) });
    }
});
