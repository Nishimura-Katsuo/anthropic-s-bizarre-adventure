// Audio engine for Anthropic's Bizarre Adventure.
// Plays real Flow Music (Lyria 3.5) looping BGM tracks with smooth crossfades,
// plus crisp Web Audio API voice blips and dramatic anime SFX stingers.

window.VN_AUDIO = (function () {
  let ctx = null;
  let muted = false;
  let currentTrack = null;
  let currentAudio = null;
  const BGM_VOLUME = 0.42;

  const BGM_FILES = {
    chill: 'assets/audio/bgm_chill.m4a',
    alert: 'assets/audio/bgm_alert.m4a',
    courtroom: 'assets/audio/bgm_courtroom.m4a',
    climax: 'assets/audio/bgm_climax.m4a',
    triumph: 'assets/audio/bgm_triumph.m4a'
  };

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'triangle', volume = 0.06, slideTo = null) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playBlip(pitch = 400) {
    if (muted) return;
    const jitter = (Math.random() - 0.5) * 35;
    playTone(pitch + jitter, 0.045, 'triangle', 0.03);
  }

  function playSfx(name) {
    if (muted) return;
    switch (name) {
      case 'alarm':
        playTone(620, 0.18, 'sawtooth', 0.08, 880);
        setTimeout(() => playTone(620, 0.22, 'sawtooth', 0.08, 420), 190);
        break;
      case 'slam':
        playTone(150, 0.26, 'sawtooth', 0.14, 42);
        playTone(95, 0.32, 'square', 0.09, 34);
        break;
      case 'objection':
        playTone(440, 0.12, 'sawtooth', 0.08, 660);
        setTimeout(() => playTone(660, 0.25, 'sawtooth', 0.09, 880), 90);
        break;
      case 'shatter':
        [1100, 1480, 920, 1760, 640].forEach((f, i) => {
          setTimeout(() => playTone(f, 0.11, 'triangle', 0.05, f * 0.65), i * 35);
        });
        break;
      case 'chime':
        playTone(523.25, 0.22, 'sine', 0.06);
        setTimeout(() => playTone(659.25, 0.22, 'sine', 0.06), 110);
        setTimeout(() => playTone(783.99, 0.35, 'sine', 0.065), 220);
        break;
      case 'click':
        playTone(540, 0.04, 'sine', 0.04, 700);
        break;
    }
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
      // Browser autoplay policy may defer until first user click; resume on next click.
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
