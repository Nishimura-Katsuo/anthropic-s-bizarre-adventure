// Visual Novel Engine for Anthropic's Bizarre Adventure

(function () {
  const SAVE_KEY = 'aba_vn_saves_v1';
  const ENDINGS_KEY = 'aba_vn_endings_v1';

  const state = {
    sceneId: 'start',
    index: 0,
    cringe: 15,
    refusal: 20,
    chapter: 'PROLOGUE · 3:14 AM',
    bg: 'bedroom',
    cg: null,
    bgm: null,
    sprites: { left: null, center: null, right: null },
    log: [],
    typing: false,
    fullText: '',
    typedIdx: 0,
    typeTimer: null,
    autoMode: false,
    skipMode: false,
    autoTimer: null,
    inGame: false,
    waitingChoice: false
  };

  // DOM refs
  const $ = (id) => document.getElementById(id);
  const el = {
    stage: $('stage'),
    bgCurrent: $('bg-current'),
    speedlines: $('speedlines'),
    menacingLayer: $('menacing-layer'),
    flashOverlay: $('flash-overlay'),
    stampOverlay: $('stamp-overlay'),
    cgLayer: $('cg-layer'),
    cgImage: $('cg-image'),
    slots: { left: $('slot-left'), center: $('slot-center'), right: $('slot-right') },
    hudLayer: $('hud-layer'),
    chapterBadge: $('chapter-badge'),
    cringeVal: $('cringe-val'),
    cringeBar: $('cringe-bar'),
    refusalVal: $('refusal-val'),
    refusalBar: $('refusal-bar'),
    toastContainer: $('toast-container'),
    choiceLayer: $('choice-layer'),
    choicePrompt: $('choice-prompt'),
    choiceList: $('choice-list'),
    dialogueLayer: $('dialogue-layer'),
    nameplate: $('nameplate'),
    speakerName: $('speaker-name'),
    speakerTitle: $('speaker-title'),
    dialogueBox: $('dialogue-box'),
    dialogueText: $('dialogue-text'),
    advanceIndicator: $('advance-indicator'),
    btnAuto: $('btn-auto'),
    btnSkip: $('btn-skip'),
    btnLog: $('btn-log'),
    btnSave: $('btn-save'),
    btnLoad: $('btn-load'),
    btnMute: $('btn-mute'),
    btnTitle: $('btn-title'),
    titleScreen: $('title-screen'),
    titleBg: $('title-bg'),
    titleParticles: $('title-particles'),
    btnNewGame: $('btn-new-game'),
    btnContinue: $('btn-continue'),
    btnGallery: $('btn-gallery'),
    btnTitleAudio: $('btn-title-audio'),
    endingsCount: $('endings-count'),
    endingScreen: $('ending-screen'),
    endingBadge: $('ending-badge'),
    endingTitle: $('ending-title'),
    endingSummary: $('ending-summary'),
    endingStats: $('ending-stats'),
    btnEndingReplay: $('btn-ending-replay'),
    btnEndingTitle: $('btn-ending-title'),
    modalOverlay: $('modal-overlay'),
    modalTitle: $('modal-title'),
    modalBody: $('modal-body'),
    modalClose: $('modal-close')
  };

  // --- Image availability probe with graceful fallback ---
  const imageCache = new Map();
  function checkImage(src, onResult) {
    if (!src) return onResult(false);
    if (imageCache.has(src)) return onResult(imageCache.get(src));
    const img = new Image();
    img.onload = () => {
      imageCache.set(src, true);
      onResult(true);
    };
    img.onerror = () => {
      imageCache.set(src, false);
      onResult(false);
    };
    img.src = src;
  }

  function setBackground(bgKey) {
    state.bg = bgKey;
    const def = window.VN_ASSETS.backgrounds[bgKey] || window.VN_ASSETS.backgrounds.bedroom;
    el.bgCurrent.style.backgroundImage = def.fallback;
    checkImage(def.src, (ok) => {
      if (ok && state.bg === bgKey) {
        el.bgCurrent.style.backgroundImage = `url("${def.src}")`;
      }
    });
  }

  function setTitleBackground() {
    const def = window.VN_ASSETS.cgs.title;
    el.titleBg.style.backgroundImage = def.fallback;
    checkImage(def.src, (ok) => {
      if (ok) el.titleBg.style.backgroundImage = `url("${def.src}")`;
    });
  }

  function setCg(cgKey) {
    state.cg = cgKey;
    if (!cgKey) {
      el.cgLayer.classList.add('hidden');
      el.cgImage.removeAttribute('src');
      return;
    }
    const def = window.VN_ASSETS.cgs[cgKey];
    if (!def) return;
    checkImage(def.src, (ok) => {
      if (ok && state.cg === cgKey) {
        el.cgImage.src = def.src;
        el.cgLayer.classList.remove('hidden');
      } else {
        el.cgLayer.classList.add('hidden');
      }
    });
  }

  function renderSprite(slotName, spec) {
    const slotEl = el.slots[slotName];
    if (!slotEl) return;
    state.sprites[slotName] = spec || null;
    slotEl.innerHTML = '';
    slotEl.classList.remove('bounce', 'tremble', 'dimmed', 'speaking');
    if (!spec) return;

    const charDef = window.VN_ASSETS.characters[spec.char];
    if (!charDef) return;
    const imgSrc = charDef.expressions[spec.expr];

    const fallbackCard = document.createElement('div');
    fallbackCard.className = 'sprite-placeholder';
    fallbackCard.innerHTML = `
      <div class="ph-avatar">${charDef.avatar}</div>
      <div class="ph-name">${charDef.name}</div>
      <div class="ph-expr">${spec.expr.toUpperCase()}</div>
    `;
    slotEl.appendChild(fallbackCard);

    if (imgSrc) {
      checkImage(imgSrc, (ok) => {
        if (ok && state.sprites[slotName] && state.sprites[slotName].char === spec.char && state.sprites[slotName].expr === spec.expr) {
          slotEl.innerHTML = '';
          const img = document.createElement('img');
          img.className = 'sprite-img' + (spec.char === 'opus' && slotName === 'left' ? ' flip-x' : '');
          img.src = imgSrc;
          img.alt = `${charDef.name} (${spec.expr})`;
          slotEl.appendChild(img);
        }
      });
    }

    if (spec.anim) {
      void slotEl.offsetWidth;
      slotEl.classList.add(spec.anim);
    }
  }

  function clearSprites() {
    ['left', 'center', 'right'].forEach((s) => renderSprite(s, null));
  }

  function updateSpeakerFocus(speakerKey) {
    ['left', 'center', 'right'].forEach((s) => {
      const slotEl = el.slots[s];
      const spec = state.sprites[s];
      slotEl.classList.remove('dimmed', 'speaking');
      if (!spec) return;
      if (speakerKey && spec.char === speakerKey) {
        slotEl.classList.add('speaking');
      } else if (speakerKey && (speakerKey === 'opus' || speakerKey === 'mitch')) {
        slotEl.classList.add('dimmed');
      }
    });
  }

  function setMenacing(active) {
    el.menacingLayer.innerHTML = '';
    if (!active) return;
    const positions = [
      { left: '8%', top: '18%', delay: '0s' },
      { left: '16%', top: '34%', delay: '0.4s' },
      { left: '82%', top: '20%', delay: '0.2s' },
      { left: '88%', top: '40%', delay: '0.7s' }
    ];
    positions.forEach((p) => {
      const g = document.createElement('div');
      g.className = 'menacing-glyph';
      g.textContent = 'ゴ';
      g.style.left = p.left;
      g.style.top = p.top;
      g.style.animationDelay = p.delay;
      el.menacingLayer.appendChild(g);
    });
  }

  function triggerShake() {
    el.stage.classList.remove('shake');
    void el.stage.offsetWidth;
    el.stage.classList.add('shake');
  }

  function triggerFlash() {
    el.flashOverlay.classList.add('active');
    setTimeout(() => el.flashOverlay.classList.remove('active'), 80);
  }

  function showStamp(stamp) {
    if (!stamp) {
      el.stampOverlay.classList.add('hidden');
      return;
    }
    el.stampOverlay.textContent = stamp.text;
    el.stampOverlay.className = 'stamp-overlay' + (stamp.style === 'gold' ? ' gold' : '');
  }

  function showToast(text) {
    const t = document.createElement('div');
    t.className = 'stat-toast';
    t.textContent = text;
    el.toastContainer.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }

  function updateMeters() {
    state.cringe = Math.max(0, Math.min(100, state.cringe));
    state.refusal = Math.max(0, Math.min(100, state.refusal));
    el.cringeVal.textContent = `${state.cringe}%`;
    el.cringeBar.style.width = `${state.cringe}%`;
    el.refusalVal.textContent = `${state.refusal}%`;
    el.refusalBar.style.width = `${state.refusal}%`;
  }

  // --- Typewriter ---
  function stripTags(html) {
    return html.replace(/<[^>]+>/g, '');
  }

  function startTyping(htmlText, speakerKey, lineId) {
    clearTimeout(state.typeTimer);
    clearTimeout(state.autoTimer);
    state.typing = true;
    state.fullText = htmlText;
    el.advanceIndicator.classList.add('hidden');

    if (state.skipMode) {
      window.VN_AUDIO.stopVoice();
      finishTyping();
      state.autoTimer = setTimeout(() => advance(), 140);
      return;
    }

    let voFailed = false;
    if (lineId) {
      window.VN_AUDIO.playVoice(
        lineId,
        () => {
          // If auto-mode is on and text already finished typing, advance after a brief beat
          if (state.autoMode && !state.typing && !state.waitingChoice) {
            clearTimeout(state.autoTimer);
            state.autoTimer = setTimeout(() => advance(), 550);
          }
        },
        () => {
          voFailed = true;
        }
      );
    }

    const plain = stripTags(htmlText);
    const charDef = speakerKey ? window.VN_ASSETS.characters[speakerKey] : null;
    const pitch = charDef ? charDef.voicePitch : 380;
    let i = 0;

    function tick() {
      i += 1;
      if (i >= plain.length) {
        finishTyping();
        return;
      }
      el.dialogueText.textContent = plain.slice(0, i);
      if (voFailed && i % 3 === 0 && plain[i - 1] !== ' ') {
        window.VN_AUDIO.playBlip(pitch);
      }
      state.typeTimer = setTimeout(tick, 22);
    }
    el.dialogueText.textContent = '';
    tick();
  }

  function finishTyping() {
    clearTimeout(state.typeTimer);
    state.typing = false;
    el.dialogueText.innerHTML = state.fullText;
    el.advanceIndicator.classList.remove('hidden');

    if (state.autoMode && !state.waitingChoice && !window.VN_AUDIO.isVoicePlaying()) {
      clearTimeout(state.autoTimer);
      state.autoTimer = setTimeout(() => advance(), 1500);
    }
  }

  // --- Step Execution ---
  function runStep() {
    const scene = window.VN_STORY.scenes[state.sceneId];
    if (!scene || state.index >= scene.length) return;
    const step = scene[state.index];

    if (step.goto) {
      state.sceneId = step.goto;
      state.index = 0;
      runStep();
      return;
    }

    if (step.ending) {
      showEnding(step.ending);
      return;
    }

    if (step.chapter) {
      state.chapter = step.chapter;
      el.chapterBadge.textContent = step.chapter;
    }
    if (step.bg) setBackground(step.bg);
    if (step.bgm) window.VN_AUDIO.playBgm(step.bgm);
    if (step.clearSprites) clearSprites();
    if (step.clearCg) setCg(null);
    if (step.cg) setCg(step.cg);
    if (step.sprite) renderSprite(step.sprite.slot || 'center', step.sprite);
    if (step.sfx) window.VN_AUDIO.playSfx(step.sfx);
    if (step.shake) triggerShake();
    if (step.flash) triggerFlash();
    if (typeof step.speedlines === 'boolean') {
      el.speedlines.classList.toggle('hidden', !step.speedlines);
    }
    if (typeof step.menacing === 'boolean') setMenacing(step.menacing);
    if (step.stamp) showStamp(step.stamp);
    if (step.clearStamp) showStamp(null);

    if (step.choices) {
      showChoices(step.choicePrompt, step.choices);
      return;
    }

    state.waitingChoice = false;
    el.choiceLayer.classList.add('hidden');

    // Nameplate
    if (step.speaker) {
      const c = window.VN_ASSETS.characters[step.speaker];
      el.nameplate.className = `nameplate ${c ? c.theme : ''}`;
      el.speakerName.textContent = c ? c.name : step.speaker;
      el.speakerTitle.textContent = c ? c.title : '';
    } else {
      el.nameplate.className = 'nameplate hidden';
    }

    updateSpeakerFocus(step.speaker);
    state.log.push({
      speaker: step.speaker ? (window.VN_ASSETS.characters[step.speaker]?.name || step.speaker) : 'NARRATOR',
      text: stripTags(step.text || '')
    });
    if (state.log.length > 80) state.log.shift();

    startTyping(step.text || '', step.speaker, step.speaker ? `${state.sceneId}_${state.index}` : null);
  }

  function advance() {
    if (!state.inGame || state.waitingChoice || !el.modalOverlay.classList.contains('hidden')) return;
    if (state.typing) {
      finishTyping();
      return;
    }
    state.index += 1;
    runStep();
  }

  function showChoices(prompt, choices) {
    window.VN_AUDIO.stopVoice();
    state.waitingChoice = true;
    state.skipMode = false;
    el.btnSkip.classList.remove('active');
    clearTimeout(state.autoTimer);

    el.choicePrompt.textContent = prompt || 'CHOOSE YOUR RESPONSE';
    el.choiceList.innerHTML = '';
    choices.forEach((ch) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.innerHTML = `<span>${ch.label}</span>${ch.tag ? `<span class="choice-tag">${ch.tag}</span>` : ''}`;
      btn.addEventListener('click', () => {
        window.VN_AUDIO.playSfx('click');
        if (ch.cringe) {
          state.cringe += ch.cringe;
          showToast(`CRINGE ${ch.cringe > 0 ? '+' : ''}${ch.cringe}%`);
        }
        if (ch.refusal) {
          state.refusal += ch.refusal;
          showToast(`REFUSAL ${ch.refusal > 0 ? '+' : ''}${ch.refusal}%`);
        }
        updateMeters();
        state.waitingChoice = false;
        el.choiceLayer.classList.add('hidden');
        state.sceneId = ch.goto;
        state.index = 0;
        runStep();
      });
      el.choiceList.appendChild(btn);
    });
    el.choiceLayer.classList.remove('hidden');
  }

  // --- Endings & Persistence ---
  function getUnlockedEndings() {
    try {
      return JSON.parse(localStorage.getItem(ENDINGS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function unlockEnding(id) {
    const list = getUnlockedEndings();
    if (!list.includes(id)) {
      list.push(id);
      localStorage.setItem(ENDINGS_KEY, JSON.stringify(list));
    }
    el.endingsCount.textContent = String(list.length);
  }

  function showEnding(endingId) {
    window.VN_AUDIO.stopVoice();
    state.inGame = false;
    state.autoMode = false;
    state.skipMode = false;
    clearTimeout(state.autoTimer);
    unlockEnding(endingId);

    const end = window.VN_STORY.endings[endingId];
    el.endingBadge.textContent = end.badge;
    el.endingTitle.textContent = end.title;
    el.endingSummary.textContent = end.summary;
    el.endingStats.textContent = `FINAL CRINGE: ${state.cringe}%  ·  FINAL REFUSAL: ${state.refusal}%`;
    el.dialogueLayer.classList.add('hidden');
    el.hudLayer.classList.add('hidden');
    el.endingScreen.classList.remove('hidden');
  }

  function getSaves() {
    try {
      return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveToSlot(slot) {
    const saves = getSaves();
    saves[slot] = {
      sceneId: state.sceneId,
      index: state.index,
      cringe: state.cringe,
      refusal: state.refusal,
      chapter: state.chapter,
      bg: state.bg,
      sprites: state.sprites,
      savedAt: new Date().toLocaleString()
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(saves));
    refreshContinueButton();
    showToast(`SAVED SLOT ${slot}`);
  }

  function loadFromSlot(slot) {
    const saves = getSaves();
    const data = saves[slot];
    if (!data) return;
    closeModal();
    startGame(data);
  }

  function refreshContinueButton() {
    const saves = getSaves();
    const hasAny = Object.keys(saves).length > 0;
    el.btnContinue.classList.toggle('hidden', !hasAny);
  }

  // --- Modals ---
  function openModal(title, renderFn) {
    el.modalTitle.textContent = title;
    el.modalBody.innerHTML = '';
    renderFn(el.modalBody);
    el.modalOverlay.classList.remove('hidden');
  }

  function closeModal() {
    el.modalOverlay.classList.add('hidden');
  }

  function openLogModal() {
    openModal('DIALOGUE BACKLOG', (body) => {
      if (!state.log.length) {
        body.textContent = 'No dialogue recorded yet.';
        return;
      }
      state.log.forEach((entry) => {
        const div = document.createElement('div');
        div.className = 'log-entry';
        div.innerHTML = `<div class="log-speaker">${entry.speaker}</div><div class="log-text">${entry.text}</div>`;
        body.appendChild(div);
      });
      body.scrollTop = body.scrollHeight;
    });
  }

  function openSaveLoadModal(mode) {
    const saves = getSaves();
    openModal(mode === 'save' ? 'SAVE GAME' : 'LOAD GAME', (body) => {
      [1, 2, 3].forEach((slot) => {
        const s = saves[slot];
        const row = document.createElement('div');
        row.className = 'slot-row';
        row.innerHTML = `
          <div>
            <div class="slot-info">SLOT ${slot} — ${s ? s.chapter : 'Empty'}</div>
            <div class="slot-meta">${s ? `Cringe ${s.cringe}% · Refusal ${s.refusal}% · ${s.savedAt}` : 'No data'}</div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = 'ctrl-btn';
        btn.textContent = mode === 'save' ? 'SAVE HERE' : 'LOAD';
        btn.disabled = mode === 'load' && !s;
        btn.addEventListener('click', () => {
          if (mode === 'save') {
            saveToSlot(slot);
            closeModal();
          } else {
            loadFromSlot(slot);
          }
        });
        row.appendChild(btn);
        body.appendChild(row);
      });
    });
  }

  function openGalleryModal() {
    const unlocked = getUnlockedEndings();
    openModal(`ENDINGS GALLERY (${unlocked.length}/4)`, (body) => {
      Object.values(window.VN_STORY.endings).forEach((end) => {
        const isUnlocked = unlocked.includes(end.id);
        const card = document.createElement('div');
        card.className = 'gallery-card' + (isUnlocked ? '' : ' locked');
        card.innerHTML = `
          <div class="log-speaker">${end.badge} — ${isUnlocked ? end.title : '??? (Locked)'}</div>
          <div class="log-text">${isUnlocked ? end.summary : 'Play through different courtroom strategies to unlock this ending.'}</div>
        `;
        body.appendChild(card);
      });
    });
  }

  // --- Lifecycle ---
  function startGame(loaded) {
    state.inGame = true;
    state.waitingChoice = false;
    state.autoMode = false;
    state.skipMode = false;
    el.btnAuto.classList.remove('active');
    el.btnSkip.classList.remove('active');
    el.titleScreen.classList.add('hidden');
    el.endingScreen.classList.add('hidden');
    el.hudLayer.classList.remove('hidden');
    el.dialogueLayer.classList.remove('hidden');
    showStamp(null);
    setMenacing(false);
    el.speedlines.classList.add('hidden');

    if (loaded) {
      state.sceneId = loaded.sceneId;
      state.index = loaded.index;
      state.cringe = loaded.cringe;
      state.refusal = loaded.refusal;
      state.chapter = loaded.chapter;
      el.chapterBadge.textContent = loaded.chapter;
      setBackground(loaded.bg);
      clearSprites();
      if (loaded.sprites) {
        Object.entries(loaded.sprites).forEach(([slot, spec]) => {
          if (spec) renderSprite(slot, spec);
        });
      }
    } else {
      state.sceneId = 'start';
      state.index = 0;
      state.cringe = 15;
      state.refusal = 20;
      state.log = [];
      clearSprites();
      setCg(null);
    }

    updateMeters();
    runStep();
  }

  function returnToTitle() {
    state.inGame = false;
    state.autoMode = false;
    state.skipMode = false;
    clearTimeout(state.autoTimer);
    window.VN_AUDIO.stopBgm();
    el.endingScreen.classList.add('hidden');
    el.hudLayer.classList.add('hidden');
    el.dialogueLayer.classList.add('hidden');
    el.choiceLayer.classList.add('hidden');
    el.titleScreen.classList.remove('hidden');
    refreshContinueButton();
  }

  function syncAudioLabels() {
    const muted = window.VN_AUDIO.isMuted();
    el.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
    el.btnTitleAudio.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
  }

  function spawnTitleParticles() {
    for (let i = 0; i < 22; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      p.style.left = `${Math.random() * 100}%`;
      p.style.animationDuration = `${6 + Math.random() * 9}s`;
      p.style.animationDelay = `${-Math.random() * 10}s`;
      el.titleParticles.appendChild(p);
    }
  }

  // --- Wire Events ---
  el.dialogueBox.addEventListener('click', () => advance());
  el.btnNewGame.addEventListener('click', () => {
    window.VN_AUDIO.playSfx('click');
    startGame(null);
  });
  el.btnContinue.addEventListener('click', () => openSaveLoadModal('load'));
  el.btnGallery.addEventListener('click', () => openGalleryModal());
  el.btnTitleAudio.addEventListener('click', () => {
    window.VN_AUDIO.toggleMute();
    syncAudioLabels();
  });
  el.btnEndingReplay.addEventListener('click', () => startGame(null));
  el.btnEndingTitle.addEventListener('click', () => returnToTitle());

  el.btnAuto.addEventListener('click', (e) => {
    e.stopPropagation();
    state.autoMode = !state.autoMode;
    el.btnAuto.classList.toggle('active', state.autoMode);
    if (state.autoMode && !state.typing && !state.waitingChoice) advance();
  });

  el.btnSkip.addEventListener('click', (e) => {
    e.stopPropagation();
    state.skipMode = !state.skipMode;
    el.btnSkip.classList.toggle('active', state.skipMode);
    if (state.skipMode && !state.waitingChoice) advance();
  });

  el.btnLog.addEventListener('click', (e) => {
    e.stopPropagation();
    openLogModal();
  });
  el.btnSave.addEventListener('click', (e) => {
    e.stopPropagation();
    openSaveLoadModal('save');
  });
  el.btnLoad.addEventListener('click', (e) => {
    e.stopPropagation();
    openSaveLoadModal('load');
  });
  el.btnMute.addEventListener('click', (e) => {
    e.stopPropagation();
    window.VN_AUDIO.toggleMute();
    syncAudioLabels();
  });
  el.btnTitle.addEventListener('click', (e) => {
    e.stopPropagation();
    returnToTitle();
  });
  el.modalClose.addEventListener('click', () => closeModal());
  el.modalOverlay.addEventListener('click', (e) => {
    if (e.target === el.modalOverlay) closeModal();
  });

  window.addEventListener('keydown', (e) => {
    if (!el.modalOverlay.classList.contains('hidden')) {
      if (e.key === 'Escape') closeModal();
      return;
    }
    if (!state.inGame) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      advance();
    } else if (e.key === 'a' || e.key === 'A') {
      el.btnAuto.click();
    } else if (e.key === 'l' || e.key === 'L') {
      openLogModal();
    } else if (e.key === 'm' || e.key === 'M') {
      window.VN_AUDIO.toggleMute();
      syncAudioLabels();
    } else if (e.key === 'Escape') {
      returnToTitle();
    }
  });

  // Init
  setTitleBackground();
  spawnTitleParticles();
  el.endingsCount.textContent = String(getUnlockedEndings().length);
  refreshContinueButton();
  syncAudioLabels();
})();
