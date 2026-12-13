#!/usr/bin/env node

// ============================================================================
// Follow Builders — Fetch Central + Custom Feeds (Antigravity Cloud Automation)
// Fetches the 3 central public JSON feeds PLUS custom RSS/Atom/YouTube feeds
// declared in custom-sources.json into /tmp/fb-feeds.json.
// Zero external dependencies (Node 20+).
// ============================================================================

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = join(__dirname, '..');
const CUSTOM_SOURCES_PATH = join(ROOT_DIR, 'custom-sources.json');

const FEED_X_URL = 'https://raw.githubusercontent.com/zarazhangrui/follow-builders/main/feed-x.json';
const FEED_PODCASTS_URL = 'https://raw.githubusercontent.com/zarazhangrui/follow-builders/main/feed-podcasts.json';
const FEED_BLOGS_URL = 'https://raw.githubusercontent.com/zarazhangrui/follow-builders/main/feed-blogs.json';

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

async function fetchJson(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchText(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'AI-Daily-Digest-Fetcher/1.0' }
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
  const [feedX, feedPodcasts, feedBlogs, custom] = await Promise.all([
    fetchJson(FEED_X_URL),
    fetchJson(FEED_PODCASTS_URL),
    fetchJson(FEED_BLOGS_URL),
    fetchCustomSources()
  ]);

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
    x: feedX?.x || [],
    blogs: feedBlogs?.blogs || [],
    podcasts: feedPodcasts?.podcasts || [],
    customArticles: custom.articles,
    customWishlist: custom.wishlist,
    customWebSources: custom.webSources,
    customErrors: custom.errors
  };

  await writeFile(OUT_PATH, JSON.stringify(payload, null, 2), 'utf-8');
  console.log(JSON.stringify({ status: 'ok', outPath: OUT_PATH, date, stats: payload.stats }, null, 2));
}

main().catch((err) => {
  console.error(JSON.stringify({ status: 'error', message: err.message }));
  process.exit(1);
});
