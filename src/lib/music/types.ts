export type Source = "noni" | "mine";

export const SOURCE_LABEL: Record<Source, string> = {
  noni: "Noni Music",
  mine: "Your Library",
};

/** One playable song: where it came from does not matter to the player */
export interface Item {
  id: string;
  title: string;
  artist: string;
  src: string;
}
