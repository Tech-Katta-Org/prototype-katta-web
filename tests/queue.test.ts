import { describe, expect, it } from 'vitest';
import { BAR_LOADS, barHeight, CAPACITY, formatStats, queueStats, START_LOAD } from '../src/lib/queue';

describe('queueStats', () => {
  it('matches the M/M/1 formulas', () => {
    const s = queueStats(30);
    expect(s.busy).toBeCloseTo(0.75);
    expect(s.waiting).toBeCloseTo(2.25);
    expect(s.waitMs).toBeCloseTo(75);
  });

  it('is unbounded at capacity', () => {
    expect(queueStats(CAPACITY)).toEqual({ busy: 1, waiting: Infinity, waitMs: Infinity });
  });

  it('has no queue with no traffic', () => {
    expect(queueStats(0)).toEqual({ busy: 0, waiting: 0, waitMs: 0 });
  });
});

describe('barHeight', () => {
  it('rises with load and stays within the chart', () => {
    const heights = BAR_LOADS.map(barHeight);
    for (let i = 1; i < heights.length; i++) expect(heights[i]).toBeGreaterThanOrEqual(heights[i - 1]);
    expect(heights.at(-1)).toBe(100);
    expect(Math.min(...heights)).toBeGreaterThan(0);
  });
});

describe('formatStats', () => {
  it('shows what the page starts with', () => {
    expect(formatStats(START_LOAD)).toEqual({ util: '75%', queue: '2.3', wait: '75 ms' });
  });

  it('shows infinity at capacity', () => {
    expect(formatStats(CAPACITY)).toEqual({ util: '100%', queue: '∞', wait: '∞' });
  });
});
