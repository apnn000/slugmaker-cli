// Character folding for the slug pipeline. NFKD covers most Latin
// diacritics; the table below handles letters that do not decompose.

export const SPECIAL_FOLDS: Record<string, string> = {
  "\u00df": "ss",
  "\u00e6": "ae",
  "\u00f8": "o",
  "\u0153": "oe",
  "\u0111": "d",
  "\u00f0": "d",
  "\u0142": "l",
  "\u00fe": "th",
  "&": " and ",
  "@": " at ",
  "%": " percent ",
  "+": " plus ",
};

const COMBINING = /[\u0300-\u036f]/g;

export function foldSpecials(input: string): string {
  let out = "";
  for (const ch of input) {
    out += SPECIAL_FOLDS[ch] ?? SPECIAL_FOLDS[ch.toLowerCase()] ?? ch;
  }
  return out;
}

export function stripMarks(input: string): string {
  return input.normalize("NFKD").replace(COMBINING, "");
}

export function fold(input: string): string {
  return stripMarks(foldSpecials(input));
}
