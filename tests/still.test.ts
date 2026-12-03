import { describe, expect, it } from 'vitest';
import { SCENE, STRETCHES } from '../src/scenes/landing';
import { stillOf } from '../src/scenes/still';

const groups = (...ids: string[]) =>
  STRETCHES.filter((s) => ids.includes(s.id)).map((s) => ({ name: s.name, ids: s.parts }));

describe('stillOf', () => {
  const still = stillOf(SCENE, groups('machine', 'history', 'ship'), { unit: 19, labels: true });

  it('draws every part of the chosen stretches, inside the picture', () => {
    const ids = still.parts.map((p) => p.id);
    expect(ids).toEqual([...STRETCHES[0].parts, ...STRETCHES[1].parts, ...STRETCHES[2].parts]);
    for (const p of still.parts) {
      expect(p.x, p.id).toBeGreaterThanOrEqual(0);
      expect(p.y, p.id).toBeGreaterThanOrEqual(0);
      expect(p.x + p.w, p.id).toBeLessThanOrEqual(still.width);
      expect(p.y + p.h, p.id).toBeLessThanOrEqual(still.height);
      expect(p.token, p.id).toMatch(/^--part-/);
    }
  });

  it('draws only the paths whose two ends are both in the picture, and the SSH marker', () => {
    const ids = still.lines.map((l) => l.id);
    expect(ids).toContain('ssh');
    expect(ids).toContain('push');
    expect(ids).not.toContain('cdn-lb');
    expect(still.lines.find((l) => l.id === 'ssh')?.marker?.token).toBe('--part-lb');
    expect(still.lines.find((l) => l.id === 'terminal-cat')?.marker).toBeUndefined();
  });

  it('puts a plate around each group, and keeps the parts inside their plate', () => {
    expect(still.groups.map((g) => g.name)).toEqual(['Your machine', 'History', 'Ship it']);
    const laptop = still.parts.find((p) => p.id === 'laptop');
    const plate = still.groups[0];
    expect(laptop && laptop.x >= plate.x && laptop.y >= plate.y).toBe(true);
    expect(laptop && laptop.x + laptop.w <= plate.x + plate.w).toBe(true);
  });

  it('shows labels only when asked', () => {
    expect(still.parts.find((p) => p.id === 'laptop')?.label).toBe('laptop');
    const plain = stillOf(SCENE, groups('machine'), { unit: 12, labels: false });
    expect(plain.parts.every((p) => p.label === undefined)).toBe(true);
  });

  it('scales with the unit', () => {
    const small = stillOf(SCENE, groups('grow'), { unit: 10, labels: false });
    const big = stillOf(SCENE, groups('grow'), { unit: 20, labels: false });
    expect(big.width).toBeCloseTo(small.width * 2, 0);
    expect(small.parts).toHaveLength(9);
  });
});
