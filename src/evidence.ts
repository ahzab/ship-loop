import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
import { isTestFile } from "./risk.js";

/** The test an agent says proves one acceptance criterion. */
export interface Proof {
  file: string;
  test: string;
}

/** Claims keyed by the criterion's 1-based position in the issue. */
export type Proofs = Record<number, Proof>;

/** Reads `Proof 2: src/a.test.ts > escapes quotes` lines out of the agent's reply. */
export function parseProofs(reply: string): Proofs {
  const out: Proofs = {};
  for (const line of reply.split(/\r?\n/)) {
    const m = /^[\s*-]*Proof (\d+):\s*`?([^`>]+?)`?\s+>\s+(.+?)\s*$/.exec(line);
    if (m) out[Number(m[1])] = { file: m[2]!, test: m[3]!.replace(/^[`"]|[`"]$/g, "") };
  }
  return out;
}

/**
 * A claim counts only when the named test is really in a test file in this
 * checkout. That catches an invented test, not a test that proves too little:
 * the second is what the reviewer is for.
 */
export function proofHolds(root: string, p: Proof | undefined): p is Proof {
  if (!p || !p.test || !isTestFile(p.file)) return false;
  const path = resolve(root, p.file);
  if (!path.startsWith(resolve(root) + sep) || !existsSync(path) || !statSync(path).isFile()) return false;
  return readFileSync(path, "utf8").includes(p.test);
}
