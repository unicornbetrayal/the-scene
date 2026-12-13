// Admin page: log in, add events, edit or remove events, manage venues.
// What a logged-in editor is allowed to change is enforced by the database
// rules in sql/add-submissions.sql, not by this file.

const POSTER_HINT = 'JPG, PNG, WebP or GIF, up to 10 MB. You can also drag it here.';
const MAX_POSTER_SIZE = 10 * 1024 * 1024;

let posterFile = null;
let editingEvent = null; // the event being edited, or null when adding a new one

// ---- Login ----

async function renderAdmin() {
  $('#admin-offline').hidden = Boolean(db);
  if (!db) {
    $('#login-form').hidden = true;
    $('#admin-panel').hidden = true;
    return;
  }

  const { data } = await db.auth.getSession();
  const loggedIn = Boolean(data.session);

  $('#login-form').hidden = loggedIn;
  $('#admin-panel').hidden = !loggedIn;
  if (loggedIn) fillVenueDropdown();
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  showMessage($('#login-message'), '');

  const { error } = await db.auth.signInWithPassword({
    email: EDITOR_EMAIL,
    password: $('#login-password').value
  });

  if (error) {
    console.error('Login error:', error);
    const wrongPassword = /invalid login credentials/i.test(error.message);
    showMessage($('#login-message'), wrongPassword ? 'Wrong password.' : 'Couldn’t log in: ' + error.message);
    return;
  }

  $('#login-password').value = '';
  renderAdmin();
});

$('#logout-button').addEventListener('click', async () => {
  await db.auth.signOut();
  renderAdmin();
});

// ---- Admin tabs ----

function setAdminTab(name) {
  const editMatch = String(name).match(/^edit-(\d+)$/);

  $('#admin-tab-add').setAttribute('aria-selected', name === 'add');
  $('#admin-tab-remove').setAttribute('aria-selected', name === 'remove' || Boolean(editMatch));
  $('#admin-tab-venues').setAttribute('aria-selected', name === 'venues');
  $('#admin-tab-feedback').setAttribute('aria-selected', name === 'feedback');

  $('#event-form').hidden = name !== 'add' && !editMatch;
  $('#remove-pane').hidden = name !== 'remove';
  $('#venues-pane').hidden = name !== 'venues';
  $('#feedback-pane').hidden = name !== 'feedback';

  if (editMatch) {
    startEditing(Number(editMatch[1]));
  } else if (editingEvent) {
    resetEventForm();
  }

  if (name === 'remove') {
    showMessage($('#remove-message'), '');
    renderRemoveList();
  }
  if (name === 'venues') {
    showMessage($('#venue-admin-message'), '');
    renderVenueAdminList();
  }
  if (name === 'feedback') {
    showMessage($('#feedback-admin-message'), '');
    renderFeedbackList();
  }
}

$('#admin-tab-add').addEventListener('click', () => { location.hash = 'seattle-admin'; });
$('#admin-tab-remove').addEventListener('click', () => { location.hash = 'seattle-admin-remove'; });
$('#admin-tab-venues').addEventListener('click', () => { location.hash = 'seattle-admin-venues'; });
$('#admin-tab-feedback').addEventListener('click', () => { location.hash = 'seattle-admin-feedback'; });

// ---- Add event ----

function fillVenueDropdown() {
  const options = venues.map((venue) => {
    const city = venue.city ? ` (${escapeHtml(venue.city)})` : '';
    return `<option value="${Number(venue.id)}">${escapeHtml(venue.name)}${city}</option>`;
  });

  const current = $('#event-venue').value;
  $('#event-venue').innerHTML = [
    '<option value="">Choose a venue…</option>',
    ...options,
    '<option value="new">+ New venue</option>',
    '<option value="none">No venue / secret location</option>'
  ].join('');
  $('#event-venue').value = current;
}

$('#event-venue').addEventListener('change', (e) => {
  $('#new-venue-fields').hidden = e.target.value !== 'new';
  $('#venue-note-field').hidden = e.target.value !== 'none';
});

function choosePoster(file) {
  if (!file) return;

  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
    showMessage($('#form-message'), 'The poster has to be a JPG, PNG, WebP or GIF.');
    return;
  }
  if (file.size > MAX_POSTER_SIZE) {
    showMessage($('#form-message'), 'That image is over 10 MB. Try a smaller version.');
    return;
  }

  showMessage($('#form-message'), '');
  posterFile = file;
  $('#poster-file-name').textContent = file.name;

  const reader = new FileReader();
  reader.onload = () => {
    $('#poster-preview').style.backgroundImage = `url("${reader.result}")`;
  };
  reader.readAsDataURL(file);
}

$('#poster-input').addEventListener('change', (e) => choosePoster(e.target.files[0]));

const posterDrop = $('#poster-drop');
posterDrop.addEventListener('dragover', (e) => {
  e.preventDefault();
  posterDrop.classList.add('dragging');
});
posterDrop.addEventListener('dragleave', () => posterDrop.classList.remove('dragging'));
posterDrop.addEventListener('drop', (e) => {
  e.preventDefault();
  posterDrop.classList.remove('dragging');
  choosePoster(e.dataTransfer.files[0]);
});

function resetEventForm() {
  $('#event-form').reset();
  $('#poster-preview').style.backgroundImage = '';
  $('#poster-file-name').textContent = POSTER_HINT;
  $('#new-venue-fields').hidden = true;
  $('#venue-note-field').hidden = true;
  posterFile = null;
  editingEvent = null;
  $('#edit-banner').hidden = true;
  $('#submit-button').textContent = 'Post event';
  showMessage($('#form-message'), '');
}

// ---- Edit event ----

function startEditing(id) {
  if (editingEvent && Number(editingEvent.id) === id) return;

  const event = events.find((e) => Number(e.id) === id);
  if (!event) {
    // Events may still be loading; showPage runs again once they arrive.
    if (events.length > 0) location.hash = 'seattle-admin-remove';
    return;
  }

  resetEventForm();
  fillVenueDropdown();
  editingEvent = event;

  const set = (selector, value) => { $(selector).value = value == null ? '' : value; };
  set('#event-title', event.title);
  set('#event-lineup', event.lineup);
  set('#event-date', event.event_date);
  set('#event-doors', event.doors);
  set('#event-show', event.show_time);
  set('#event-price', event.price);
  set('#event-ages', event.ages);
  set('#event-tags', Array.isArray(event.tags) ? event.tags.join(', ') : event.tags);
  set('#event-tickets', event.ticket_url);
  set('#event-details', event.details);

  if (event.venue_id) {
    set('#event-venue', event.venue_id);
  } else if (event.venue_note) {
    set('#event-venue', 'none');
    set('#venue-note', event.venue_note);
    $('#venue-note-field').hidden = false;
  }

  const posterUrl = safeUrl(event.poster_url);
  if (posterUrl) {
    $('#poster-preview').style.backgroundImage = `url("${posterUrl}")`;
    $('#poster-file-name').textContent = 'Current poster. Choose a new image to replace it.';
  }

  $('#edit-banner-title').textContent = eventTitle(event);
  $('#edit-banner').hidden = false;
  $('#submit-button').textContent = 'Save changes';
}

$('#edit-cancel').addEventListener('click', () => {
  resetEventForm();
  location.hash = 'seattle-admin-remove';
});

async function uploadPoster(file, date) {
  const extension = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${date}-${Date.now()}.${extension}`;

  const { error } = await db.storage.from('posters').upload(path, file, { contentType: file.type });
  if (error) throw error;

  return db.storage.from('posters').getPublicUrl(path).data.publicUrl;
}

async function createVenue(name, address, city) {
  const coords = await geocode(name, address, city);

  const { data, error } = await db
    .from('venues')
    .insert({
      name,
      address: address || null,
      city: city || null,
      lat: coords ? coords.lat : null,
      lng: coords ? coords.lng : null
    })
    .select('id')
    .single();

  if (error) throw error;
  return data.id;
}

$('#event-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const value = (selector) => $(selector).value.trim();
  const venueChoice = $('#event-venue').value;
  const message = $('#form-message');

  if (!value('#event-lineup') || !value('#event-date')) {
    showMessage(message, 'Lineup and date are required.');
    return;
  }
  if (venueChoice === 'new' && !value('#venue-name')) {
    showMessage(message, 'Give the new venue a name.');
    return;
  }
  if (value('#event-tickets') && !/^https?:\/\//i.test(value('#event-tickets'))) {
    showMessage(message, 'The ticket link should start with https://');
    return;
  }

  const button = $('#submit-button');
  button.disabled = true;

  try {
    let posterUrl = null;
    if (posterFile) {
      button.textContent = 'Uploading poster…';
      posterUrl = await uploadPoster(posterFile, value('#event-date'));
    }

    button.textContent = 'Saving…';

    let venueId = /^\d+$/.test(venueChoice) ? Number(venueChoice) : null;
    if (venueChoice === 'new') {
      venueId = await createVenue(value('#venue-name'), value('#venue-address'), value('#venue-city'));
    }

    const newEvent = {
      city: 'seattle',
      title: value('#event-title') || null,
      lineup: value('#event-lineup'),
      event_date: value('#event-date'),
      doors: value('#event-doors') || null,
      show_time: value('#event-show') || null,
      venue_id: venueId,
      venue_note: venueChoice === 'none' ? (value('#venue-note') || null) : null,
      price: value('#event-price') || null,
      ages: value('#event-ages') || null,
      tags: value('#event-tags') || null,
      ticket_url: value('#event-tickets') || null,
      details: value('#event-details') || null,
      poster_url: posterUrl
    };

    let savedId;
    if (editingEvent) {
      const oldPosterPath = posterUrl ? posterPathFromUrl(editingEvent.poster_url) : null;
      if (!posterUrl) delete newEvent.poster_url; // keep the current poster

      const { data, error } = await db.from('events').update(newEvent).eq('id', editingEvent.id).select('id');
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('row-level security: the change wasn’t saved');
      savedId = data[0].id;

      if (oldPosterPath) await db.storage.from('posters').remove([oldPosterPath]);
    } else {
      const { data, error } = await db.from('events').insert(newEvent).select('id').single();
      if (error) throw error;
      savedId = data.id;
    }

    resetEventForm();
    await refreshData();
    location.hash = 'seattle-event-' + Number(savedId);
  } catch (error) {
    console.error(error);
    const notAllowed = /row-level security|permission|unauthorized|403/i.test(error.message || '');
    showMessage(message, notAllowed
      ? `The editor login isn’t on the editors list yet. Add ${EDITOR_EMAIL} to the editors table in Supabase.`
      : 'Something went wrong: ' + errorText(error));
  } finally {
    button.disabled = false;
    button.textContent = editingEvent ? 'Save changes' : 'Post event';
  }
});

// ---- Edit or remove events ----

function adminEventRowHtml(event) {
  return `
    <div class="admin-row with-poster" data-id="${Number(event.id)}">
      ${posterHtml(event)}
      <div>
        <b>${escapeHtml(eventTitle(event))}</b>
        <small>${escapeHtml(formatShortDate(event.event_date))} · ${escapeHtml(venueLabel(event))}</small>
      </div>
      <div class="row-actions">${eventRowButtons()}</div>
    </div>`;
}

function renderRemoveList() {
  const byDate = (a, b) => String(a.event_date).localeCompare(String(b.event_date));
  const upcoming = events.filter((event) => !isPastEvent(event)).sort(byDate);
  const past = events.filter(isPastEvent).sort((a, b) => byDate(b, a));

  // Keep the past events section open if it was open before this re-render.
  const pastSection = $('#remove-list .past-events');
  const pastOpen = Boolean(pastSection && pastSection.open);

  const upcomingHtml = upcoming.length > 0
    ? upcoming.map(adminEventRowHtml).join('')
    : '<p class="empty">No upcoming events.</p>';

  const pastHtml = past.length === 0 ? '' : `
    <details class="past-events"${pastOpen ? ' open' : ''}>
      <summary>Past events <span>(${past.length})</span></summary>
      <div class="admin-list">${past.map(adminEventRowHtml).join('')}</div>
    </details>`;

  $('#remove-list').innerHTML = upcomingHtml + pastHtml;
}

function eventRowButtons() {
  return `
    <button type="button" data-action="edit">Edit</button>
    <button type="button" class="danger" data-action="ask">Remove</button>`;
}

function posterPathFromUrl(url) {
  const match = String(url || '').match(/\/object\/public\/posters\/(.+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}

async function removeEvent(id) {
  const event = events.find((e) => Number(e.id) === id);
  const message = $('#remove-message');
  showMessage(message, '');

  const { error } = await db.from('events').delete().eq('id', id);
  if (error) {
    console.error(error);
    showMessage(message, 'Couldn’t remove it: ' + error.message);
    renderRemoveList();
    return;
  }

  const posterPath = event && posterPathFromUrl(event.poster_url);
  if (posterPath) await db.storage.from('posters').remove([posterPath]);

  await refreshData();
  renderRemoveList();

  const stillThere = events.some((e) => Number(e.id) === id);
  showMessage(message, stillThere
    ? `It didn’t go through. Make sure ${EDITOR_EMAIL} is on the editors list.`
    : 'Event removed.');
}

$('#remove-list').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  const row = e.target.closest('.admin-row');
  if (!button || !row) return;

  const actions = row.querySelector('.row-actions');
  const action = button.dataset.action;

  if (action === 'edit') {
    location.hash = 'seattle-admin-edit-' + Number(row.dataset.id);
  } else if (action === 'ask') {
    actions.innerHTML = `
      <button type="button" class="primary" data-action="confirm">Yes, remove</button>
      <button type="button" data-action="cancel">Cancel</button>`;
  } else if (action === 'cancel') {
    actions.innerHTML = eventRowButtons();
  } else if (action === 'confirm') {
    button.disabled = true;
    button.textContent = 'Removing…';
    removeEvent(Number(row.dataset.id));
  }
});

// ---- Venues ----

function renderVenueAdminList() {
  if (venues.length === 0) {
    $('#venue-admin-list').innerHTML = '<p class="empty">No venues yet. They’re added from the Add event form.</p>';
    return;
  }

  $('#venue-admin-list').innerHTML = venues.map((venue) => {
    const coordinates = hasLocation(venue) ? `${venue.lat}, ${venue.lng}` : '';
    const status = hasLocation(venue) ? 'on the map' : 'not on the map';

    return `
      <div class="admin-row" data-id="${Number(venue.id)}">
        <div>
          <b>${escapeHtml(venue.name)}</b>
          <small>${escapeHtml(venueAddress(venue) || 'No address')} · ${status}</small>
        </div>
        <div class="row-actions">
          <input aria-label="Latitude, longitude for ${escapeHtml(venue.name)}"
                 placeholder="47.6145, -122.3195" value="${escapeHtml(coordinates)}">
          <button type="button" data-action="find">Find</button>
          <button type="button" class="primary" data-action="save">Save</button>
          <button type="button" class="danger" data-action="remove">Remove</button>
        </div>
      </div>`;
  }).join('');
}

function parseCoordinates(text) {
  const match = text.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (!match) return null;

  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

async function findVenueLocation(venue, row, button) {
  const message = $('#venue-admin-message');
  button.textContent = 'Finding…';

  const coords = await geocode(venue.name, venue.address, venue.city);
  if (coords) {
    row.querySelector('input').value = `${coords.lat}, ${coords.lng}`;
    showMessage(message, `Found a spot for ${venue.name}. Check it, then press Save.`);
  } else {
    showMessage(message, `Couldn’t find ${venue.name}. In Google Maps, right-click the venue, `
      + 'copy the numbers at the top, and paste them in.');
  }

  button.textContent = 'Find';
}

async function saveVenueLocation(venue, row, button) {
  const message = $('#venue-admin-message');
  const coords = parseCoordinates(row.querySelector('input').value);

  if (!coords) {
    showMessage(message, 'Enter the location as two numbers, like 47.6145, -122.3195');
    return;
  }

  button.textContent = 'Saving…';
  const { error } = await db.from('venues').update(coords).eq('id', venue.id);

  if (error) {
    showMessage(message, 'Couldn’t save: ' + error.message);
    button.textContent = 'Save';
    return;
  }

  await refreshData();
  renderVenueAdminList();
  showMessage(message, `${venue.name} is on the map.`);
}

function askToRemoveVenue(venue, row) {
  if (row.querySelector('.confirm-row')) return;

  const eventCount = events.filter((event) => Number(event.venue_id) === Number(venue.id)).length;
  const warning = eventCount
    ? ` ${eventCount} event${eventCount === 1 ? '' : 's'} at this venue will stay up but show “Venue TBA”.`
    : '';

  row.insertAdjacentHTML('beforeend', `
    <div class="confirm-row">
      <span>Remove ${escapeHtml(venue.name)}?${warning}</span>
      <div>
        <button type="button" class="primary" data-action="confirm-remove">Yes, remove</button>
        <button type="button" data-action="cancel-remove">Cancel</button>
      </div>
    </div>`);
}

async function removeVenue(venue, button) {
  const message = $('#venue-admin-message');
  button.textContent = 'Removing…';

  const { error } = await db.from('venues').delete().eq('id', venue.id);
  await refreshData();

  const stillThere = venues.some((v) => Number(v.id) === Number(venue.id));
  if (!error && !stillThere) {
    fillVenueDropdown();
    renderVenueAdminList();
    showMessage(message, `${venue.name} was removed.`);
    return;
  }

  if (error) console.error(error);
  button.textContent = 'Yes, remove';
  showMessage(message, error
    ? 'Couldn’t remove it: ' + error.message
    : 'It didn’t go through. Run sql/add-venue-delete.sql in Supabase to allow removing venues.');
}

$('#venue-admin-list').addEventListener('click', async (e) => {
  const button = e.target.closest('button');
  const row = e.target.closest('.admin-row');
  if (!button || !row) return;

  const venue = venues.find((v) => Number(v.id) === Number(row.dataset.id));
  const action = button.dataset.action;

  if (action === 'remove') {
    askToRemoveVenue(venue, row);
    return;
  }
  if (action === 'cancel-remove') {
    row.querySelector('.confirm-row').remove();
    return;
  }

  button.disabled = true;
  showMessage($('#venue-admin-message'), '');

  if (action === 'find') await findVenueLocation(venue, row, button);
  if (action === 'save') await saveVenueLocation(venue, row, button);
  if (action === 'confirm-remove') await removeVenue(venue, button);

  button.disabled = false;
});

$('#find-all-locations').addEventListener('click', async () => {
  const button = $('#find-all-locations');
  const missing = venues.filter((venue) => !hasLocation(venue));

  if (missing.length === 0) {
    showMessage($('#venue-admin-message'), 'Every venue already has a location.');
    return;
  }

  button.disabled = true;
  const found = [];
  const notFound = [];

  for (const [i, venue] of missing.entries()) {
    button.textContent = `Finding ${i + 1} of ${missing.length}…`;

    const coords = await geocode(venue.name, venue.address, venue.city);
    if (coords) {
      const { error } = await db.from('venues').update(coords).eq('id', venue.id);
      if (error) console.error(error);
      (error ? notFound : found).push(venue.name);
    } else {
      notFound.push(venue.name);
    }

    await new Promise((resolve) => setTimeout(resolve, 1100));
  }

  await refreshData();
  renderVenueAdminList();
  button.disabled = false;
  button.textContent = 'Find all missing locations';

  let text = '';
  if (found.length) text += `Added ${found.length} to the map: ${found.join(', ')}. Check the pins look right. `;
  if (notFound.length) text += `Couldn’t find: ${notFound.join(', ')}. Add an address for those, or paste coordinates from Google Maps.`;
  showMessage($('#venue-admin-message'), text);
});
