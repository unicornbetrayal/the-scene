// Small helpers used across the site.

function $(selector) {
  return document.querySelector(selector);
}

// Use on anything from the database before putting it into HTML.
function escapeHtml(value) {
  const replacements = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, (char) => replacements[char]);
}

function safeUrl(url) {
  url = String(url || '').trim();
  if (/^https?:\/\//i.test(url)) return url;
  if (/^[\w][\w./-]*$/.test(url)) return url;
  return '';
}

function splitList(text) {
  return String(text || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function showMessage(element, text) {
  element.textContent = text;
  element.hidden = !text;
}

// ---- Dates ----

// Parsed in local time so dates don't shift a day.
function parseDate(dateString) {
  const [year, month, day] = String(dateString).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatShortDate(dateString) {
  return parseDate(dateString).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric'
  });
}

function formatLongDate(dateString) {
  return parseDate(dateString).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  });
}

function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// ---- Event display helpers ----

// An event stays upcoming through the end of its day, then moves to the archive.
function isPastEvent(event) {
  return String(event.event_date) < todayString();
}

function eventTitle(event) {
  return event.title || splitList(event.lineup)[0] || '';
}

function eventTags(event) {
  return splitList(event.tags).map((tag) => tag.toLowerCase());
}

function venueLabel(event) {
  if (!event.venue) return event.venue_note || 'Venue TBA';
  const city = event.venue.city;
  const showCity = city && city.toLowerCase() !== 'seattle';
  return showCity ? `${event.venue.name}, ${city}` : event.venue.name;
}

function venueAddress(venue) {
  return [venue.address, venue.city].filter(Boolean).join(', ');
}

function venuePhotos(venue) {
  return (venue.photo_urls || []).map(safeUrl).filter(Boolean);
}

function posterHtml(event) {
  const url = safeUrl(event.poster_url);
  if (!url) return '<div class="poster" aria-hidden="true"></div>';
  const alt = `Flyer for ${eventTitle(event)}`;
  return `<img class="poster" src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" loading="lazy">`;
}

// ---- Security check (Cloudflare Turnstile) ----

// The script loads only when a form that needs it shows, so most visitors never download it.
let turnstileLoading = null;
const captchaWidgets = {};

function loadTurnstile() {
  if (!turnstileLoading) {
    turnstileLoading = new Promise((resolve, reject) => {
      window.onTurnstileLoad = resolve;
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad';
      script.onerror = () => {
        turnstileLoading = null;
        script.remove();
        reject(new Error('Turnstile did not load'));
      };
      document.head.append(script);
    });
  }
  return turnstileLoading;
}

// Puts a security check in the box the first time the form shows.
async function showCaptcha(box, message) {
  if (!TURNSTILE_SITE_KEY || box.id in captchaWidgets) return;
  captchaWidgets[box.id] = null;
  try {
    await loadTurnstile();
    captchaWidgets[box.id] = turnstile.render(box, { sitekey: TURNSTILE_SITE_KEY, theme: 'light' });
  } catch {
    delete captchaWidgets[box.id];
    showMessage(message, 'The security check didn’t load. Turn off any ad blocker for this site and reload.');
  }
}

function captchaToken(box) {
  const id = captchaWidgets[box.id];
  return id == null ? undefined : turnstile.getResponse(id) || undefined;
}

// Each check only works once, so get a fresh one after every attempt.
function resetCaptcha(box) {
  const id = captchaWidgets[box.id];
  if (id != null) turnstile.reset(id);
}
