export const LICENCES = ["CC0", "Public domain", "CC BY", "CC BY-SA"] as const;
export type Licence = (typeof LICENCES)[number];

export interface Track {
  id: string;
  title: string;
  artist: string;
  artistUrl?: string;
  file: string;
  licence: Licence;
  source: string;
  licenceUrl: string;
  credit: string;
}

export const TRACKS: readonly Track[] = [
  {
    id: "song18",
    title: "Crystal Cave",
    artist: "The Cynic Project",
    artistUrl: "https://pixelsphere.org",
    file: "music/song18.mp3",
    licence: "CC0",
    source: "https://opengameart.org/content/crystal-cave-song18",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    credit: "",
  },
];
