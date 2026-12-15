#!/usr/bin/env node

// ============================================================================
// Follow Builders — Fetch Central + Custom Feeds (Antigravity Cloud Automation)
// Fetches the 3 central public JSON feeds PLUS custom RSS/Atom/YouTube feeds
// declared in custom-sources.json into /tmp/fb-feeds.json.
// Zero external dependencies (Node 20+).
// ============================================================================

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = join(__dirname, '..');
const CUSTOM_SOURCES_PATH = join(ROOT_DIR, 'custom-sources.json');

const CENTRAL_REPO = 'zarazhangrui/follow-builders';
const CENTRAL_FILES = {
  x: 'feed-x.json',
  podcasts: 'feed-podcasts.json',
  blogs: 'feed-blogs.json'
};

const OUT_PATH = process.argv[2] || '/tmp/fb-feeds.json';
const LOOKBACK_HOURS = Number(process.env.CUSTOM_LOOKBACK_HOURS || 48);

function getTodayPrague() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Prague',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

async function fetchJsonWithHeaders(url, headers = {}) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'AI-Daily-Digest-Fetcher/1.0', ...headers },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status} from ${url}` };
    return { ok: true, data: await res.json() };
  } catch (err) {
    return { ok: false, error: `${err?.message || 'fetch failed'} (${url})` };
  }
}

async function fetchCentralFeed(filename) {
  const errors = [];

  // 1. Direct raw.githubusercontent.com
  const rawUrl = `https://raw.githubusercontent.com/${CENTRAL_REPO}/main/${filename}`;
  const direct = await fetchJsonWithHeaders(rawUrl);
  if (direct.ok) return { data: direct.data, via: 'raw.githubusercontent.com', errors };
  errors.push(direct.error);

  // 2. Authenticated GitHub CLI (works when raw.githubusercontent.com is blocked and only api.github.com is allowlisted)
  try {
    const { stdout } = await execFileAsync(
      'gh',
      ['api', `repos/${CENTRAL_REPO}/contents/${filename}`, '-H', 'Accept: application/vnd.github.raw+json'],
      { maxBuffer: 20 * 1024 * 1024, timeout: 15000 }
    );
    return { data: JSON.parse(stdout), via: 'gh-api', errors };
  } catch (err) {
    errors.push(`gh api failed for ${filename}: ${err?.message || 'unknown error'}`);
  }

  // 3. Direct api.github.com fallback (if gh is unavailable)
  const apiUrl = `https://api.github.com/repos/${CENTRAL_REPO}/contents/${filename}`;
  const apiRes = await fetchJsonWithHeaders(apiUrl, { Accept: 'application/vnd.github.raw+json' });
  if (apiRes.ok) return { data: apiRes.data, via: 'api.github.com', errors };
  errors.push(apiRes.error);

  return { data: null, via: null, errors };
}

async function fetchText(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'AI-Daily-Digest-Fetcher/1.0' },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

// -- Lightweight RSS 2.0 + Atom XML Parser (zero deps) -----------------------

function decodeEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function stripHtml(html = '') {
  return decodeEntities(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<form[\s\S]*?<\/form>/gi, ' ')
    .replace(/<\/(p|div|h[1-6]|li|br|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractTag(block, tag) {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? decodeEntities(m[1]).trim() : '';
}

function extractAtomLink(block) {
  const alt = block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (alt) return decodeEntities(alt[1]).trim();
  const any = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  return any ? decodeEntities(any[1]).trim() : '';
}

function parseFeedXml(xml) {
  const entries = [];

  // RSS 2.0 <item>
  const rssItems = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const item of rssItems) {
    const title = extractTag(item, 'title');
    const url = extractTag(item, 'link');
    const pubDate = extractTag(item, 'pubDate') || extractTag(item, 'dc:date');
    const contentRaw =
      extractTag(item, 'content:encoded') ||
      extractTag(item, 'description') ||
      '';
    const content = stripHtml(contentRaw).slice(0, 8000);
    if (title && url) {
      entries.push({ title, url, publishedAt: pubDate || null, content });
    }
  }

  if (entries.length > 0) return entries;

  // Atom / YouTube <entry>
  const atomEntries = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  for (const entry of atomEntries) {
    const title = extractTag(entry, 'title');
    const url = extractAtomLink(entry);
    const pubDate = extractTag(entry, 'published') || extractTag(entry, 'updated');
    const contentRaw =
      extractTag(entry, 'content') ||
      extractTag(entry, 'media:description') ||
      extractTag(entry, 'summary') ||
      '';
    const content = stripHtml(contentRaw).slice(0, 8000);
    if (title && url) {
      entries.push({ title, url, publishedAt: pubDate || null, content });
    }
  }

  return entries;
}

async function fetchCustomSources() {
  if (!existsSync(CUSTOM_SOURCES_PATH)) {
    return { wishlist: [], articles: [], webSources: [], errors: [] };
  }

  const raw = JSON.parse(await readFile(CUSTOM_SOURCES_PATH, 'utf-8'));
  const wishlist = (raw.wishlist || []).filter((x) => typeof x === 'string' && x.trim().length > 0);
  const authors = raw.authors || [];
  const cutoffMs = Date.now() - LOOKBACK_HOURS * 60 * 60 * 1000;

  const articles = [];
  const webSources = [];
  const errors = [];

  for (const author of authors) {
    for (const src of author.sources || []) {
      if (src.type === 'rss' || src.type === 'atom' || src.type === 'youtube') {
        const xml = await fetchText(src.url);
        if (!xml) {
          errors.push(`Failed to fetch custom feed for ${author.name}: ${src.url}`);
          continue;
        }
        const parsed = parseFeedXml(xml);
        for (const item of parsed) {
          const ts = item.publishedAt ? Date.parse(item.publishedAt) : NaN;
          if (!Number.isNaN(ts) && ts >= cutoffMs) {
            articles.push({
              source: 'custom',
              contentType: src.type === 'youtube' ? 'podcast' : 'blog',
              author: author.name,
              role: author.role || '',
              sourceLabel: src.label || author.name,
              title: item.title,
              url: item.url,
              publishedAt: new Date(ts).toISOString(),
              content: item.content
            });
          }
        }
      } else if (src.type === 'web') {
        webSources.push({
          author: author.name,
          role: author.role || '',
          label: src.label || author.name,
          url: src.url
        });
      }
    }
  }

  return { wishlist, articles, webSources, errors };
}

async function main() {
  const date = getTodayPrague();
  const [resX, resPodcasts, resBlogs, custom] = await Promise.all([
    fetchCentralFeed(CENTRAL_FILES.x),
    fetchCentralFeed(CENTRAL_FILES.podcasts),
    fetchCentralFeed(CENTRAL_FILES.blogs),
    fetchCustomSources()
  ]);

  const feedX = resX.data;
  const feedPodcasts = resPodcasts.data;
  const feedBlogs = resBlogs.data;

  const centralErrors = [];
  if (!feedX) centralErrors.push({ feed: CENTRAL_FILES.x, errors: resX.errors });
  if (!feedPodcasts) centralErrors.push({ feed: CENTRAL_FILES.podcasts, errors: resPodcasts.errors });
  if (!feedBlogs) centralErrors.push({ feed: CENTRAL_FILES.blogs, errors: resBlogs.errors });

  const payload = {
    date,
    fetchedAt: new Date().toISOString(),
    stats: {
      xBuilders: feedX?.x?.length || 0,
      totalTweets: (feedX?.x || []).reduce((sum, b) => sum + (b.tweets?.length || 0), 0),
      podcastEpisodes: feedPodcasts?.podcasts?.length || 0,
      blogPosts: feedBlogs?.blogs?.length || 0,
      customArticles: custom.articles.length,
      customWishlistCount: custom.wishlist.length
    },
    centralSources: {
      x: resX.via,
      podcasts: resPodcasts.via,
      blogs: resBlogs.via
    },
    centralErrors,
    x: feedX?.x || [],
    blogs: feedBlogs?.blogs || [],
    podcasts: feedPodcasts?.podcasts || [],
    customArticles: custom.articles,
    customWishlist: custom.wishlist,
    customWebSources: custom.webSources,
    customErrors: custom.errors
  };

  await writeFile(OUT_PATH, JSON.stringify(payload, null, 2), 'utf-8');

  if (centralErrors.length > 0) {
    console.error(JSON.stringify({ status: 'error', outPath: OUT_PATH, date, stats: payload.stats, centralErrors }, null, 2));
    process.exit(1);
  }

  console.log(JSON.stringify({ status: 'ok', outPath: OUT_PATH, date, centralSources: payload.centralSources, stats: payload.stats }, null, 2));
}

main().catch((err) => {
  console.error(JSON.stringify({ status: 'error', message: err.message }));
  process.exit(1);
});
