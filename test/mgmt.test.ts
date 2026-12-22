import { describe, it, expect } from 'vitest';

import { runPlan as runBus, LOTTIE_PLAN as LP } from '../src/mgmt/sim';
describe('bus tour offer', () => {
  it('comps on losses brings more people and less money; theo comps is a small, honest gain', () => {
    const b = { ...LP, oneOff: 0 };
    const none = runBus({ ...b, busTour: 'none' }, null, 26, 70).cashFlow;
    const theo = runBus({ ...b, busTour: 'theo' }, null, 26, 70).cashFlow;
    const loss = runBus({ ...b, busTour: 'losses' }, null, 26, 70).cashFlow;
    expect(loss).toBeLessThan(none - 50000);
    expect(theo).toBeGreaterThan(none);
    expect(theo - none).toBeLessThan(60000);
  });
});
