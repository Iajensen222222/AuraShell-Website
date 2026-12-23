// The original theme packs shown on the site.
//
// `status` must stay honest:
//   'test'    – runs in the Windows test build today
//   'concept' – designed, not built yet
// The browser demo on the home page can play every pack's click effect,
// because it is drawn in the page, not by the app.

export type PackStatus = 'test' | 'concept';

export type ClickEffect = 'slash' | 'debris' | 'ripple' | 'petals' | 'sparks' | 'stars';
export type CursorKind = 'blade' | 'pick' | 'glow' | 'ink' | 'hammer' | 'comet';

export interface Pack {
  id: string;
  name: string;
  mood: string;
  status: PackStatus;
  blurb: string;
  parts: string[];
  /** Wallpaper sky, far hills, near hills, sun/moon */
  colors: [string, string, string, string];
  /** Window border colour; Knights uses a split pair */
  border: string | [string, string];
  effect: ClickEffect;
  cursor: CursorKind;
}

export const packs: Pack[] = [
  {
    id: 'knights',
    name: 'Knights of the Divide',
    mood: 'Sci-fi duel',
    status: 'test',
    blurb:
      'Your screen split down the middle: ember red on the left, cold blue on the right. A glowing blade for a cursor that slashes wherever you click.',
    parts: ['Blade cursor', 'Slash on click', 'Two-tone window borders', 'Split wallpaper', 'Hum and swing sounds'],
    colors: ['#150a12', '#7d1024', '#1d4fc4', '#f3efff'],
    border: ['#ff3b4e', '#3d7bff'],
    effect: 'slash',
    cursor: 'blade',
  },
  {
    id: 'deep-mine',
    name: 'Deep Mine',
    mood: 'Pixel retro',
    status: 'test',
    blurb:
      'Chunky pixel tools and a block landscape. Every click cracks the ground and throws out little blocks of stone, dirt and ore.',
    parts: ['Pick cursor', 'Block debris', 'Green borders', 'Block wallpaper', 'Lava Recycle Bin', 'Dig sounds'],
    colors: ['#1a130f', '#5a3b23', '#3f9e47', '#f5b13d'],
    border: '#4cd129',
    effect: 'debris',
    cursor: 'pick',
  },
  {
    id: 'neon-tide',
    name: 'Neon Tide',
    mood: 'Night harbor',
    status: 'concept',
    blurb: 'A late-night harbor in cyan and hot pink. Ripples spread from each click and window edges glow like signs on the water.',
    parts: ['Glow cursor', 'Ripple click', 'Neon borders', 'Wave ambience'],
    colors: ['#061524', '#0c5f7d', '#17d9bd', '#ff5fa2'],
    border: '#17d9bd',
    effect: 'ripple',
    cursor: 'glow',
  },
  {
    id: 'paper-garden',
    name: 'Paper Garden',
    mood: 'Cozy',
    status: 'concept',
    blurb: 'Soft cut-paper hills and a calm ink cursor. Petals drift from your clicks and borders look like folded card.',
    parts: ['Ink cursor', 'Petal click', 'Card borders', 'Page rustle'],
    colors: ['#efe6d4', '#d9896b', '#6d9868', '#2c2a26'],
    border: '#d9896b',
    effect: 'petals',
    cursor: 'ink',
  },
  {
    id: 'ember-forge',
    name: 'Ember Forge',
    mood: 'Fantasy',
    status: 'concept',
    blurb: 'Hammered iron and live coals. Sparks fly from every click and window edges glow like metal fresh from the fire.',
    parts: ['Hammer cursor', 'Spark burst', 'Heat borders', 'Anvil sounds'],
    colors: ['#140905', '#7d270b', '#ff7a1a', '#ffd38f'],
    border: '#ff7a1a',
    effect: 'sparks',
    cursor: 'hammer',
  },
  {
    id: 'starlit',
    name: 'Starlit Observatory',
    mood: 'Calm',
    status: 'concept',
    blurb: 'Brass instruments under a violet sky. A comet trails your cursor and every click scatters a small constellation.',
    parts: ['Comet cursor', 'Star burst', 'Orbit borders', 'Soft chimes'],
    colors: ['#0a0a1e', '#2a2f6b', '#8f7cff', '#fff1bf'],
    border: '#8f7cff',
    effect: 'stars',
    cursor: 'comet',
  },
];

export const statusLabel: Record<PackStatus, string> = {
  test: 'In the test build',
  concept: 'Concept',
};
