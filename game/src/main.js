import { CANVAS_WIDTH, CANVAS_HEIGHT, PHYSICS_STEP } from './config.js';
import { createInput } from './input.js';
import { createWorld, stepWorld, PHASE_TITLE, PHASE_PLAYING, PHASE_CELEBRATION, PHASE_FULLTIME } from './world.js';
import { drawWorld } from './render.js';
import { stageScene } from './shots.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);

  const urlParams = new URLSearchParams(window.location.search);
  const shotParam = urlParams.get('shot');

  let world = shotParam ? stageScene(shotParam) : createWorld(Date.now());

  window.__lapanganSenja = {
    get phase() { return world.phase; },
    get score() { return world.score; },
    get clock() { return world.clock; },
    get controlledPlayer() { return world.controlled ? world.controlled.number : null; }
  };

  let audioCtx = null;
  let audioInitialized = false;

  const initAudio = () => {
    if (audioInitialized) return;
    audioInitialized = true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        audioCtx = new AudioContext();
      }
    } catch (e) {
      // Audio not allowed or supported
    }
  };

  window.addEventListener('pointerdown', initAudio, { once: true });
  window.addEventListener('keydown', initAudio, { once: true });

  const playShortWhistle = () => {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(2400, now);
    osc1.frequency.setValueAtTime(2800, now + 0.1);
    osc2.frequency.setValueAtTime(2420, now);
    osc2.frequency.setValueAtTime(2820, now + 0.1);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.25);
    osc2.stop(now + 0.25);
  };

  const playLongWhistle = () => {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(2500, now);
    osc1.frequency.linearRampToValueAtTime(2300, now + 0.6);
    osc2.frequency.setValueAtTime(2520, now);
    osc2.frequency.linearRampToValueAtTime(2320, now + 0.6);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.7);
    osc2.stop(now + 0.7);
  };

  const playThump = () => {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.1);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.12);
  };

  const playCrowdCheer = () => {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const bufferSize = audioCtx.sampleRate * 1.5;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.linearRampToValueAtTime(1000, now + 0.7);
    filter.frequency.linearRampToValueAtTime(500, now + 1.5);
    filter.Q.value = 1.5;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    noise.start(now);
    noise.stop(now + 1.5);
  };

  if (shotParam) {
    drawWorld(ctx, world, 1.5);
    return;
  }

  let lastTime = performance.now();
  let accumulator = 0;
  let lastBallSpeed = 0;

  const loop = (timestamp) => {
    const delta = Math.min((timestamp - lastTime) / 1000, 0.1);
    lastTime = timestamp;
    accumulator += delta;

    while (accumulator >= PHYSICS_STEP) {
      const oldPhase = world.phase;
      const oldTotalScore = world.score.senja + world.score.biru;

      stepWorld(world, input, PHYSICS_STEP);

      const newPhase = world.phase;
      const newTotalScore = world.score.senja + world.score.biru;

      if (oldPhase !== PHASE_PLAYING && newPhase === PHASE_PLAYING) {
        playShortWhistle();
      }
      if (oldPhase !== PHASE_FULLTIME && newPhase === PHASE_FULLTIME) {
        playLongWhistle();
      }

      if (newTotalScore > oldTotalScore) {
        playCrowdCheer();
      }

      if (world.ball && world.ball.vx !== undefined && world.ball.vy !== undefined) {
        const speed = Math.hypot(world.ball.vx, world.ball.vy);
        if (speed > 8 && lastBallSpeed <= 8) {
          playThump();
        }
        lastBallSpeed = speed;
      }

      accumulator -= PHYSICS_STEP;
    }

    drawWorld(ctx, world, timestamp / 1000);
    requestAnimationFrame(loop);
  };

  requestAnimationFrame(loop);
});
