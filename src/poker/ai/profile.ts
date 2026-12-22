/**
 * How a character plays. One engine reads these numbers; characters differ only here.
 *
 * Strength (1-5 stars) sets how well the AI counts cards and reads opponents:
 *   noise       error added to its own win-chance estimate (weak AIs misjudge)
 *   samples     Monte Carlo samples per decision (more = steadier estimate)
 *   reads       how much it narrows an opponent's possible hands from their betting
 *   memory      whether it remembers the player's showdowns and bluffs across hands
 *   naive       0..1, how much it judges by "what do I have" (any pair feels good) instead of counting
 * Betting style:
 *   vpip        share of starting hands it plays (0.15 tight ... 0.55 loose)
 *   pfr         share it raises before the flop (<= vpip)
 *   aggression  0..1, how often it bets/raises instead of checking/calling with a good hand
 *   bluff       0..1, how often it bets with a weak hand when it could
 *   stickiness  0..1, calling with less than the price justifies (calling station)
 * Surprise:
 *   surprise    0..1, chance per decision to do something out of character
 *   signature   what that out-of-character move is
 *   tilt        0..1, how much a big loss loosens and speeds up its play for a while
 */
export type Signature =
  | 'none'
  | 'scared-fold'      // folds a good hand out of fear
  | 'wild-allin'       // shoves at odd moments
  | 'lucky-call'       // calls down with junk and sometimes gets there
  | 'big-bluff'        // fires a large bluff when the mood is right
  | 'trap'             // checks a monster to trap, then raises big
  | 'fake-tell'        // shows a false nervous face; for the UI, plays like trap
  | 'patience'         // never deviates; endurance instead
  | 'adapt';           // switches style once read

export interface Profile {
  id: string;
  stars: 1 | 2 | 3 | 4 | 5;
  noise: number;
  samples: number;
  reads: number;
  memory: boolean;
  naive: number;
  vpip: number;
  pfr: number;
  aggression: number;
  bluff: number;
  stickiness: number;
  surprise: number;
  signature: Signature;
  tilt: number;
}

const STAR_SKILL: Record<Profile['stars'], Pick<Profile, 'noise' | 'samples' | 'reads' | 'memory' | 'naive'>> = {
  1: { noise: 0.22, samples: 120, reads: 0, memory: false, naive: 0.7 },
  2: { noise: 0.14, samples: 160, reads: 0, memory: false, naive: 0.5 },
  3: { noise: 0.05, samples: 220, reads: 0.4, memory: false, naive: 0.15 },
  4: { noise: 0.02, samples: 300, reads: 0.8, memory: true, naive: 0 },
  5: { noise: 0.0, samples: 400, reads: 1.0, memory: true, naive: 0 },
};

function make(id: string, stars: Profile['stars'], style: Omit<Profile, 'id' | 'stars' | 'noise' | 'samples' | 'reads' | 'memory' | 'naive'>): Profile {
  return { id, stars, ...STAR_SKILL[stars], ...style };
}

/** The 15 characters, from the planning document's AI table. */
export const PROFILES: Record<string, Profile> = {
  paige: make('paige', 1, { vpip: 0.18, pfr: 0.05, aggression: 0.15, bluff: 0.02, stickiness: 0.35, surprise: 0.12, signature: 'scared-fold', tilt: 0.1 }),
  brad: make('brad', 1, { vpip: 0.60, pfr: 0.10, aggression: 0.5, bluff: 0.5, stickiness: 0.8, surprise: 0.08, signature: 'wild-allin', tilt: 0.6 }),
  maddie: make('maddie', 2, { vpip: 0.50, pfr: 0.10, aggression: 0.25, bluff: 0.08, stickiness: 0.5, surprise: 0.07, signature: 'lucky-call', tilt: 0.3 }),
  chelsea: make('chelsea', 2, { vpip: 0.45, pfr: 0.12, aggression: 0.5, bluff: 0.3, stickiness: 0.4, surprise: 0.05, signature: 'big-bluff', tilt: 0.8 }),
  mia: make('mia', 3, { vpip: 0.18, pfr: 0.12, aggression: 0.45, bluff: 0.03, stickiness: 0.0, surprise: 0.01, signature: 'none', tilt: 0.0 }),
  ruby: make('ruby', 3, { vpip: 0.30, pfr: 0.16, aggression: 0.45, bluff: 0.14, stickiness: 0.1, surprise: 0.05, signature: 'big-bluff', tilt: 0.2 }),
  tony: make('tony', 3, { vpip: 0.20, pfr: 0.10, aggression: 0.35, bluff: 0.06, stickiness: 0.05, surprise: 0.03, signature: 'trap', tilt: 0.1 }),
  marcus: make('marcus', 3, { vpip: 0.42, pfr: 0.30, aggression: 0.75, bluff: 0.25, stickiness: 0.2, surprise: 0.05, signature: 'wild-allin', tilt: 0.3 }),
  hank: make('hank', 4, { vpip: 0.22, pfr: 0.17, aggression: 0.7, bluff: 0.08, stickiness: 0.0, surprise: 0.02, signature: 'patience', tilt: 0.0 }),
  celine: make('celine', 4, { vpip: 0.28, pfr: 0.20, aggression: 0.6, bluff: 0.16, stickiness: 0.05, surprise: 0.06, signature: 'fake-tell', tilt: 0.05 }),
  jake: make('jake', 4, { vpip: 0.35, pfr: 0.28, aggression: 0.8, bluff: 0.25, stickiness: 0.1, surprise: 0.03, signature: 'wild-allin', tilt: 0.25 }),
  sasha: make('sasha', 4, { vpip: 0.22, pfr: 0.18, aggression: 0.65, bluff: 0.10, stickiness: 0.0, surprise: 0.02, signature: 'none', tilt: 0.0 }),
  vera: make('vera', 5, { vpip: 0.28, pfr: 0.21, aggression: 0.65, bluff: 0.14, stickiness: 0.0, surprise: 0.02, signature: 'none', tilt: 0.05 }),
  leona: make('leona', 5, { vpip: 0.30, pfr: 0.23, aggression: 0.7, bluff: 0.16, stickiness: 0.0, surprise: 0.05, signature: 'adapt', tilt: 0.0 }),
  ray: make('ray', 5, { vpip: 0.27, pfr: 0.21, aggression: 0.65, bluff: 0.13, stickiness: 0.0, surprise: 0.01, signature: 'none', tilt: 0.0 }),
};

/**
 * Nameless regulars who fill seats in story tables and tournaments. They have no art and never speak.
 */
export const GENERIC: Record<string, Profile> = {
  reg_rock: make('reg_rock', 2, { vpip: 0.14, pfr: 0.06, aggression: 0.3, bluff: 0.02, stickiness: 0.1, surprise: 0.01, signature: 'scared-fold', tilt: 0.05 }),
  reg_loose: make('reg_loose', 2, { vpip: 0.48, pfr: 0.08, aggression: 0.25, bluff: 0.05, stickiness: 0.6, surprise: 0.03, signature: 'lucky-call', tilt: 0.3 }),
  reg_maniac: make('reg_maniac', 2, { vpip: 0.55, pfr: 0.3, aggression: 0.8, bluff: 0.35, stickiness: 0.3, surprise: 0.06, signature: 'wild-allin', tilt: 0.5 }),
  reg_tag: make('reg_tag', 3, { vpip: 0.22, pfr: 0.16, aggression: 0.6, bluff: 0.08, stickiness: 0.05, surprise: 0.02, signature: 'none', tilt: 0.1 }),
  reg_pro: make('reg_pro', 3, { vpip: 0.26, pfr: 0.19, aggression: 0.6, bluff: 0.12, stickiness: 0.05, surprise: 0.03, signature: 'adapt', tilt: 0.05 }),
};

/**
 * 「카지노 처음인데요」 포커룸의 1/2 단골들. GENERIC보다 단단하다: 단순한 타이트·공격적 플레이가
 * 100판에 수백 달러씩 이기지 않게 (tools/poker_sim.ts로 맞춤: ABC 전략이 대략 +5~15bb/100).
 */
export const ROOM: Record<string, Profile> = {
  room_rock: make('room_rock', 3, { vpip: 0.16, pfr: 0.1, aggression: 0.45, bluff: 0.04, stickiness: 0.1, surprise: 0.01, signature: 'none', tilt: 0.05 }),
  room_loose: make('room_loose', 3, { vpip: 0.32, pfr: 0.1, aggression: 0.35, bluff: 0.06, stickiness: 0.3, surprise: 0.03, signature: 'lucky-call', tilt: 0.2 }),
  room_lag: make('room_lag', 4, { vpip: 0.3, pfr: 0.22, aggression: 0.7, bluff: 0.18, stickiness: 0.05, surprise: 0.03, signature: 'big-bluff', tilt: 0.15 }),
  room_tag: make('room_tag', 4, { vpip: 0.22, pfr: 0.17, aggression: 0.65, bluff: 0.1, stickiness: 0.05, surprise: 0.02, signature: 'none', tilt: 0.05 }),
  room_pro: make('room_pro', 5, { vpip: 0.26, pfr: 0.2, aggression: 0.65, bluff: 0.13, stickiness: 0.0, surprise: 0.02, signature: 'adapt', tilt: 0.0 }),
  room_fish: make('room_fish', 2, { vpip: 0.5, pfr: 0.08, aggression: 0.25, bluff: 0.05, stickiness: 0.6, surprise: 0.04, signature: 'lucky-call', tilt: 0.3 }),
};
/** 실제 1/2 테이블처럼: 느슨한 손님이 많고, 단골 몇, 프로 하나 */
export const ROOM_MIX = ['room_rock', 'room_loose', 'room_loose', 'room_lag', 'room_lag', 'room_tag', 'room_tag', 'room_pro', 'room_pro'];

/** A character's or a nameless regular's profile. */
export function profileOf(id: string): Profile {
  const p = PROFILES[id] ?? GENERIC[id];
  if (!p) throw new Error(`no profile ${id}`);
  return p;
}

/** Lowers or raises a profile's strength by whole stars (free mode difficulty), keeping its style. */
export function withStars(p: Profile, stars: number): Profile {
  const s = Math.max(1, Math.min(5, Math.round(stars))) as Profile['stars'];
  return { ...p, stars: s, ...STAR_SKILL[s] };
}
