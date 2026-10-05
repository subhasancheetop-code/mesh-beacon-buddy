CREATE TABLE public.supply_requests (
  id uuid PRIMARY KEY,
  device_id text NOT NULL,
  item_name text NOT NULL,
  quantity_needed integer NOT NULL,
  description text NOT NULL DEFAULT '',
  place text NOT NULL DEFAULT '',
  lat double precision,
  lng double precision,
  media_path text,
  media_type text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT supply_requests_item_length CHECK (length(trim(item_name)) BETWEEN 1 AND 100),
  CONSTRAINT supply_requests_quantity_range CHECK (quantity_needed BETWEEN 1 AND 100000),
  CONSTRAINT supply_requests_description_length CHECK (length(description) <= 2000),
  CONSTRAINT supply_requests_media_type CHECK (media_type IS NULL OR media_type IN ('image', 'video'))
);
GRANT SELECT, INSERT ON public.supply_requests TO anon, authenticated;
GRANT ALL ON public.supply_requests TO service_role;
ALTER TABLE public.supply_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view supply requests" ON public.supply_requests FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can create supply requests" ON public.supply_requests FOR INSERT TO anon, authenticated WITH CHECK (length(device_id) BETWEEN 8 AND 80 AND length(trim(item_name)) BETWEEN 1 AND 100 AND quantity_needed BETWEEN 1 AND 100000 AND length(description) <= 2000);

CREATE TABLE public.supply_pledges (
  id uuid PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES public.supply_requests(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  quantity integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT supply_pledges_quantity_range CHECK (quantity BETWEEN 1 AND 100000)
);
GRANT SELECT, INSERT ON public.supply_pledges TO anon, authenticated;
GRANT ALL ON public.supply_pledges TO service_role;
ALTER TABLE public.supply_pledges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view supply pledges" ON public.supply_pledges FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can pledge supplies" ON public.supply_pledges FOR INSERT TO anon, authenticated WITH CHECK (length(device_id) BETWEEN 8 AND 80 AND quantity BETWEEN 1 AND 100000);

CREATE POLICY "App users can view emergency media" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'emergency-media');
CREATE POLICY "App users can upload emergency media" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'emergency-media' AND (storage.foldername(name))[1] = 'requests' AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif', 'mp4', 'webm', 'mov'));

ALTER PUBLICATION supabase_realtime ADD TABLE public.supply_requests, public.supply_pledges;