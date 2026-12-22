import { bjValue } from '../core/cards';
import { Action, bestAction, BjRules, buildStrategy, Decider, handTotal } from './blackjack';

/** 기본 전략 결정기. 같은 상황은 캐시해서 빠르게 답한다 */
export function basicStrategyDecider(rules: BjRules): Decider {
  const S = buildStrategy(rules);
  const cache = new Map<string, Action>();
  return ctx => {
    if (ctx.doubled && S.doubledPick) return bestAction(S, ctx);
    if (ctx.doubled) {
      // 더블한 뒤: 약한 합에서 강한 딜러 카드면 레스큐(절반만 잃는다), 9~11이면 리더블, 나머지는 스탠드
      const { total, soft } = handTotal(ctx.cards); const u = bjValue(ctx.up);
      if (ctx.canDouble && !soft && total >= 9 && total <= 11 && u <= (total === 11 ? 10 : 9)) return 'double';
      if (ctx.canSurrender && !soft && total >= 12 && total <= 16 && u >= 9) return 'surrender';
      return 'stand';
    }
    const { total, soft } = handTotal(ctx.cards);
    const pair = ctx.canSplit ? bjValue(ctx.cards[0]) : 0;
    // 스패니시 21은 카드 수와 6·7·8 구성까지 결정에 들어간다
    const extra = S.cardsEv ? `|${ctx.noBonus ? 'x' : ctx.cards.length > 3 ? Math.min(ctx.cards.length, 7) : ctx.cards.map(c => bjValue(c)).sort().join('')}` : '';
    const key = `${bjValue(ctx.up)}|${total}|${soft ? 1 : 0}|${ctx.canDouble ? 1 : 0}|${pair}|${ctx.canSurrender ? 1 : 0}${extra}`;
    let a = cache.get(key);
    if (!a) { a = bestAction(S, ctx); cache.set(key, a); }
    return a;
  };
}
