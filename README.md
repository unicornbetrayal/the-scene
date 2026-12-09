# The Scene

Local show listings with a venue map. Live at https://thescene.cc

## Files

- `index.html` – page structure
- `css/styles.css` – styles
- `js/config.js` – Supabase URL/key and settings
- `js/events.js` – events tab
- `js/venues.js` – venues tab and map
- `js/admin.js` – admin page
- `js/app.js` – page switching and start-up
- `js/data.js`, `js/utils.js`, `js/sample-data.js` – shared code
- `sql/` – database setup

## Run locally

Open `index.html` with the VS Code Live Server extension.

## Contributing

Fork, make changes, open a pull request into `main`.

Don't commit the Supabase secret key or the admin password.

## Database setup

In Supabase SQL Editor, run `sql/setup.sql`, then `sql/add-submissions.sql`.
