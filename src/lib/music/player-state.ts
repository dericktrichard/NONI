import { stepPosition, type Repeat } from "@/lib/music/queue";
import type { Item, Source } from "@/lib/music/types";

export interface PlayerState {
  queue: Item[];
  /** Queue indexes in the order they play */
  order: number[];
  /** Position inside `order` */
  pos: number;
  source: Source | null;
  open: boolean;
  mini: boolean;
  playing: boolean;
  error: string | null;
}

export const INITIAL: PlayerState = {
  queue: [],
  order: [],
  pos: 0,
  source: null,
  open: false,
  mini: false,
  playing: false,
  error: null,
};

export type Action =
  | { type: "start"; queue: Item[]; order: number[]; pos: number; source: Source }
  | { type: "resume" }
  | { type: "pause" }
  | { type: "next"; repeat: Repeat }
  | { type: "prev"; repeat: Repeat }
  | { type: "ended"; repeat: Repeat }
  | { type: "reorder"; order: number[]; pos: number }
  | { type: "jump"; pos: number }
  | { type: "failed" }
  | { type: "mini" }
  | { type: "close" };

export function currentItem(state: PlayerState): Item | null {
  if (!state.open) return null;
  const index = state.order[state.pos];
  return index === undefined ? null : (state.queue[index] ?? null);
}

function go(state: PlayerState, to: number | null): PlayerState {
  return to === null ? state : { ...state, pos: to, playing: true, error: null };
}

export function reduce(state: PlayerState, action: Action): PlayerState {
  const length = state.order.length;
  switch (action.type) {
    case "start":
      return {
        queue: action.queue,
        order: action.order,
        pos: action.pos,
        source: action.source,
        open: true,
        mini: false,
        playing: true,
        error: null,
      };
    case "resume":
      return state.open ? { ...state, playing: true, error: null } : state;
    case "pause":
      return state.playing ? { ...state, playing: false } : state;
    case "next":
      return go(state, stepPosition({ pos: state.pos, length, dir: 1, repeat: action.repeat, ended: false }));
    case "prev":
      return go(state, stepPosition({ pos: state.pos, length, dir: -1, repeat: action.repeat, ended: false }));
    case "ended": {
      const to = stepPosition({ pos: state.pos, length, dir: 1, repeat: action.repeat, ended: true });
      return to === null ? { ...state, playing: false } : go(state, to);
    }
    case "reorder":
      return { ...state, order: action.order, pos: action.pos };
    case "jump":
      return action.pos >= 0 && action.pos < length ? go(state, action.pos) : state;
    case "failed":
      return { ...state, playing: false, error: "Could not play this track." };
    case "mini":
      return { ...state, mini: !state.mini };
    case "close":
      return INITIAL;
  }
}
