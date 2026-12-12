export interface ShowroomState {
  index: number;
}
export type Action = { type: "select"; index: number };

export function clamp(value: number, min: number, max: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

export function updateState(
  state: ShowroomState,
  action: Action,
  count: number,
): ShowroomState {
  const index = Math.round(clamp(action.index, 0, count - 1));
  return index === state.index ? state : { index };
}

export function nearestChapter(scrollY: number, tops: readonly number[]) {
  let nearest = 0;
  for (let i = 1; i < tops.length; i++) {
    if (Math.abs(tops[i] - scrollY) < Math.abs(tops[nearest] - scrollY))
      nearest = i;
  }
  return nearest;
}
