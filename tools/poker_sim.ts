import { CharacterBot, viewFor } from '../src/poker/ai/bot';
import { GENERIC, ROOM, ROOM_MIX } from '../src/poker/ai/profile';
const POOL: Record<string, any> = process.env.POOL === 'generic' ? GENERIC : ROOM;
import { rankOf, suitOf } from '../src/poker/cards';
import { evaluate, categoryOf } from '../src/poker/evaluator';
import { Rng } from '../src/poker/rng';
import { Table } from '../src/poker/table';
const STYLES = process.env.POOL === 'generic' ? Object.keys(GENERIC) : ROOM_MIX;
const HERO = 5;
type Strat = (h: any, l: any) => any;
const pre = (h: any) => { const me = h.players.find((p: any) => p.seat === HERO); const [a, b] = me.hole.map(rankOf).sort((x: number, y: number) => y - x); const suited = suitOf(me.hole[0]) === suitOf(me.hole[1]); return { a, b, pair: a === b, suited, me }; };
const strats: Record<string, Strat> = {
  fold: (h, l) => l.canCheck ? { type: 'check' } : { type: 'fold' },
  station: (h, l) => l.canCheck ? { type: 'check' } : { type: 'call' },
  maniac: (h, l) => l.raiseType ? { type: l.raiseType, to: l.maxTo } : { type: 'call' },
  pushfold: (h, l) => { const { a, b, pair } = pre(h); const strong = (pair && a >= 6) || (a === 12 && b >= 10); if (!strong) return l.canCheck ? { type: 'check' } : { type: 'fold' }; return l.raiseType ? { type: l.raiseType, to: l.maxTo } : { type: 'call' }; },
  abc: (h, l) => { const { a, b, pair, suited, me } = pre(h);
    if (h.board.length === 0) { const good = (pair && a >= 4) || (a === 12 && b >= 8) || (a >= 10 && b >= 9) || (suited && a === 12);
      if (!good) return l.canCheck ? { type: 'check' } : { type: 'fold' };
      if (l.raiseType && h.currentBetLevel <= 2) return { type: l.raiseType, to: Math.min(l.maxTo, Math.max(l.minTo, 7)) };
      if (l.callAmount <= 25 || (pair && a >= 10) || (a===12&&b===11)) return { type: 'call' }; return { type: 'fold' }; }
    const cat = categoryOf(evaluate([...me.hole, ...h.board]));
    const top = Math.max(...h.board.map(rankOf));
    const strong = cat >= 2 || (cat === 1 && (pair ? a > top : (a === top || b === top)));
    if (strong) { if (l.raiseType) return { type: l.raiseType, to: Math.min(l.maxTo, Math.max(l.minTo, Math.round(h.currentBetLevel + (h.potTotal + l.callAmount) * 0.75))) }; return { type: 'call' }; }
    return l.canCheck ? { type: 'check' } : { type: 'fold' }; },
};
for (const name of (process.argv[3] ?? 'abc,fold').split(',')) {
  const rng = new Rng(12345 + name.length * 77);
  const pick = <T,>(a: T[]) => a[rng.nextInt(a.length)]!;
  const bots = new Map<number, CharacterBot>();
  for (let s = 1; s <= 9; s++) if (s !== HERO) bots.set(s, new CharacterBot(POOL[pick(STYLES)]!));
  const table = new Table([...Array(9)].map((_, i) => ({ seat: i + 1, id: 'p' + (i + 1), stack: i + 1 === HERO ? 200 : 100 + rng.nextInt(5) * 50 })), [{ smallBlind: 1, bigBlind: 2, hands: 1e9 }], rng);
  let net = 0, rebuys = 0; const N = Number(process.argv[2] ?? 20000);
  for (let n = 0; n < N; n++) {
    for (const s of table.seats) if (s.seat !== HERO && s.stack < 2) { s.stack = 100 + rng.nextInt(5) * 50; bots.set(s.seat, new CharacterBot(POOL[pick(STYLES)]!)); }
    const hs = table.seats.find(x => x.seat === HERO)!;
    if (hs.stack < 2 || hs.stack > 600) { net += hs.stack - 200; hs.stack = 200; rebuys++; }
    const start = hs.stack;
    const hand = table.startHand();
    while (!hand.isOver) { const s = hand.toAct!; if (s === HERO) hand.act(strats[name](hand, hand.legal())); else hand.act(bots.get(s)!.decide(viewFor(hand, s), rng)); }
    const total = [...hand.result!.payouts.values()].reduce((a, b) => a + b, 0);
    let top = -1, amt = 0; for (const [s, a] of hand.result!.payouts) if (a > amt) { amt = a; top = s; }
    if (hand.board.length >= 3 && top > 0) { const p = hand.players.find((x: any) => x.seat === top)!; p.stack -= Math.min(5, Math.floor(total * 0.1)) + (total >= 20 ? 1 : 0); }
    for (const [s, b] of bots) b.handEnded(hand, s);
    table.finishHand();
  }
  net += table.seats.find(x => x.seat === HERO)!.stack - 200;
  console.log(name.padEnd(9), 'net $' + net.toFixed(0), 'per 100 hands $' + (net / N * 100).toFixed(1), 'per hour(30 hands) $' + (net / N * 30).toFixed(2), 'resets', rebuys);
}
