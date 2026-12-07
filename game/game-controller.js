/**
 * Input, movement and presentation controller.
 *
 * Mouse: point, hover for a descriptive action prompt, click to walk and act.
 * Keyboard: arrows/WASD walk, Tab cycles hotspots, Enter/Space interacts,
 * 1–4 pick an inventory item. The controller also honours the deterministic
 * query hooks used for verification: ?scene=, ?flags=, ?inv=, ?hover=, ?t=.
 */

import {
  advanceDialogue,
  chooseDialogue,
  closeDialogue,
  combineItems,
  getDialogueView,
  getHotspot,
  getPrompt,
  getScene,
  interact,
  selectItem,
  stateFromQuery,
} from './puzzle-engine.js';
import { paintItemIcon, paintScene, STAGE_HEIGHT, STAGE_WIDTH } from './scene-painter.js';
import { AudioSynth } from './audio-synth.js';
import { ITEMS, SCENES, TITLE } from './story-data.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d', { alpha: false });
const stage = document.getElementById('stage');
const brandTitle = document.getElementById('brand-title');
const chapterNumber = document.getElementById('chapter-number');
const chapterName = document.getElementById('chapter-name');
const speakerEl = document.getElementById('speaker');
const dialogueText = document.getElementById('dialogue-text');
const dialogueChoices = document.getElementById('dialogue-choices');
const dialogueHint = document.getElementById('dialogue-hint');
const dialoguePanel = document.getElementById('dialogue');
const inventorySlots = document.getElementById('inventory-slots');
const cursorEl = document.getElementById('cursor');
const cursorLabel = document.getElementById('cursor-label');
const muteButton = document.getElementById('mute');
const helpButton = document.getElementById('help');
const helpOverlay = document.getElementById('help-overlay');
const helpClose = document.getElementById('help-close');
const statusEl = document.getElementById('status');

brandTitle.textContent = TITLE;

const params = new URLSearchParams(location.search);
const boot = stateFromQuery(location.search);
const state = boot.state;
const audio = new AudioSynth({ muted: params.get('mute') === '1' });
const keys = new Set();

let elapsedStart = performance.now();
let fixedTime = boot.time;
let frozen = boot.freeze;
let lastUiVersion = -1;
let inventorySignature = '';
let lastFrame = performance.now();
let ready = false;

state.walking = false;
state.walkTarget = null;

/* ------------------------------------------------------------------ */
/* layout                                                              */
/* ------------------------------------------------------------------ */

function resizeStage() {
  const scale = Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

window.addEventListener('resize', resizeStage);
resizeStage();

/* ------------------------------------------------------------------ */
/* presentation                                                        */
/* ------------------------------------------------------------------ */

function renderDialogue() {
  const view = getDialogueView(state);
  speakerEl.textContent = view.speaker;
  dialogueText.textContent = view.text;
  dialogueHint.textContent = view.hint;
  dialogueChoices.replaceChildren();
  view.choices.forEach((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.textContent = `${index + 1 === 1 ? '' : ''}${label}`;
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      handleChoice(index);
    });
    dialogueChoices.append(button);
  });
  statusEl.textContent = `${view.speaker}: ${view.text}`;
}

function renderInventory() {
  const signature = `${state.inventory.join('|')}::${state.selectedItem ?? ''}`;
  if (signature === inventorySignature) return;
  inventorySignature = signature;
  inventorySlots.replaceChildren();

  state.inventory.forEach((itemId, index) => {
    const item = ITEMS[itemId];
    if (!item) return;
    const slot = document.createElement('button');
    slot.type = 'button';
    slot.className = 'slot';
    slot.dataset.item = itemId;
    if (state.selectedItem === itemId) slot.classList.add('selected');
    slot.title = `${item.name} — ${item.hint}`;
    slot.setAttribute('aria-label', `${item.name}: ${item.hint}`);

    const key = document.createElement('span');
    key.className = 'key';
    key.textContent = String(index + 1);

    const icon = document.createElement('canvas');
    icon.className = 'item-icon';
    icon.width = 96;
    icon.height = 96;
    paintItemIcon(icon, itemId);

    const text = document.createElement('span');
    text.className = 'item-name';
    text.textContent = item.name;

    slot.append(key, icon, text);
    slot.addEventListener('click', (event) => {
      event.stopPropagation();
      handleInventoryClick(itemId);
    });
    inventorySlots.append(slot);
  });
}

function renderHeader() {
  const scene = getScene(state);
  chapterNumber.textContent = scene.chapter;
  chapterName.textContent = scene.name;
}

function renderAll() {
  renderHeader();
  renderDialogue();
  renderInventory();
  lastUiVersion = state.version;
}

function positionCursor(x, y, label) {
  cursorEl.classList.remove('hidden');
  cursorEl.classList.toggle('no-label', !label);
  cursorEl.classList.toggle('flip-x', x > 960);
  cursorEl.style.left = `${x}px`;
  cursorEl.style.top = `${y}px`;
  cursorLabel.textContent = label ?? '';
}

function hideCursor() {
  cursorEl.classList.add('hidden');
}

function setHoveredSpot(spot, x, y) {
  state.hovered = spot?.id ?? null;
  if (spot) positionCursor(x ?? spot.anchor.x, y ?? spot.anchor.y, getPrompt(state, spot));
  else if (x !== undefined && y !== undefined) positionCursor(x, y, '');
  else hideCursor();
}

/* ------------------------------------------------------------------ */
/* engine actions                                                      */
/* ------------------------------------------------------------------ */

function afterAction(sceneBefore, inventoryBefore, event) {
  const inventoryAfter = state.inventory.join('|');
  if (state.scene !== sceneBefore) audio.setScene(state.scene);
  if (inventoryAfter !== inventoryBefore) audio.play('chime');
  else if (event?.sfx) audio.play(event.sfx);
  else audio.play('click');
  renderAll();
}

function runInteraction(spotId) {
  const sceneBefore = state.scene;
  const inventoryBefore = state.inventory.join('|');
  const event = interact(state, spotId);
  afterAction(sceneBefore, inventoryBefore, event);
  const spot = getHotspot(state, spotId);
  if (spot) setHoveredSpot(spot);
}

function handleChoice(index) {
  audio.unlock();
  const sceneBefore = state.scene;
  const inventoryBefore = state.inventory.join('|');
  const changed = chooseDialogue(state, index);
  if (changed) afterAction(sceneBefore, inventoryBefore, state.lastEvent);
}

function handleInventoryClick(itemId) {
  audio.unlock();
  const sceneBefore = state.scene;
  const inventoryBefore = state.inventory.join('|');
  let event = null;
  if (state.selectedItem && state.selectedItem !== itemId) {
    event = combineItems(state, state.selectedItem, itemId);
  } else {
    selectItem(state, itemId);
  }
  afterAction(sceneBefore, inventoryBefore, event);
}

function startInteraction(spotId) {
  const spot = getHotspot(state, spotId);
  if (!spot) return;
  const view = getDialogueView(state);
  if (state.dialogue && view.choices.length > 0) return;
  if (state.dialogue) closeDialogue(state);
  state.hovered = spotId;
  const dx = state.player.x - spot.approach.x;
  const dy = state.player.y - spot.approach.y;
  if (Math.hypot(dx, dy) < 26) {
    state.player = { ...spot.approach };
    state.walking = false;
    state.walkTarget = null;
    runInteraction(spotId);
  } else {
    state.walkTarget = { ...spot.approach, spotId };
    state.walking = true;
  }
}

function walkTo(x, y) {
  state.walkTarget = { x, y, spotId: null };
  state.walking = true;
  state.hovered = null;
  hideCursor();
}

/* ------------------------------------------------------------------ */
/* pointers                                                            */
/* ------------------------------------------------------------------ */

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * STAGE_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * STAGE_HEIGHT,
  };
}

function stagePoint(event) {
  const rect = stage.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * STAGE_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * STAGE_HEIGHT,
  };
}

function hitTest(x, y) {
  const scene = getScene(state);
  for (let i = scene.hotspots.length - 1; i >= 0; i--) {
    const spot = scene.hotspots[i];
    const dx = (x - spot.hit.x) / spot.hit.rx;
    const dy = (y - spot.hit.y) / spot.hit.ry;
    if (dx * dx + dy * dy <= 1) return spot;
  }
  return null;
}

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event);
  const spot = hitTest(p.x, p.y);
  setHoveredSpot(spot, p.x, p.y);
});

canvas.addEventListener('mouseleave', () => {
  state.hovered = null;
  hideCursor();
});

canvas.addEventListener('click', (event) => {
  audio.unlock();
  const view = getDialogueView(state);
  if (state.dialogue && view.choices.length > 0) return;
  if (state.dialogue) closeDialogue(state);
  const p = canvasPoint(event);
  const spot = hitTest(p.x, p.y);
  if (spot) {
    startInteraction(spot.id);
  } else {
    walkTo(Math.max(110, Math.min(1170, p.x)), Math.max(430, Math.min(590, p.y)));
  }
});

dialoguePanel.addEventListener('click', (event) => {
  if (event.target.closest('button')) return;
  audio.unlock();
  if (!state.dialogue) return;
  const view = getDialogueView(state);
  if (view.choices.length > 0) return;
  advanceDialogue(state);
  audio.play('click');
  renderAll();
});

/* ------------------------------------------------------------------ */
/* keyboard                                                            */
/* ------------------------------------------------------------------ */

window.addEventListener('keydown', (event) => {
  const key = event.key;
  const lower = key.toLowerCase();

  if (key === 'Tab') {
    event.preventDefault();
    const scene = getScene(state);
    const currentIndex = scene.hotspots.findIndex((spot) => spot.id === state.hovered);
    const next = scene.hotspots[(currentIndex + 1) % scene.hotspots.length];
    setHoveredSpot(next);
    audio.unlock();
    audio.play('tick');
    return;
  }

  if (key === 'Enter' || key === ' ') {
    if (event.target.closest?.('button')) return;
    event.preventDefault();
    audio.unlock();
    if (state.dialogue) {
      const view = getDialogueView(state);
      if (view.choices.length > 0) return;
      const sceneBefore = state.scene;
      const inventoryBefore = state.inventory.join('|');
      advanceDialogue(state);
      afterAction(sceneBefore, inventoryBefore, state.lastEvent);
    } else if (state.hovered) {
      startInteraction(state.hovered);
    }
    return;
  }

  if (/^[1-5]$/.test(key)) {
    const itemId = state.inventory[Number(key) - 1];
    if (itemId) {
      event.preventDefault();
      handleInventoryClick(itemId);
    }
    return;
  }

  if (lower === 'm') {
    toggleMute();
    return;
  }

  if (lower === 'h' || key === '?') {
    toggleHelp();
    return;
  }

  if (key === 'Escape') {
    if (!helpOverlay.classList.contains('hidden')) {
      toggleHelp(false);
    } else if (state.dialogue) {
      closeDialogue(state);
      renderAll();
    } else if (state.selectedItem) {
      state.selectedItem = null;
      state.version++;
      renderAll();
    }
    return;
  }

  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(lower)) {
    if (state.dialogue) return;
    event.preventDefault();
    keys.add(lower === 'arrowleft' ? 'a' : lower === 'arrowright' ? 'd' : lower === 'arrowup' ? 'w' : lower === 'arrowdown' ? 's' : lower);
  }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key === 'arrowleft' ? 'a' : key === 'arrowright' ? 'd' : key === 'arrowup' ? 'w' : key === 'arrowdown' ? 's' : key);
});

window.addEventListener('blur', () => keys.clear());

/* ------------------------------------------------------------------ */
/* chrome                                                              */
/* ------------------------------------------------------------------ */

function toggleMute() {
  audio.unlock();
  const muted = audio.toggleMuted();
  muteButton.textContent = muted ? 'Sound off' : 'Sound on';
  muteButton.setAttribute('aria-pressed', String(muted));
}

function toggleHelp(force) {
  const show = typeof force === 'boolean' ? force : helpOverlay.classList.contains('hidden');
  helpOverlay.classList.toggle('hidden', !show);
  if (show) helpClose.focus();
}

muteButton.addEventListener('click', (event) => {
  event.stopPropagation();
  toggleMute();
});
helpButton.addEventListener('click', (event) => {
  event.stopPropagation();
  toggleHelp();
});
helpClose.addEventListener('click', () => toggleHelp(false));
helpOverlay.addEventListener('click', (event) => {
  if (event.target === helpOverlay) toggleHelp(false);
});

window.addEventListener(
  'pointerdown',
  () => {
    audio.unlock();
  },
  { once: true },
);
window.addEventListener(
  'keydown',
  () => {
    audio.unlock();
  },
  { once: true },
);

/* ------------------------------------------------------------------ */
/* update loop                                                         */
/* ------------------------------------------------------------------ */

function updateMovement(dt) {
  if (keys.size > 0 && !state.dialogue) {
    state.walkTarget = null;
    let dx = 0;
    let dy = 0;
    if (keys.has('a')) dx -= 1;
    if (keys.has('d')) dx += 1;
    if (keys.has('w')) dy -= 1;
    if (keys.has('s')) dy += 1;
    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy);
      const speed = 235;
      const step = speed * dt;
      state.player.x = Math.max(92, Math.min(1188, state.player.x + (dx / length) * step));
      state.player.y = Math.max(420, Math.min(592, state.player.y + (dy / length) * step));
      state.walking = true;
      audio.footstepTick(step);
    } else {
      state.walking = false;
    }
    return;
  }

  if (state.walkTarget) {
    const target = state.walkTarget;
    const dx = target.x - state.player.x;
    const dy = target.y - state.player.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 3) {
      state.player.x = target.x;
      state.player.y = target.y;
      state.walkTarget = null;
      state.walking = false;
      if (target.spotId) runInteraction(target.spotId);
    } else {
      const step = Math.min(distance, 245 * dt);
      state.player.x += (dx / distance) * step;
      state.player.y += (dy / distance) * step;
      state.walking = true;
      audio.footstepTick(step);
    }
    return;
  }

  state.walking = false;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!frozen) updateMovement(dt);
  else if (state.walkTarget) {
    // A frozen verification frame still resolves an already queued walk instantly.
    state.player = { x: state.walkTarget.x, y: state.walkTarget.y };
    const spotId = state.walkTarget.spotId;
    state.walkTarget = null;
    state.walking = false;
    if (spotId) runInteraction(spotId);
  }

  const time = frozen ? fixedTime : (now - elapsedStart) / 1000;
  paintScene(ctx, state, time);
  if (state.version !== lastUiVersion) renderAll();

  if (!ready) {
    ready = true;
    renderAll();
    if (boot.hover) {
      const spot = getHotspot(state, boot.hover);
      if (spot) {
        state.hovered = spot.id;
        positionCursor(spot.anchor.x, spot.anchor.y, getPrompt(state, spot));
      }
    }
    window.__hollowmereReady = true;
  }

  requestAnimationFrame(frame);
}

renderAll();
requestAnimationFrame(frame);

// A tiny public handle for local play-testing and deterministic screenshots.
window.__hollowmere = {
  state,
  scenes: SCENES,
  interact: (spotId) => runInteraction(spotId),
  select: (itemId) => handleInventoryClick(itemId),
  choose: (index) => handleChoice(index),
  goToScene: (sceneId) => {
    if (!SCENES[sceneId]) return false;
    const sceneBefore = state.scene;
    state.scene = sceneId;
    state.player = { ...SCENES[sceneId].playerStart };
    state.dialogue = null;
    state.selectedItem = null;
    state.hovered = null;
    state.version++;
    audio.setScene(sceneId);
    renderAll();
    return sceneBefore !== sceneId;
  },
  setFixedTime: (value) => {
    fixedTime = value;
    frozen = true;
  },
  hover: (spotId) => {
    const spot = getHotspot(state, spotId);
    if (!spot) return false;
    state.hovered = spot.id;
    positionCursor(spot.anchor.x, spot.anchor.y, getPrompt(state, spot));
    return true;
  },
};
