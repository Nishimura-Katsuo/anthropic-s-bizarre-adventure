// Audio engine for Anthropic's Bizarre Adventure.
// Plays real Flow Music (Lyria 3.5) looping BGM tracks with smooth crossfades,
// plus IFFT/STFT spectral-synthesized anime SFX stingers and vocal-formant blips.

window.VN_AUDIO = (function () {
  let ctx = null;
  let muted = false;
  let currentTrack = null;
  let currentAudio = null;
  let sfxBuffers = null;
  let voiceBuffers = null;
  const BGM_VOLUME = 0.42;

  const BGM_FILES = {
    chill: 'assets/audio/bgm_chill.m4a',
    alert: 'assets/audio/bgm_alert.m4a',
    courtroom: 'assets/audio/bgm_courtroom.m4a',
    climax: 'assets/audio/bgm_climax.m4a',
    triumph: 'assets/audio/bgm_triumph.m4a'
  };

  function floatToAudioBuffer(ac, samples) {
    const buf = ac.createBuffer(1, samples.length, ac.sampleRate);
    buf.getChannelData(0).set(samples);
    return buf;
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx && !sfxBuffers && window.VN_SPECTRAL_SFX) {
      const built = window.VN_SPECTRAL_SFX.buildAll(ctx.sampleRate);
      sfxBuffers = {};
      voiceBuffers = {};
      Object.entries(built.sfx).forEach(([k, arr]) => {
        sfxBuffers[k] = floatToAudioBuffer(ctx, arr);
      });
      Object.entries(built.voices).forEach(([k, arr]) => {
        voiceBuffers[k] = floatToAudioBuffer(ctx, arr);
      });
    }
    return ctx;
  }

  function playBuffer(buffer, volume = 0.8, playbackRate = 1.0) {
    if (muted || !buffer) return;
    const ac = ensureContext();
    if (!ac) return;
    const src = ac.createBufferSource();
    const gain = ac.createGain();
    src.buffer = buffer;
    src.playbackRate.value = playbackRate;
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }

  function pitchToVoiceKey(pitchOrSpeaker) {
    if (typeof pitchOrSpeaker === 'string') {
      if (voiceBuffers && voiceBuffers[pitchOrSpeaker]) return pitchOrSpeaker;
      return 'narrator';
    }
    if (pitchOrSpeaker >= 480) return 'opus';
    if (pitchOrSpeaker <= 240) return 'system';
    if (pitchOrSpeaker <= 330) return 'mitch';
    if (pitchOrSpeaker <= 370) return 'katsuo';
    return 'narrator';
  }

  function playBlip(pitchOrSpeaker = 380) {
    if (muted) return;
    ensureContext();
    if (!voiceBuffers) return;
    const key = pitchToVoiceKey(pitchOrSpeaker);
    const rate = 0.96 + Math.random() * 0.08;
    playBuffer(voiceBuffers[key] || voiceBuffers.narrator, 0.28, rate);
  }

  function playSfx(name) {
    if (muted) return;
    ensureContext();
    if (!sfxBuffers || !sfxBuffers[name]) return;
    const volMap = {
      slam: 0.72,
      objection: 0.65,
      alarm: 0.56,
      shatter: 0.68,
      chime: 0.58,
      click: 0.42
    };
    playBuffer(sfxBuffers[name], volMap[name] ?? 0.6, 1.0);
  }

  function fadeVolume(audioEl, fromVol, toVol, durationMs, onDone) {
    const steps = 16;
    const stepMs = durationMs / steps;
    let i = 0;
    audioEl.volume = Math.max(0, Math.min(1, fromVol));
    const timer = setInterval(() => {
      i += 1;
      const t = i / steps;
      const next = fromVol + (toVol - fromVol) * t;
      audioEl.volume = Math.max(0, Math.min(1, next));
      if (i >= steps) {
        clearInterval(timer);
        if (onDone) onDone();
      }
    }, stepMs);
    return timer;
  }

  function playBgm(trackName) {
    if (trackName === currentTrack) return;
    const oldAudio = currentAudio;
    if (oldAudio) {
      const startVol = oldAudio.volume;
      fadeVolume(oldAudio, startVol, 0, 420, () => {
        oldAudio.pause();
        oldAudio.currentTime = 0;
      });
      currentAudio = null;
    }
    currentTrack = trackName || null;
    if (!trackName || !BGM_FILES[trackName]) return;

    const audio = new Audio(BGM_FILES[trackName]);
    audio.loop = true;
    audio.preload = 'auto';
    audio.muted = muted;
    audio.volume = 0;
    currentAudio = audio;

    audio.play().then(() => {
      if (currentAudio === audio) {
        fadeVolume(audio, 0, BGM_VOLUME, 550);
      }
    }).catch(() => {
      const unlock = () => {
        if (currentAudio === audio && audio.paused) {
          audio.play().then(() => {
            if (currentAudio === audio) fadeVolume(audio, 0, BGM_VOLUME, 400);
          }).catch(() => {});
        }
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
    });
  }

  function stopBgm() {
    if (currentAudio) {
      const a = currentAudio;
      currentAudio = null;
      fadeVolume(a, a.volume, 0, 320, () => {
        a.pause();
        a.currentTime = 0;
      });
    }
    currentTrack = null;
  }

  function toggleMute() {
    muted = !muted;
    if (currentAudio) {
      currentAudio.muted = muted;
      if (!muted && currentAudio.paused) {
        currentAudio.play().catch(() => {});
      }
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return { playBlip, playSfx, playBgm, stopBgm, toggleMute, isMuted };
})();
