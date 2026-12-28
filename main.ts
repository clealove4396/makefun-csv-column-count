// Count CSV fields per line by the brief's scanner.
// Only three bytes matter: comma (44), double-quote (34) and LF (10).
// All are ASCII, and UTF-8 multi-byte sequences never contain ASCII
// bytes, so scanning the raw bytes is exact for any valid UTF-8 input
// (BOM, NUL, emoji, look-alike commas/quotes are just other bytes).
//
// Scanner, per line (flag starts off each line):
//   - a double-quote toggles the in-quotes flag, EXCEPT a double-quote
//     immediately followed by another double-quote while inside quotes
//     consumes both as one literal quote and leaves the flag on;
//   - a comma while the flag is off ends a field.
// Field count = outside-quote commas + 1, so an empty line counts 1.
// A line ends at LF and nowhere else; every line, the last included,
// ends with LF and no further line follows it.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const COMMA = 44;
const QUOTE = 34;
const LF = 10;

// The server harness mounts /input and /output; grade-local's process
// driver passes MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR instead.
const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

for (const name of readdirSync(inputDir)) {
  const data = readFileSync(inputDir + "/" + name);
  const counts: number[] = [];
  const length = data.length;
  let fields = 1;
  let inQuotes = false;
  for (let i = 0; i < length; i++) {
    const byte = data[i];
    if (byte === LF) {
      counts.push(fields);
      fields = 1;
      inQuotes = false;
    } else if (byte === QUOTE) {
      if (inQuotes && data[i + 1] === QUOTE) {
        i++; // doubled quote inside quotes: literal, flag stays on
      } else {
        inQuotes = !inQuotes;
      }
    } else if (byte === COMMA && !inQuotes) {
      fields++;
    }
  }
  const out = counts.length === 0 ? "" : counts.join("\n") + "\n";
  writeFileSync(outputDir + "/" + name.slice(0, -3) + ".out", out);
}
