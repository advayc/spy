// Store an absolute deadline while running. A suspended JS thread cannot slow the clock.
export interface Clock {
  duration: number;
  remaining: number;
  deadline: number | null;
}

export function makeClock(minutes: number): Clock {
  return { duration: minutes * 60000, remaining: minutes * 60000, deadline: null };
}

export function remaining(clock: Clock, now: number) {
  return clock.deadline == null
    ? clock.remaining
    : Math.max(0, Math.min(clock.duration, clock.deadline - now));
}

export function startClock(clock: Clock, now: number): Clock {
  if (clock.deadline != null || !clock.remaining) return clock;
  return { ...clock, deadline: now + clock.remaining };
}

export function pauseClock(clock: Clock, now: number): Clock {
  return { ...clock, remaining: remaining(clock, now), deadline: null };
}

export function extendClock(clock: Clock, now: number): Clock {
  if (!clock.duration) return clock;
  const time = remaining(clock, now);
  const next = { duration: clock.duration + 60000, remaining: time + 60000, deadline: null };
  return clock.deadline != null || time === 0 ? startClock(next, now) : next;
}

export function timeLabel(milliseconds: number) {
  const seconds = Math.ceil(milliseconds / 1000);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
