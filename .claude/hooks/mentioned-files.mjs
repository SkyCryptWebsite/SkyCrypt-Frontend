#!/usr/bin/env node
// Prints the paths on stdin whose file name is in the session's transcripts. Reads each transcript once, because one grep
// per file took over two minutes for 500 files and made the Stop hook time out.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

const transcript = process.argv[2];
const subagents = transcript.replace(/\.jsonl$/, "");
const sources = [transcript];
if (existsSync(subagents)) {
  for (const entry of readdirSync(subagents, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) sources.push(join(entry.parentPath, entry.name));
  }
}

let left = readFileSync(0, "utf8").split("\n").filter(Boolean);
for (const source of sources) {
  const text = readFileSync(source);
  left = left.filter((path) => {
    if (!text.includes(basename(path))) return true;
    console.log(path);
    return false;
  });
}
