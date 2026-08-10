CREATE TABLE public.webhook_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event text NOT NULL,
  event_timestamp timestamptz,
  received_at timestamptz NOT NULL DEFAULT now(),
  telegram_id text,
  first_name text,
  last_name text,
  username text,
  bot_id text,
  bot_username text,
  flow_id text,
  flow_name text,
  transaction_id text,
  external_id text,
  status text,
  amount numeric,
  currency text,
  gateway text,
  plan_name text,
  plan_id text,
  tx_type text,
  payment_method text,
  pix_code text,
  sales_code text,
  tx_created_at timestamptz,
  paid_at timestamptz,
  utm_source text,
  utm_campaign text,
  ip text,
  user_agent text,
  country text,
  city text,
  payload jsonb NOT NULL
);

CREATE INDEX idx_webhook_events_received_at ON public.webhook_events (received_at DESC);
CREATE INDEX idx_webhook_events_event ON public.webhook_events (event);

GRANT SELECT, DELETE ON public.webhook_events TO authenticated;
GRANT ALL ON public.webhook_events TO service_role;

ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view events"
  ON public.webhook_events FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can delete events"
  ON public.webhook_events FOR DELETE TO authenticated USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.webhook_events;