CREATE TABLE public.community_reports (
  id uuid PRIMARY KEY,
  device_id text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  place text NOT NULL DEFAULT '',
  photo text,
  lat double precision,
  lng double precision,
  helpers integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.community_reports TO anon, authenticated;
GRANT ALL ON public.community_reports TO service_role;
ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view reports" ON public.community_reports FOR SELECT USING (true);
CREATE POLICY "Anyone can file reports" ON public.community_reports FOR INSERT WITH CHECK (length(description) BETWEEN 1 AND 2000 AND length(category) <= 60);

CREATE TABLE public.sos_alerts (
  id uuid PRIMARY KEY,
  device_id text NOT NULL,
  needs text[] NOT NULL DEFAULT '{}',
  message text,
  lat double precision,
  lng double precision,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.sos_alerts TO anon, authenticated;
GRANT ALL ON public.sos_alerts TO service_role;
ALTER TABLE public.sos_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Rescuers can view SOS alerts" ON public.sos_alerts FOR SELECT USING (true);
CREATE POLICY "Anyone can send SOS" ON public.sos_alerts FOR INSERT WITH CHECK (coalesce(length(message),0) <= 2000);

CREATE TABLE public.chat_backups (
  id uuid PRIMARY KEY,
  device_id text NOT NULL,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.chat_backups TO anon, authenticated;
GRANT ALL ON public.chat_backups TO service_role;
ALTER TABLE public.chat_backups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Devices can back up chats" ON public.chat_backups FOR INSERT WITH CHECK (length(device_id) BETWEEN 8 AND 80);

ALTER PUBLICATION supabase_realtime ADD TABLE public.community_reports, public.sos_alerts;