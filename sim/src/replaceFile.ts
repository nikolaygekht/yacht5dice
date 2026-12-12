// Boundary: a file written whole or not at all — the measured tables are worth more than any one run
// (CODEX-REVIEW, file integrity). The new text goes to a sibling, is read back and compared, and
// only then renamed over the old file; on any failure the sibling is removed and the old file stays
// as it was. The file operations are an argument, so a test can make one of them fail.
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';

export interface FileIO {
  write(path: string, text: string): void;
  read(path: string): string;
  rename(from: string, to: string): void;
  remove(path: string): void;
}

export const NODE_IO: FileIO = {
  write: (path, text) => writeFileSync(path, text),
  read: (path) => readFileSync(path, 'utf8'),
  rename: (from, to) => renameSync(from, to),
  remove: (path) => rmSync(path, { force: true }),
};

export function replaceFile(path: string, text: string, io: FileIO = NODE_IO): void {
  const sibling = `${path}.new`;
  try {
    io.write(sibling, text);
    if (io.read(sibling) !== text) throw new Error(`${sibling} did not read back as written`);
    io.rename(sibling, path);
  } catch (error) {
    io.remove(sibling);
    throw error;
  }
}
