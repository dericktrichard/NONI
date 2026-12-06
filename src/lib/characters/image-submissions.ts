/** Pending suggestions one person can have open at the same time */
export const PENDING_PER_USER = 5;

export interface SubmitState {
  characterExists: boolean;
  hasImage: boolean;
  profileExists: boolean;
  blocked: boolean;
  /** This person already has a pending suggestion for this character */
  pendingHere: boolean;
  /** All of this person's pending suggestions */
  pendingTotal: number;
}

/** Why a suggestion cannot be taken, or null when it can */
export function submitBlock(state: SubmitState): { status: number; message: string } | null {
  if (!state.characterExists) return { status: 404, message: "Character not found." };
  if (state.hasImage) return { status: 409, message: "This character already has an image." };
  if (!state.profileExists) return { status: 409, message: "Set up your profile first." };
  if (state.blocked) return { status: 403, message: "You can no longer upload images." };
  if (state.pendingHere) {
    return { status: 409, message: "You already suggested an image for this character." };
  }
  if (state.pendingTotal >= PENDING_PER_USER) {
    return { status: 429, message: "You have too many suggestions waiting. Try again later." };
  }
  return null;
}

/** A stored file can go when nobody else still waits on it and the character does not show it */
export const fileIsFree = (input: {
  url: string;
  characterUrl: unknown;
  heldByOthers: boolean;
}): boolean => !input.heldByOthers && input.characterUrl !== input.url;
