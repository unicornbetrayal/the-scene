// Shown when the database can't be reached (for example, when opening
// index.html straight from your computer). Venue pins are approximate.

const SAMPLE_EVENTS = [
  {
    id: 1,
    title: 'The Rowboat',
    lineup: 'Flubber, Uncanny Alley, Stereo Plague, Kim Frasier, Lawn Darts',
    event_date: '2026-12-04',
    doors: '6:00 PM',
    show_time: '6:30 PM',
    venue_id: null,
    venue: null,
    venue_note: 'DM for address',
    price: '$5',
    tags: 'punk, house show'
  },
  {
    id: 2,
    title: 'Blood Orchid — Cold Day in Hell Tour',
    lineup: 'Blood Orchid, The Phantom Eyes',
    event_date: '2026-12-05',
    venue_id: 1,
    venue: { name: 'Church Cantina', address: '', city: 'Tacoma' },
    tags: 'tour'
  },
  {
    id: 3,
    title: '3rd on Pike',
    lineup: 'Built to Break, Focal Point, Liaison',
    event_date: '2026-12-04',
    doors: '7:00 PM',
    show_time: '8:00 PM',
    venue_id: null,
    venue: null,
    venue_note: 'Lucky Liquor presents',
    price: '$15',
    ages: 'All ages',
    tags: 'hardcore'
  },
  {
    id: 4,
    title: 'Cybercrime',
    lineup: 'Cybercrime',
    event_date: '2026-12-04',
    doors: '7:00 PM',
    show_time: '8:00 PM',
    venue_id: 2,
    venue: { name: 'Lucky Dime', address: '1810 Hewitt Ave', city: 'Everett' },
    price: '$15',
    ages: 'All ages'
  }
];

const SAMPLE_VENUES = [
  { id: 1, name: 'Church Cantina', address: '', city: 'Tacoma', lat: 47.2529, lng: -122.4443 },
  { id: 2, name: 'Lucky Dime', address: '1810 Hewitt Ave', city: 'Everett', lat: 47.979, lng: -122.205 }
];
