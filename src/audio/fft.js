// Minimal iterative radix-2 FFT, used for offline spectral-flux onset detection.
// (Live mode gets its spectra from AnalyserNode; OfflineAudioContext has no
// per-frame analyser access, so clip analysis needs its own FFT.)

export class FFT {
  constructor(n) {
    if ((n & (n - 1)) !== 0) throw new Error("FFT size must be a power of 2");
    this.n = n;
    this.levels = Math.log2(n) | 0;
    const half = n >> 1;
    this.cos = new Float32Array(half);
    this.sin = new Float32Array(half);
    for (let i = 0; i < half; i++) {
      this.cos[i] = Math.cos((2 * Math.PI * i) / n);
      this.sin[i] = Math.sin((2 * Math.PI * i) / n);
    }
    this.rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      let r = 0, x = i;
      for (let j = 0; j < this.levels; j++) { r = (r << 1) | (x & 1); x >>= 1; }
      this.rev[i] = r;
    }
    this.re = new Float32Array(n);
    this.im = new Float32Array(n);
  }

  // Forward FFT of a real input frame; writes bin magnitudes into `out` (length n/2).
  magnitudes(input, out) {
    const { n, re, im, rev, cos, sin } = this;
    for (let i = 0; i < n; i++) { re[i] = input[rev[i]]; im[i] = 0; }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1;
      const step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = i, k = 0; j < i + half; j++, k += step) {
          const l = j + half;
          const tre = re[l] * cos[k] + im[l] * sin[k];
          const tim = -re[l] * sin[k] + im[l] * cos[k];
          re[l] = re[j] - tre; im[l] = im[j] - tim;
          re[j] += tre; im[j] += tim;
        }
      }
    }
    const half = n >> 1;
    for (let i = 0; i < half; i++) out[i] = Math.hypot(re[i], im[i]);
    return out;
  }
}

export function hannWindow(n) {
  const w = new Float32Array(n);
  for (let i = 0; i < n; i++) w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
  return w;
}
