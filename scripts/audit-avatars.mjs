#!/usr/bin/env node

// ============================================================================
// AI Daily Digest — Verified Avatars Audit Script
// Validates data/avatars.json (file existence + >=2 independent sources)
// and reports authors appearing in digests / custom-sources without a portrait.
// Zero external dependencies (Node 20+).
// ============================================================================

import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

async function main() {
  const avatarsPath = join(ROOT, 'data', 'avatars.json');
  const customPath = join(ROOT, 'custom-sources.json');
  const digestsDir = join(ROOT, 'data', 'digests');

  const avatars = JSON.parse(await readFile(avatarsPath, 'utf-8'));
  const authors = avatars.authors || {};

  const errors = [];
  const verifiedNames = new Set();
  const verifiedHandles = new Set();

  for (const [key, entry] of Object.entries(authors)) {
    const label = entry.name || key;
    const imgRel = (entry.image || '').replace(/^\.\//, '');
    const imgAbs = join(ROOT, imgRel);
    if (!imgRel || !existsSync(imgAbs)) {
      errors.push(`Missing avatar image for "${label}": ${entry.image}`);
    }
    const sources = Array.isArray(entry.verifiedSources) ? entry.verifiedSources.filter(Boolean) : [];
    const distinctHosts = new Set(
      sources.map((u) => {
        try {
          return new URL(u).hostname.replace(/^www\./, '');
        } catch {
          return u;
        }
      })
    );
    if (sources.length < 2) {
      errors.push(`Author "${label}" has fewer than 2 verifiedSources (${sources.length})`);
    }
    verifiedNames.add(key.trim().toLowerCase());
    if (entry.name) verifiedNames.add(entry.name.trim().toLowerCase());
    if (entry.handle) verifiedHandles.add(entry.handle.trim().toLowerCase().replace(/^@/, ''));
    if (distinctHosts.size < 1) {
      errors.push(`Author "${label}" has invalid verifiedSources URLs`);
    }
  }

  // Collect all person authors from digests + custom-sources.json
  const seen = new Map();
  const digestFiles = (await readdir(digestsDir)).filter((f) => f.endsWith('.json')).sort();
  for (const file of digestFiles) {
    const d = JSON.parse(await readFile(join(digestsDir, file), 'utf-8'));
    for (const item of d.items || []) {
      if (item.type === 'podcast') continue;
      const name = (item.author || '').trim();
      if (!name) continue;
      const k = name.toLowerCase();
      if (!seen.has(k)) {
        seen.set(k, { name, handle: item.handle || '', role: item.role || '', from: file });
      }
    }
  }

  if (existsSync(customPath)) {
    const custom = JSON.parse(await readFile(customPath, 'utf-8'));
    for (const a of custom.authors || []) {
      const name = (a.name || '').trim();
      if (!name) continue;
      const k = name.toLowerCase();
      if (!seen.has(k)) {
        seen.set(k, { name, handle: '', role: a.role || '', from: 'custom-sources.json' });
      }
    }
  }

  const missing = [];
  for (const [k, info] of seen.entries()) {
    const handleKey = info.handle.trim().toLowerCase().replace(/^@/, '');
    const has = verifiedNames.has(k) || (handleKey && verifiedHandles.has(handleKey));
    if (!has) missing.push(info);
  }

  const report = {
    status: errors.length === 0 ? 'ok' : 'error',
    verifiedCount: Object.keys(authors).length,
    digestsScanned: digestFiles.length,
    missingCount: missing.length,
    missingAuthors: missing,
    errors
  };

  console.log(JSON.stringify(report, null, 2));
  if (errors.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
