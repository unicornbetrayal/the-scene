// Venues tab: Leaflet map with a pin per venue, plus a list next to it.

let map = null;
let pinLayer = null;
let selectedVenueId = null;
let mapHasBeenFitted = false;
const markers = new Map();

function hasLocation(venue) {
  return venue.lat !== null && venue.lng !== null
    && Number.isFinite(Number(venue.lat)) && Number.isFinite(Number(venue.lng));
}

function upcomingEventsAt(venue) {
  const today = todayString();
  return events
    .filter((event) => Number(event.venue_id) === Number(venue.id) && String(event.event_date) >= today)
    .sort((a, b) => String(a.event_date).localeCompare(String(b.event_date)));
}

function pinIcon() {
  return L.divIcon({
    className: 'map-pin',
    html: `
      <svg viewBox="0 0 28 40" width="28" height="40">
        <path d="M14 1C7 1 1.5 6.6 1.5 13.6 1.5 23.3 14 39 14 39s12.5-15.7 12.5-25.4C26.5 6.6 21 1 14 1z"
              fill="#800020" stroke="#000" stroke-width="1.5"/>
        <circle cx="14" cy="14" r="5" fill="#FFF5DA"/>
      </svg>`,
    iconSize: [28, 40],
    iconAnchor: [14, 40],
    popupAnchor: [0, -36]
  });
}

function popupHtml(venue) {
  const upcoming = upcomingEventsAt(venue);
  const website = safeUrl(venue.website);

  const showsHtml = upcoming.length === 0
    ? '<small>No upcoming shows listed.</small>'
    : `<ul>${upcoming.slice(0, 4).map((event) => `
        <li>
          <a href="#seattle-event-${Number(event.id)}">
            ${escapeHtml(formatShortDate(event.event_date))} · ${escapeHtml(eventTitle(event))}
          </a>
        </li>`).join('')}
      </ul>`;

  const websiteHtml = /^https?:/i.test(website)
    ? `<div class="popup-website"><a href="${escapeHtml(website)}" target="_blank" rel="noopener">Website</a></div>`
    : '';

  return `
    <div class="map-popup">
      <b>${escapeHtml(venue.name)}</b>
      <small>${escapeHtml(venueAddress(venue))}</small>
      ${showsHtml}
      ${websiteHtml}
    </div>`;
}

function venueItemHtml(venue) {
  const count = upcomingEventsAt(venue).length;
  const address = venueAddress(venue) || 'Address not listed';

  return `
    <button type="button" class="venue-item" data-id="${Number(venue.id)}"
            aria-current="${Number(venue.id) === selectedVenueId}">
      <b>${escapeHtml(venue.name)}</b>
      <small>${escapeHtml(address)}${hasLocation(venue) ? '' : ' · not on the map yet'}</small>
      ${count ? `<span class="venue-item-count">${count} upcoming show${count === 1 ? '' : 's'}</span>` : ''}
    </button>`;
}

function renderVenues(zoomToFit) {
  const search = $('#venue-search').value.trim().toLowerCase();

  const matches = venues
    .filter((venue) => !search || [venue.name, venue.address, venue.city].join(' ').toLowerCase().includes(search))
    .sort((a, b) => upcomingEventsAt(b).length - upcomingEventsAt(a).length
      || String(a.name).localeCompare(String(b.name)));

  if (matches.length > 0) {
    $('#venue-list').innerHTML = matches.map(venueItemHtml).join('');
  } else {
    const text = search ? 'No venues match that search.' : 'No venues yet.';
    $('#venue-list').innerHTML = `<p class="empty">${text}</p>`;
  }

  if (!map) return;

  pinLayer.clearLayers();
  markers.clear();

  for (const venue of matches.filter(hasLocation)) {
    const marker = L.marker([Number(venue.lat), Number(venue.lng)], {
      icon: pinIcon(),
      title: venue.name,
      alt: venue.name
    });
    marker.bindPopup(popupHtml(venue));
    marker.on('click', () => selectVenue(Number(venue.id)));
    marker.addTo(pinLayer);
    markers.set(Number(venue.id), marker);
  }

  if ((zoomToFit || !mapHasBeenFitted) && markers.size > 0) {
    const bounds = L.latLngBounds([...markers.values()].map((marker) => marker.getLatLng()));
    map.fitBounds(bounds, { paddingTopLeft: [40, 60], paddingBottomRight: [40, 20], maxZoom: 14 });
    mapHasBeenFitted = true;
  }
}

function selectVenue(id) {
  selectedVenueId = id;

  for (const item of document.querySelectorAll('.venue-item')) {
    item.setAttribute('aria-current', Number(item.dataset.id) === id);
  }

  const item = document.querySelector(`.venue-item[data-id="${id}"]`);
  if (item && window.innerWidth > 800) {
    item.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

// Leaflet needs the map box to be visible to size itself, so the map is
// created the first time the Venues tab opens.
function showVenuesTab() {
  if (!window.L) {
    renderVenues();
    return;
  }

  const firstTime = !map;
  if (firstTime) {
    map = L.map('venue-map').setView([MAP_START.lat, MAP_START.lng], MAP_START.zoom);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    pinLayer = L.layerGroup().addTo(map);
  }

  requestAnimationFrame(() => {
    map.invalidateSize();
    renderVenues(firstTime);
  });
}

$('#venue-search').addEventListener('input', () => renderVenues(true));

$('#venue-list').addEventListener('click', (e) => {
  const item = e.target.closest('.venue-item');
  if (!item) return;

  const id = Number(item.dataset.id);
  selectVenue(id);

  const marker = markers.get(id);
  if (!marker) {
    if (!item.querySelector('.no-location')) {
      item.insertAdjacentHTML('beforeend',
        '<small class="no-location">This venue doesn’t have a map location yet. Add one under Admin → Venues.</small>');
    }
    return;
  }

  if (window.innerWidth <= 800) {
    $('#venue-map').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 15), { duration: 0.6 });
  marker.openPopup();
});
