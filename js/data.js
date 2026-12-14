// Loading and saving data in Supabase.

const db = (SUPABASE_URL && SUPABASE_KEY && window.supabase)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

let events = [];
let venues = [];

function errorText(error) {
  return (error && (error.message || error.details || error.hint)) || String(error);
}

async function loadEvents() {
  if (!db) return SAMPLE_EVENTS;

  try {
    const { data, error } = await db
      .from('events')
      .select('*, venue:venues(name, address, city, website)')
      .eq('city', 'seattle')
      .order('event_date', { ascending: true });

    if (error) throw error;
    console.log(`Loaded ${data.length} events from Supabase`);
    return data;
  } catch (error) {
    console.warn('Could not load events, showing sample data instead: ' + errorText(error));
    return SAMPLE_EVENTS;
  }
}

async function loadVenues() {
  if (!db) return SAMPLE_VENUES;

  try {
    const { data, error } = await db
      .from('venues')
      .select('*')
      .order('name');

    if (error) throw error;
    return data;
  } catch (error) {
    console.warn('Could not load venues, showing sample data instead: ' + errorText(error));
    return SAMPLE_VENUES;
  }
}

async function refreshData() {
  [events, venues] = await Promise.all([loadEvents(), loadVenues()]);
  renderEventGrid();
  renderVenues(true);
}

// Looks up a place with OpenStreetMap's free geocoder (Nominatim).
// Limit: about one lookup per second.
async function searchMap(query, extraParams = {}) {
  const params = new URLSearchParams({
    format: 'jsonv2', limit: 1, countrycodes: 'us', addressdetails: 1, q: query, ...extraParams
  });

  try {
    const response = await fetch('https://nominatim.openstreetmap.org/search?' + params);
    const [result] = await response.json();
    if (!result) return null;

    const parts = result.address || {};
    return {
      name: result.name || '',
      address: [parts.house_number, parts.road].filter(Boolean).join(' '),
      city: parts.city || parts.town || parts.village || '',
      lat: Number(Number(result.lat).toFixed(6)),
      lng: Number(Number(result.lon).toFixed(6))
    };
  } catch (error) {
    console.error('Map lookup failed:', error);
    return null;
  }
}

async function geocode(name, address, city) {
  const query = [address || name, city || 'Seattle', 'WA'].filter(Boolean).join(', ');
  const place = await searchMap(query);
  return place && { lat: place.lat, lng: place.lng };
}

// Finds a venue's street address from its name. If it isn't in the given city,
// tries the wider Seattle area, since nearby venues often get listed as Seattle.
async function findVenueByName(name, city) {
  const place = await searchMap([name, city || 'Seattle', 'WA'].join(', '));
  if (place) return place;

  await new Promise((resolve) => setTimeout(resolve, 1100));
  return searchMap(name, { viewbox: '-122.6,47.9,-121.9,47.2', bounded: 1 });
}
