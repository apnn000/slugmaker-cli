#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { SlugPool, normalizeOptions } from "./slug.ts";

export class UsageError extends Error {}

export interface CliOptions {
  titles: string[];
  maxLength: number;
  separator: string;
  keepCase: boolean;
  json: boolean;
}

const USAGE = `usage: slugify <title...> [options]

options:
  --max <n>      slug length cap, 8..200 (default 60)
  --sep <char>   separator: - _ . ~ (default -)
  --keep-case    keep letter case, folding still runs
  --json         print a JSON array instead of lines
  -h, --help     print this message`;

function applyValue(options: CliOptions, flag: string, value: string): void {
  if (flag === "--max") {
    const parsed = Number(value);
    if (!Number.isInteger(parsed)) {
      throw new UsageError(`--max expects an integer, got ${value}`);
    }
    options.maxLength = parsed;
    return;
  }
  options.separator = value;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    titles: [],
    maxLength: 60,
    separator: "-",
    keepCase: false,
    json: false,
  };
  let index = 0;
  while (index < argv.length) {
    const arg = argv[index];
    if (arg === "--max" || arg === "--sep") {
      const value = argv[index + 1];
      if (value === undefined) throw new UsageError(`${arg} needs a value`);
      applyValue(options, arg, value);
      index += 2;
      continue;
    }
    if (arg.startsWith("--max=") || arg.startsWith("--sep=")) {
      const split = arg.indexOf("=");
      applyValue(options, arg.slice(0, split), arg.slice(split + 1));
      index += 1;
      continue;
    }
    if (arg === "--keep-case") {
      options.keepCase = true;
      index += 1;
      continue;
    }
    if (arg === "--json") {
      options.json = true;
      index += 1;
      continue;
    }
    if (arg.startsWith("-") && arg !== "-") {
      throw new UsageError(`unknown flag ${arg}`);
    }
    options.titles.push(arg);
    index += 1;
  }
  return options;
}

function readTitles(stdinText: () => string): string[] {
  return stdinText()
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function run(argv: string[], stdinText: () => string): number {
  if (argv.includes("-h") || argv.includes("--help")) {
    console.log(USAGE);
    return 0;
  }

  let options: CliOptions;
  try {
    options = parseArgs(argv);
    normalizeOptions({
      maxLength: options.maxLength,
      separator: options.separator,
      lowercase: !options.keepCase,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`slugify: ${message}`);
    return 1;
  }

  const titles = options.titles.length > 0 ? options.titles : readTitles(stdinText);
  if (titles.length === 0) {
    console.error("slugify: no titles given");
    return 2;
  }

  const pool = new SlugPool({
    maxLength: options.maxLength,
    separator: options.separator,
    lowercase: !options.keepCase,
  });
  const slugs = titles.map((title) => pool.take(title));

  if (options.json) {
    console.log(JSON.stringify(slugs, null, 2));
  } else {
    for (const slug of slugs) {
      console.log(slug);
    }
  }
  return 0;
}

const entry = process.argv[1];
const isMain = entry !== undefined && import.meta.url === pathToFileURL(entry).href;
if (isMain) {
  process.exitCode = run(process.argv.slice(2), () => readFileSync(0, "utf8"));
}
