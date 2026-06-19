import { describe, expect, it } from 'vitest';
import { DISCOVERIES, fallbackNarration } from './content';

describe('discovery catalogue', () => {
  it('contains the full vertical slice', () => {
    expect(DISCOVERIES.filter((item) => item.kind === 'species')).toHaveLength(3);
    expect(DISCOVERIES.some((item) => item.kind === 'wreck')).toBe(true);
    expect(DISCOVERIES.some((item) => item.kind === 'anomaly')).toBe(true);
  });

  it('produces useful offline narration for every discovery', () => {
    for (const item of DISCOVERIES) {
      expect(fallbackNarration(item)).toContain(item.fact);
      expect(fallbackNarration(item).length).toBeGreaterThan(100);
    }
  });
});
