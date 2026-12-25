export const SONG = { maxBytes: 30 * 1024 * 1024, titleMax: 80 } as const;

const EXTENSION = /\.(mp3|ogg|opus|m4a)$/i;

export function checkSong(file: { name: string; type: string; size: number }): string | null {
  if (!EXTENSION.test(file.name)) return `${file.name} is not an mp3, ogg, opus or m4a file.`;
  if (file.type !== "" && !file.type.startsWith("audio/")) return `${file.name} is not an audio file.`;
  if (file.size <= 0) return `${file.name} is empty.`;
  if (file.size > SONG.maxBytes) return `${file.name} is larger than 30 MB.`;
  return null;
}

export function titleFromName(name: string): string {
  const title = name.replace(EXTENSION, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  return title === "" ? "Untitled" : title.slice(0, SONG.titleMax);
}
