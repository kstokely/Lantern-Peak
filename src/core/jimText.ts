// Hidden Jim mode's words: Jim's own voiced lines (each has a matching public/audio/jim_<id>.mp3), the
// camp intros, and a small rewriter that retells every other on-screen line for the squirrel story
// (gems -> nuts, Flurries -> squirrels, Chime Bell -> Squirrel Trap, Juniper -> Jim...).
import { FLURRY_NAMES } from '../art/keys';
import { JIM_FLURRY_NAMES } from '../art/jim';
import { session } from './session';

/**
 * Jim's voiced lines by the id the game already plays (v_* = Jim, m_* = Marlow the squirrel).
 * The text is what the speech bubble shows; the audio file is jim_<id>.mp3.
 */
export const JIM_LINES: Record<string, string> = {
  // guide lines (normally Juniper's)
  v_welcome: "Squirrels raided my house and ran off up Lantern Peak with all my nuts! Let's catch them and bring everything home.",
  v_need_chisel: "Ice is blocking the way. Marlow sells an Ice Chisel that could break through!",
  v_need_lantern: "Too dark in there. I need a Flashlight from Marlow's shop.",
  v_need_hooves: "That's too high for me. Spring Sneakers would get me up there!",
  v_flurry_shy: "A squirrel! They're fast. I'll need a Squirrel Trap from Marlow to catch it.",
  v_flurry_friend: 'Gotcha! Another squirrel caught. Off to the Squirrel Shed with you!',
  v_need_gems: "I need a few more nuts for that one. Let's go find some!",
  v_area: 'Huh, a secret spot. I bet the squirrels are hiding stuff in here.',
  v_camp4: 'Four lanterns! That is enough to light the camp. Or I can keep looking for the rest.',
  v_star: 'A gold star! Every lantern in this camp, found!',
  v_cocoa: 'Ahh, coffee. Now I can think.',
  v_bought: "This'll be handy. Thanks, Marlow!",
  v_oddjob: 'Short on nuts? Marlow always has odd jobs.',
  v_helper: 'Look, a helper cloud! Hop on!',
  v_present: "A present! Let's see what the squirrels stashed in here.",
  v_camp: 'The camp is lit! On to the next one.',
  v_win: 'We did it! The squirrels gave back every last nut. Now, about that attic...',
  v_hint: "Here's a hint.",
  v_levelup: 'Level up! Harder questions coming.',
  v_right1: 'Nice!',
  v_right2: 'That compiles!',
  v_right3: 'Correct. The squirrels are getting nervous.',
  v_right4: "Yep, that's the answer.",
  v_right5: 'Nailed it!',
  v_right6: 'Clean code, clean answer.',
  v_wrong1: 'Hmm, not quite. Let me trace it again.',
  v_wrong2: 'Close! Check the edge cases.',
  v_wrong3: 'Off by one, maybe? Try again.',
  v_wrong4: "Let's step through it one more time.",
  // camp intros
  v_zone1: 'Lantern Meadow. The squirrels dropped nuts everywhere, and every present hides a lantern!',
  v_zone2: "Frostpine Forest. Lots of trees means lots of squirrels. Let's find those lanterns!",
  v_zone3: "The Glimmer Caves. Squirrels hiding in caves? Now I've seen everything.",
  v_zone4: "Clocktower Ridge. Odette keeps the old clock up here. Hold on to your glasses, it's windy!",
  v_zone5: 'The summit! A few more lanterns and this squirrel business is over.',
  // Marlow, the red squirrel shopkeeper
  m_welcome: "Welcome to my Trading Post! Squirrel-run, squirrel-approved. Have a look around!",
  m_thanks: 'A fine choice! Happy trapping, Jim. Just not me, please.',
  m_need_gems: 'Not quite enough nuts yet. Come back when your sack is a little heavier!',
  m_oddjob: 'Fancy an odd job? I pay in nuts!',
};

/** Ids that have a Jim recording (audio plays jim_<id> for these in Jim mode, nothing for the rest). */
export const JIM_VOICED = new Set(Object.keys(JIM_LINES));

const REPLACEMENTS: [RegExp, string][] = [
  [/Flurry Lodge/g, 'Squirrel Shed'],
  [/Chime Bell/g, 'Squirrel Trap'],
  [/Silver Bell/g, 'Peanut Butter Bait'],
  [/Spring Hooves/g, 'Spring Sneakers'],
  [/Grip Hooves/g, 'Grippy Slippers'],
  [/Glow Lantern/g, 'Flashlight'],
  [/Swift Scarf/g, 'Running Shoes'],
  [/Cocoa Flask/g, 'Coffee Mug'],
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

/** Text for a voiced line: Jim's own wording when he has a recording, else the rewritten original. */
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
