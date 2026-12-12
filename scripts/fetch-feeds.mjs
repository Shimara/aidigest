#!/usr/bin/env node

// ============================================================================
// Follow Builders — Fetch Central Feeds (for Antigravity Cloud Automation)
// Fetches the 3 public JSON feeds into /tmp/fb-feeds.json (or stdout) and
// reports today's Prague date + feed stats cleanly.
// ============================================================================

import { writeFile } from 'node:fs/promises';

const FEED_X_URL = 'https://raw.githubusercontent.com/zarazhangrui/follow-builders/main/feed-x.json';
const FEED_PODCASTS_URL = 'https://raw.githubusercontent.com/zarazhangrui/follow-builders/main/feed-podcasts.json';
const FEED_BLOGS_URL = 'https://raw.githubusercontent.com/zarazhangrui/follow-builders/main/feed-blogs.json';

const OUT_PATH = process.argv[2] || '/tmp/fb-feeds.json';

function getTodayPrague() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Prague',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) return null;
  return res.json();
}

async function main() {
  const date = getTodayPrague();
  const [feedX, feedPodcasts, feedBlogs] = await Promise.all([
    fetchJson(FEED_X_URL),
    fetchJson(FEED_PODCASTS_URL),
    fetchJson(FEED_BLOGS_URL)
  ]);

  const payload = {
    date,
    fetchedAt: new Date().toISOString(),
    stats: {
      xBuilders: feedX?.x?.length || 0,
      totalTweets: (feedX?.x || []).reduce((sum, b) => sum + (b.tweets?.length || 0), 0),
      podcastEpisodes: feedPodcasts?.podcasts?.length || 0,
      blogPosts: feedBlogs?.blogs?.length || 0
    },
    x: feedX?.x || [],
    blogs: feedBlogs?.blogs || [],
    podcasts: feedPodcasts?.podcasts || []
  };

  await writeFile(OUT_PATH, JSON.stringify(payload, null, 2), 'utf-8');
  console.log(JSON.stringify({ status: 'ok', outPath: OUT_PATH, date, stats: payload.stats }, null, 2));
}

main().catch((err) => {
  console.error(JSON.stringify({ status: 'error', message: err.message }));
  process.exit(1);
});
