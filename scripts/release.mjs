#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VERSION_PATH = resolve(ROOT, 'VERSION');
const SW_PATH = resolve(ROOT, 'sw.js');
const APP_PATH = resolve(ROOT, 'app.js');
const CHANGELOG_PATH = resolve(ROOT, 'CHANGELOG.md');

function parseVersion(raw) {
  const match = raw.trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)$/);
  if (!match) {
    throw new Error(`Neplatná verze "${raw}". Očekávám formát X.Y (např. 1.0).`);
  }
  return { major: Number(match[1]), minor: Number(match[2]) };
}

function computeNextVersion(currentRaw, arg) {
  const cur = parseVersion(currentRaw);
  if (!arg || arg === 'minor') {
    return `${cur.major}.${cur.minor + 1}`;
  }
  if (arg === 'major') {
    return `${cur.major + 1}.0`;
  }
  const explicit = parseVersion(arg);
  return `${explicit.major}.${explicit.minor}`;
}

function todayPrague() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Prague',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

function collectReleaseNotes() {
  let range = 'HEAD';
  try {
    const lastTag = execFileSync('git', ['describe', '--tags', '--abbrev=0', '--match', 'v*'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
    if (lastTag) range = `${lastTag}..HEAD`;
  } catch {
    // No previous version tag; inspect recent commits instead.
    range = '-n 15';
  }

  try {
    const args = range.startsWith('-n')
      ? ['log', '-n', '15', '--pretty=format:%s']
      : ['log', range, '--pretty=format:%s'];
    const lines = execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' })
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('chore(digest):') && !s.startsWith('chore(release):'));
    if (lines.length > 0) {
      return lines.map((line) => `- ${line}`);
    }
  } catch {
    // Ignore git log failures outside a git worktree.
  }
  return ['- Úpravy a vylepšení aplikace'];
}

function replaceOrThrow(content, pattern, replacement, label) {
  if (!pattern.test(content)) {
    throw new Error(`Nepodařilo se najít ${label}`);
  }
  return content.replace(pattern, replacement);
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const bumpArg = args.find((a) => !a.startsWith('-'));

  const currentVersion = readFileSync(VERSION_PATH, 'utf8').trim();
  const nextVersion = computeNextVersion(currentVersion, bumpArg);
  const tag = `v${nextVersion}`;
  const notes = collectReleaseNotes();
  const entry = `## ${tag} (${todayPrague()})\n${notes.join('\n')}\n`;

  if (dryRun) {
    console.log(`[dry-run] ${currentVersion} -> ${nextVersion}`);
    console.log(entry);
    return;
  }

  const swNext = replaceOrThrow(
    readFileSync(SW_PATH, 'utf8'),
    /const CACHE_NAME = 'ai-daily-digest-v[^']+';/,
    `const CACHE_NAME = 'ai-daily-digest-${tag}';`,
    'CACHE_NAME v sw.js'
  );
  const appNext = replaceOrThrow(
    readFileSync(APP_PATH, 'utf8'),
    /const APP_VERSION = 'v[^']+';/,
    `const APP_VERSION = '${tag}';`,
    'APP_VERSION v app.js'
  );

  const changelogCurrent = readFileSync(CHANGELOG_PATH, 'utf8');
  const marker = '\n## ';
  const insertAt = changelogCurrent.indexOf(marker);
  const changelogNext =
    insertAt === -1
      ? `${changelogCurrent.trimEnd()}\n\n${entry}`
      : `${changelogCurrent.slice(0, insertAt + 1)}${entry}\n${changelogCurrent.slice(insertAt + 1)}`;

  writeFileSync(VERSION_PATH, `${nextVersion}\n`, 'utf8');
  writeFileSync(SW_PATH, swNext, 'utf8');
  writeFileSync(APP_PATH, appNext, 'utf8');
  writeFileSync(CHANGELOG_PATH, changelogNext, 'utf8');

  console.log(`Verze aktualizována: v${currentVersion} -> ${tag}`);
  console.log(`Další krok po lokální kontrole ("naostro"):`);
  console.log(`  git add VERSION sw.js app.js CHANGELOG.md && git commit -m "chore(release): ${tag}"`);
  console.log(`  git tag ${tag} && git push origin main --tags`);
}

main();
