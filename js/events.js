// Events tab: search, tag filter, event cards and the event detail page.

const selectedTags = new Set();

// ---- Event cards ----

function eventMatchesSearch(event, search) {
  if (!search) return true;
  const text = [event.title, event.lineup, event.tags, venueLabel(event), event.venue_note]
    .join(' ')
    .toLowerCase();
  return text.includes(search);
}

function eventMatchesTags(event) {
  if (selectedTags.size === 0) return true;
  return eventTags(event).some((tag) => selectedTags.has(tag));
}

function eventCardHtml(event) {
  const bands = splitList(event.lineup);
  const lineup = event.title ? bands.join(' · ') : bands.slice(1).join(' · ');
  const priceAndAges = [event.price, event.ages].filter(Boolean).join(' · ');

  return `
    <a class="event-card" href="#seattle-event-${Number(event.id)}">
      ${posterHtml(event)}
      <div class="event-card-text">
        <div class="event-card-date">${escapeHtml(formatShortDate(event.event_date))}</div>
        <div class="event-card-title">${escapeHtml(eventTitle(event))}</div>
        ${lineup ? `<div class="event-card-lineup">${escapeHtml(lineup)}</div>` : ''}
        <div class="event-card-meta">
          ${escapeHtml(venueLabel(event))}
          ${priceAndAges ? `<br>${escapeHtml(priceAndAges)}` : ''}
        </div>
      </div>
    </a>`;
}

function upcomingEvents() {
  return events.filter((event) => !isPastEvent(event));
}

function renderEventGrid() {
  const search = $('#event-search').value.trim().toLowerCase();
  const matches = upcomingEvents().filter((event) => eventMatchesSearch(event, search) && eventMatchesTags(event));

  if (matches.length > 0) {
    $('#event-grid').innerHTML = matches.map(eventCardHtml).join('');
  } else {
    const filtering = search || selectedTags.size > 0;
    const text = filtering
      ? 'No events match that search.'
      : 'No upcoming events yet. <a href="#seattle-archive">See past shows</a>';
    $('#event-grid').innerHTML = `<p class="empty">${text}</p>`;
  }

  updateScrollHint();
}

// ---- Archive ----

function renderArchive() {
  const past = events
    .filter(isPastEvent)
    .sort((a, b) => String(b.event_date).localeCompare(String(a.event_date)));

  $('#archive-grid').innerHTML = past.length > 0
    ? past.map(eventCardHtml).join('')
    : '<p class="empty">No past shows yet.</p>';
}

// ---- Event detail page ----

function renderEventDetail(id) {
  const event = events.find((e) => Number(e.id) === id);
  if (!event) {
    $('#event-detail').innerHTML = '<p class="empty">This event couldn’t be found.</p>';
    return;
  }

  const venue = event.venue;
  const facts = [
    ['Venue', venue ? venue.name : (event.venue_note || 'TBA')],
    ['Address', venue ? venueAddress(venue) : ''],
    ['Doors', event.doors],
    ['Show', event.show_time],
    ['Price', event.price],
    ['Ages', event.ages]
  ].filter(([, value]) => value);

  const factsHtml = facts
    .map(([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`)
    .join('');

  const tags = splitList(event.tags);
  const tagsHtml = tags.length === 0 ? '' : `
    <div class="event-tags">
      ${tags.map((tag) => `
        <button type="button" data-tag="${escapeHtml(tag.toLowerCase())}" title="See all ${escapeHtml(tag)} events">
          ${escapeHtml(tag)}
        </button>`).join('')}
    </div>`;

  const past = isPastEvent(event);
  const ticketUrl = past ? null : safeUrl(event.ticket_url);
  $('#detail-back').textContent = past ? '← Past shows' : '← All events';

  $('#event-detail').innerHTML = `
    <article class="event-detail">
      ${posterHtml(event)}
      <div>
        <div class="event-detail-date">${escapeHtml(formatLongDate(event.event_date))}</div>
        ${past ? '<p class="past-note">This show has already happened.</p>' : ''}
        <h2>${escapeHtml(eventTitle(event))}</h2>
        <p class="event-detail-lineup">${escapeHtml(splitList(event.lineup).join(' · '))}</p>
        <dl class="event-facts">${factsHtml}</dl>
        ${tagsHtml}
        <div class="action-buttons">
          ${ticketUrl ? `<a class="action-button" href="${escapeHtml(ticketUrl)}" target="_blank" rel="noopener">Tickets</a>` : ''}
          ${venue ? `<a class="action-button outline" href="#seattle-venue-${Number(event.venue_id)}">See venue</a>` : ''}
        </div>
        ${event.details ? `<p class="event-notes">${escapeHtml(event.details)}</p>` : ''}
      </div>
    </article>`;
}

$('#event-detail').addEventListener('click', (e) => {
  const button = e.target.closest('.event-tags button');
  if (!button) return;

  selectedTags.clear();
  selectedTags.add(button.dataset.tag);
  $('#event-search').value = '';
  renderTagFilter();
  renderEventGrid();
  location.hash = 'seattle-events';
});

// ---- Tag filter ----

function tagCounts() {
  const counts = new Map();
  for (const event of upcomingEvents()) {
    for (const tag of new Set(eventTags(event))) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function renderTagFilter() {
  const tags = tagCounts();

  for (const tag of [...selectedTags]) {
    if (!tags.some(([name]) => name === tag)) selectedTags.delete(tag);
  }

  if (tags.length > 0) {
    $('#tag-chips').innerHTML = tags.map(([tag, count]) => `
      <button type="button" class="tag-chip" data-tag="${escapeHtml(tag)}" aria-pressed="${selectedTags.has(tag)}">
        ${escapeHtml(tag)}<small>${count}</small>
      </button>`).join('');
  } else {
    $('#tag-chips').innerHTML = '<span class="no-tags">No tags yet. Add some when you post an event.</span>';
  }

  const count = selectedTags.size;
  $('#filter-note').textContent = count ? 'Showing events with any selected tag' : '';
  $('#filter-count').textContent = count ? `(${count})` : '';
  $('#filter-button').classList.toggle('active', count > 0);

  $('#active-tags').innerHTML = [...selectedTags].map((tag) => `
    <button type="button" data-tag="${escapeHtml(tag)}" aria-label="Remove ${escapeHtml(tag)} filter">
      ${escapeHtml(tag)} ✕
    </button>`).join('');
}

function setFilterPanelOpen(open) {
  $('#filter-panel').hidden = !open;
  $('#filter-button').setAttribute('aria-expanded', open);
  if (open) renderTagFilter();
}

function toggleTag(tag) {
  if (selectedTags.has(tag)) {
    selectedTags.delete(tag);
  } else {
    selectedTags.add(tag);
  }
  renderTagFilter();
  renderEventGrid();
}

$('#event-search').addEventListener('input', renderEventGrid);

$('#filter-button').addEventListener('click', (e) => {
  e.stopPropagation();
  setFilterPanelOpen($('#filter-panel').hidden);
});

$('#filter-panel').addEventListener('click', (e) => e.stopPropagation());

$('#tag-chips').addEventListener('click', (e) => {
  const chip = e.target.closest('.tag-chip');
  if (chip) toggleTag(chip.dataset.tag);
});

$('#active-tags').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (button) toggleTag(button.dataset.tag);
});

$('#filter-clear').addEventListener('click', () => {
  selectedTags.clear();
  renderTagFilter();
  renderEventGrid();
});

document.addEventListener('click', (e) => {
  if (!$('#filter-panel').hidden && !e.target.closest('.search-area')) {
    setFilterPanelOpen(false);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#filter-panel').hidden) {
    setFilterPanelOpen(false);
    $('#filter-button').focus();
  }
});

// ---- First-visit welcome ----

const WELCOME_KEY = 'theScene.welcomeDismissed';

function dismissWelcome() {
  $('#welcome').hidden = true;
  try { localStorage.setItem(WELCOME_KEY, '1'); } catch {}
}

function welcomeDismissed() {
  try { return localStorage.getItem(WELCOME_KEY) === '1'; } catch { return false; }
}

$('#welcome').hidden = welcomeDismissed();

$('#welcome-close').addEventListener('click', dismissWelcome);

$('#welcome-guide').addEventListener('click', () => {
  dismissWelcome();
  const guide = $('#newbie-guide');
  guide.open = true;
  guide.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

$('#newbie-guide').addEventListener('toggle', () => {
  if ($('#newbie-guide').open) dismissWelcome();
});
