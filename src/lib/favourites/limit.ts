import { PLUS_PERKS } from "@/lib/plus/rules";

/** Characters and idols together, for everyone */
export const FAVOURITES_BASE = 50;

export const favouriteLimit = (plus: boolean): number =>
  plus ? PLUS_PERKS.favourites : FAVOURITES_BASE;

/** The message when the limit is reached; for a reader without Plus it says what Plus allows */
export const favouriteLimitText = (plus: boolean, what: string): string =>
  `You can favourite up to ${favouriteLimit(plus)} ${what}.${
    plus ? "" : ` NONI Plus raises this to ${PLUS_PERKS.favourites}.`
  }`;
