// Supabase project settings (Project Settings -> API Keys).
// The publishable key is meant to be public. Never put the secret key here.
const SUPABASE_URL = 'https://cgjcalgzlhxmjcuwlbrd.supabase.co';
const SUPABASE_KEY = 'sb_publishable_HK3EcoZoLEBMuddmndKtcQ_GssBtneB';

// The shared team account used by the Admin page. Only the password is typed in.
const EDITOR_EMAIL = 'editor@thescene.cc';

// Cloudflare Turnstile site key for the CAPTCHA on the Admin login. The site key is public;
// the secret key only goes in Supabase. Leave blank to turn the CAPTCHA off.
const TURNSTILE_SITE_KEY = '0x4AAAAAAGubMwN9Zxf1CavM';

// Where the map starts before any pins are loaded.
const MAP_START = { lat: 47.6062, lng: -122.3321, zoom: 11 };
