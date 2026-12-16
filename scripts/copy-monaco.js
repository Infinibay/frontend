#!/usr/bin/env node
/**
 * Copies self-hosted Monaco Editor static assets from
 * `node_modules/monaco-editor/min/vs` into `public/monaco/vs` so
 * `@monaco-editor/react` loads 100% locally offline without relying on
 * external CDNs (such as cdn.jsdelivr.net).
 */
const fs = require('fs');
const path = require('path');

const frontendRoot = path.resolve(__dirname, '..');
const sourceDir = path.join(frontendRoot, 'node_modules', 'monaco-editor', 'min', 'vs');
const targetDir = path.join(frontendRoot, 'public', 'monaco', 'vs');

if (!fs.existsSync(sourceDir)) {
  console.log('[copy-monaco] node_modules/monaco-editor/min/vs not found — skipping local copy.');
  process.exit(0);
}

fs.mkdirSync(path.dirname(targetDir), { recursive: true });
fs.rmSync(targetDir, { recursive: true, force: true });
fs.cpSync(sourceDir, targetDir, { recursive: true });
console.log(`[copy-monaco] Copied Monaco assets to ${path.relative(frontendRoot, targetDir)}`);
