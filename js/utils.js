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
