CREATE TABLE public.player_series_first_seen (
  series_id text PRIMARY KEY,
  first_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX player_series_first_seen_recent_idx
  ON public.player_series_first_seen (first_seen_at DESC)
  WHERE first_seen_at IS NOT NULL;

GRANT ALL ON public.player_series_first_seen TO service_role;
ALTER TABLE public.player_series_first_seen ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.player_series_catalog_state (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  baseline_at timestamptz,
  refreshed_at timestamptz,
  refresh_started_at timestamptz NOT NULL DEFAULT '1970-01-01T00:00:00Z',
  refresh_error text
);

GRANT ALL ON public.player_series_catalog_state TO service_role;
ALTER TABLE public.player_series_catalog_state ENABLE ROW LEVEL SECURITY;

INSERT INTO public.player_series_catalog_state (id) VALUES (1) ON CONFLICT DO NOTHING;