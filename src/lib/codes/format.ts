/**
 * Admin-only character codes: "C", a letter, then four digits (CA0001 up to CA9999, then CB0001).
 * Extra versions add V01 to V99 (CA0001V01). The plain code is the main version.
 * Image files are named after the code, so a batch of files matches its characters by name alone.
 */
export const PER_LETTER = 9999;
export const MAX_SEQUENCE = 26 * PER_LETTER;
export const MAX_VARIANT = 99;

const CODE_RE = /^C([A-Z])(\d{4})(?:V(\d{2}))?$/;
const IMAGE_RE = /\.(?:jpe?g|png|webp)$/i;

const pad = (n: number, width: number) => String(n).padStart(width, "0");

/** The nth main code, counting from 1 */
export function baseCode(sequence: number): string {
  if (!Number.isInteger(sequence) || sequence < 1 || sequence > MAX_SEQUENCE)
    throw new RangeError("Code sequence out of range.");
  const index = sequence - 1;
  const letter = String.fromCharCode(65 + Math.floor(index / PER_LETTER));
  return "C" + letter + pad((index % PER_LETTER) + 1, 4);
}

export function variantCode(base: string, variant: number): string {
  if (!Number.isInteger(variant) || variant < 1 || variant > MAX_VARIANT)
    throw new RangeError("Variant out of range.");
  return base + "V" + pad(variant, 2);
}

export interface ParsedCode {
  code: string;
  base: string;
  /** 0 for the main version */
  variant: number;
}

/** Reads a code in any letter case. Returns null for anything that is not a valid code. */
export function parseCode(text: string): ParsedCode | null {
  const match = CODE_RE.exec(text.trim().toUpperCase());
  if (!match) return null;
  const [code, , digits, version] = match;
  if (Number(digits) === 0) return null;
  const variant = version === undefined ? 0 : Number(version);
  if (version !== undefined && variant === 0) return null;
  return { code: code!, base: code!.slice(0, 6), variant };
}

/** "ca0001v01.JPG" gives "CA0001V01". Only jpg, jpeg, png and webp files count. */
export function codeFromFilename(name: string): string | null {
  const file = name.split(/[\\/]/).pop() ?? "";
  if (!IMAGE_RE.test(file)) return null;
  return parseCode(file.replace(IMAGE_RE, ""))?.code ?? null;
}
