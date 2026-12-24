import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST_DIR = join(process.cwd(), 'dist');
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_ENTRY_GZIP_BYTES = 180 * 1024;
const FORBIDDEN_EXTENSIONS = ['.onnx', '.wasm', '.traineddata'];

function walkFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

const files = walkFiles(DIST_DIR);
const failures = [];
let largestFile = { path: '', bytes: 0 };

for (const filePath of files) {
  const relPath = relative(DIST_DIR, filePath).replaceAll('\\', '/');
  const size = statSync(filePath).size;

  if (size > largestFile.bytes) {
    largestFile = { path: relPath, bytes: size };
  }

  if (size > MAX_FILE_BYTES) {
    failures.push(`File exceeds 20 MiB limit: ${relPath} (${(size / (1024 * 1024)).toFixed(2)} MiB)`);
  }

  const lower = relPath.toLowerCase();
  for (const ext of FORBIDDEN_EXTENSIONS) {
    if (lower.endsWith(ext)) {
      failures.push(`Forbidden ML asset in dist/: ${relPath}`);
    }
  }
}

const indexHtmlPath = join(DIST_DIR, 'index.html');
const indexHtml = readFileSync(indexHtmlPath, 'utf8');
const entryScriptMatches = [...indexHtml.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g)];
let entryGzipTotal = 0;

for (const match of entryScriptMatches) {
  const src = match[1];
  if (!src || src.startsWith('http://') || src.startsWith('https://')) {
    continue;
  }
  const normalized = src.replace(/^\//, '');
  const chunkPath = join(DIST_DIR, normalized);
  const raw = readFileSync(chunkPath);
  const gzipped = gzipSync(raw, { level: 9 }).length;
  entryGzipTotal += gzipped;
}

if (entryGzipTotal > MAX_ENTRY_GZIP_BYTES) {
  failures.push(
    `Initial entry JS gzipped exceeds 180 KB: ${(entryGzipTotal / 1024).toFixed(2)} KB`,
  );
}

if (failures.length > 0) {
  for (const msg of failures) {
    console.error(`ERROR: ${msg}`);
  }
  process.exit(1);
}

console.log(
  `dist audit passed: ${files.length} files, largest=${largestFile.path} (${(largestFile.bytes / 1024).toFixed(1)} KB), entry_js_gzip=${(entryGzipTotal / 1024).toFixed(1)} KB`,
);
