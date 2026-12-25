/**
 * A baseline word filter for custom titles. It is a first line only: reports and staff removal are the real safeguard.
 * Add to these lists as needed. Short words match only as whole words, longer stems match anywhere.
 */
const WORDS = new Set([
  "ass",
  "dick",
  "cock",
  "fag",
  "kys",
  "tits",
  "cum",
  "rape",
  "pussy",
]);

const STEMS = [
  "fuck",
  "shit",
  "bitch",
  "cunt",
  "nigg",
  "fagg",
  "retard",
  "whore",
  "slut",
  "rapist",
  "nazi",
  "hitler",
  "kike",
  "chink",
  "spick",
  "porn",
  "cocksuck",
];

const LEET: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
  "!": "i",
};

/** Lower case, no accents, common number and symbol swaps undone, everything else but letters and spaces dropped */
export function foldForFilter(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[013457@$!]/g, (char) => LEET[char] ?? char)
    .replace(/[^a-z ]/g, "")
    .replace(/ +/g, " ")
    .trim();
}

export function isBlocked(text: string): boolean {
  const words = foldForFilter(text).split(" ").filter(Boolean);
  const joined = words.join("");
  return words.some((word) => WORDS.has(word)) || STEMS.some((stem) => joined.includes(stem));
}
