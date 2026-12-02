// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (the garden itself is turn-based — a day passes when the
// gardener sleeps — so the loop mostly animates and paints), and the renderer
// paints what is there. The game moves between five screens: title, play,
// paused, game over and win.
//
// ?seed=N fixes the weather and weeds. ?shot=start|play|harvest|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_SELL, EVENT_SLEEP, EVENT_WATER, EVENT_WIN } from './world.js';
import { ACTION_BUY, ACTION_CONFIRM, ACTION_PAUSE, ACTION_SELL, ACTION_SLEEP, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest and sell.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    announce(won ? `Panen raya! ${world.state.coins} coins.` : `Season over. ${world.state.coins} coins.`);
    if (won) sound.play('win');
  }

  function playSound(events) {
    if (events & EVENT_PLANT) sound.play('plant');
    else if (events & EVENT_WATER) sound.play('water');
    else if (events & EVENT_HARVEST) sound.play('harvest');
    else if (events & EVENT_SELL) sound.play('sell');
    else if (events & EVENT_SLEEP) sound.play('sleep');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      sound.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN) {
        startGame();
        return;
      }
      if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
        return;
      }
      if (screen === SCREEN_PLAY) {
        const events = world.act();
        playSound(events);
        if (events & EVENT_WIN) endGame(true);
      }
    }
    if (screen !== SCREEN_PLAY) {
      if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & ACTION_BUY) {
      const events = world.buySeed(world.state.seedType);
      if (events) playSound(events);
      else sound.play('fail');
    }
    if (actions & ACTION_SELL) {
      const events = world.sellAll();
      playSound(events);
      if (events & EVENT_WIN) endGame(true);
    }
    if (actions & ACTION_SLEEP) {
      const events = world.sleep();
      playSound(events);
      if (events & EVENT_WIN) endGame(true);
      else if (events & EVENT_OVER) endGame(false);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    world.state.animTick += 1;
    if (screen === SCREEN_PLAY) input.moveStep(dt);
    handleActions();
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Kebun Senja. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
