import { fold } from "./translit.ts";

export interface SlugOptions {
  maxLength: number;
  separator: string;
  lowercase: boolean;
}

export const DEFAULTS: SlugOptions = {
  maxLength: 60,
  separator: "-",
  lowercase: true,
};

export const SEPARATORS = ["-", "_", ".", "~"] as const;

export function normalizeOptions(partial: Partial<SlugOptions> = {}): SlugOptions {
  const maxLength = partial.maxLength ?? DEFAULTS.maxLength;
  const separator = partial.separator ?? DEFAULTS.separator;
  const lowercase = partial.lowercase ?? DEFAULTS.lowercase;
  if (!Number.isInteger(maxLength) || maxLength < 8 || maxLength > 200) {
    throw new RangeError("maxLength must be an integer between 8 and 200");
  }
  if (!SEPARATORS.includes(separator as (typeof SEPARATORS)[number])) {
    throw new RangeError(`separator must be one of ${SEPARATORS.join(" ")}`);
  }
  return { maxLength, separator, lowercase };
}

export function slugWords(title: string, lowercase: boolean): string[] {
  return fold(title.trim())
    .split(/[^A-Za-z0-9]+/)
    .filter((word) => word.length > 0)
    .map((word) => (lowercase ? word.toLowerCase() : word));
}

function trimSeparators(value: string, separator: string): string {
  let out = value;
  while (out.startsWith(separator)) out = out.slice(separator.length);
  while (out.endsWith(separator)) out = out.slice(0, -separator.length);
  return out;
}

function joinWords(words: string[], options: SlugOptions): string {
  const { maxLength, separator } = options;
  let out = "";
  for (const word of words) {
    const candidate = out === "" ? word : `${out}${separator}${word}`;
    if (candidate.length <= maxLength) {
      out = candidate;
      continue;
    }
    if (out === "") {
      out = word.slice(0, maxLength);
    }
    break;
  }
  return trimSeparators(out, separator);
}

export function slugify(title: string, partial: Partial<SlugOptions> = {}): string {
  const options = normalizeOptions(partial);
  const words = slugWords(title, options.lowercase);
  if (words.length === 0) return "";
  return joinWords(words, options);
}

export function withSuffix(
  base: string,
  counter: number,
  partial: Partial<SlugOptions> = {},
): string {
  const { maxLength, separator } = normalizeOptions(partial);
  const suffix = `${separator}${counter}`;
  const trimmed = trimSeparators(base, separator);
  const room = maxLength - suffix.length;
  if (room <= 0) {
    return `${trimmed.slice(0, 1)}${suffix}`.slice(-maxLength);
  }
  const head = trimSeparators(trimmed.slice(0, room), separator);
  return `${head}${suffix}`;
}

export class SlugPool {
  private used: Map<string, number>;
  private options: SlugOptions;

  constructor(partial: Partial<SlugOptions> = {}) {
    this.options = normalizeOptions(partial);
    this.used = new Map();
  }

  take(title: string): string {
    const base = slugify(title, this.options) || "untitled";
    let candidate = base;
    let counter = 1;
    while (this.used.has(candidate)) {
      counter += 1;
      candidate = withSuffix(base, counter, this.options);
    }
    this.used.set(candidate, counter);
    return candidate;
  }

  get size(): number {
    return this.used.size;
  }

  has(slug: string): boolean {
    return this.used.has(slug);
  }
}
