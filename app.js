// ============================================================================
// Follow Builders — X/Twitter-style PWA Client
// Default language: Czech (CS), with per-post EN toggle + day-by-day history
// ============================================================================

const STORAGE_KEYS = {
  theme: 'fb_theme',
  dataBase: 'fb_data_base',
  saved: 'fb_saved_ids'
};

const AVATAR_PALETTE = [
  '#1d9bf0', '#7856ff', '#00ba7c', '#f91880',
  '#ff7a00', '#0ea5e9', '#8b5cf6', '#14b8a6',
  '#e11d48', '#2563eb'
];

const state = {
  index: null,
  currentDate: null,
  digest: null,
  activeTab: 'all',
  searchQuery: '',
  highlightsLang: 'cs',
  itemLangs: new Map(), // itemId -> 'cs' | 'en'
  savedIds: new Set(JSON.parse(localStorage.getItem(STORAGE_KEYS.saved) || '[]')),
  dataBase: localStorage.getItem(STORAGE_KEYS.dataBase) || './data'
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
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const weekday = new Intl.DateTimeFormat('cs-CZ', { weekday: 'short' }).format(dt);
  return `${weekday} ${d}. ${m}. ${y}`;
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

async function loadIndex(preferredDate = null) {
  const dot = $('#sync-status-dot');
  try {
    const index = await fetchJson(`${getBaseUrl()}/index.json`);
    state.index = index;
    dot?.classList.remove('error');

    const days = index.days || [];
    $('#days-count-badge').textContent = String(days.length);
    $('#meta-updated').textContent = formatTimestamp(index.updatedAt);
    $('#meta-source').textContent = state.dataBase === './data' ? 'Cloud / Výchozí' : state.dataBase.replace(/^https?:\/\//, '');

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
  state.itemLangs.clear(); // Always reset to default Czech on day change
  state.highlightsLang = 'cs';
  if (location.hash !== `#${dateStr}`) {
    history.replaceState(null, '', `#${dateStr}`);
  }

  renderHistory();
  updateNavButtons();
  $('#current-date-title').textContent = formatDateLong(dateStr);
  $('#feed-stream').innerHTML = `<div class="state-box"><p>Načítám digest pro ${escapeHtml(dateStr)}…</p></div>`;

  try {
    const digest = await fetchJson(`${getBaseUrl()}/digests/${dateStr}.json`);
    state.digest = digest;
    $('#current-date-subtitle').textContent = digest.headlineCs || '';
    renderHighlights();
    updateCounts();
    renderFeed();
  } catch (err) {
    state.digest = null;
    renderEmptyState(`Digest pro ${dateStr} se nepodařilo načíst`, err.message);
  }
}

// -- Rendering ---------------------------------------------------------------

function renderHistory() {
  const days = state.index?.days || [];
  const todayIso = days[0]?.date;

  const desktopHtml = days
    .map((day, idx) => {
      const active = day.date === state.currentDate ? 'active' : '';
      const counts = day.counts || {};
      const parts = [];
      if (counts.x) parts.push(`${counts.x} X`);
      if (counts.podcasts) parts.push(`${counts.podcasts} Pod`);
      if (counts.blogs) parts.push(`${counts.blogs} Blog`);
      const badge = idx === 0 && day.date === todayIso ? '<span class="today-badge">Nejnovější</span>' : '';

      return `
        <button class="history-item ${active}" data-date="${escapeHtml(day.date)}">
          <div class="history-item-top">
            <span class="history-date">${escapeHtml(formatDateShort(day.date))}</span>
            ${badge}
          </div>
          <span class="history-meta">${escapeHtml(parts.join(' · ') || 'Digest')}</span>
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

function updateNavButtons() {
  const days = state.index?.days || [];
  const idx = days.findIndex((d) => d.date === state.currentDate);
  // days[0] is newest, days[days.length-1] is oldest
  $('#btn-prev-day').disabled = idx === -1 || idx >= days.length - 1;
  $('#btn-next-day').disabled = idx <= 0;
}

function renderHighlights() {
  const card = $('#highlights-card');
  const list = $('#highlights-list');
  const items = state.digest?.highlights || [];

  if (items.length === 0) {
    card.style.display = 'none';
    return;
  }

  card.style.display = '';
  const lang = state.highlightsLang;
  list.innerHTML = items
    .map((h) => `<li>${escapeHtml(lang === 'en' ? (h.en || h.cs) : (h.cs || h.en))}</li>`)
    .join('');

  document.querySelectorAll('#highlights-lang-toggle .lang-opt').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });
}

function updateCounts() {
  const items = state.digest?.items || [];
  const counts = {
    all: items.length,
    x: items.filter((i) => i.type === 'x').length,
    podcast: items.filter((i) => i.type === 'podcast').length,
    blog: items.filter((i) => i.type === 'blog').length,
    saved: items.filter((i) => state.savedIds.has(i.id)).length
  };

  $('#count-all').textContent = String(counts.all);
  $('#count-x').textContent = String(counts.x);
  $('#count-podcast').textContent = String(counts.podcast);
  $('#count-blog').textContent = String(counts.blog);
  $('#count-saved').textContent = String(counts.saved);
}

function getFilteredItems() {
  const items = state.digest?.items || [];
  const q = state.searchQuery.trim().toLowerCase();

  return items.filter((item) => {
    if (state.activeTab === 'saved') {
      if (!state.savedIds.has(item.id)) return false;
    } else if (state.activeTab !== 'all' && item.type !== state.activeTab) {
      return false;
    }

    if (!q) return true;
    const haystack = [
      item.author,
      item.role,
      item.title,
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

function renderPostCard(item) {
  const lang = state.itemLangs.get(item.id) || 'cs';
  const isEn = lang === 'en';
  const isSaved = state.savedIds.has(item.id);
  const typeClass = item.type === 'podcast' ? 'is-podcast' : item.type === 'blog' ? 'is-blog' : '';

  const avatarHtml =
    item.type === 'podcast'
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
            </div>
            ${item.role ? `<span class="author-role">${escapeHtml(item.role)}</span>` : ''}
          </div>
          <div class="lang-toggle" role="group" aria-label="Přepnout jazyk příspěvku">
            <button type="button" class="lang-opt ${!isEn ? 'active' : ''}" data-action="lang" data-lang="cs">CS</button>
            <button type="button" class="lang-opt ${isEn ? 'active' : ''}" data-action="lang" data-lang="en">EN</button>
          </div>
        </div>
        ${titleHtml}
        ${takeawayHtml}
        <div class="post-body">${bodyHtml}</div>
        ${quoteHtml}
        <div class="post-footer">
          <div class="links-row">${linksHtml}</div>
          <div class="post-actions-right">
            ${isEn ? '<span class="lang-indicator-en">EN originál</span>' : ''}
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
        ? 'V tomto dni nemáš žádné uložené příspěvky. Klikni na ☆ u libovolné karty.'
        : state.searchQuery
        ? `Pro dotaz „${state.searchQuery}“ se v tomto dni nic nenašlo.`
        : 'V této záložce dnes nejsou žádné položky.';
    renderEmptyState('Nic k zobrazení', msg);
    return;
  }

  stream.innerHTML = items.map(renderPostCard).join('');
}

function renderEmptyState(title, desc) {
  $('#feed-stream').innerHTML = `
    <div class="state-box">
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(desc)}</p>
    </div>
  `;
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

function bindEvents() {
  // History click (desktop + mobile)
  const onHistoryClick = (e) => {
    const btn = e.target.closest('[data-date]');
    if (!btn) return;
    loadDay(btn.dataset.date);
  };
  $('#history-list').addEventListener('click', onHistoryClick);
  $('#mobile-history').addEventListener('click', onHistoryClick);

  // Prev / Next / Refresh
  $('#btn-prev-day').addEventListener('click', () => {
    const days = state.index?.days || [];
    const idx = days.findIndex((d) => d.date === state.currentDate);
    if (idx !== -1 && idx < days.length - 1) loadDay(days[idx + 1].date);
  });
  $('#btn-next-day').addEventListener('click', () => {
    const days = state.index?.days || [];
    const idx = days.findIndex((d) => d.date === state.currentDate);
    if (idx > 0) loadDay(days[idx - 1].date);
  });
  $('#btn-refresh').addEventListener('click', () => loadIndex(state.currentDate));

  // Filter Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderFeed();
    });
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

  // Per-post CS/EN toggle & Bookmark delegation
  $('#feed-stream').addEventListener('click', (e) => {
    const card = e.target.closest('.post-card');
    if (!card) return;
    const id = card.dataset.id;

    const langBtn = e.target.closest('[data-action="lang"]');
    if (langBtn) {
      state.itemLangs.set(id, langBtn.dataset.lang);
      const item = (state.digest?.items || []).find((i) => i.id === id);
      if (item) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = renderPostCard(item).trim();
        card.replaceWith(wrapper.firstElementChild);
      }
      return;
    }

    const bmBtn = e.target.closest('[data-action="bookmark"]');
    if (bmBtn) {
      if (state.savedIds.has(id)) state.savedIds.delete(id);
      else state.savedIds.add(id);
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify([...state.savedIds]));
      updateCounts();
      if (state.activeTab === 'saved') {
        renderFeed();
      } else {
        bmBtn.classList.toggle('saved', state.savedIds.has(id));
        bmBtn.textContent = state.savedIds.has(id) ? '★' : '☆';
      }
    }
  });

  // Highlights CS/EN toggle
  $('#highlights-lang-toggle').addEventListener('click', (e) => {
    const btn = e.target.closest('.lang-opt');
    if (!btn) return;
    state.highlightsLang = btn.dataset.lang;
    renderHighlights();
  });

  // Theme toggle
  $('#btn-theme').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    applyTheme(next);
  });

  // Settings modal
  const modal = $('#settings-modal');
  $('#btn-settings').addEventListener('click', () => {
    $('#input-data-base').value = state.dataBase === './data' ? '' : state.dataBase;
    modal.classList.remove('hidden');
  });
  $('#btn-close-modal').addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
  $('#btn-reset-source').addEventListener('click', () => {
    state.dataBase = './data';
    localStorage.removeItem(STORAGE_KEYS.dataBase);
    modal.classList.add('hidden');
    loadIndex();
  });
  $('#btn-save-source').addEventListener('click', () => {
    const val = $('#input-data-base').value.trim().replace(/\/+$/, '');
    state.dataBase = val || './data';
    if (val) localStorage.setItem(STORAGE_KEYS.dataBase, val);
    else localStorage.removeItem(STORAGE_KEYS.dataBase);
    modal.classList.add('hidden');
    loadIndex();
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (e.key === '/') {
      e.preventDefault();
      $('#search-desktop')?.focus();
    } else if (e.key === 'ArrowLeft') {
      $('#btn-prev-day')?.click();
    } else if (e.key === 'ArrowRight') {
      $('#btn-next-day')?.click();
    }
  });
}

// -- Init --------------------------------------------------------------------

function init() {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || 'dark';
  applyTheme(savedTheme);
  bindEvents();
  loadIndex();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
