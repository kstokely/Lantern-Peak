// Hidden Jim mode's words: the narrator's voice-over (each has a matching public/audio/jim_<id>.mp3), the
// camp intros, and a small rewriter that retells every other on-screen line for the squirrel story
// (gems -> nuts, Flurries -> squirrels, Chime Bell -> Squirrel Trap, Juniper -> Jim...).
import { FLURRY_NAMES } from '../art/keys';
import { JIM_FLURRY_NAMES } from '../art/jim';
import { session } from './session';

/**
 * Jim mode's voice-over, by the id the game already plays: every line is told by a very British
 * wildlife-documentary narrator (v_* = Jim's moments, m_* = Marlow the squirrel, j_* = flavor lines
 * picked by jimFlavorLine). The text is what the speech bubble shows; the audio file is jim_<id>.mp3.
 */
export const JIM_LINES: Record<string, string> = {
  // guide lines (normally Juniper's)
  v_welcome: 'Here, in the quiet suburbs of Michigan, we find Jim. Squirrels have raided his house and carried every last nut up Lantern Peak. He intends to get them back.',
  v_need_chisel: 'A wall of ice bars the way. Jim will need a shotgun from Marlow\'s shop. Subtlety has never been his style.',
  v_need_lantern: 'Far too dark to go on. A Flashlight from Marlow would show Jim where the squirrels have gone.',
  v_need_hooves: 'The ledge is simply too high. A pair of Spring Sneakers would carry Jim up there.',
  v_flurry_shy: 'A squirrel, startlingly quick. Without a Squirrel Trap from Marlow, Jim has no hope of catching it.',
  v_flurry_friend: 'Caught! Another squirrel is escorted to the Squirrel Shed. Jim permits himself a small smile.',
  v_need_gems: 'Jim is a few nuts short. The search must continue.',
  v_area: 'A hidden nook. Squirrels are notorious hoarders, and this looks very much like a stash.',
  v_camp4: 'Four lanterns. Enough to light the camp, though the thorough observer may keep looking.',
  v_star: 'Every lantern in the camp, found. A gold star, and a rare moment of triumph.',
  v_cocoa: 'Jim peels back the lid on a tin of herring. He eats them straight from the tin. Brain food, he insists.',
  v_bought: 'A sensible purchase. Jim nods to Marlow and moves on.',
  v_oddjob: 'Short on nuts, Jim turns to Marlow, who always has an odd job going.',
  v_helper: 'And here, a flying squirrel glides in to help. Jim climbs aboard.',
  v_present: 'A present, left behind by the squirrels. What could be inside?',
  v_camp: 'The camp is lit. Jim presses on, well ahead of the morning traffic.',
  v_win: 'Every nut, returned. The squirrels retreat. And Jim\'s attic, at long last, falls silent.',
  v_hint: 'A small clue, for the struggling programmer.',
  v_levelup: 'Jim grows stronger. And so, inevitably, do the questions.',
  v_right1: 'Splendid.',
  v_right2: 'It compiles. Remarkable.',
  v_right3: 'Correct. The squirrels grow nervous.',
  v_right4: 'Precisely right.',
  v_right5: 'Flawless. Quite flawless.',
  v_right6: 'Clean code, and a clean answer.',
  v_wrong1: 'Not quite. Jim traces it once more.',
  v_wrong2: 'Close. The edge cases, Jim. Always the edge cases.',
  v_wrong3: 'Off by one, perhaps. It happens to the best of us.',
  v_wrong4: 'He steps through it again, line by line.',
  // camp intros
  v_zone1: 'Lantern Meadow. The squirrels have dropped nuts everywhere, and every present hides a lantern.',
  v_zone2: 'Frostpine Forest. Where there are trees, there are squirrels. Jim proceeds with caution.',
  v_zone3: 'The Glimmer Caves. Squirrels, in caves. Even after all these years, nature still surprises.',
  v_zone4: 'Clocktower Ridge, home of Odette and her old clock. The wind here is fierce. Jim holds on to his glasses.',
  v_zone5: 'The summit. A few more lanterns, and this whole squirrel business is over.',
  // Marlow, the red squirrel shopkeeper
  m_welcome: 'The red squirrel Marlow keeps a trading post. Squirrel-run and, he insists, squirrel-approved.',
  m_thanks: 'Marlow wishes Jim happy trapping. He would rather not be trapped himself.',
  m_need_gems: 'Marlow shakes his head. Not enough nuts. Come back with a heavier sack.',
  m_oddjob: 'Marlow has an odd job going. Paid, naturally, in nuts.',
  // flavor lines (jimFlavorLine)
  j_dnr: 'In Michigan, the Department of Natural Resources counts these squirrels as a nuisance. A homeowner may trap them on his own property, no licence required. Jim knows this well.',
  j_eyes: 'Note the little beady eyes. Watching. Always watching. Jim does not trust them one bit.',
  j_attic: 'Every night, that damn rustling in the attic. Scratching. Scurrying. It has kept Jim up for weeks.',
  j_early: 'It is not yet five in the morning, and Jim is already hard at work. He must clear this level before the traffic arrives.',
  j_traffic: 'Jim checks his watch. If he hurries, he will be through before the rush-hour traffic. Every minute counts.',
  j_early2: 'While the rest of the world sleeps, Jim is up and about. The squirrels, alas, are early risers too.',
  j_sauce: 'Jim pauses for a splash of hot sauce. He never travels without it.',
  // the Nut-Market (StoreScene, Jim only): no recordings yet, so these show as text
  j_market_open: 'The Nut-Market. Jim is an avid day trader. Prices move every time he levels up, and not always kindly.',
  j_market_up: 'The market is up. Jim allows himself a small, satisfied nod.',
  j_market_down: 'The market is down. Jim mutters something about the squirrels manipulating prices.',
  j_market_buy: 'Jim buys. Buy low, he tells himself. One hopes it is low.',
  j_market_sell: 'Jim sells. Whether that was wise, only the next level will tell.',
  j_news: 'Breaking news on the Nut-Market. Jim leans in a little closer to the screen.',
  j_fed: 'The Federal Nut Reserve has spoken. Jim reads every word of the report. Twice.',
  j_bonds: 'Jim buys a nut bond. Safe, steady, and frankly a little dull. Much like a tin of herring.',
  j_barnaby: 'Barnaby Baldwin, the bald squirrel in a suit. Jim does not trust him. Jim listens anyway.',
};

/** Flavor lines told on entering a new area or after a catch (see jimFlavorLine). */
export const JIM_FLAVOR = ['j_dnr', 'j_eyes', 'j_attic', 'j_early', 'j_traffic', 'j_early2', 'j_sauce'] as const;
export type JimFlavorId = (typeof JIM_FLAVOR)[number];

let flavorBag: JimFlavorId[] = [];
let lastFlavor: JimFlavorId | null = null;

/**
 * The next flavor line: a shuffled bag, so every line plays once before any repeats and never twice
 * in a row. `prefer` jumps the queue (the DNR line after a catch) unless it was the last one told.
 */
export function jimFlavorLine(rand: () => number = Math.random, prefer?: JimFlavorId): JimFlavorId {
  if (prefer && prefer !== lastFlavor) {
    flavorBag = flavorBag.filter((x) => x !== prefer);
    return (lastFlavor = prefer);
  }
  if (flavorBag.length === 0) {
    flavorBag = [...JIM_FLAVOR];
    for (let i = flavorBag.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [flavorBag[i], flavorBag[j]] = [flavorBag[j], flavorBag[i]];
    }
    if (flavorBag[flavorBag.length - 1] === lastFlavor) flavorBag.unshift(flavorBag.pop()!);
  }
  return (lastFlavor = flavorBag.pop()!);
}

/** Ids that have a narrator recording (audio plays jim_<id> for these in Jim mode, nothing for the rest). */
export const JIM_VOICED = new Set(Object.keys(JIM_LINES));

const REPLACEMENTS: [RegExp, string][] = [
  [/Flurry Lodge/g, 'Squirrel Shed'],
  [/Chime Bell/g, 'Squirrel Trap'],
  [/Silver Bell/g, 'Peanut Butter Bait'],
  [/Spring Hooves/g, 'Spring Sneakers'],
  [/Grip Hooves/g, 'Grippy Slippers'],
  [/Glow Lantern/g, 'Flashlight'],
  [/Swift Scarf/g, 'Running Shoes'],
  [/Cocoa Flask/g, 'Tin of Herring'],
  [/Ice Chisel/g, 'Shotgun'],
  [/\bflasks\b/g, 'tins'],
  [/\bthe sled\b/g, 'the Camaro'],
  [/\bThe sled\b/g, 'The Camaro'],
  [/Make Flurry friends with the bell!/g, 'Catch squirrels with the Squirrel Trap!'],
  [/No Flurry heard the bell\./g, 'No squirrel went for the trap.'],
  [/No shy Flurries here right now\./g, 'No squirrels around here right now.'],
  [/heard the bell/g, 'went for the trap'],
  [/ring again/g, 'set the trap again'],
  [/the bell/g, 'the trap'],
  [/Friends:/g, 'Caught:'],
  [/Flurries/g, 'squirrels'],
  [/Flurry/g, 'squirrel'],
  [/sparkly gems/g, 'tasty nuts'],
  [/sparkly gem/g, 'tasty nut'],
  [/\bgems\b/g, 'nuts'],
  [/\bgem\b/g, 'nut'],
  [/\bGems\b/g, 'Nuts'],
  [/\bGem\b/g, 'Nut'],
  [/Juniper/g, 'Jim'],
  [/the storm cloud/g, 'the flying squirrel'],
  [/Odette the owl/g, 'Odette the squirrel'],
];

/** Capitalise a sentence's first letter again after a replacement put a lowercase word there. */
function recap(s: string): string {
  return s.replace(/(^|[.!?]\s+)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
}

/** The Jim-mode wording of an on-screen line (unchanged for every other profile). */
export function themeText(s: string, jim = session.jimMode): string {
  if (!jim) return s;
  let out = s;
  for (const [re, rep] of REPLACEMENTS) out = out.replace(re, rep);
  return recap(out);
}

/** Text for a voiced line: the narrator's wording when there is one, else the rewritten original. */
export function lineText(id: string | null | undefined, original: string, jim = session.jimMode): string {
  if (jim && id && JIM_LINES[id]) return JIM_LINES[id];
  return themeText(original, jim);
}

/** Names of the Flurry slots (the ten squirrels in Jim mode). */
export function flurryNames(jim = session.jimMode): readonly string[] {
  return jim ? JIM_FLURRY_NAMES : FLURRY_NAMES;
}

/** The hero's display name (Juniper's slot is Jim in Jim mode). */
export function heroDisplayName(name: string, jim = session.jimMode): string {
  return jim && name === 'Juniper' ? 'Jim' : name;
}
