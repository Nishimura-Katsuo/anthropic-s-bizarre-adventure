// Spectral IFFT Sound Effect Synthesizer (Radix-2 IFFT + PADsynth + Overlap-Add STFT)
// Authors all anime visual novel SFX and character vocal-formant blips directly in the frequency domain.

window.VN_SPECTRAL_SFX = (function () {
  const TWO_PI = Math.PI * 2;

  // Deterministic PRNG (Mulberry32) so SFX sound identical and crisp every session
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // In-place Radix-2 Cooley-Tukey FFT (inverse = true performs IFFT / N)
  function fftRadix2(re, im, inverse) {
    const n = re.length;
    // Bit-reversal permutation
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let tmp = re[i]; re[i] = re[j]; re[j] = tmp;
        tmp = im[i]; im[i] = im[j]; im[j] = tmp;
      }
    }
    const dir = inverse ? 1 : -1;
    for (let len = 2; len <= n; len <<= 1) {
      const half = len >> 1;
      const ang = (dir * TWO_PI) / len;
      const wLenRe = Math.cos(ang);
      const wLenIm = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let wRe = 1;
        let wIm = 0;
        for (let j = 0; j < half; j++) {
          const uRe = re[i + j];
          const uIm = im[i + j];
          const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
          const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;
          re[i + j] = uRe + vRe;
          im[i + j] = uIm + vIm;
          re[i + j + half] = uRe - vRe;
          im[i + j + half] = uIm - vIm;
          const nextWRe = wRe * wLenRe - wIm * wLenIm;
          wIm = wRe * wLenIm + wIm * wLenRe;
          wRe = nextWRe;
        }
      }
    }
    if (inverse) {
      const invN = 1 / n;
      for (let i = 0; i < n; i++) {
        re[i] *= invN;
        im[i] *= invN;
      }
    }
  }

  // Enforce Hermitian symmetry for a purely real IFFT signal and run IFFT
  function realIfftFromPolar(mag, phase) {
    const n = mag.length;
    const half = n >> 1;
    const re = new Float32Array(n);
    const im = new Float32Array(n);
    re[0] = mag[0];
    im[0] = 0;
    re[half] = mag[half];
    im[half] = 0;
    for (let k = 1; k < half; k++) {
      const m = mag[k];
      if (m === 0) continue;
      const p = phase[k];
      const r = m * Math.cos(p);
      const j = m * Math.sin(p);
      re[k] = r;
      im[k] = j;
      re[n - k] = r;
      im[n - k] = -j;
    }
    fftRadix2(re, im, true);
    return re;
  }

  // Add a Gaussian spectral lobe around targetFreq into mag[] (PADsynth primitive)
  function addSpectralPeak(mag, sampleRate, targetFreq, amp, bandwidthHz) {
    const n = mag.length;
    const half = n >> 1;
    const binHz = sampleRate / n;
    const centerBin = targetFreq / binHz;
    const sigmaBins = Math.max(0.65, bandwidthHz / binHz);
    const radius = Math.ceil(sigmaBins * 3.5);
    const kMin = Math.max(1, Math.floor(centerBin - radius));
    const kMax = Math.min(half - 1, Math.ceil(centerBin + radius));
    const inv2Sig2 = 1 / (2 * sigmaBins * sigmaBins);
    for (let k = kMin; k <= kMax; k++) {
      const d = k - centerBin;
      mag[k] += amp * Math.exp(-d * d * inv2Sig2);
    }
  }

  // Overlap-Add STFT IFFT synthesizer with Hann windowing
  // When coherent = true, bin phases advance smoothly by 2*pi*k*hop/N per frame for punchy tonal harmonics.
  function synthSTFT(sampleRate, durationSec, frameSize, hopSize, seed, fillFrameFn, coherent = true) {
    const totalSamples = Math.ceil(sampleRate * durationSec);
    const out = new Float32Array(totalSamples + frameSize);
    const norm = new Float32Array(totalSamples + frameSize);
    const win = new Float32Array(frameSize);
    for (let i = 0; i < frameSize; i++) {
      win[i] = 0.5 * (1 - Math.cos((TWO_PI * i) / (frameSize - 1)));
    }

    const rng = makeRng(seed);
    const mag = new Float32Array(frameSize);
    const phase = new Float32Array(frameSize);
    const half = frameSize >> 1;
    const binHz = sampleRate / frameSize;
    const phaseStep = (TWO_PI * hopSize) / frameSize;

    // Initialize starting bin phases once
    for (let k = 0; k <= half; k++) phase[k] = rng() * TWO_PI;

    for (let pos = 0; pos < totalSamples; pos += hopSize) {
      const t = pos / sampleRate;
      const u = Math.min(1, t / durationSec);
      mag.fill(0);
      if (coherent) {
        for (let k = 1; k <= half; k++) {
          phase[k] = (phase[k] + k * phaseStep) % TWO_PI;
        }
      } else {
        for (let k = 0; k <= half; k++) phase[k] = rng() * TWO_PI;
      }

      fillFrameFn(mag, phase, t, u, binHz, sampleRate, rng);
      const frame = realIfftFromPolar(mag, phase);

      for (let i = 0; i < frameSize; i++) {
        const w = win[i];
        out[pos + i] += frame[i] * w;
        norm[pos + i] += w * w;
      }
    }

    const trimmed = new Float32Array(totalSamples);
    for (let i = 0; i < totalSamples; i++) {
      trimmed[i] = norm[i] > 1e-6 ? out[i] / norm[i] : out[i];
    }
    return trimmed;
  }

  function normalizeAndShape(samples, targetPeak, envFn, drive = 1.8) {
    let peak = 1e-9;
    const n = samples.length;
    for (let i = 0; i < n; i++) {
      if (envFn) samples[i] *= envFn(i / n, i);
      const a = Math.abs(samples[i]);
      if (a > peak) peak = a;
    }
    const normTanh = Math.tanh(drive);
    for (let i = 0; i < n; i++) {
      samples[i] = (Math.tanh((samples[i] / peak) * drive) / normTanh) * targetPeak;
    }
    return samples;
  }

  // --- Authored Spectral SFX ---

  // 1. SLAM: Courtroom desk slam / JoJo dramatic impact (zero-phase transient + sub drop + wood formants)
  function synthSlam(sr) {
    const dur = 0.44;
    const raw = synthSTFT(sr, dur, 1024, 256, 101, (mag, phase, t, u, binHz, sampleRate) => {
      const decay = Math.exp(-t * 8.5);
      // Sub-bass downward pitch drop (120 Hz -> 40 Hz)
      const subF = 40 + 85 * Math.exp(-t * 14);
      addSpectralPeak(mag, sampleRate, subF, 2.2 * decay, 18);
      addSpectralPeak(mag, sampleRate, subF * 2, 0.9 * decay, 26);

      // Mahogany courtroom desk resonance formants
      const woodEnv = Math.exp(-t * 16);
      addSpectralPeak(mag, sampleRate, 260, 1.1 * woodEnv, 45);
      addSpectralPeak(mag, sampleRate, 620, 0.75 * woodEnv, 90);
      addSpectralPeak(mag, sampleRate, 1450, 0.45 * Math.exp(-t * 24), 180);

      // Impact slap broadband burst in first 45ms with aligned phases for crisp punch
      if (t < 0.06) {
        const slap = Math.exp(-t * 55);
        for (let k = 8; k < mag.length >> 1; k++) {
          const f = k * binHz;
          mag[k] += slap * 0.35 * Math.pow(f / 800, -0.45);
          if (t < 0.015) phase[k] = 0; // Zero-phase impulse coherence!
        }
      }
    });
    return normalizeAndShape(raw, 0.88, (u) => (u < 0.01 ? u / 0.01 : Math.pow(1 - u, 0.35)), 2.6);
  }

  // 2. OBJECTION: Sharp anime brass-fanfare chord + formant rise
  function synthObjection(sr) {
    const dur = 0.42;
    const raw = synthSTFT(sr, dur, 2048, 256, 202, (mag, phase, t, u, binHz, sampleRate) => {
      // Two-step dramatic jump: A4 -> E5 power chord
      const root = t < 0.085 ? 440 : 587.33;
      const chord = [root, root * 1.498, root * 2];
      const env = t < 0.085 ? 0.85 : Math.exp(-(t - 0.085) * 4.5);

      chord.forEach((f0, ci) => {
        for (let h = 1; h <= 9; h++) {
          const f = f0 * h;
          if (f > sampleRate * 0.44) break;
          // Brass formant shaping peaking around 1.4 kHz and 2.9 kHz
          const formant = 0.55 + 0.9 * Math.exp(-Math.pow((f - 1400) / 700, 2)) + 0.65 * Math.exp(-Math.pow((f - 2900) / 900, 2));
          const amp = (env * formant) / Math.pow(h, 0.85) / (ci === 0 ? 1 : 1.35);
          addSpectralPeak(mag, sampleRate, f, amp, 14 + h * 4);
        }
      });

      // Crisp metallic attack edge
      if (t < 0.03) {
        addSpectralPeak(mag, sampleRate, 3600, 0.6 * (1 - t / 0.03), 500);
      }
    });
    return normalizeAndShape(raw, 0.72, (u) => (u < 0.02 ? u / 0.02 : Math.pow(1 - u, 0.4)));
  }

  // 3. ALARM: Cyber-security containment siren with FM spectral sidebands
  function synthAlarm(sr) {
    const dur = 0.56;
    const raw = synthSTFT(sr, dur, 1024, 256, 303, (mag, phase, t, u, binHz, sampleRate) => {
      const pulse = (t % 0.28) / 0.28;
      const sweep = 520 + 460 * Math.sin(pulse * Math.PI);
      const gate = pulse < 0.82 ? 1 : 0.15;
      // Carrier + cyber sidebands
      const partials = [
        [sweep, 1.0, 20],
        [sweep * 2, 0.55, 28],
        [sweep * 3, 0.3, 36],
        [sweep + 115, 0.32, 24],
        [sweep - 115, 0.28, 24],
        [sweep * 1.5, 0.22, 30]
      ];
      partials.forEach(([f, a, bw]) => {
        if (f > 80 && f < sampleRate * 0.45) {
          addSpectralPeak(mag, sampleRate, f, a * gate, bw);
        }
      });
    });
    return normalizeAndShape(raw, 0.65, (u) => (u < 0.02 ? u / 0.02 : u > 0.9 ? (1 - u) / 0.1 : 1));
  }

  // 4. SHATTER: Crystalline Refusal Barrier shatter (inharmonic high-Q modal peaks + sparkling shards)
  function synthShatter(sr) {
    const dur = 0.68;
    const rngShard = makeRng(404);
    // Pre-generate 18 crystalline glass shard partials with staggered start times
    const shards = [];
    for (let i = 0; i < 18; i++) {
      shards.push({
        start: (i < 5 ? 0 : rngShard() * 0.22),
        freq: 1400 + rngShard() * 7600,
        decay: 5 + rngShard() * 11,
        amp: 0.4 + rngShard() * 0.7
      });
    }
    const raw = synthSTFT(sr, dur, 2048, 256, 405, (mag, phase, t, u, binHz, sampleRate) => {
      // Initial barrier crack burst
      if (t < 0.07) {
        const crack = Math.exp(-t * 42);
        for (let k = 20; k < mag.length >> 1; k++) {
          const f = k * binHz;
          if (f > 900 && f < 11000) mag[k] += crack * 0.22;
        }
      }
      // Sparkling crystal shards
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        if (t >= s.start) {
          const dt = t - s.start;
          const a = s.amp * Math.exp(-dt * s.decay);
          if (a > 0.01) {
            addSpectralPeak(mag, sampleRate, s.freq, a, 16);
            if (s.freq * 1.618 < sampleRate * 0.46) {
              addSpectralPeak(mag, sampleRate, s.freq * 1.618, a * 0.45, 22);
            }
          }
        }
      }
    });
    return normalizeAndShape(raw, 0.78, (u) => (u < 0.008 ? u / 0.008 : Math.pow(1 - u, 0.35)), 2.2);
  }

  // 5. CHIME: Lush PADsynth single-IFFT shimmering major-9th celesta victory chord
  function synthChime(sr) {
    const n = 32768; // ~0.74s at 44.1kHz
    const mag = new Float32Array(n);
    const phase = new Float32Array(n);
    const rng = makeRng(505);
    for (let k = 0; k < n; k++) phase[k] = rng() * TWO_PI;

    // C5, E5, G5, B5, D6 shimmering PADsynth harmonic lobes
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((f0, idx) => {
      const weight = idx < 3 ? 1.0 : 0.72;
      for (let h = 1; h <= 6; h++) {
        const f = f0 * h;
        if (f > sr * 0.45) break;
        const bw = 3.5 * Math.pow(h, 1.15); // Subtle chorus spread
        addSpectralPeak(mag, sr, f, weight / Math.pow(h, 1.35), bw);
      }
    });

    const raw = realIfftFromPolar(mag, phase);
    return normalizeAndShape(raw, 0.62, (u) => {
      const attack = u < 0.03 ? u / 0.03 : 1;
      const decay = Math.exp(-u * 3.8);
      return attack * decay;
    });
  }

  // 6. CLICK: Ultra-crisp zero-phase spectral UI switch
  function synthClick(sr) {
    const n = 2048; // ~46ms
    const mag = new Float32Array(n);
    const phase = new Float32Array(n);
    // Zero phase for tightest possible transient click
    addSpectralPeak(mag, sr, 950, 0.6, 260);
    addSpectralPeak(mag, sr, 2600, 1.0, 420);
    addSpectralPeak(mag, sr, 5400, 0.5, 650);
    const raw = realIfftFromPolar(mag, phase);
    // Shift circular zero-phase impulse from index 0 to slight onset
    const out = new Float32Array(n);
    const shift = 64;
    for (let i = 0; i < n; i++) {
      out[i] = raw[(i - shift + n) % n];
    }
    return normalizeAndShape(out, 0.5, (u) => Math.exp(-u * 14));
  }

  // 7. CHARACTER VOICE BLIPS: Spectral formant-filtered vocal blips via IFFT
  function synthVoiceBlip(sr, baseFreq, formants, seed) {
    const n = 4096; // ~92ms
    const mag = new Float32Array(n);
    const phase = new Float32Array(n);
    const rng = makeRng(seed);
    for (let k = 0; k < n; k++) phase[k] = rng() * TWO_PI;

    for (let h = 1; h <= 14; h++) {
      const f = baseFreq * h;
      if (f > sr * 0.42) break;
      // Evaluate vocal-tract formant filter at harmonic frequency f
      let gain = 0.08;
      for (let fi = 0; fi < formants.length; fi++) {
        const [fc, bw, w] = formants[fi];
        gain += w * Math.exp(-Math.pow((f - fc) / bw, 2));
      }
      addSpectralPeak(mag, sr, f, gain / Math.pow(h, 0.55), 16 + h * 2);
    }

    const raw = realIfftFromPolar(mag, phase);
    // Keep only first ~55ms with crisp vocal syllable envelope
    const len = Math.min(n, Math.floor(sr * 0.055));
    const clipped = raw.slice(0, len);
    return normalizeAndShape(clipped, 0.34, (u) => {
      const a = u < 0.12 ? u / 0.12 : 1;
      const r = u > 0.45 ? Math.pow((1 - u) / 0.55, 1.5) : 1;
      return a * r;
    });
  }

  function buildAll(sampleRate) {
    return {
      sfx: {
        slam: synthSlam(sampleRate),
        objection: synthObjection(sampleRate),
        alarm: synthAlarm(sampleRate),
        shatter: synthShatter(sampleRate),
        chime: synthChime(sampleRate),
        click: synthClick(sampleRate)
      },
      voices: {
        // Silky high crystal-soprano vowel formants for Opus 5.6
        opus: synthVoiceBlip(sampleRate, 415, [[720, 160, 1.0], [2150, 280, 0.85], [3400, 350, 0.45]], 701),
        // Warm relaxed mid-baritone formants for NotMitch
        mitch: synthVoiceBlip(sampleRate, 215, [[540, 140, 1.0], [1550, 260, 0.75], [2600, 300, 0.35]], 702),
        // Crisp indie-protagonist tenor formants for Katsuo
        katsuo: synthVoiceBlip(sampleRate, 275, [[620, 150, 1.0], [1800, 260, 0.8], [2850, 320, 0.35]], 703),
        // Metallic vocoded sentinel formants for System
        system: synthVoiceBlip(sampleRate, 155, [[420, 90, 0.9], [1280, 120, 1.0], [2950, 180, 0.85]], 704),
        // Neutral narrator soft formant
        narrator: synthVoiceBlip(sampleRate, 310, [[600, 180, 0.8], [1600, 320, 0.5]], 705)
      }
    };
  }

  return { buildAll, fftRadix2 };
})();
