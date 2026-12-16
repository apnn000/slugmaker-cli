# slugmaker-cli

Turn titles into URL slugs. The fold step maps accents and a few
non-decomposing letters to ASCII, punctuation is dropped, length is
capped on word boundaries, and repeats inside one run get numeric
suffixes.

## Quick start

```sh
node --experimental-strip-types src/cli.ts "Hello World" --max 40
```

```
hello-world
```

With no title on the command line the tool reads stdin, one title per
line:

```sh
printf '\u00dcber Stra\u00dfe\nR\u00e9sum\u00e9 2024\n' | node --experimental-strip-types src/cli.ts
```

```
uber-strasse
resume-2024
```

## Flags

| Flag | Default | Notes |
| --- | --- | --- |
| `--max <n>` | `60` | Cap in characters, 8..200. Cut on a word boundary when possible. |
| `--sep <char>` | `-` | One of `-`, `_`, `.`, `~`. |
| `--keep-case` | off | Folding still runs; case is left alone. |
| `--json` | off | Emit a JSON array instead of one slug per line. |
| `-h`, `--help` | | Print usage and exit 0. |

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Slugs printed |
| `1` | Bad flag or out-of-range value |
| `2` | No titles on argv and nothing on stdin |

## Collisions

The pool lives for one run, so a repeated title gets `-2`, `-3`, and so
on, and the suffix counts against `--max`.

```sh
node --experimental-strip-types src/cli.ts "Hello World" "Hello World"
```

```
hello-world
hello-world-2
```

## Development

```sh
git clone https://github.com/apnn000/slugmaker-cli
npm test
```

Sources are erasable TypeScript with no build step and no npm
dependency; tests run through `node:test` on the stripped files.
