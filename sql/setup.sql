-- The Scene: database setup for Supabase
-- Paste this whole file into Supabase -> SQL Editor -> New query, then click Run.

-- Venues --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.venues (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        TEXT NOT NULL,
  address     TEXT,
  city        TEXT DEFAULT 'Seattle',
  lat         DOUBLE PRECISION,   -- for map pins later
  lng         DOUBLE PRECISION,
  website     TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Events --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  city        TEXT NOT NULL DEFAULT 'seattle',  -- matches the dropdown value
  title       TEXT,                             -- show name; leave blank to use the headliner
  lineup      TEXT NOT NULL,                    -- comma separated, headliner first
  event_date  DATE NOT NULL,
  doors       TEXT,                             -- e.g. 7:00 PM
  show_time   TEXT,
  venue_id    BIGINT REFERENCES public.venues(id) ON DELETE SET NULL,
  venue_note  TEXT,                             -- e.g. DM for address, if no venue row
  price       TEXT,                             -- e.g. $15, Free, $10 adv / $15 door
  ages        TEXT,                             -- e.g. All ages, 21+
  tags        TEXT,                             -- comma separated, e.g. punk, hardcore
  poster_url  TEXT,                             -- link to the flyer image
  ticket_url  TEXT,
  details     TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS events_city_date ON public.events (city, event_date);

-- Anyone visiting the site can read. Nobody can write through the website.
-- Add/edit rows in the Supabase Table Editor instead.
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.venues, public.events TO anon, authenticated;

DROP POLICY IF EXISTS "Public can read venues" ON public.venues;
CREATE POLICY "Public can read venues" ON public.venues
  FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "Public can read events" ON public.events;
CREATE POLICY "Public can read events" ON public.events
  FOR SELECT TO anon, authenticated USING (TRUE);

-- Example rows from old events that were hosted on https://seattleareapunkshows.org/. These are deleted now.
INSERT INTO public.venues (name, address, city) VALUES
  ('Church Cantina', NULL, 'Tacoma'),
  ('Lucky Dime', '1810 Hewitt Ave', 'Everett');

INSERT INTO public.events (title, lineup, event_date, doors, show_time, venue_id, venue_note, price, ages, tags) VALUES
  ('The Rowboat', 'Flubber, Uncanny Alley, Stereo Plague, Kim Frasier, Lawn Darts', '2026-12-04', '6:00 PM', '6:30 PM', NULL, 'DM for address', '$5', NULL, 'punk, house show'),
  ('Blood Orchid — Cold Day in Hell Tour', 'Blood Orchid, The Phantom Eyes', '2026-12-05', NULL, NULL, (SELECT id FROM public.venues WHERE name = 'Church Cantina'), NULL, NULL, NULL, 'tour'),
  ('3rd on Pike', 'Built to Break, Focal Point, Liaison', '2026-12-04', '7:00 PM', '8:00 PM', NULL, 'Lucky Liquor presents', '$15', 'All ages', 'hardcore'),
  ('Cybercrime', 'Cybercrime', '2026-12-04', '7:00 PM', '8:00 PM', (SELECT id FROM public.venues WHERE name = 'Lucky Dime'), NULL, '$15', 'All ages', NULL);