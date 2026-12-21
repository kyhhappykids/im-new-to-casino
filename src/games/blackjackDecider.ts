import { bjValue } from '../core/cards';
import { Action, bestAction, BjRules, buildStrategy, Decider, handTotal } from './blackjack';

/** 기본 전략 결정기. 같은 상황은 캐시해서 빠르게 답한다 */
export function basicStrategyDecider(rules: BjRules): Decider {
  const S = buildStrategy(rules);
  const cache = new Map<string, Action>();
  return ctx => {
    const { total, soft } = handTotal(ctx.cards);
    const pair = ctx.canSplit ? bjValue(ctx.cards[0]) : 0;
    const key = `${bjValue(ctx.up)}|${total}|${soft ? 1 : 0}|${ctx.canDouble ? 1 : 0}|${pair}|${ctx.canSurrender ? 1 : 0}`;
    let a = cache.get(key);
    if (!a) { a = bestAction(S, ctx); cache.set(key, a); }
    return a;
  };
}
