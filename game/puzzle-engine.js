/**
 * Story-driven puzzle engine.
 *
 * The engine owns every rule of Hollowmere: which line a hotspot speaks, how
 * an item is used on a thing, how two carried objects combine, and what Nessa
 * or Orin remember the next time Mara speaks to them. It mutates one plain
 * state object and returns small events for the controller to present.
 */

import {
  AMBIENT_LINES,
  DIALOGUE,
  ITEMS,
  LORE,
  NARRATION,
  SCENES,
} from './story-data.js';

export function createState() {
  return {
    scene: 'harbor',
    inventory: ['lantern'],
    flags: {},
    selectedItem: null,
    dialogue: null,
    player: { ...SCENES.harbor.playerStart },
    hovered: null,
    version: 0,
    lastEvent: null,
  };
}

export function getScene(state) {
  return SCENES[state.scene] ?? SCENES.harbor;
}

export function getHotspot(state, id) {
  return getScene(state).hotspots.find((spot) => spot.id === id) ?? null;
}

export function getItem(itemId) {
  return ITEMS[itemId] ?? null;
}

export function hasFlag(state, flag) {
  return Boolean(state.flags[flag]);
}

export function setScene(state, sceneId) {
  if (!SCENES[sceneId]) return;
  state.scene = sceneId;
  state.player = { ...SCENES[sceneId].playerStart };
  state.dialogue = null;
  state.selectedItem = null;
  state.hovered = null;
  state.version++;
}

function say(state, line, sfx = 'click') {
  state.dialogue = { treeId: null, nodeId: null, speaker: line.speaker, text: line.text };
  state.lastEvent = { kind: 'line', sfx, speaker: line.speaker, text: line.text };
  state.version++;
}

function addItem(state, itemId) {
  if (!ITEMS[itemId] || state.inventory.includes(itemId)) return;
  state.inventory.push(itemId);
}

function removeItem(state, itemId) {
  state.inventory = state.inventory.filter((id) => id !== itemId);
  if (state.selectedItem === itemId) state.selectedItem = null;
}

function applyEffects(state, effects) {
  if (!effects) return;
  for (const flag of effects.set ?? []) state.flags[flag] = true;
  for (const flag of effects.clear ?? []) delete state.flags[flag];
  for (const item of effects.add ?? []) addItem(state, item);
  for (const item of effects.remove ?? []) removeItem(state, item);
}

function nessaTree(state) {
  if (hasFlag(state, 'nessa_forgiven') || hasFlag(state, 'told_nessa_truth')) return 'nessa_warm';
  if (hasFlag(state, 'nessa_slighted')) return 'nessa_slighted';
  return 'nessa_first';
}

function orinTree(state) {
  if (hasFlag(state, 'orin_trust')) return 'orin_after';
  return 'orin_first';
}

export function beginDialogue(state, treeId) {
  const tree = DIALOGUE[treeId];
  if (!tree) return null;
  state.dialogue = { treeId, nodeId: tree.start, speaker: tree.speaker };
  state.lastEvent = { kind: 'dialogue', sfx: 'click', speaker: tree.speaker };
  state.version++;
  return tree;
}

function currentDialogueNode(state) {
  if (!state.dialogue?.treeId) return null;
  const tree = DIALOGUE[state.dialogue.treeId];
  return tree?.nodes?.[state.dialogue.nodeId] ?? null;
}

function choiceAllowed(state, choice) {
  if ((choice.requires ?? []).some((flag) => !hasFlag(state, flag))) return false;
  if ((choice.forbids ?? []).some((flag) => hasFlag(state, flag))) return false;
  return true;
}

export function getDialogueView(state) {
  const node = currentDialogueNode(state);
  if (node) {
    const choices = (node.choices ?? []).filter((choice) => choiceAllowed(state, choice));
    return {
      speaker: state.dialogue.speaker,
      text: node.text,
      choices: choices.map((choice) => choice.text),
      choiceRefs: choices,
      hint: choices.length > 0 ? 'Choose a reply' : node.next ? 'Enter / click to continue' : 'Enter / click to close',
    };
  }
  if (state.dialogue) {
    return {
      speaker: state.dialogue.speaker,
      text: state.dialogue.text,
      choices: [],
      choiceRefs: [],
      hint: 'Enter / click to close',
    };
  }
  const lines = AMBIENT_LINES[state.scene] ?? AMBIENT_LINES.harbor;
  const line = lines.find((entry) => (entry.when ?? []).every((flag) => hasFlag(state, flag))) ?? lines[lines.length - 1];
  return {
    speaker: line.speaker,
    text: line.text,
    choices: [],
    choiceRefs: [],
    hint: 'Tab cycles hotspots · Enter interacts · 1–4 selects items',
  };
}

export function chooseDialogue(state, choiceIndex) {
  const node = currentDialogueNode(state);
  if (!node) return false;
  const choices = (node.choices ?? []).filter((choice) => choiceAllowed(state, choice));
  const choice = choices[choiceIndex];
  if (!choice) return false;
  applyEffects(state, choice.effects);
  if (choice.next) {
    state.dialogue.nodeId = choice.next;
  } else {
    state.dialogue = null;
  }
  state.lastEvent = { kind: 'choice', sfx: 'click' };
  state.version++;
  return true;
}

export function advanceDialogue(state) {
  if (!state.dialogue) return false;
  const node = currentDialogueNode(state);
  if (!node) {
    state.dialogue = null;
    state.version++;
    return true;
  }
  if ((node.choices ?? []).filter((choice) => choiceAllowed(state, choice)).length > 0) return false;
  if (node.next) {
    state.dialogue.nodeId = node.next;
  } else {
    state.dialogue = null;
  }
  state.version++;
  return true;
}

export function closeDialogue(state) {
  if (!state.dialogue) return;
  state.dialogue = null;
  state.version++;
}

export function selectItem(state, itemId) {
  if (!state.inventory.includes(itemId)) return false;
  state.selectedItem = state.selectedItem === itemId ? null : itemId;
  state.lastEvent = { kind: 'select', sfx: 'tick', itemId: state.selectedItem };
  state.version++;
  return true;
}

export function getPrompt(state, spot) {
  if (!spot) return '';
  if (state.selectedItem && ITEMS[state.selectedItem]) {
    const name = ITEMS[state.selectedItem].name;
    if (spot.id === 'cabinet' && state.selectedItem === 'brass_key') return `Unlock ${spot.name} with the ${name}`;
    if (spot.id === 'lens' && state.selectedItem === 'salt_shard') return `Set the ${name} into the tidal lens`;
    if (spot.id === 'beacon' && state.selectedItem === 'warded_lantern') return `Wake the beacon with the ${name}`;
    return `Use the ${name} on ${spot.name}`;
  }
  if (spot.id === 'beacon' && hasFlag(state, 'beacon_lit')) return 'Watch the beacon burn';
  if (spot.id === 'beacon' && hasFlag(state, 'lens_repaired')) return 'Inspect the waiting wick';
  if (spot.id === 'lens' && hasFlag(state, 'lens_repaired')) return 'Admire the mended lens';
  if (spot.id === 'cabinet' && hasFlag(state, 'opened_cabinet')) return 'Search the open cabinet';
  if (spot.id === 'boat' && (hasFlag(state, 'found_key') || state.inventory.includes('brass_key'))) {
    return 'Remember the old boat';
  }
  if (spot.id === 'desk' && hasFlag(state, 'read_journal')) return 'Re-read the last entry';
  return `${spot.verb} ${spot.name}`;
}

export function interact(state, spotId) {
  const spot = getHotspot(state, spotId);
  if (!spot) return null;
  state.hovered = spotId;
  state.version++;

  if (state.scene === 'harbor') {
    if (spotId === 'stall') {
      state.flags.met_nessa = true;
      beginDialogue(state, nessaTree(state));
      return state.lastEvent;
    }
    if (spotId === 'boat') {
      if (!hasFlag(state, 'found_key') && !state.inventory.includes('brass_key')) {
        state.flags.found_key = true;
        addItem(state, 'brass_key');
        say(state, NARRATION.find_key, 'chime');
      } else {
        say(state, LORE.boat_empty);
      }
      return state.lastEvent;
    }
    if (spotId === 'lighthouse_door') {
      if (state.inventory.includes('brass_key')) {
        setScene(state, 'stair');
        say(state, NARRATION.enter_lighthouse, 'door');
      } else {
        say(state, NARRATION.need_key);
      }
      return state.lastEvent;
    }
    if (spotId === 'tide_gauge') {
      say(state, LORE.tide_gauge);
      return state.lastEvent;
    }
    if (spotId === 'gulls') {
      say(state, LORE.gulls);
      return state.lastEvent;
    }
  }

  if (state.scene === 'stair') {
    if (spotId === 'orin') {
      state.flags.met_orin = true;
      beginDialogue(state, orinTree(state));
      return state.lastEvent;
    }
    if (spotId === 'desk') {
      if (!state.inventory.includes('journal') && !hasFlag(state, 'has_journal')) {
        state.flags.has_journal = true;
        state.flags.read_journal = true;
        addItem(state, 'journal');
        say(state, NARRATION.journal, 'paper');
      } else {
        state.flags.read_journal = true;
        say(state, NARRATION.journal, 'paper');
      }
      return state.lastEvent;
    }
    if (spotId === 'cabinet') {
      if (hasFlag(state, 'opened_cabinet')) {
        say(state, LORE.cabinet_empty);
      } else if (state.selectedItem === 'brass_key') {
        state.flags.opened_cabinet = true;
        state.selectedItem = null;
        addItem(state, 'moonwire');
        say(state, NARRATION.cabinet_open, 'chime');
      } else {
        say(state, NARRATION.cabinet_locked);
      }
      return state.lastEvent;
    }
    if (spotId === 'portrait') {
      say(state, LORE.portrait);
      return state.lastEvent;
    }
    if (spotId === 'lamp_door') {
      if (hasFlag(state, 'orin_trust')) {
        setScene(state, 'lamp');
        say(state, {
          speaker: 'Mara Vell',
          text: 'The lamp-room door gives way. The great lens waits under a cold moon.',
        }, 'door');
      } else {
        say(state, NARRATION.lamp_locked, 'door');
      }
      return state.lastEvent;
    }
  }

  if (state.scene === 'lamp') {
    if (spotId === 'lens') {
      if (state.selectedItem === 'salt_shard') {
        removeItem(state, 'salt_shard');
        state.flags.lens_repaired = true;
        say(state, NARRATION.lens_repaired, 'chime');
      } else if (hasFlag(state, 'lens_repaired')) {
        say(state, {
          speaker: 'Mara Vell',
          text: 'The mended lens holds the moon in a ring of blue fire. It is ready for a wick.',
        });
      } else {
        say(state, NARRATION.lens_crack);
      }
      return state.lastEvent;
    }
    if (spotId === 'beacon') {
      if (hasFlag(state, 'beacon_lit')) {
        beginDialogue(state, 'finale');
      } else if (state.selectedItem === 'warded_lantern') {
        if (!hasFlag(state, 'lens_repaired')) {
          say(state, NARRATION.beacon_need_lens);
        } else {
          state.flags.beacon_lit = true;
          state.flags.ending = true;
          say(state, NARRATION.beacon_lit, 'chime');
        }
      } else if (!hasFlag(state, 'lens_repaired')) {
        say(state, NARRATION.beacon_need_lens);
      } else if (!hasFlag(state, 'lantern_warded')) {
        say(state, NARRATION.beacon_need_wick);
      } else {
        say(state, {
          speaker: 'Mara Vell',
          text: 'The warded lantern is in my hand. Select it, then wake the beacon.',
        });
      }
      return state.lastEvent;
    }
    if (spotId === 'logbook') {
      say(state, LORE.logbook, 'paper');
      return state.lastEvent;
    }
    if (spotId === 'window') {
      say(state, LORE.window);
      return state.lastEvent;
    }
    if (spotId === 'stair_door') {
      setScene(state, 'stair');
      say(state, {
        speaker: 'Mara Vell',
        text: 'The stair sinks back into iron and smoke. The lamp room keeps its cold light above.',
      }, 'door');
      return state.lastEvent;
    }
  }

  return null;
}

/**
 * The one meaningful combination in the story: moonwire threaded through the
 * tide lantern. Every other pair is politely refused instead of brute-forced.
 */
export function combineItems(state, first, second) {
  if (!first || !second) return null;
  if (first === second) {
    state.selectedItem = null;
    state.version++;
    return null;
  }
  const pair = new Set([first, second]);
  if (pair.has('lantern') && pair.has('moonwire')) {
    removeItem(state, 'lantern');
    removeItem(state, 'moonwire');
    addItem(state, 'warded_lantern');
    state.flags.lantern_warded = true;
    state.selectedItem = null;
    say(state, NARRATION.lantern_warded, 'chime');
    return state.lastEvent;
  }
  state.selectedItem = null;
  say(state, NARRATION.combine_fail, 'tick');
  return state.lastEvent;
}

/** Lightweight hydration used by `?scene=`, `?state=`, `?flags=` and `?inv=`. */
export function stateFromQuery(search) {
  const state = createState();
  const params = new URLSearchParams(search);
  const flagList = (params.get('flags') ?? params.get('state') ?? '')
    .split(',')
    .map((flag) => flag.trim())
    .filter(Boolean);
  for (const flag of flagList) state.flags[flag] = true;

  const inv = params.get('inv') ?? params.get('inventory');
  if (inv) {
    state.inventory = [...new Set(inv.split(',').map((item) => item.trim()).filter((item) => ITEMS[item]))];
    if (state.inventory.length === 0) state.inventory = ['lantern'];
  }

  const requested = params.get('scene');
  if (requested === 'finale' || hasFlag(state, 'beacon_lit')) {
    state.flags.beacon_lit = true;
    state.flags.ending = true;
    setScene(state, 'lamp');
  } else if (requested && SCENES[requested]) {
    setScene(state, requested);
  }

  return {
    state,
    hover: params.get('hover'),
    freeze: params.has('freeze') || params.has('still') || params.has('t'),
    time: Number.parseFloat(params.get('t') ?? '0') || 0,
  };
}
