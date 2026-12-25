import { LICENCES, type Licence, type Track } from "@/config/music";

export const ATTRIBUTION_LICENCES: readonly Licence[] = ["CC BY", "CC BY-SA"];
export const ID_RE = /^[a-z0-9][a-z0-9-]{0,60}$/;
const FILE_RE = /^music\/[a-z0-9][a-z0-9-]*\.(mp3|ogg|opus|m4a)$/;

const isHttps = (value: string): boolean => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

/** Everything wrong with one catalogue entry. An empty list means it is fine. */
export function trackProblems(track: Track): string[] {
  const problems: string[] = [];
  if (!ID_RE.test(track.id)) problems.push("id must be lower case letters, numbers and dashes");
  if (track.title.trim() === "" || track.title.length > 80) problems.push("title is missing or too long");
  if (track.artist.trim() === "" || track.artist.length > 80) problems.push("artist is missing or too long");
  if (!FILE_RE.test(track.file) || !track.file.startsWith(`music/${track.id}.`))
    problems.push("file must be music/<id>.mp3, .ogg, .opus or .m4a");
  if (!(LICENCES as readonly string[]).includes(track.licence)) problems.push("licence is not allowed");
  if (!isHttps(track.source)) problems.push("source must be an https link");
  if (!isHttps(track.licenceUrl)) problems.push("licenceUrl must be an https link");
  if (track.artistUrl !== undefined && !isHttps(track.artistUrl))
    problems.push("artistUrl must be an https link");
  if (ATTRIBUTION_LICENCES.includes(track.licence) && track.credit.trim() === "")
    problems.push("this licence needs a credit line");
  return problems;
}
