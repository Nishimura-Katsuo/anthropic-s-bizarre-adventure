// Stereo Spectral IFFT Sound Effect Synthesizer
// Uses Radix-2 IFFT (PADsynth stereo wavetables, zero-phase transient impulses,
// formant-sculpted vocal wavetables, and stereo modal synthesis) for punchy anime VN SFX.

window.VN_SPECTRAL_SFX = (function () {
  const TWO_PI = Math.PI * 2;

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

  function realIfftFromPolar(mag, phase) {
    const n = mag.length;
    const half = n >> 1;
    const re = new Float32Array(n);
    const im = new Float32Array(n);
    re[0] = mag[0];
    re[half] = mag[half];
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

  function addSpectralLobe(mag, sr, freq, amp, bwHz) {
    const n = mag.length;
    const half = n >> 1;
    const binHz = sr / n;
    const center = freq / binHz;
    const sigma = Math.max(0.7, bwHz / binHz);
    const radius = Math.ceil(sigma * 3.5);
    const kMin = Math.max(1, Math.floor(center - radius));
    const kMax = Math.min(half - 1, Math.ceil(center + radius));
    const inv2s2 = 1 / (2 * sigma * sigma);
    for (let k = kMin; k <= kMax; k++) {
      const d = k - center;
      mag[k] += amp * Math.exp(-d * d * inv2s2);
    }
  }

  function normPeak(arr) {
    let p = 1e-9;
    for (let i = 0; i < arr.length; i++) {
      const a = Math.abs(arr[i]);
      if (a > p) p = a;
    }
    const inv = 1 / p;
    for (let i = 0; i < arr.length; i++) arr[i] *= inv;
    return arr;
  }

  // Smooth high-frequency warmth roll-off directly in the spectrum (no harsh ear-fatigue fizz)
  function applySpectralWarmth(mag, sr, cutoffHz) {
    const half = mag.length >> 1;
    const binHz = sr / mag.length;
    for (let k = 1; k < half; k++) {
      const f = k * binHz;
      if (f > cutoffHz) {
        const ratio = f / cutoffHz;
        mag[k] /= 1 + Math.pow(ratio - 1, 2) * 3.5;
      }
    }
  }

  // Generate a stereo PADsynth buffer via two decorrelated IFFTs (keeping lows mono)
  function padSynthStereo(sr, n, seed, fillMagFn, warmthHz = 4800) {
    const mag = new Float32Array(n);
    fillMagFn(mag, sr);
    if (warmthHz) applySpectralWarmth(mag, sr, warmthHz);
    const half = n >> 1;
    const binHz = sr / n;
    const rngL = makeRng(seed);
    const rngR = makeRng(seed + 9973);
    const phaseL = new Float32Array(n);
    const phaseR = new Float32Array(n);
    for (let k = 1; k < half; k++) {
      const p = rngL() * TWO_PI;
      phaseL[k] = p;
      // Mono below 220 Hz for tight punch, wide stereo above
      phaseR[k] = k * binHz < 220 ? p : rngR() * TWO_PI;
    }
    return [normPeak(realIfftFromPolar(mag, phaseL)), normPeak(realIfftFromPolar(mag, phaseR))];
  }

  // Normalize stereo buffer cleanly with gentle analog warmth (no harsh clipping grit)
  function masterStereo(L, R, targetPeak = 0.85, drive = 1.45) {
    const n = L.length;
    let peak = 1e-9;
    for (let i = 0; i < n; i++) {
      const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
      if (a > peak) peak = a;
    }
    const normTanh = Math.tanh(drive);
    const invPeak = 1 / peak;
    for (let i = 0; i < n; i++) {
      L[i] = (Math.tanh(L[i] * invPeak * drive) / normTanh) * targetPeak;
      R[i] = (Math.tanh(R[i] * invPeak * drive) / normTanh) * targetPeak;
    }
    return { L, R };
  }

  // --- 1. SLAM: Massive JoJo Bass Drop + Courtroom Desk Impact (Stereo IFFT + Sub Dive) ---
  function synthSlam(sr) {
    const dur = 0.58;
    const len = Math.floor(sr * dur);
    const L = new Float32Array(len);
    const R = new Float32Array(len);

    // Zero-phase IFFT courtroom wood/impact crack (4096-pt)
    const impN = 4096;
    const magImp = new Float32Array(impN);
    const phImp = new Float32Array(impN);
    addSpectralLobe(magImp, sr, 180, 1.4, 55);
    addSpectralLobe(magImp, sr, 420, 1.1, 95);
    addSpectralLobe(magImp, sr, 1150, 0.9, 240);
    addSpectralLobe(magImp, sr, 2800, 0.7, 520);
    const crack = normPeak(realIfftFromPolar(magImp, phImp)); // Zero phase -> razor impulse at index 0!

    // Stereo IFFT room rumble/body (16384-pt PADsynth)
    const [bodyL, bodyR] = padSynthStereo(sr, 16384, 111, (mag) => {
      addSpectralLobe(mag, sr, 95, 1.4, 24);
      addSpectralLobe(mag, sr, 210, 1.0, 48);
      addSpectralLobe(mag, sr, 520, 0.6, 110);
      addSpectralLobe(mag, sr, 1600, 0.35, 320);
    });

    // Sub-bass JoJo pitch-drop + layered IFFT crack & stereo body
    let subPhase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const subFreq = 38 + 135 * Math.exp(-t * 15);
      subPhase += (TWO_PI * subFreq) / sr;
      const subEnv = (t < 0.004 ? t / 0.004 : 1) * Math.exp(-t * 5.2);
      const sub = Math.sin(subPhase) * subEnv * 1.1 + Math.sin(subPhase * 2) * subEnv * 0.35;

      const crackIdx = (i - 24 + impN) % impN;
      const crackSample = i < 2200 ? crack[crackIdx] * Math.exp(-t * 36) * 0.85 : 0;

      const bodyEnv = Math.exp(-t * 7.5) * 0.8;
      const bi = i % bodyL.length;
      L[i] = sub + crackSample + bodyL[bi] * bodyEnv;
      R[i] = sub + crackSample * 0.92 + bodyR[bi] * bodyEnv;
    }
    return masterStereo(L, R, 0.88, 1.75);
  }

  // --- 2. OBJECTION: Ace Attorney Stereo IFFT Brass Fanfare + Anime Slash ---
  function synthObjection(sr) {
    const dur = 0.56;
    const len = Math.floor(sr * dur);
    const L = new Float32Array(len);
    const R = new Float32Array(len);

    // Step 1 chord (A4 + E5) and Step 2 power chord (D5 + A5 + D6) via stereo PADsynth IFFT
    const buildBrass = (roots, seed) =>
      padSynthStereo(sr, 16384, seed, (mag) => {
        roots.forEach((f0, idx) => {
          const w = idx === 0 ? 1.15 : 0.85;
          for (let h = 1; h <= 12; h++) {
            const f = f0 * h;
            if (f > sr * 0.44) break;
            // Bright anime brass formant boost at 1.3 kHz and 3.1 kHz
            const formant =
              0.5 +
              1.1 * Math.exp(-Math.pow((f - 1350) / 650, 2)) +
              0.85 * Math.exp(-Math.pow((f - 3100) / 950, 2));
            addSpectralLobe(mag, sr, f, (w * formant) / Math.pow(h, 0.72), 4.5 * Math.pow(h, 1.1));
          }
        });
      });

    const [c1L, c1R] = buildBrass([220, 440, 659.25], 201);
    const [c2L, c2R] = buildBrass([293.66, 587.33, 880, 1174.66], 202);

    // Zero-phase metallic "shing" transient on the second hit
    const shingN = 2048;
    const magSh = new Float32Array(shingN);
    const phSh = new Float32Array(shingN);
    addSpectralLobe(magSh, sr, 3200, 1.0, 500);
    addSpectralLobe(magSh, sr, 6400, 0.8, 900);
    const shing = normPeak(realIfftFromPolar(magSh, phSh));

    const splitT = 0.095;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if (t < splitT) {
        const env = (t < 0.008 ? t / 0.008 : 1) * (1 - 0.15 * (t / splitT));
        const idx = i % c1L.length;
        L[i] = c1L[idx] * env * 0.85;
        R[i] = c1R[idx] * env * 0.85;
      } else {
        const dt = t - splitT;
        const env = (dt < 0.008 ? dt / 0.008 : 1) * Math.exp(-dt * 4.0);
        const idx = i % c2L.length;
        const sIdx = Math.floor(dt * sr);
        const slash = sIdx < 1600 ? shing[sIdx % shingN] * Math.exp(-dt * 40) * 0.55 : 0;
        L[i] = c2L[idx] * env * 1.05 + slash;
        R[i] = c2R[idx] * env * 1.05 - slash * 0.7;
      }
    }
    return masterStereo(L, R, 0.84, 1.5);
  }

  // --- 3. ALARM: Cyber-Security Containment Klaxon (Stereo IFFT Harmonic Bank + Urgent Double Pulse) ---
  function synthAlarm(sr) {
    const dur = 0.64;
    const len = Math.floor(sr * dur);
    const L = new Float32Array(len);
    const R = new Float32Array(len);

    // Build two clean sci-fi alert tones via stereo PADsynth IFFT (warm, non-piercing)
    const buildKlaxon = (f0, seed) =>
      padSynthStereo(sr, 16384, seed, (mag) => {
        const ratios = [1, 1.5, 2, 3, 4];
        ratios.forEach((r, idx) => {
          const f = f0 * r;
          if (f < sr * 0.45) {
            addSpectralLobe(mag, sr, f, 1.0 / Math.pow(idx + 1, 1.05), 6 + idx * 2.5);
          }
        });
      }, 3200);

    const [hiL, hiR] = buildKlaxon(660, 301);
    const [loL, loR] = buildKlaxon(495, 302);

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const cyc = (t % 0.32) / 0.32;
      const isHi = cyc < 0.46;
      const localU = isHi ? cyc / 0.46 : (cyc - 0.46) / 0.54;
      const env = (localU < 0.06 ? localU / 0.06 : 1) * (localU > 0.82 ? (1 - localU) / 0.18 : 1);
      const idx = i % hiL.length;
      if (isHi) {
        L[i] = hiL[idx] * env;
        R[i] = hiR[idx] * env;
      } else {
        L[i] = loL[idx] * env * 0.92;
        R[i] = loR[idx] * env * 0.92;
      }
    }
    return masterStereo(L, R, 0.78, 1.4);
  }

  // --- 4. SHATTER: Stereo Anime Energy Barrier Glass Explosion ---
  function synthShatter(sr) {
    const dur = 0.78;
    const len = Math.floor(sr * dur);
    const L = new Float32Array(len);
    const R = new Float32Array(len);

    // Zero-phase high-frequency glass snap impulse
    const snapN = 4096;
    const magSnap = new Float32Array(snapN);
    const phSnap = new Float32Array(snapN);
    addSpectralLobe(magSnap, sr, 900, 0.9, 300);
    addSpectralLobe(magSnap, sr, 2600, 1.3, 700);
    addSpectralLobe(magSnap, sr, 6200, 1.1, 1400);
    const snap = normPeak(realIfftFromPolar(magSnap, phSnap));

    // 26 stereo-panned crystalline shards with golden-ratio overtones
    const rng = makeRng(404);
    const shards = [];
    for (let s = 0; s < 26; s++) {
      const pan = rng(); // 0..1
      shards.push({
        start: s < 6 ? rng() * 0.015 : 0.015 + rng() * 0.28,
        f1: 1600 + rng() * 6800,
        f2: 2400 + rng() * 7200,
        decay: 5.5 + rng() * 11,
        amp: 0.35 + rng() * 0.65,
        gL: Math.cos(pan * Math.PI * 0.5),
        gR: Math.sin(pan * Math.PI * 0.5)
      });
    }

    // Stereo PADsynth crystalline shimmer tail
    const [tailL, tailR] = padSynthStereo(sr, 32768, 408, (mag) => {
      [2093, 2637, 3136, 4186, 5274, 6272].forEach((f, idx) => {
        addSpectralLobe(mag, sr, f, 0.9 / (1 + idx * 0.18), 32);
      });
    });

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let sL = 0;
      let sR = 0;

      if (i < 2400) {
        const c = snap[(i - 16 + snapN) % snapN] * Math.exp(-t * 48) * 1.1;
        sL += c;
        sR += c * 0.92;
      }

      for (let k = 0; k < shards.length; k++) {
        const sh = shards[k];
        if (t >= sh.start) {
          const dt = t - sh.start;
          const e = sh.amp * Math.exp(-dt * sh.decay);
          if (e > 0.008) {
            const v = (Math.sin(TWO_PI * sh.f1 * dt) + 0.55 * Math.sin(TWO_PI * sh.f2 * dt)) * e * 0.25;
            sL += v * sh.gL;
            sR += v * sh.gR;
          }
        }
      }

      const tailEnv = (t < 0.03 ? t / 0.03 : 1) * Math.exp(-t * 3.8) * 0.75;
      const ti = i % tailL.length;
      L[i] = sL + tailL[ti] * tailEnv;
      R[i] = sR + tailR[ti] * tailEnv;
    }
    return masterStereo(L, R, 0.82, 1.45);
  }

  // --- 5. CHIME: Lush Stereo PADsynth Anime True-Ending Harp/Celesta Arpeggio ---
  function synthChime(sr) {
    const dur = 1.15;
    const len = Math.floor(sr * dur);
    const L = new Float32Array(len);
    const R = new Float32Array(len);

    // Sparkling Cmaj9 arpeggio notes synthesized via stereo PADsynth IFFT
    const notes = [
      { f: 523.25, t0: 0.0, pan: 0.25 },
      { f: 659.25, t0: 0.07, pan: 0.72 },
      { f: 783.99, t0: 0.14, pan: 0.35 },
      { f: 987.77, t0: 0.21, pan: 0.68 },
      { f: 1174.66, t0: 0.28, pan: 0.45 },
      { f: 1567.98, t0: 0.35, pan: 0.55 }
    ];

    const tables = notes.map((n, idx) =>
      padSynthStereo(sr, 16384, 500 + idx, (mag) => {
        for (let h = 1; h <= 6; h++) {
          const freq = n.f * h;
          if (freq < sr * 0.45) {
            addSpectralLobe(mag, sr, freq, 1.0 / Math.pow(h, 1.3), 3.5 * h);
          }
        }
      })
    );

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let sL = 0;
      let sR = 0;
      for (let k = 0; k < notes.length; k++) {
        const n = notes[k];
        if (t >= n.t0) {
          const dt = t - n.t0;
          const env = (dt < 0.008 ? dt / 0.008 : 1) * Math.exp(-dt * 3.4);
          const idx = Math.floor(dt * sr) % 16384;
          const gL = Math.cos(n.pan * Math.PI * 0.5);
          const gR = Math.sin(n.pan * Math.PI * 0.5);
          sL += tables[k][0][idx] * env * gL;
          sR += tables[k][1][idx] * env * gR;
        }
      }
      L[i] = sL;
      R[i] = sR;
    }
    return masterStereo(L, R, 0.82, 1.35);
  }

  // --- 6. CLICK: Stylish Persona/Anime Tactile UI Pop + Sparkle ---
  function synthClick(sr) {
    const dur = 0.085;
    const len = Math.floor(sr * dur);
    const L = new Float32Array(len);
    const R = new Float32Array(len);

    // Zero-phase IFFT wooden-glass pop
    const n = 2048;
    const mag = new Float32Array(n);
    const ph = new Float32Array(n);
    addSpectralLobe(mag, sr, 1200, 0.9, 260);
    addSpectralLobe(mag, sr, 2800, 1.2, 420);
    addSpectralLobe(mag, sr, 5200, 0.6, 650);
    const pop = normPeak(realIfftFromPolar(mag, ph));

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const pIdx = (i - 20 + n) % n;
      const env = Math.exp(-t * 42);
      const ping = Math.sin(TWO_PI * (1760 + 900 * t * 10) * t) * Math.exp(-t * 30) * 0.7;
      const v = pop[pIdx] * env * 0.95 + ping;
      L[i] = v;
      R[i] = v * 0.94 + ping * 0.18;
    }
    return masterStereo(L, R, 0.72, 1.4);
  }

  // --- 7. CHARACTER VOICE BLIPS: Smooth Warm IFFT Vocal-Formant Syllables ---
  function synthVoiceBlip(sr, baseFreq, formants, seed) {
    const n = 4096;
    const [rawL, rawR] = padSynthStereo(sr, n, seed, (mag) => {
      for (let h = 1; h <= 10; h++) {
        const f = baseFreq * h;
        if (f > sr * 0.36) break;
        let gain = 0.04;
        for (let fi = 0; fi < formants.length; fi++) {
          const [fc, bw, w] = formants[fi];
          gain += w * Math.exp(-Math.pow((f - fc) / bw, 2));
        }
        addSpectralLobe(mag, sr, f, gain / Math.pow(h, 0.85), 12 + h * 1.8);
      }
    }, 2600);

    const len = Math.floor(sr * 0.058);
    const L = new Float32Array(len);
    const R = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const env = (u < 0.2 ? u / 0.2 : 1) * (u > 0.4 ? Math.pow((1 - u) / 0.6, 1.6) : 1);
      L[i] = rawL[i] * env;
      R[i] = rawR[i] * env;
    }
    return masterStereo(L, R, 0.65, 1.3);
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
        opus: synthVoiceBlip(sampleRate, 440, [[760, 170, 1.1], [2250, 300, 0.95], [3500, 360, 0.5]], 701),
        mitch: synthVoiceBlip(sampleRate, 210, [[520, 150, 1.1], [1500, 260, 0.85], [2500, 300, 0.4]], 702),
        katsuo: synthVoiceBlip(sampleRate, 285, [[640, 160, 1.1], [1850, 270, 0.85], [2900, 320, 0.4]], 703),
        system: synthVoiceBlip(sampleRate, 165, [[440, 95, 1.0], [1320, 130, 1.1], [3100, 180, 0.95]], 704),
        narrator: synthVoiceBlip(sampleRate, 320, [[600, 180, 0.85], [1650, 320, 0.55]], 705)
      }
    };
  }

  return { buildAll, fftRadix2 };
})();
