# The Scene

https://thescene.cc

## Files

- `index.html`: page structure
- `css/styles.css`: styles
- `js/config.js`: Supabase URL/key and settings
- `js/events.js`: events tab
- `js/venues.js`: venues tab and map
- `js/admin.js`: admin page
- `js/feedback.js`: feedback form and the admin feedback list
- `js/app.js`: page switching and start-up
- `js/data.js`: loads data from Supabase
- `js/utils.js`: helper functions
- `sql/`: database setup (does not need to be used if you are only changing the front-end)
- `supabase/functions/`: server code that runs on Supabase (checks the CAPTCHA before saving feedback). Changes here must be redeployed in Supabase

## Run locally

Open `index.html` with the VS Code Live Server extension. Opening the file directly will work but it won't load the map.