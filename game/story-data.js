/**
 * The Lantern of Hollowmere — original world, characters, dialogue and puzzles.
 *
 * Everything the game knows about Hollowmere lives here: the three painted
 * locations, the four-to-five usable hotspots in each, the illustrated items,
 * the conversation trees, and the memory flags that let Nessa and Orin recall
 * what Mara did earlier in the night. The engine and the painter read this
 * file; neither of them invents story of its own.
 */

export const TITLE = 'The Lantern of Hollowmere';
export const SUBTITLE = 'A point-and-click mystery';
export const TAGLINE = 'The beacon is dark. The tide is listening.';

/** Every illustrated inventory object, in the order the story can find them. */
export const ITEMS = {
  lantern: {
    name: 'Tide Lantern',
    hint: "Elowen's brass storm lantern",
    icon: 'lantern',
    colour: '#f2c46c',
  },
  brass_key: {
    name: 'Brass Key',
    hint: 'A lighthouse service key',
    icon: 'key',
    colour: '#d09a52',
  },
  salt_shard: {
    name: 'Salt-Glass Shard',
    hint: 'A blade of the old beacon lens',
    icon: 'shard',
    colour: '#8fe3da',
  },
  moonwire: {
    name: 'Moonwire Coil',
    hint: 'A spool of silver wick-thread',
    icon: 'coil',
    colour: '#cfd8ff',
  },
  journal: {
    name: "Keeper's Journal",
    hint: "Orin's last entry, in a sailor's hand",
    icon: 'book',
    colour: '#e8cfa0',
  },
  warded_lantern: {
    name: 'Warded Lantern',
    hint: 'Moonwire threaded through the old flame',
    icon: 'lantern-lit',
    colour: '#ffe3a0',
  },
};

/**
 * Painted locations. Each hotspot has an elliptical hit area (stage pixels),
 * an anchor for its glint and cursor label, and a place Mara walks to before
 * she acts. `verb` feeds the context-sensitive hover prompt.
 */
export const SCENES = {
  harbor: {
    id: 'harbor',
    chapter: 'I',
    name: 'Hollowmere Docks',
    seed: 811,
    playerStart: { x: 330, y: 566 },
    hotspots: [
      {
        id: 'stall',
        name: "Nessa's stall",
        verb: 'Talk to',
        hit: { x: 982, y: 400, rx: 148, ry: 126 },
        anchor: { x: 982, y: 344 },
        approach: { x: 792, y: 566 },
      },
      {
        id: 'boat',
        name: 'the beached boat',
        verb: 'Search',
        hit: { x: 470, y: 548, rx: 188, ry: 82 },
        anchor: { x: 470, y: 508 },
        approach: { x: 560, y: 568 },
      },
      {
        id: 'lighthouse_door',
        name: 'the Vigil door',
        verb: 'Enter',
        hit: { x: 1112, y: 350, rx: 62, ry: 92 },
        anchor: { x: 1112, y: 368 },
        approach: { x: 1018, y: 556 },
      },
      {
        id: 'tide_gauge',
        name: 'the tide gauge',
        verb: 'Read',
        hit: { x: 760, y: 474, rx: 50, ry: 78 },
        anchor: { x: 760, y: 428 },
        approach: { x: 760, y: 566 },
      },
      {
        id: 'gulls',
        name: 'the harbour gulls',
        verb: 'Watch',
        hit: { x: 196, y: 174, rx: 106, ry: 54 },
        anchor: { x: 196, y: 174 },
        approach: { x: 300, y: 470 },
      },
    ],
  },

  stair: {
    id: 'stair',
    chapter: 'II',
    name: 'The Vigil Stair',
    seed: 1907,
    playerStart: { x: 252, y: 574 },
    hotspots: [
      {
        id: 'orin',
        name: 'Keeper Orin',
        verb: 'Talk to',
        hit: { x: 686, y: 388, rx: 96, ry: 158 },
        anchor: { x: 686, y: 300 },
        approach: { x: 578, y: 574 },
      },
      {
        id: 'desk',
        name: "the keeper's desk",
        verb: 'Search',
        hit: { x: 352, y: 478, rx: 142, ry: 88 },
        anchor: { x: 352, y: 434 },
        approach: { x: 350, y: 578 },
      },
      {
        id: 'cabinet',
        name: 'the locked cabinet',
        verb: 'Try',
        hit: { x: 990, y: 438, rx: 98, ry: 132 },
        anchor: { x: 990, y: 382 },
        approach: { x: 906, y: 578 },
      },
      {
        id: 'portrait',
        name: 'Elowen\'s portrait',
        verb: 'Look at',
        hit: { x: 760, y: 228, rx: 86, ry: 102 },
        anchor: { x: 760, y: 180 },
        approach: { x: 700, y: 430 },
      },
      {
        id: 'lamp_door',
        name: 'the lamp-room door',
        verb: 'Climb to',
        hit: { x: 1102, y: 246, rx: 64, ry: 92 },
        anchor: { x: 1102, y: 200 },
        approach: { x: 1010, y: 440 },
      },
    ],
  },

  lamp: {
    id: 'lamp',
    chapter: 'III',
    name: 'The Vigil Lamp Room',
    seed: 3313,
    playerStart: { x: 300, y: 580 },
    hotspots: [
      {
        id: 'lens',
        name: 'the tidal lens',
        verb: 'Examine',
        hit: { x: 790, y: 334, rx: 178, ry: 132 },
        anchor: { x: 790, y: 286 },
        approach: { x: 636, y: 578 },
      },
      {
        id: 'beacon',
        name: 'the beacon',
        verb: 'Inspect',
        hit: { x: 790, y: 232, rx: 62, ry: 62 },
        anchor: { x: 790, y: 194 },
        approach: { x: 636, y: 536 },
      },
      {
        id: 'logbook',
        name: 'the lamp log',
        verb: 'Read',
        hit: { x: 344, y: 512, rx: 98, ry: 58 },
        anchor: { x: 344, y: 466 },
        approach: { x: 354, y: 578 },
      },
      {
        id: 'stair_door',
        name: 'the stair door',
        verb: 'Descend',
        hit: { x: 148, y: 362, rx: 58, ry: 124 },
        anchor: { x: 148, y: 316 },
        approach: { x: 238, y: 520 },
      },
      {
        id: 'window',
        name: 'the seaward glass',
        verb: 'Look through',
        hit: { x: 1136, y: 342, rx: 116, ry: 142 },
        anchor: { x: 1136, y: 292 },
        approach: { x: 1050, y: 540 },
      },
    ],
  },
};

/** Short lines shown in the dialogue box whenever no conversation is open. */
export const AMBIENT_LINES = {
  harbor: [
    {
      when: ['nessa_trust'],
      speaker: 'Nessa Quill',
      text: 'The shard washed up the night the beacon died. Set it in the lens before the moon crosses the tower.',
    },
    {
      when: ['nessa_slighted'],
      speaker: 'Nessa Quill',
      text: 'Hollowmere has a long memory, Mara. Longer than yours, it seems.',
    },
    {
      speaker: 'Mara Vell',
      text: 'Three nights dark. Nessa keeps the only light on the docks, and the Vigil door will not open itself.',
    },
  ],
  stair: [
    {
      when: ['orin_trust'],
      speaker: 'Keeper Orin',
      text: 'The stair is open. Whatever happens above, you come back down. Hear me?',
    },
    {
      when: ['read_journal'],
      speaker: 'Mara Vell',
      text: 'His last entry stops mid-sentence. The wick died, and so did something in him.',
    },
    {
      speaker: 'Mara Vell',
      text: 'Cold iron and old smoke. Somewhere above us, a door is waiting.',
    },
  ],
  lamp: [
    {
      when: ['beacon_lit'],
      speaker: 'Keeper Orin',
      text: 'The Vigil wakes. Your mother kept the dark at bay, Mara. So will you.',
    },
    {
      when: ['lantern_warded'],
      speaker: 'Mara Vell',
      text: 'Moonwire threaded, salt-glass set. The beacon only needs a hand brave enough to wake it.',
    },
    {
      when: ['lens_repaired'],
      speaker: 'Mara Vell',
      text: 'The salt-glass holds. Now the wick, and then the flame.',
    },
    {
      speaker: 'Mara Vell',
      text: 'The great lens is cracked. Moonlight pools in the fault like water, waiting for a shape to fill it.',
    },
  ],
};

/** Things Mara says when she examines a hotspot without using an item. */
export const LORE = {
  gulls: {
    speaker: 'Mara Vell',
    text: 'The gulls have not gone to sea. They circle the cliff instead, as if the water has become a stranger.',
  },
  tide_gauge: {
    speaker: 'Mara Vell',
    text: 'Three tide-marks since the beacon failed, and the float has not moved. The sea is holding its breath.',
  },
  portrait: {
    speaker: 'Mara Vell',
    text: 'Elowen Vell, painted with salt in her hair. The artist gave her the lighthouse for a halo.',
  },
  logbook: {
    speaker: 'Mara Vell',
    text: '"The beacon does not push the dark back. It reminds the dark to keep its distance." Mother wrote that. Orin copied it here.',
  },
  window: {
    speaker: 'Mara Vell',
    text: 'Far below, the Hollow Tide lies flat as hammered tin. It is waiting for an answer.',
  },
  boat_empty: {
    speaker: 'Mara Vell',
    text: 'Only weed and old rope now. The boat smells of tar, salt and somewhere, faintly, of her.',
  },
  cabinet_empty: {
    speaker: 'Mara Vell',
    text: 'Empty hooks and the ghost of lamp oil. Nothing else of use.',
  },
  lamp_locked: {
    speaker: 'Keeper Orin',
    text: 'Not yet. The wick only takes an honest spark, and the stair is closed until you can give me one.',
  },
  beacon_cold: {
    speaker: 'Mara Vell',
    text: 'The wick housing is cold. The lens needs its salt-glass, and the flame needs a wick that remembers the moon.',
  },
};

/**
 * Conversation trees. A node is a spoken line plus optional choices; a choice
 * may set memory flags, take or give items, and move to another node. `requires`
 * and `forbids` are checked against the state's flags, so the same tree reads
 * differently once Nessa or Orin has learned something about Mara.
 */
export const DIALOGUE = {
  nessa_first: {
    speaker: 'Nessa Quill',
    start: 'greet',
    nodes: {
      greet: {
        text: 'Mara Vell. Back from the mainland, and not one gull\'s warning. The light has been dark three nights.',
        choices: [
          {
            text: 'I came back for the light.',
            next: 'truth',
            effects: { set: ['told_nessa_truth', 'nessa_trust'], add: ['salt_shard'] },
          },
          { text: 'Just passing through.', next: 'lie', effects: { set: ['nessa_slighted'] } },
          { text: 'What happened to the keeper?', next: 'ask' },
        ],
      },
      ask: {
        text: 'Orin Vell shut himself in the Vigil. The service door below the cliff is locked, and the stair door above it too.',
        choices: [
          { text: 'Where would I find the key?', next: 'key' },
          { text: 'I came back for the light.', next: 'truth', effects: { set: ['told_nessa_truth', 'nessa_trust'], add: ['salt_shard'] } },
          { text: 'Just passing through.', next: 'lie', effects: { set: ['nessa_slighted'] } },
        ],
      },
      key: {
        text: 'In the old boat, unless the tide took it. And before you ask: no, I will not row you out to the tower.',
        next: 'greet2',
      },
      greet2: {
        text: 'Well? The night is not getting any younger, and neither am I.',
        choices: [
          { text: 'I came back for the light.', next: 'truth', effects: { set: ['told_nessa_truth', 'nessa_trust'], add: ['salt_shard'] } },
          { text: 'Just passing through.', next: 'lie', effects: { set: ['nessa_slighted'] } },
        ],
      },
      truth: {
        text: 'Then take this. A shard of the old salt-glass lens. It washed up in my net the night the beacon died.',
        next: 'where',
      },
      where: {
        text: 'Orin is up the stair at the Vigil, if his pride has not drowned him. The key is in the beached boat.',
        choices: [
          { text: 'Thank you, Nessa.', next: null },
          { text: 'What about the tide?', next: 'tide' },
        ],
      },
      tide: {
        text: 'It has not turned in three days. If the beacon stays dark, Hollowmere will be a story the mainland tells to frighten children.',
        next: null,
      },
      lie: {
        text: 'Passing through. Of course. Hollowmere\'s tide has a way of keeping liars.',
        choices: [
          { text: 'Wait. I need your help.', next: 'apology' },
          { text: 'Never mind.', next: null },
        ],
      },
      apology: {
        text: 'There. Truth suits you better. Take the shard; it may fit the lens. Do not make me regret it.',
        effects: { set: ['nessa_forgiven', 'nessa_trust'], add: ['salt_shard'] },
        next: 'where',
      },
    },
  },

  nessa_warm: {
    speaker: 'Nessa Quill',
    start: 'greet',
    nodes: {
      greet: {
        text: 'The shard is yours, and the key is in the boat. Set the salt-glass before the moon crosses the tower.',
        choices: [
          { text: 'I will.', next: null },
          { text: 'What happens if I fail?', next: 'fail' },
        ],
      },
      fail: {
        text: 'Then the Hollow Tide comes in, and there will be no one left on these docks to remember your name.',
        next: null,
      },
    },
  },

  nessa_slighted: {
    speaker: 'Nessa Quill',
    start: 'greet',
    nodes: {
      greet: {
        text: 'Back again. I wondered whether the dark would scare you off before the truth did.',
        choices: [
          { text: 'I am sorry. I came back for the light.', next: 'forgiven', effects: { set: ['nessa_forgiven', 'nessa_trust'], add: ['salt_shard'] } },
          { text: 'Keep your shard.', next: 'cold' },
        ],
      },
      forgiven: {
        text: 'There. Truth suits you better. Take the shard. The key is still in the old boat.',
        next: null,
      },
      cold: {
        text: 'Then the dark can have you, and welcome.',
        next: null,
      },
    },
  },

  orin_first: {
    speaker: 'Keeper Orin',
    start: 'greet',
    nodes: {
      greet: {
        text: 'Mara? You should not have come up. The Vigil is done.',
        choices: [
          { text: 'I read your last entry.', next: 'journal', requires: ['read_journal'] },
          { text: 'The stair door is locked.', next: 'locked' },
          { text: 'What happened to Elowen?', next: 'grief' },
          { text: 'Nessa said you had shut yourself in.', next: 'nessa_says' },
        ],
      },
      journal: {
        text: 'So you know. I let the wick die because I could not bear to light it without her. The sea kept her, and I kept the dark.',
        choices: [
          { text: 'Then teach me to carry it.', next: 'trust', effects: { set: ['orin_trust', 'orin_forgiven'] } },
          { text: 'You gave up on her light.', next: 'harsh' },
        ],
      },
      locked: {
        text: 'Because the last time I lit it, the sea took her. The stair is closed, and I am too old to pretend otherwise.',
        choices: [
          { text: 'I read your last entry.', next: 'journal', requires: ['read_journal'] },
          { text: 'Where is your journal?', next: 'read_first' },
          { text: 'I am sorry, Orin.', next: 'soft' },
        ],
      },
      grief: {
        text: 'She rowed out to relight the beacon in the storm. I stayed. That is the whole of it, and the whole of me.',
        choices: [
          { text: 'The dark is not hers to keep.', next: 'journal', requires: ['read_journal'] },
          { text: 'Read your journal? Then ask me again.', next: 'read_first', forbids: ['read_journal'] },
          { text: 'I am sorry.', next: 'soft' },
        ],
      },
      nessa_says: {
        text: 'Nessa says you came in sideways, with a lie on your tongue. The wick will not take a false spark.',
        choices: [
          { text: 'She is right. I will make it right with her.', next: 'nessa_fix', forbids: ['nessa_forgiven'] },
          { text: 'She is right. I have already made it right.', next: 'journal', requires: ['nessa_forgiven', 'read_journal'] },
          { text: 'Then I will come back when I have.', next: null },
        ],
      },
      nessa_fix: {
        text: 'Do that. The stair will still be here, and so, I expect, will the dark.',
        next: null,
      },
      read_first: {
        text: 'The journal is on my desk. Read the last entry. Then ask me again with her words in your mouth.',
        next: null,
      },
      soft: {
        text: 'Sorry is a tide-word. It comes and goes. The light needs something that stays.',
        next: null,
      },
      harsh: {
        text: 'Yes. I did. And you came back to a dark tower to tell me so. That is either courage or cruelty, and I am too tired to tell.',
        next: null,
      },
      trust: {
        text: 'Then take the stair. The lens is salt-glass, the wick is moonwire, and the flame is yours now. Light her well.',
        next: null,
      },
    },
  },

  orin_after: {
    speaker: 'Keeper Orin',
    start: 'greet',
    nodes: {
      greet: {
        text: 'The stair is open. Whatever happens above, you come back down. Hear me?',
        choices: [
          { text: 'I hear you.', next: null },
          { text: 'What will you do?', next: 'after' },
        ],
      },
      after: {
        text: 'I will sit with her portrait, and try to remember the light without the storm in it.',
        next: null,
      },
    },
  },

  finale: {
    speaker: 'Keeper Orin',
    start: 'greet',
    nodes: {
      greet: {
        text: 'The Vigil wakes. Look—the Hollow Tide is turning.',
        choices: [
          { text: 'We kept the light.', next: 'close' },
          { text: 'Is she still out there?', next: 'out_there' },
        ],
      },
      close: {
        text: 'Your mother would be proud. So am I.',
        next: null,
      },
      out_there: {
        text: 'Perhaps. But the beam will find her before the dark does. That is what a lighthouse is for.',
        next: null,
      },
    },
  },
};

/** Puzzle narration, kept out of the dialogue trees so the beats stay crisp. */
export const NARRATION = {
  find_key: {
    speaker: 'Mara Vell',
    text: 'A brass key under the hull, cold as a drowned bell. The Vigil service key.',
  },
  need_key: {
    speaker: 'Mara Vell',
    text: 'Locked. The brass key from the boat would fit this door.',
  },
  enter_lighthouse: {
    speaker: 'Mara Vell',
    text: 'The door groans open. The stair smells of iron, smoke and something older.',
  },
  journal: {
    speaker: 'Mara Vell',
    text: 'Three nights ago: "The wick is cold. Without her hand on mine, I cannot make it catch." The entry ends there.',
  },
  cabinet_locked: {
    speaker: 'Mara Vell',
    text: 'A service cabinet, locked. Select the brass key, then try the cabinet again.',
  },
  cabinet_open: {
    speaker: 'Mara Vell',
    text: 'Inside: a coil of moonwire, silver as a fish\'s spine. The wick-thread Orin could not bring himself to use.',
  },
  lamp_locked: {
    speaker: 'Keeper Orin',
    text: 'Not yet. Read the last entry in my journal, and then ask me again.',
  },
  lens_crack: {
    speaker: 'Mara Vell',
    text: 'A hairline fault runs through the salt-glass. The shard in my pack is the same blue.',
  },
  lens_repaired: {
    speaker: 'Mara Vell',
    text: 'The shard seats with a sound like ice settling. The lens drinks the moonlight and holds it.',
  },
  wick_need: {
    speaker: 'Mara Vell',
    text: 'The housing is empty. Moonwire would wake it, if it were threaded through a flame.',
  },
  beacon_need_lens: {
    speaker: 'Mara Vell',
    text: 'The beacon will not catch while the lens is cracked. Salt-glass first.',
  },
  beacon_need_wick: {
    speaker: 'Mara Vell',
    text: 'The flame has nothing to hold. The moonwire coil must be threaded through my lantern.',
  },
  lantern_warded: {
    speaker: 'Mara Vell',
    text: 'Mara threads the moonwire through her mother\'s lantern. The flame turns silver, then gold.',
  },
  beacon_lit: {
    speaker: 'Mara Vell',
    text: 'She lifts the warded lantern to the wick. The Vigil catches, and the dark takes one long step back.',
  },
  combine_fail: {
    speaker: 'Mara Vell',
    text: 'Mara turns them over. They have nothing to say to one another.',
  },
  already: {
    speaker: 'Mara Vell',
    text: 'There is nothing more to do here for now.',
  },
};
