// All effects are synthesized locally. Narration uses a separate, local German voice.
export function createAudio() {
  let sound = true;
  let haptic = true;
  let context, output, noise;
  let generation = 0;
  let speech = null;
  let vibrating = false;
  const sources = new Set();
  const visible = () => !globalThis.document?.hidden;

  // Call from a user gesture. A pending browser permission never blocks gameplay.
  async function unlock() {
    if (!sound || !visible()) return false;
    try {
      if (!context || context.state === 'closed') {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return false;
        const ctx = new Audio();
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -10;
        limiter.knee.value = 6;
        limiter.ratio.value = 6;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.1;
        const master = ctx.createGain();
        master.gain.value = 0.72;
        limiter.connect(master);
        master.connect(ctx.destination);

        const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        context = ctx;
        noise = buffer;
        output = limiter;
      }
      if (context.state !== 'running') await context.resume();
      return context.state === 'running';
    } catch {
      return false;
    }
  }

  function silence() {
    generation++;
    for (const source of sources) {
      try { source.stop(); } catch { /* Already ended. */ }
    }
    sources.clear();
  }

  // Schedule against the audio clock so even fast arpeggios keep their timing.
  async function play(score) {
    if (!sound || !visible()) return;
    const token = generation;
    const requested = Date.now();
    if (context?.state !== 'running' && !(await unlock())) return;
    if (!visible() || token !== generation || Date.now() - requested > 200) return;
    try {
      score(context.currentTime + 0.005);
    } catch {
      // Some embedded browsers expose only part of Web Audio.
      silence();
    }
  }

  function note(source, signal, at, length, volume, attack, hold=0) {
    const env = context.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(volume, at + attack);
    if (hold) env.gain.setValueAtTime(volume, at + attack + hold);
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    signal.connect(env);
    env.connect(output);
    sources.add(source);
    source.onended = () => {
      sources.delete(source);
      source.disconnect();
      if (signal !== source) signal.disconnect();
      env.disconnect();
    };
    source.start(at);
    source.stop(at + length + 0.01);
  }

  function tone(at, hz, endHz, length, volume, type = 'sine', hold=0) {
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(endHz, at + length * 0.8);
    note(osc, osc, at, length, volume, 0.003, hold);
  }

  function air(at, hz, endHz, length, volume, attack = 0.003) {
    const src = context.createBufferSource();
    src.buffer = noise;
    src.playbackRate.value = 0.88 + Math.random() * 0.24;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.85;
    filter.frequency.setValueAtTime(hz, at);
    filter.frequency.exponentialRampToValueAtTime(endHz, at + length);
    src.connect(filter);
    note(src, filter, at, length, volume, attack);
  }

  function bell(at, hz, volume, length) {
    tone(at, hz, hz, length, volume);
    tone(at, hz * 2.01, hz * 2, length * 0.48, volume * 0.25);
    tone(at, hz * 3.94, hz * 3.9, length * 0.24, volume * 0.08);
  }

  function vibrate(pattern) {
    if (pattern && (!haptic || !visible())) return;
    try {
      vibrating = Boolean(globalThis.navigator?.vibrate?.(pattern) && pattern);
    } catch {
      vibrating = false;
    }
  }

  function configure(options = {}) {
    if (typeof options.sound === 'boolean') {
      sound = options.sound;
      if (!sound) silence();
    }
    if (typeof options.haptic === 'boolean') {
      haptic = options.haptic;
      if (!haptic && vibrating) vibrate(0);
    }
  }

  function enter() {
    play(t => {
      bell(t, 880, 0.16, 0.55);
      bell(t + 0.16, 659.25, 0.17, 0.72);
    });
  }

  function launch(reduce = false) {
    play(t => {
      if (reduce) {
        tone(t, 360, 210, 0.04, 0.07);
        return;
      }
      // One soft push at the wrist, followed by air moving away on release.
      tone(t + 0.025, 165, 295, 0.079, 0.085);
      air(t + 0.046, 1880, 485, 0.155, 0.31, 0.049);
      tone(t + 0.088, 497, 175, 0.115, 0.055, 'triangle');
    });
  }

  const fanfares = {
    3: [1567.98],
    5: [1567.98, 1975.53],
    10: [1567.98, 1975.53, 2093, 2637.02],
  };

  function land(hit, combo) {
    // Reserve the double pulse for misses, even on a ten-hit streak.
    // Web vibration controls duration, so each miss pulse lasts longer.
    vibrate(hit ? 12 : [30, 55, 30]);
    play(t => {
      if (hit) {
        // G5 to E6. Keep the two bell attacks clear even on a phone speaker.
        bell(t, 783.99, 0.32, 0.17);
        bell(t + 0.069, 1318.51, 0.34, 0.245);
        tone(t + 0.069, 659.25, 659.25, 0.16, 0.085);
        air(t, 3700, 2400, 0.036, 0.08);
        const run = fanfares[combo];
        run?.forEach((hz, i) => {
          const at = t + 0.133 + i * 0.032;
          bell(at, hz, 0.125, i === run.length - 1 ? 0.165 : 0.10);
        });
        if (combo === 10) bell(t + 0.19, 523.25, 0.14, 0.2);
      } else {
        // A closed lid gives two dull, falling knocks. A quiet second
        // harmonic keeps the lower knock audible on small speakers.
        tone(t, 325, 210, 0.085, 0.29, 'triangle', 0.018);
        tone(t, 650, 420, 0.085, 0.075, 'sine', 0.012);
        air(t, 900, 380, 0.057, 0.22);
        const rebound = t + 0.083;
        tone(rebound, 216, 112, 0.143, 0.34, 'triangle', 0.025);
        tone(rebound, 432, 224, 0.143, 0.105, 'sine', 0.021);
      }
    });
  }

  function finish(delay=0) {
    play(t => {
      t += delay;
      // A brisk ascending major triad, resolving on a soft sixth chord.
      [523.25, 659.25, 783.99].forEach((hz, i) => {
        bell(t + i * 0.059, hz, 0.16, 0.214);
      });
      const chord = t + 0.185;
      tone(chord, 261.63, 261.63, 0.46, 0.17);
      bell(chord, 659.25, 0.10, 0.37);
      bell(chord, 880, 0.11, 0.41);
      bell(chord, 1046.5, 0.145, 0.53);
    });
  }

  function germanVoice() {
    try {
      if (!globalThis.SpeechSynthesisUtterance) return null;
      const voices = globalThis.speechSynthesis?.getVoices() || [];
      const local = voices.filter(v => v.localService && /^de([-_]|$)/i.test(v.lang));
      return local.find(v => /^de[-_]DE$/i.test(v.lang)) || local[0] || null;
    } catch {
      return null;
    }
  }

  function canSpeak() {
    return Boolean(germanVoice());
  }

  function speak(text) {
    speech?.cancel();
    const voice = germanVoice();
    if (!voice || !visible() || typeof text !== 'string' || !text.trim()) {
      return Promise.resolve(false);
    }
    return new Promise(resolve => {
      let timeout;
      const current = { cancel: () => finish(false, true) };
      speech = current;

      function finish(ok, cancel = false) {
        if (speech !== current) return;
        speech = null;
        clearTimeout(timeout);
        if (cancel) {
          try { globalThis.speechSynthesis.cancel(); } catch { /* No engine. */ }
        }
        resolve(ok);
      }

      try {
        const utterance = new globalThis.SpeechSynthesisUtterance(text.trim());
        current.utterance = utterance;
        utterance.voice = voice;
        utterance.lang = 'de-DE';
        utterance.rate = 0.91;
        utterance.onend = () => finish(true);
        utterance.onerror = () => finish(false);
        // Some engines accept speak() without ever sending start/end events.
        timeout = setTimeout(current.cancel, 1800);
        utterance.onstart = () => {
          if (speech !== current) return;
          clearTimeout(timeout);
          timeout = setTimeout(current.cancel, Math.min(12000, 2400 + text.length * 120));
        };
        globalThis.speechSynthesis.speak(utterance);
      } catch {
        finish(false);
      }
    });
  }

  function stop({keepVibration=false}={}) {
    speech?.cancel();
    silence();
    if (vibrating && !keepVibration) vibrate(0);
  }

  germanVoice(); // Prompt browsers that populate their voice list asynchronously.
  globalThis.document?.addEventListener('visibilitychange', () => {
    if (!visible()) stop();
  });
  globalThis.addEventListener?.('pagehide', stop);

  return { configure, unlock, enter, launch, land, finish, speak, stop, canSpeak,
    stopSpeech:()=>speech?.cancel() };
}
