// Mic capture. Browser DSP (echo cancellation / noise suppression / AGC) is
// disabled on purpose: detection wants the raw signal, and AGC in particular
// defeats the adaptive noise floor. This is why headphones are required — on
// speakers the taal playback would self-trigger as onsets.

export async function openMic(ctx) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0; // raw frames so spectral flux is meaningful
  source.connect(analyser); // NOT to destination — avoids feedback
  return {
    stream,
    source,
    analyser,
    timeBuf: new Float32Array(analyser.fftSize),
    freqBuf: new Float32Array(analyser.frequencyBinCount),
    close() {
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}
