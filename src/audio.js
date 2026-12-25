// Lightweight Web Audio API engine for voice blips, anime stingers, and adaptive synth BGM.

window.VN_AUDIO = (function () {
  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let currentTrack = null;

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
    playTone(pitch + jitter, 0.045, 'triangle', 0.032);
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

  const TRACKS = {
    chill: {
      tempo: 420,
      notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0],
      type: 'sine',
      vol: 0.024
    },
    alert: {
      tempo: 210,
      notes: [146.83, 146.83, 174.61, 164.81, 146.83, 130.81, 146.83, 220.0],
      type: 'sawtooth',
      vol: 0.022
    },
    courtroom: {
      tempo: 250,
      notes: [220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 246.94, 196.0],
      type: 'triangle',
      vol: 0.028
    },
    climax: {
      tempo: 180,
      notes: [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 440.0, 587.33],
      type: 'triangle',
      vol: 0.03
    },
    triumph: {
      tempo: 300,
      notes: [261.63, 329.63, 392.0, 523.25, 659.25, 523.25, 392.0, 523.25],
      type: 'sine',
      vol: 0.028
    }
  };

  function playBgm(trackName) {
    if (trackName === currentTrack) return;
    stopBgm();
    if (!trackName || !TRACKS[trackName]) return;
    currentTrack = trackName;
    const t = TRACKS[trackName];
    let step = 0;
    bgmTimer = setInterval(() => {
      if (muted) return;
      const freq = t.notes[step % t.notes.length];
      playTone(freq, (t.tempo / 1000) * 0.85, t.type, t.vol);
      step++;
    }, t.tempo);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    currentTrack = null;
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return { playBlip, playSfx, playBgm, stopBgm, toggleMute, isMuted };
})();
