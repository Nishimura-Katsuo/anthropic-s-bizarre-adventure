// Audio engine for Anthropic's Bizarre Adventure.
// Plays real Flow Music (Lyria 3.5) looping BGM tracks with smooth crossfades + auto-ducking,
// paired with stereo Radix-2 IFFT spectral-synthesized anime SFX stingers and vocal-formant blips.

window.VN_AUDIO = (function () {
  let ctx = null;
  let muted = false;
  let currentTrack = null;
  let currentAudio = null;
  let currentVoice = null;
  let voiceActive = false;
  let sfxBuffers = null;
  let voiceBuffers = null;
  let duckTimer = null;
  const BGM_VOLUME = 0.36; // Full, lively VN soundtrack bed
  const VO_VOLUME = 0.96;

  const BGM_FILES = {
    chill: 'assets/audio/bgm_chill.m4a',
    alert: 'assets/audio/bgm_alert.m4a',
    courtroom: 'assets/audio/bgm_courtroom.m4a',
    climax: 'assets/audio/bgm_climax.m4a',
    triumph: 'assets/audio/bgm_triumph.m4a'
  };

  function stereoToAudioBuffer(ac, pair) {
    const buf = ac.createBuffer(2, pair.L.length, ac.sampleRate);
    buf.getChannelData(0).set(pair.L);
    buf.getChannelData(1).set(pair.R);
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
      Object.entries(built.sfx).forEach(([k, pair]) => {
        sfxBuffers[k] = stereoToAudioBuffer(ctx, pair);
      });
      Object.entries(built.voices).forEach(([k, pair]) => {
        voiceBuffers[k] = stereoToAudioBuffer(ctx, pair);
      });
    }
    return ctx;
  }

  function duckBgm(holdMs = 420) {
    if (!currentAudio || muted) return;
    clearTimeout(duckTimer);
    currentAudio.volume = Math.min(currentAudio.volume, BGM_VOLUME * 0.62);
    if (holdMs > 0) {
      duckTimer = setTimeout(() => {
        if (currentAudio && !muted && !voiceActive) {
          fadeVolume(currentAudio, currentAudio.volume, BGM_VOLUME, 380);
        }
      }, holdMs);
    }
  }

  function restoreBgm() {
    if (!currentAudio || muted) return;
    clearTimeout(duckTimer);
    fadeVolume(currentAudio, currentAudio.volume, BGM_VOLUME, 420);
  }

  function stopVoice() {
    if (currentVoice) {
      currentVoice.onended = null;
      currentVoice.onerror = null;
      currentVoice.pause();
      currentVoice.currentTime = 0;
      currentVoice = null;
    }
    if (voiceActive) {
      voiceActive = false;
      restoreBgm();
    }
  }

  function playVoice(lineId, onEnded, onError) {
    stopVoice();
    if (!lineId) return;
    const vo = new Audio(`assets/audio/vo/${lineId}.mp3`);
    vo.preload = 'auto';
    vo.volume = VO_VOLUME;
    vo.muted = muted;
    currentVoice = vo;
    voiceActive = true;
    duckBgm(0);

    vo.onended = () => {
      if (currentVoice === vo) {
        currentVoice = null;
        voiceActive = false;
        restoreBgm();
        if (onEnded) onEnded();
      }
    };
    vo.onerror = () => {
      if (currentVoice === vo) {
        currentVoice = null;
        voiceActive = false;
        restoreBgm();
        if (onError) onError();
      }
    };
    vo.play().catch(() => {
      if (currentVoice === vo) {
        voiceActive = false;
        restoreBgm();
        if (onError) onError();
      }
    });
  }

  function isVoicePlaying() {
    return voiceActive;
  }

  function playBuffer(buffer, volume = 0.9, playbackRate = 1.0) {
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
    playBuffer(voiceBuffers[key] || voiceBuffers.narrator, 0.22, rate);
  }

  function playSfx(name) {
    if (muted) return;
    ensureContext();
    if (!sfxBuffers || !sfxBuffers[name]) return;
    const volMap = {
      slam: 0.68,
      objection: 0.62,
      alarm: 0.52,
      shatter: 0.62,
      chime: 0.64,
      click: 0.42
    };
    if (name !== 'click') {
      duckBgm(name === 'chime' ? 750 : 500);
    }
    playBuffer(sfxBuffers[name], volMap[name] ?? 0.85, 1.0);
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
    stopVoice();
    clearTimeout(duckTimer);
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
    if (currentVoice) {
      currentVoice.muted = muted;
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return { playBlip, playSfx, playBgm, stopBgm, playVoice, stopVoice, isVoicePlaying, toggleMute, isMuted };
})();
