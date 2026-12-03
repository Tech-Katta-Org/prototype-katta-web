import { describe, expect, it, vi } from 'vitest';
import { formatMinutes, getJson, mapLimit } from '../src/lib/api';

describe('mapLimit', () => {
  it('keeps input order and never runs more than the limit at once', async () => {
    let running = 0;
    let peak = 0;
    const out = await mapLimit([5, 1, 3, 2, 4], 2, async (n) => {
      running++;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, n));
      running--;
      return n * 10;
    });
    expect(out).toEqual([50, 10, 30, 20, 40]);
    expect(peak).toBe(2);
  });

  it('handles an empty list and a limit below 1', async () => {
    expect(await mapLimit([], 4, async (n: number) => n)).toEqual([]);
    expect(await mapLimit([1, 2], 0, async (n) => n + 1)).toEqual([2, 3]);
  });
});

describe('formatMinutes', () => {
  it('formats minutes and hours', () => {
    expect(formatMinutes(5)).toBe('5 min');
    expect(formatMinutes(60)).toBe('1 h');
    expect(formatMinutes(122)).toBe('2 h 2 min');
  });
});

describe('getJson', () => {
  it('fetches each path once per build', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ ok: 1 }), { status: 200 }));
    const path = `/v1/test-once-${Math.random()}`;
    await getJson(path, fetchImpl as unknown as typeof fetch);
    await getJson(path, fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('does not keep a failed response, so a retry asks again', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response('no', { status: 503 }))
      .mockResolvedValueOnce(new Response('{"ok":1}', { status: 200 }));
    const path = `/v1/test-retry-${Math.random()}`;
    await expect(getJson(path, fetchImpl as unknown as typeof fetch, [])).rejects.toThrow('answered 503');
    await expect(getJson(path, fetchImpl as unknown as typeof fetch, [])).resolves.toEqual({ ok: 1 });
  });

  it('retries server errors and network failures, then succeeds', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 525 }))
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(new Response('{"ok":2}', { status: 200 }));
    const path = `/v1/test-blip-${Math.random()}`;
    await expect(getJson(path, fetchImpl as unknown as typeof fetch, [0, 0])).resolves.toEqual({ ok: 2 });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it('gives up after the last retry', async () => {
    const fetchImpl = vi.fn(async () => new Response('', { status: 502 }));
    const path = `/v1/test-down-${Math.random()}`;
    await expect(getJson(path, fetchImpl as unknown as typeof fetch, [0, 0])).rejects.toThrow('answered 502');
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it('does not retry a 404', async () => {
    const fetchImpl = vi.fn(async () => new Response('', { status: 404 }));
    const path = `/v1/test-missing-${Math.random()}`;
    await expect(getJson(path, fetchImpl as unknown as typeof fetch, [0, 0])).rejects.toThrow('answered 404');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
