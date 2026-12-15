CREATE TABLE public.helper_activator_releases (
  platform text PRIMARY KEY CHECK (platform IN ('windows','mac','android')),
  version text NOT NULL CHECK (version ~ '^[0-9]+(\.[0-9]+){1,3}$'),
  asset_url text NOT NULL CHECK (asset_url ~ '^/__l5e/assets-v1/[0-9a-f-]{36}/[A-Za-z0-9._-]+$'),
  file_name text NOT NULL CHECK (file_name ~ '^[A-Za-z0-9._-]+$'),
  file_size bigint NOT NULL CHECK (file_size > 0),
  content_type text NOT NULL DEFAULT 'application/octet-stream',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.helper_activator_releases TO service_role;
ALTER TABLE public.helper_activator_releases ENABLE ROW LEVEL SECURITY;

INSERT INTO public.helper_activator_releases (platform, version, asset_url, file_name, file_size, content_type) VALUES
 ('windows','1.0.2','/__l5e/assets-v1/be199d69-e098-44fa-983b-e6b6695904c3/BM-Helper-Activator-1.0.2-Windows.exe','BM-Helper-Activator-1.0.2-Windows.exe',105979163,'application/octet-stream');