// The queue model in the home page's "Change the model" example: one server that handles CAPACITY requests a second,
// with random arrivals (an M/M/1 queue). The page renders the starting state with this, and the browser redraws with it.

export const CAPACITY = 40;
/** Traffic the example starts at, in requests a second. */
export const START_LOAD = 30;
/** The load of each bar in the chart: 2, 4, … 40 requests a second. */
export const BAR_LOADS = Array.from({ length: 20 }, (_, i) => (i + 1) * 2);
/** Above this share of capacity, a bar is drawn as the danger zone. */
export const HOT = 0.85;

export interface QueueStats {
  /** Share of time the server is busy, 0 to 1. */
  busy: number;
  /** Average number of requests waiting. Infinity at or above capacity. */
  waiting: number;
  /** Average time a request waits before it is served, in milliseconds. Infinity at or above capacity. */
  waitMs: number;
}

export function queueStats(load: number): QueueStats {
  const busy = Math.max(0, load) / CAPACITY;
  if (busy >= 1) return { busy: 1, waiting: Infinity, waitMs: Infinity };
  const waiting = (busy * busy) / (1 - busy);
  return { busy, waiting, waitMs: load > 0 ? (waiting / load) * 1000 : 0 };
}

/** Height of a bar, as a percentage of the chart: how long the queue is at that load, capped at the top. */
export function barHeight(load: number): number {
  const { waiting } = queueStats(load);
  return Math.min(100, Math.round(4 + waiting * 8));
}

export function formatStats(load: number): { util: string; queue: string; wait: string } {
  const { busy, waiting, waitMs } = queueStats(load);
  return {
    util: `${Math.round(busy * 100)}%`,
    queue: Number.isFinite(waiting) ? waiting.toFixed(1) : '∞',
    wait: Number.isFinite(waitMs) ? `${Math.round(waitMs)} ms` : '∞',
  };
}
