// ============================================================================
// AI Daily Digest — X/Twitter-style PWA Client
// Default language: Czech (CS), per-post EN toggle, day-by-day history,
// and Private GitHub Gist sync for cross-device bookmarks.
// ============================================================================

const STORAGE_KEYS = {
  theme: 'fb_theme',
  dataBase: 'fb_data_base',
  legacySaved: 'fb_saved_ids',
  bookmarks: 'fb_bookmarks_v2',
  gistToken: 'fb_gist_token',
  gistId: 'fb_gist_id',
  gistLastSync: 'fb_gist_last_sync'
};

const APP_VERSION = 'v1.1';
const REPO_OWNER = 'Shimara';
const REPO_NAME = 'aidigest';
const CUSTOM_SOURCES_FILE = 'custom-sources.json';

const GIST_FILENAME = 'ai-daily-digest-bookmarks.json';
const GIST_DESCRIPTION = 'AI Daily Digest — Private Bookmarks Sync';
const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000;

const AVATAR_PALETTE = [
  '#1d9bf0', '#7856ff', '#00ba7c', '#f91880',
  '#ff7a00', '#0ea5e9', '#8b5cf6', '#14b8a6',
  '#e11d48', '#2563eb'
];

function loadLocalBookmarks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.bookmarks);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        items: parsed.items && typeof parsed.items === 'object' ? parsed.items : {},
        deleted: parsed.deleted && typeof parsed.deleted === 'object' ? parsed.deleted : {}
      };
    }
  } catch {
    // ignore corrupt storage
  }
  return { items: {}, deleted: {} };
}

const state = {
  index: null,
  currentDate: null,
  digest: null,
  activeTab: 'all',
  searchQuery: '',
  highlightsLang: 'cs',
  itemLangs: new Map(), // itemId -> 'cs' | 'en'
  bookmarks: loadLocalBookmarks(),
  dataBase: localStorage.getItem(STORAGE_KEYS.dataBase) || './data',
  gistToken: localStorage.getItem(STORAGE_KEYS.gistToken) || '',
  gistId: localStorage.getItem(STORAGE_KEYS.gistId) || '',
  lastSyncAt: localStorage.getItem(STORAGE_KEYS.gistLastSync) || '',
  syncState: 'idle', // idle | syncing | ok | error
  syncError: '',
  syncTimer: null,
  lastFocusSyncMs: 0,
  canPushRepo: false,
  avatars: {
    byName: new Map(),
    byHandle: new Map()
  }
};

// -- DOM Helpers -------------------------------------------------------------

const $ = (sel) => document.querySelector(sel);

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarColor(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

function formatDateLong(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const formatted = new Intl.DateTimeFormat('cs-CZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(dt);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function formatDateShort(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const rawWeekday = new Intl.DateTimeFormat('cs-CZ', { weekday: 'short' }).format(dt);
  const weekday = rawWeekday.charAt(0).toUpperCase() + rawWeekday.slice(1);
  const currentYear = new Date().getFullYear();
  return y === currentYear ? `${weekday} ${d}. ${m}.` : `${weekday} ${d}. ${m}. ${y}`;
}

function formatTimestamp(iso) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return new Intl.DateTimeFormat('cs-CZ', {
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(dt);
}

function getCleanLinkLabel(link) {
  if (link.label) return link.label;
  try {
    const u = new URL(link.url);
    return u.hostname.replace(/^www\./, '') + (u.pathname.length > 1 ? u.pathname.slice(0, 24) : '');
  } catch {
    return 'Odkaz';
  }
}

// -- Bookmarks Storage & Private GitHub Gist Sync ----------------------------

function saveLocalBookmarks() {
  localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(state.bookmarks));
}

function migrateLegacySavedIds() {
  const legacyRaw = localStorage.getItem(STORAGE_KEYS.legacySaved);
  if (!legacyRaw || !state.digest) return;
  try {
    const ids = JSON.parse(legacyRaw);
    if (!Array.isArray(ids) || ids.length === 0) {
      localStorage.removeItem(STORAGE_KEYS.legacySaved);
      return;
    }
    const now = Date.now();
    let changed = false;
    for (const id of ids) {
      if (!state.bookmarks.items[id] && !state.bookmarks.deleted[id]) {
        const match = (state.digest.items || []).find((i) => i.id === id);
        if (match) {
          state.bookmarks.items[id] = { ...match, date: state.currentDate, savedAt: now };
          changed = true;
        }
      }
    }
    if (changed) saveLocalBookmarks();
    localStorage.removeItem(STORAGE_KEYS.legacySaved);
  } catch {
    localStorage.removeItem(STORAGE_KEYS.legacySaved);
  }
}

function isBookmarked(id) {
  return Boolean(state.bookmarks.items[id]);
}

function toggleBookmark(item) {
  const now = Date.now();
  if (state.bookmarks.items[item.id]) {
    delete state.bookmarks.items[item.id];
    state.bookmarks.deleted[item.id] = now;
  } else {
    state.bookmarks.items[item.id] = {
      ...item,
      date: item.date || state.currentDate,
      savedAt: now
    };
    delete state.bookmarks.deleted[item.id];
  }
  saveLocalBookmarks();
  scheduleGistSync();
}

function mergeBookmarkStores(localStore, remoteStore) {
  const now = Date.now();
  const merged = { items: {}, deleted: {} };
  const allIds = new Set([
    ...Object.keys(localStore.items || {}),
    ...Object.keys(localStore.deleted || {}),
    ...Object.keys(remoteStore.items || {}),
    ...Object.keys(remoteStore.deleted || {})
  ]);

  for (const id of allIds) {
    const lItem = localStore.items?.[id];
    const rItem = remoteStore.items?.[id];
    const lSaved = Number(lItem?.savedAt || 0);
    const rSaved = Number(rItem?.savedAt || 0);
    const bestSaved = Math.max(lSaved, rSaved);

    const lDel = Number(localStore.deleted?.[id] || 0);
    const rDel = Number(remoteStore.deleted?.[id] || 0);
    const bestDel = Math.max(lDel, rDel);

    if (bestSaved > bestDel && (lItem || rItem)) {
      merged.items[id] = lSaved >= rSaved ? (lItem || rItem) : (rItem || lItem);
    } else if (bestDel > 0 && now - bestDel < TOMBSTONE_TTL_MS) {
      merged.deleted[id] = bestDel;
    }
  }
  return merged;
}

function normalizeStore(raw) {
  if (!raw || typeof raw !== 'object') return { items: {}, deleted: {} };
  return {
    items: raw.items && typeof raw.items === 'object' ? raw.items : {},
    deleted: raw.deleted && typeof raw.deleted === 'object' ? raw.deleted : {}
  };
}

async function githubFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${state.gistToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    }
  });
  return res;
}

async function findOrFetchRemoteGist() {
  // 1. Try cached gistId first
  if (state.gistId) {
    const res = await githubFetch(`https://api.github.com/gists/${encodeURIComponent(state.gistId)}`);
    if (res.ok) {
      const gist = await res.json();
      if (gist?.files?.[GIST_FILENAME]) return gist;
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error('Neplatný token nebo chybí oprávnění gist.');
    }
    // Reset stale gistId and search
    state.gistId = '';
    localStorage.removeItem(STORAGE_KEYS.gistId);
  }

  // 2. Auto-discover existing secret gist across user's devices
  const listRes = await githubFetch('https://api.github.com/gists?per_page=100');
  if (!listRes.ok) {
    if (listRes.status === 401 || listRes.status === 403) {
      throw new Error('Neplatný GitHub token (zkontroluj rozsah gist).');
    }
    throw new Error(`GitHub API chyba (${listRes.status})`);
  }
  const gists = await listRes.json();
  const match = Array.isArray(gists)
    ? gists.find((g) => g?.files && Object.prototype.hasOwnProperty.call(g.files, GIST_FILENAME))
    : null;

  if (!match) return null;

  // Fetch full gist details (list endpoint omits file content)
  const fullRes = await githubFetch(`https://api.github.com/gists/${encodeURIComponent(match.id)}`);
  if (!fullRes.ok) throw new Error(`Nepodařilo se načíst Gist (${fullRes.status})`);
  return fullRes.json();
}

async function readGistStore(gist) {
  const file = gist?.files?.[GIST_FILENAME];
  if (!file) return { items: {}, deleted: {} };

  let text = file.content || '';
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url);
    if (rawRes.ok) text = await rawRes.text();
  }

  try {
    return normalizeStore(JSON.parse(text));
  } catch {
    return { items: {}, deleted: {} };
  }
}

async function createRemoteGist(store) {
  const res = await githubFetch('https://api.github.com/gists', {
    method: 'POST',
    body: JSON.stringify({
      description: GIST_DESCRIPTION,
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(store, null, 2)
        }
      }
    })
  });
  if (!res.ok) {
    throw new Error(`Nepodařilo se vytvořit tajný Gist (${res.status})`);
  }
  return res.json();
}

async function updateRemoteGist(gistId, store) {
  const res = await githubFetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(store, null, 2)
        }
      }
    })
  });
  if (!res.ok) {
    throw new Error(`Nepodařilo se uložit do Gistu (${res.status})`);
  }
}

function updateSyncStatusUi() {
  const metaEl = $('#meta-sync');
  const modalStatus = $('#modal-sync-status');
  const syncNowBtn = $('#btn-sync-now');
  const disconnectBtn = $('#btn-disconnect-sync');

  if (!state.gistToken) {
    if (metaEl) metaEl.textContent = 'Lokálně';
    if (modalStatus) {
      modalStatus.textContent = 'Stav: Nepřipojeno (ukládá se jen lokálně)';
      modalStatus.className = 'sync-status-line';
    }
    syncNowBtn?.classList.add('hidden');
    disconnectBtn?.classList.add('hidden');
    return;
  }

  syncNowBtn?.classList.remove('hidden');
  disconnectBtn?.classList.remove('hidden');

  if (state.syncState === 'syncing') {
    if (metaEl) metaEl.textContent = 'Synchronizuji…';
    if (modalStatus) {
      modalStatus.textContent = 'Stav: Synchronizuji s tajným GitHub Gistem…';
      modalStatus.className = 'sync-status-line';
    }
  } else if (state.syncState === 'error') {
    if (metaEl) metaEl.textContent = 'Chyba syncu';
    if (modalStatus) {
      modalStatus.textContent = `Chyba: ${state.syncError}`;
      modalStatus.className = 'sync-status-line err';
    }
  } else {
    const timeLabel = state.lastSyncAt ? formatTimestamp(state.lastSyncAt) : 'připojeno';
    const count = Object.keys(state.bookmarks.items).length;
    if (metaEl) metaEl.textContent = 'Gist sync';
    if (modalStatus) {
      modalStatus.textContent = `Stav: Připojeno k tajnému Gistu (${count} uložených · ${timeLabel})`;
      modalStatus.className = 'sync-status-line ok';
    }
  }
}

let syncInFlight = null;

async function syncBookmarks() {
  if (!state.gistToken) {
    updateSyncStatusUi();
    return false;
  }
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    state.syncState = 'syncing';
    state.syncError = '';
    updateSyncStatusUi();

    try {
      const existingGist = await findOrFetchRemoteGist();

      if (!existingGist) {
        const created = await createRemoteGist(state.bookmarks);
        state.gistId = created.id;
        localStorage.setItem(STORAGE_KEYS.gistId, created.id);
      } else {
        state.gistId = existingGist.id;
        localStorage.setItem(STORAGE_KEYS.gistId, existingGist.id);

        const remoteStore = await readGistStore(existingGist);
        const merged = mergeBookmarkStores(state.bookmarks, remoteStore);
        const remoteJson = JSON.stringify(remoteStore);
        const mergedJson = JSON.stringify(merged);

        state.bookmarks = merged;
        saveLocalBookmarks();

        if (mergedJson !== remoteJson) {
          await updateRemoteGist(state.gistId, merged);
        }
      }

      state.lastSyncAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.gistLastSync, state.lastSyncAt);
      state.syncState = 'ok';
      updateSyncStatusUi();
      updateCounts();
      renderFeed();
      return true;
    } catch (err) {
      state.syncState = 'error';
      state.syncError = err.message || 'Neznámá chyba syncu';
      updateSyncStatusUi();
      return false;
    } finally {
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}

function scheduleGistSync() {
  if (!state.gistToken) return;
  clearTimeout(state.syncTimer);
  state.syncTimer = setTimeout(() => {
    syncBookmarks();
  }, 500);
}

// -- Data Fetching -----------------------------------------------------------

function getBaseUrl() {
  return (state.dataBase || './data').replace(/\/+$/, '');
}

async function fetchJson(path) {
  const cacheBust = `t=${Math.floor(Date.now() / 60000)}`;
  const sep = path.includes('?') ? '&' : '?';
  const res = await fetch(`${path}${sep}${cacheBust}`);
  if (!res.ok) throw new Error(`HTTP ${res.status} při načítání ${path}`);
  return res.json();
}

async function loadAvatars() {
  try {
    const data = await fetchJson(`${getBaseUrl()}/avatars.json`);
    const byName = new Map();
    const byHandle = new Map();
    const authors = data?.authors || {};
    for (const [key, entry] of Object.entries(authors)) {
      if (!entry || !entry.image) continue;
      byName.set(key.trim().toLowerCase(), entry);
      if (entry.name) byName.set(entry.name.trim().toLowerCase(), entry);
      if (entry.handle) byHandle.set(entry.handle.trim().toLowerCase().replace(/^@/, ''), entry);
    }
    state.avatars = { byName, byHandle };
  } catch {
    // Missing or unreadable avatars.json silently falls back to initials
  }
}

function getVerifiedAvatar(item) {
  if (!item || item.type === 'podcast') return null;
  const nameKey = (item.author || '').trim().toLowerCase();
  if (nameKey && state.avatars.byName.has(nameKey)) {
    return state.avatars.byName.get(nameKey);
  }
  const handleKey = (item.handle || '').trim().toLowerCase().replace(/^@/, '');
  if (handleKey && state.avatars.byHandle.has(handleKey)) {
    return state.avatars.byHandle.get(handleKey);
  }
  return null;
}

async function loadIndex(preferredDate = null) {
  const dot = $('#sync-status-dot');
  try {
    const [index] = await Promise.all([
      fetchJson(`${getBaseUrl()}/index.json`),
      loadAvatars()
    ]);
    state.index = index;
    dot?.classList.remove('error');

    const days = index.days || [];
    const updatedEl = $('#meta-updated');
    if (updatedEl) {
      updatedEl.textContent = index.updatedAt ? `Aktualizováno ${formatTimestamp(index.updatedAt)}` : '—';
    }

    if (days.length === 0) {
      renderEmptyState('Zatím žádné digesty', 'Spusť cloudovou automatizaci nebo vygeneruj dnešní digest.');
      return;
    }

    const hashDate = location.hash.replace(/^#/, '');
    const target =
      (preferredDate && days.some((d) => d.date === preferredDate) && preferredDate) ||
      (hashDate && days.some((d) => d.date === hashDate) && hashDate) ||
      days[0].date;

    await loadDay(target);
  } catch (err) {
    dot?.classList.add('error');
    renderEmptyState('Nepodařilo se načíst data', `${err.message}. Zkontroluj nastavení zdroje dat.`);
  }
}

async function loadDay(dateStr) {
  state.currentDate = dateStr;
  state.itemLangs.clear(); // Reset to default Czech on day change
  state.highlightsLang = 'cs';
  if (location.hash !== `#${dateStr}`) {
    history.replaceState(null, '', `#${dateStr}`);
  }

  renderHistory();
  $('#current-date-title').textContent = formatDateLong(dateStr);
  $('#feed-stream').innerHTML = `<div class="state-box"><p>Načítám digest pro ${escapeHtml(dateStr)}…</p></div>`;

  try {
    const digest = await fetchJson(`${getBaseUrl()}/digests/${dateStr}.json`);
    state.digest = digest;
    migrateLegacySavedIds();
    $('#current-date-subtitle').textContent = digest.headlineCs || '';

    // Reset category tab to 'all' if the newly selected day has 0 items in that category
    if (state.activeTab !== 'all' && state.activeTab !== 'saved') {
      const hasCategoryItems = (digest.items || []).some((i) => i.type === state.activeTab);
      if (!hasCategoryItems) {
        state.activeTab = 'all';
        syncTabButtonsUi();
      }
    }

    renderHighlights();
    updateCounts();
    renderFeed();
  } catch (err) {
    state.digest = null;
    renderEmptyState(`Digest pro ${dateStr} se nepodařilo načíst`, err.message);
  }
}

function stepDay(delta) {
  const days = state.index?.days || [];
  const idx = days.findIndex((d) => d.date === state.currentDate);
  const nextIdx = idx + delta;
  if (idx !== -1 && nextIdx >= 0 && nextIdx < days.length) {
    if (state.activeTab === 'saved') setActiveTab('all');
    loadDay(days[nextIdx].date);
  }
}

// -- Rendering ---------------------------------------------------------------

function renderHistory() {
  const days = state.index?.days || [];

  const desktopHtml = days
    .map((day) => {
      const active = day.date === state.currentDate ? 'active' : '';
      const counts = day.counts || {};
      const total = Number(counts.x || 0) + Number(counts.podcasts || 0) + Number(counts.blogs || 0);

      return `
        <button class="history-item ${active}" data-date="${escapeHtml(day.date)}">
          <span class="history-date">${escapeHtml(formatDateShort(day.date))}</span>
          ${total > 0 ? `<span class="history-meta">${total}</span>` : ''}
        </button>
      `;
    })
    .join('');

  $('#history-list').innerHTML = desktopHtml;

  const mobileHtml = days
    .map((day) => {
      const active = day.date === state.currentDate ? 'active' : '';
      return `<button class="mobile-day-pill ${active}" data-date="${escapeHtml(day.date)}">${escapeHtml(formatDateShort(day.date))}</button>`;
    })
    .join('');

  $('#mobile-history').innerHTML = mobileHtml;
}

function formatHighlightsCountCs(count) {
  if (count <= 0) return '';
  if (count === 1) return '1 bod';
  if (count >= 2 && count <= 4) return `${count} body`;
  return `${count} bodů`;
}

function renderHighlights() {
  const card = $('#highlights-card');
  const list = $('#highlights-list');
  const mobileCard = $('#mobile-highlights-card');
  const mobileList = $('#mobile-highlights-list');
  const mobileCount = $('#mobile-highlights-count');
  const langBtn = $('#highlights-lang-btn');
  const items = state.digest?.highlights || [];

  if (items.length === 0) {
    if (card) card.style.display = 'none';
    if (mobileCard) mobileCard.style.display = 'none';
    if (mobileCount) mobileCount.textContent = '';
    return;
  }

  if (card) card.style.display = '';
  if (mobileCard) mobileCard.style.display = '';
  if (mobileCount) mobileCount.textContent = formatHighlightsCountCs(items.length);

  const isEn = state.highlightsLang === 'en';
  const html = items
    .map((h) => `<li>${escapeHtml(isEn ? (h.en || h.cs) : (h.cs || h.en))}</li>`)
    .join('');

  if (list) list.innerHTML = html;
  if (mobileList) mobileList.innerHTML = html;

  if (langBtn) {
    langBtn.classList.toggle('is-en', isEn);
    langBtn.setAttribute('aria-pressed', String(isEn));
    langBtn.title = isEn ? 'Přepnout přehled zpět na češtinu' : 'Zobrazit přehled anglicky';
  }
}

function getAllSavedItems() {
  return Object.values(state.bookmarks.items).sort((a, b) => Number(b.savedAt || 0) - Number(a.savedAt || 0));
}

function updateCounts() {
  const items = state.digest?.items || [];
  const counts = {
    all: items.length,
    x: items.filter((i) => i.type === 'x').length,
    podcast: items.filter((i) => i.type === 'podcast').length,
    blog: items.filter((i) => i.type === 'blog').length,
    saved: Object.keys(state.bookmarks.items).length
  };

  for (const [tab, count] of Object.entries(counts)) {
    const countEl = $(`#count-${tab}`);
    if (countEl) countEl.textContent = count > 0 ? String(count) : '';

    if (tab !== 'all') {
      const btn = document.querySelector(`.tab-btn[data-tab="${tab}"]`);
      btn?.classList.toggle('hidden', count === 0 && state.activeTab !== tab);
    }
  }
}

function getFilteredItems() {
  const sourceItems = state.activeTab === 'saved' ? getAllSavedItems() : (state.digest?.items || []);
  const q = state.searchQuery.trim().toLowerCase();

  return sourceItems.filter((item) => {
    if (state.activeTab !== 'all' && state.activeTab !== 'saved' && item.type !== state.activeTab) {
      return false;
    }

    if (!q) return true;
    const haystack = [
      item.author,
      item.role,
      item.title,
      item.date,
      item.takeawayCs,
      item.takeawayEn,
      Array.isArray(item.cs) ? item.cs.join(' ') : item.cs,
      Array.isArray(item.en) ? item.en.join(' ') : item.en
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}

function renderParagraphs(content) {
  if (!content) return '';
  const arr = Array.isArray(content) ? content : String(content).split(/\n\n+/);
  return arr.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
}

function renderPostCard(item, { showDateChip = false } = {}) {
  const lang = state.itemLangs.get(item.id) || 'cs';
  const isEn = lang === 'en';
  const isSaved = isBookmarked(item.id);
  const typeClass = item.type === 'podcast' ? 'is-podcast' : item.type === 'blog' ? 'is-blog' : '';

  const verifiedAvatar = getVerifiedAvatar(item);
  const avatarHtml = verifiedAvatar
    ? `<div class="avatar avatar-photo${item.type === 'blog' ? ' blog-avatar' : ''}" style="background:${getAvatarColor(item.author)}" aria-hidden="true"><img src="${escapeHtml(verifiedAvatar.image)}" alt="${escapeHtml(item.author)}" loading="lazy" decoding="async" onerror="this.remove()" /><span class="avatar-fallback">${escapeHtml(getInitials(item.author))}</span></div>`
    : item.type === 'podcast'
    ? `<div class="avatar podcast-avatar" aria-hidden="true">🎙</div>`
    : item.type === 'blog'
    ? `<div class="avatar blog-avatar" aria-hidden="true">✦</div>`
    : `<div class="avatar" style="background:${getAvatarColor(item.author)}" aria-hidden="true">${escapeHtml(getInitials(item.author))}</div>`;

  const typeBadge =
    item.type === 'podcast'
      ? `<span class="type-badge podcast">Podcast</span>`
      : item.type === 'blog'
      ? `<span class="type-badge blog">Blog</span>`
      : '';

  const dateChipHtml =
    showDateChip && item.date
      ? `<button type="button" class="date-chip-btn" data-action="jump-date" data-date="${escapeHtml(item.date)}" title="Přejít na den ${escapeHtml(item.date)}">${escapeHtml(formatDateShort(item.date))}</button>`
      : '';

  const titleHtml = item.title ? `<h3 class="post-title">${escapeHtml(item.title)}</h3>` : '';

  const takeawayText = isEn ? item.takeawayEn || item.takeawayCs : item.takeawayCs || item.takeawayEn;
  const takeawayHtml = takeawayText
    ? `<div class="takeaway-box"><span class="takeaway-label">${isEn ? 'The Takeaway:' : 'Hlavní myšlenka:'}</span>${escapeHtml(takeawayText)}</div>`
    : '';

  const bodyHtml = renderParagraphs(isEn ? item.en || item.cs : item.cs || item.en);

  const quoteText = isEn ? item.quoteEn || item.quoteCs : item.quoteCs || item.quoteEn;
  const quoteHtml = quoteText ? `<blockquote class="quote-box">„${escapeHtml(quoteText)}“</blockquote>` : '';

  const linksHtml = (item.links || [])
    .map(
      (link) => `
      <a class="link-chip" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">
        <span>↗</span>
        <span>${escapeHtml(getCleanLinkLabel(link))}</span>
      </a>`
    )
    .join('');

  return `
    <article class="post-card ${typeClass}" data-id="${escapeHtml(item.id)}">
      ${avatarHtml}
      <div class="post-content">
        <div class="post-header">
          <div class="author-block">
            <div class="author-line">
              <span class="author-name">${escapeHtml(item.author)}</span>
              ${typeBadge}
              ${dateChipHtml}
            </div>
            ${item.role ? `<span class="author-role">${escapeHtml(item.role)}</span>` : ''}
          </div>
          <button
            type="button"
            class="quiet-lang-btn ${isEn ? 'is-en' : ''}"
            data-action="toggle-lang"
            aria-pressed="${isEn}"
            title="${isEn ? 'Přepnout zpět na češtinu' : 'Zobrazit anglický originál'}"
          >EN</button>
        </div>
        ${titleHtml}
        ${takeawayHtml}
        <div class="post-body">${bodyHtml}</div>
        ${quoteHtml}
        <div class="post-footer">
          <div class="links-row">${linksHtml}</div>
          <div class="post-actions-right">
            <button type="button" class="bookmark-btn ${isSaved ? 'saved' : ''}" data-action="bookmark" title="${isSaved ? 'Odebrat z uložených' : 'Uložit příspěvek'}" aria-label="Uložit příspěvek">
              ${isSaved ? '★' : '☆'}
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderFeed() {
  const stream = $('#feed-stream');
  const items = getFilteredItems();

  if (items.length === 0) {
    const msg =
      state.activeTab === 'saved'
        ? 'Zatím nemáš žádné uložené příspěvky. Klikni na ☆ u libovolné karty.'
        : state.searchQuery
        ? `Pro dotaz „${state.searchQuery}“ se nic nenašlo.`
        : 'V této záložce dnes nejsou žádné položky.';
    renderEmptyState('Nic k zobrazení', msg);
    return;
  }

  const showDateChip = state.activeTab === 'saved';
  stream.innerHTML = items.map((item) => renderPostCard(item, { showDateChip })).join('');
}

function renderEmptyState(title, desc) {
  $('#feed-stream').innerHTML = `
    <div class="state-box">
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(desc)}</p>
    </div>
  `;
}

function syncTabButtonsUi() {
  document.querySelectorAll('.tab-btn').forEach((b) => {
    const active = b.dataset.tab === state.activeTab;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
}

function setActiveTab(tabName) {
  state.activeTab = tabName;
  syncTabButtonsUi();
  updateCounts();
  renderFeed();
}

// -- Interactions ------------------------------------------------------------

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(STORAGE_KEYS.theme, theme);
  const isLight = theme === 'light';
  $('#theme-icon').textContent = isLight ? '☾' : '☀';
  $('#theme-label').textContent = isLight ? 'Tmavý režim' : 'Světlý režim';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isLight ? '#ffffff' : '#000000');
}

function base64ToUtf8(b64) {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

async function checkRepoPushAccess() {
  state.canPushRepo = false;
  if (!state.gistToken) {
    updateCustomSourceButton();
    return;
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${state.gistToken}`
      }
    });
    if (res.ok) {
      const repo = await res.json();
      state.canPushRepo = Boolean(repo?.permissions?.push);
    }
  } catch {
    state.canPushRepo = false;
  }
  updateCustomSourceButton();
}

function updateCustomSourceButton() {
  const btn = $('#btn-submit-sources');
  if (!btn) return;
  btn.textContent = state.canPushRepo
    ? 'Přidat ke zpracování AI'
    : 'Odeslat návrh přes GitHub ↗';
}

function renderCustomSourcesPills(data) {
  const container = $('#custom-sources-list');
  if (!container) return;
  const authors = data.authors || [];
  const wishlist = data.wishlist || [];

  if (authors.length === 0 && wishlist.length === 0) {
    container.textContent = 'Zatím nejsou přidaní žádní vlastní autoři.';
    return;
  }

  const authorPills = authors.map((a) => {
    const label = a.sources?.[0]?.label || '';
    const sub = label ? `<span class="source-pill-sub">· ${escapeHtml(label)}</span>` : '';
    return `<span class="source-pill"><strong>${escapeHtml(a.name)}</strong>${sub}</span>`;
  });

  const wishlistPills = wishlist.map(
    (name) =>
      `<span class="source-pill pending">${escapeHtml(name)} <span class="source-pill-sub">· čeká na AI</span></span>`
  );

  container.innerHTML = [...authorPills, ...wishlistPills].join('');
}

async function loadCustomSourcesList() {
  const container = $('#custom-sources-list');
  if (!container) return;
  try {
    // Prefer fresh GitHub Contents API if owner token is connected so immediate commits show right away
    if (state.gistToken && state.canPushRepo) {
      const res = await fetch(
        `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${CUSTOM_SOURCES_FILE}`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${state.gistToken}`
          }
        }
      );
      if (res.ok) {
        const file = await res.json();
        const data = JSON.parse(base64ToUtf8(file.content));
        renderCustomSourcesPills(data);
        return;
      }
    }
    const data = await fetchJson(`./${CUSTOM_SOURCES_FILE}`);
    renderCustomSourcesPills(data);
  } catch {
    container.textContent = 'Nepodařilo se načíst seznam vlastních zdrojů.';
  }
}

async function submitCustomSources() {
  const textarea = $('#input-custom-sources');
  const statusEl = $('#custom-sources-status');
  const btn = $('#btn-submit-sources');
  const entries = (textarea?.value || '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (entries.length === 0) {
    if (statusEl) {
      statusEl.textContent = 'Zadej prosím alespoň jedno jméno, web nebo odkaz na X.';
      statusEl.className = 'sync-status-line err';
    }
    return;
  }

  // Owner with write token -> commit directly to custom-sources.json wishlist
  if (state.gistToken && state.canPushRepo) {
    if (btn) btn.disabled = true;
    if (statusEl) {
      statusEl.textContent = 'Ukládám ke zpracování AI…';
      statusEl.className = 'sync-status-line';
    }
    try {
      const getRes = await fetch(
        `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${CUSTOM_SOURCES_FILE}`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${state.gistToken}`
          }
        }
      );
      if (!getRes.ok) throw new Error(`GitHub HTTP ${getRes.status}`);
      const file = await getRes.json();
      const data = JSON.parse(base64ToUtf8(file.content));
      const existing = new Set((data.wishlist || []).map((x) => String(x).toLowerCase()));
      const added = [];
      for (const entry of entries) {
        if (!existing.has(entry.toLowerCase())) {
          data.wishlist = data.wishlist || [];
          data.wishlist.push(entry);
          existing.add(entry.toLowerCase());
          added.push(entry);
        }
      }

      if (added.length === 0) {
        if (statusEl) {
          statusEl.textContent = 'Tyto zdroje už jsou ve frontě ke zpracování.';
          statusEl.className = 'sync-status-line ok';
        }
        return;
      }

      const nextContent = JSON.stringify(data, null, 2) + '\n';
      const putRes = await fetch(
        `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${CUSTOM_SOURCES_FILE}`,
        {
          method: 'PUT',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${state.gistToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message: `chore(sources): add to wishlist (${added.slice(0, 3).join(', ')})`,
            content: utf8ToBase64(nextContent),
            sha: file.sha
          })
        }
      );
      if (!putRes.ok) {
        const errData = await putRes.json().catch(() => ({}));
        throw new Error(errData.message || `GitHub HTTP ${putRes.status}`);
      }

      textarea.value = '';
      renderCustomSourcesPills(data);
      if (statusEl) {
        statusEl.textContent = `Přidáno (${added.length})! Ranní cloudová AI vybere nejlepší zdroje a navrhne je do digestu.`;
        statusEl.className = 'sync-status-line ok';
      }
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = `Nepodařilo se uložit: ${err.message}`;
        statusEl.className = 'sync-status-line err';
      }
    } finally {
      if (btn) btn.disabled = false;
    }
    return;
  }

  // Visitors (or token without repo scope) -> open pre-filled GitHub Issue (zero JSON editing)
  const title = `Návrh zdroje: ${entries.slice(0, 2).join(', ')}${entries.length > 2 ? '…' : ''}`;
  const body = [
    '### Navrhované zdroje pro AI Daily Digest',
    '',
    ...entries.map((e) => `- ${e}`),
    '',
    '_Odesláno z aplikace AI Daily Digest. Po schválení (label `approved`) cloudová AI sama vybere nejlepší zdroje daného autora._'
  ].join('\n');

  const issueUrl = `https://github.com/${REPO_OWNER}/${REPO_NAME}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}&labels=source-suggestion`;
  window.open(issueUrl, '_blank', 'noopener,noreferrer');
  textarea.value = '';
  if (statusEl) {
    statusEl.textContent = 'Otevřel se předvyplněný návrh na GitHubu — stačí ho jedním klikem odeslat.';
    statusEl.className = 'sync-status-line ok';
  }
}

async function openSettingsModal() {
  $('#input-gist-token').value = state.gistToken || '';
  const advDetails = $('#advanced-sync-details');
  if (advDetails) advDetails.open = Boolean(state.gistToken);
  const statusEl = $('#custom-sources-status');
  if (statusEl) {
    statusEl.textContent = '';
    statusEl.className = 'sync-status-line';
  }
  updateSyncStatusUi();
  $('#settings-modal').classList.remove('hidden');
  await checkRepoPushAccess();
  loadCustomSourcesList();
}

function setMoreMenuOpen(open) {
  const menu = $('#more-menu');
  const btn = $('#btn-more-menu');
  if (!menu || !btn) return;
  menu.classList.toggle('hidden', !open);
  btn.setAttribute('aria-expanded', String(open));
}

function openMobileSearch() {
  const wrap = $('#mobile-search-wrap');
  const input = $('#search-mobile');
  if (!wrap || !input) return;
  wrap.classList.remove('hidden');
  input.focus();
}

function closeMobileSearch() {
  const wrap = $('#mobile-search-wrap');
  if (wrap) wrap.classList.add('hidden');
  if (state.searchQuery) {
    state.searchQuery = '';
    if ($('#search-desktop')) $('#search-desktop').value = '';
    if ($('#search-mobile')) $('#search-mobile').value = '';
    renderFeed();
  }
}

function bindEvents() {
  // History click (desktop + mobile)
  const onHistoryClick = (e) => {
    const btn = e.target.closest('[data-date]');
    if (!btn) return;
    if (state.activeTab === 'saved') setActiveTab('all');
    loadDay(btn.dataset.date);
  };
  $('#history-list').addEventListener('click', onHistoryClick);
  $('#mobile-history').addEventListener('click', onHistoryClick);

  // Scroll-down / Chevron More Menu (▾)
  $('#btn-more-menu')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = $('#more-menu')?.classList.contains('hidden');
    setMoreMenuOpen(Boolean(isHidden));
  });

  // Auto-close menu when any menu item is clicked (including future PDF / reMarkable actions)
  $('#more-menu')?.addEventListener('click', (e) => {
    if (e.target.closest('.menu-item')) {
      setMoreMenuOpen(false);
    }
  });

  // Dismiss menu reliably on first outside tap on iPadOS/iOS (where document 'click' may not fire)
  const closeMenuOnOutsideEvent = (e) => {
    const menu = $('#more-menu');
    if (!menu || menu.classList.contains('hidden')) return;
    const wrap = $('#more-menu-wrap');
    if (wrap && !wrap.contains(e.target)) {
      setMoreMenuOpen(false);
    }
  };
  document.addEventListener('pointerdown', closeMenuOnOutsideEvent);
  document.addEventListener('click', closeMenuOnOutsideEvent);

  $('#btn-refresh').addEventListener('click', () => {
    loadIndex(state.currentDate);
    syncBookmarks();
  });

  // Mobile collapsible search
  $('#btn-toggle-mobile-search')?.addEventListener('click', openMobileSearch);
  $('#btn-close-mobile-search')?.addEventListener('click', closeMobileSearch);

  // Filter Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  });

  // Search inputs (synced)
  const onSearch = (val) => {
    state.searchQuery = val;
    if ($('#search-desktop').value !== val) $('#search-desktop').value = val;
    if ($('#search-mobile').value !== val) $('#search-mobile').value = val;
    renderFeed();
  };
  $('#search-desktop').addEventListener('input', (e) => onSearch(e.target.value));
  $('#search-mobile').addEventListener('input', (e) => onSearch(e.target.value));

  // Per-post EN toggle, Bookmark, & Date jump delegation
  $('#feed-stream').addEventListener('click', (e) => {
    const jumpBtn = e.target.closest('[data-action="jump-date"]');
    if (jumpBtn && jumpBtn.dataset.date) {
      setActiveTab('all');
      loadDay(jumpBtn.dataset.date);
      return;
    }

    const card = e.target.closest('.post-card');
    if (!card) return;
    const id = card.dataset.id;

    const findItem = () =>
      (state.digest?.items || []).find((i) => i.id === id) || state.bookmarks.items[id];

    const langBtn = e.target.closest('[data-action="toggle-lang"]');
    if (langBtn) {
      const nextLang = state.itemLangs.get(id) === 'en' ? 'cs' : 'en';
      state.itemLangs.set(id, nextLang);
      const item = findItem();
      if (item) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = renderPostCard(item, { showDateChip: state.activeTab === 'saved' }).trim();
        card.replaceWith(wrapper.firstElementChild);
      }
      return;
    }

    const bmBtn = e.target.closest('[data-action="bookmark"]');
    if (bmBtn) {
      const item = findItem();
      if (!item) return;
      toggleBookmark(item);
      updateCounts();
      if (state.activeTab === 'saved') {
        renderFeed();
      } else {
        const saved = isBookmarked(id);
        bmBtn.classList.toggle('saved', saved);
        bmBtn.textContent = saved ? '★' : '☆';
        bmBtn.title = saved ? 'Odebrat z uložených' : 'Uložit příspěvek';
      }
    }
  });

  // Highlights EN toggle
  $('#highlights-lang-btn')?.addEventListener('click', () => {
    state.highlightsLang = state.highlightsLang === 'en' ? 'cs' : 'en';
    renderHighlights();
  });

  // Theme toggle
  $('#btn-theme').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    applyTheme(next);
  });

  // Settings & Sync modal
  const modal = $('#settings-modal');
  $('#btn-settings').addEventListener('click', openSettingsModal);
  $('#btn-close-modal').addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  $('#btn-submit-sources')?.addEventListener('click', submitCustomSources);

  $('#btn-sync-now').addEventListener('click', async () => {
    const tokenVal = $('#input-gist-token').value.trim();
    if (tokenVal && tokenVal !== state.gistToken) {
      state.gistToken = tokenVal;
      state.gistId = '';
      localStorage.setItem(STORAGE_KEYS.gistToken, tokenVal);
      localStorage.removeItem(STORAGE_KEYS.gistId);
    }
    await Promise.all([syncBookmarks(), checkRepoPushAccess()]);
  });

  $('#btn-disconnect-sync').addEventListener('click', () => {
    state.gistToken = '';
    state.gistId = '';
    state.lastSyncAt = '';
    state.syncState = 'idle';
    state.syncError = '';
    state.canPushRepo = false;
    localStorage.removeItem(STORAGE_KEYS.gistToken);
    localStorage.removeItem(STORAGE_KEYS.gistId);
    localStorage.removeItem(STORAGE_KEYS.gistLastSync);
    $('#input-gist-token').value = '';
    updateSyncStatusUi();
    updateCustomSourceButton();
  });

  $('#btn-save-source').addEventListener('click', async () => {
    const tokenVal = $('#input-gist-token').value.trim();
    const tokenChanged = tokenVal !== state.gistToken;
    state.gistToken = tokenVal;
    if (tokenVal) {
      localStorage.setItem(STORAGE_KEYS.gistToken, tokenVal);
      if (tokenChanged) {
        state.gistId = '';
        localStorage.removeItem(STORAGE_KEYS.gistId);
      }
    } else {
      localStorage.removeItem(STORAGE_KEYS.gistToken);
      localStorage.removeItem(STORAGE_KEYS.gistId);
      state.gistId = '';
      state.canPushRepo = false;
    }

    await checkRepoPushAccess();
    if (state.gistToken) {
      const ok = await syncBookmarks();
      if (ok) modal.classList.add('hidden');
    } else {
      updateSyncStatusUi();
      modal.classList.add('hidden');
    }
  });

  // Auto-sync when returning to the app on another Mac (throttled to 60s)
  window.addEventListener('focus', () => {
    if (!state.gistToken) return;
    const now = Date.now();
    if (now - state.lastFocusSyncMs > 60000) {
      state.lastFocusSyncMs = now;
      syncBookmarks();
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('#more-menu')?.classList.contains('hidden')) {
        setMoreMenuOpen(false);
        return;
      }
      if (!modal.classList.contains('hidden')) {
        modal.classList.add('hidden');
        return;
      }
      if (e.target.id === 'search-mobile') {
        closeMobileSearch();
        return;
      }
    }

    if (e.target.matches('input, textarea')) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }

    if (e.key === '/') {
      e.preventDefault();
      if (window.matchMedia('(max-width: 1120px)').matches) {
        openMobileSearch();
      } else {
        $('#search-desktop')?.focus();
      }
    } else if (e.key === 'ArrowLeft') {
      stepDay(1);
    } else if (e.key === 'ArrowRight') {
      stepDay(-1);
    }
  });
}

// -- Init --------------------------------------------------------------------

function init() {
  const versionBadge = $('#app-version-badge');
  if (versionBadge) versionBadge.textContent = APP_VERSION;
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || 'dark';
  applyTheme(savedTheme);
  bindEvents();
  updateSyncStatusUi();
  loadIndex().then(() => {
    if (state.gistToken) syncBookmarks();
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
