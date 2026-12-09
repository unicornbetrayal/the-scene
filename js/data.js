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
      .select('id, name, address, city, lat, lng, website')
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

// Address -> { lat, lng } using OpenStreetMap's free geocoder (Nominatim).
// Limit: about one lookup per second.
async function geocode(name, address, city) {
  const query = [address || name, city || 'Seattle', 'WA'].filter(Boolean).join(', ');
  const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us&q='
    + encodeURIComponent(query);

  try {
    const response = await fetch(url);
    const results = await response.json();
    if (!results || !results[0]) return null;

    return {
      lat: Number(Number(results[0].lat).toFixed(6)),
      lng: Number(Number(results[0].lon).toFixed(6))
    };
  } catch (error) {
    console.error('Geocoding failed:', error);
    return null;
  }
}
