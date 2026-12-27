// Balanced brackets checker.
//
// Reads the single .in file in the input directory and writes one
// verdict per line to the matching .out file in the output directory.
// Only the six ASCII bracket bytes count; every other byte (including
// the bytes of multi-byte UTF-8 characters, quotes and backslashes)
// is ignored. A line ends at LF and nowhere else, so other Unicode
// separators stay inside their line. Working on raw bytes makes all
// of that automatic: no bracket byte can hide inside a multi-byte
// UTF-8 sequence, and no separator is ever mistaken for a newline.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Byte values of the characters that matter.
const LF = 10;
const OPEN_PAREN = 40; // (
const CLOSE_PAREN = 41; // )
const OPEN_BRACKET = 91; // [
const CLOSE_BRACKET = 93; // ]
const OPEN_BRACE = 123; // {
const CLOSE_BRACE = 125; // }

function main(): void {
  const names = readdirSync(inputDir).filter((name) => name.endsWith(".in"));
  if (names.length !== 1) {
    throw new Error(`expected exactly one .in file, found ${names.length}`);
  }
  const inputName = names[0];
  const data = readFileSync(join(inputDir, inputName));

  const verdicts: string[] = [];
  // Openers seen so far on the current line, innermost last. Depth
  // can never pass the number of bytes in the file, so one fixed
  // buffer indexed by depth never grows and deep nests (the rules
  // allow 10,800 open at once) cost no allocation and no recursion.
  const stack = new Uint8Array(data.length);
  let depth = 0;
  let balanced = true;
  // Whether any byte has been seen since the last LF, so a final
  // line without its LF still gets a verdict and an empty file
  // (no lines at all) writes an empty answer.
  let lineHasBytes = false;

  for (let i = 0; i < data.length; i++) {
    const byte = data[i];
    if (byte === LF) {
      verdicts.push(balanced && depth === 0 ? "true" : "false");
      depth = 0;
      balanced = true;
      lineHasBytes = false;
      continue;
    }
    lineHasBytes = true;
    if (!balanced) {
      // The verdict for this line is already false; nothing later on
      // it can change that, so jump straight to its LF.
      const nextLf = data.indexOf(LF, i);
      if (nextLf === -1) {
        break;
      }
      i = nextLf - 1;
      continue;
    }
    if (byte === OPEN_PAREN || byte === OPEN_BRACKET || byte === OPEN_BRACE) {
      stack[depth++] = byte;
    } else if (
      byte === CLOSE_PAREN ||
      byte === CLOSE_BRACKET ||
      byte === CLOSE_BRACE
    ) {
      const opener = depth > 0 ? stack[--depth] : 0;
      const matches =
        (byte === CLOSE_PAREN && opener === OPEN_PAREN) ||
        (byte === CLOSE_BRACKET && opener === OPEN_BRACKET) ||
        (byte === CLOSE_BRACE && opener === OPEN_BRACE);
      if (!matches) {
        balanced = false;
      }
    }
    // Every other byte is ignored entirely.
  }
  if (lineHasBytes) {
    verdicts.push(balanced && depth === 0 ? "true" : "false");
  }

  mkdirSync(outputDir, { recursive: true });
  const outputName = inputName.slice(0, -".in".length) + ".out";
  writeFileSync(
    join(outputDir, outputName),
    verdicts.length === 0 ? "" : verdicts.join("\n") + "\n",
  );
}

main();
