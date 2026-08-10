import { useCallback, useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { periodRange, type PeriodKey } from "@/lib/synoti";

export type WebhookEvent = {
  id: string;
  event: string;
  received_at: string;
  first_name: string | null;
  last_name: string | null;
  username: string | null;
  telegram_id: string | null;
  status: string | null;
  amount: number | null;
  currency: string | null;
  gateway: string | null;
  plan_name: string | null;
  payment_method: string | null;
  paid_at: string | null;
  tx_created_at: string | null;
  utm_source: string | null;
  utm_campaign: string | null;
  payload: unknown;
};

export function useEvents(period: PeriodKey, gateway: string) {
  const [rows, setRows] = useState<WebhookEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date>(new Date());

  const load = useCallback(async () => {
    setLoading(true);
    const { from, to } = periodRange(period);
    let query = supabase
      .from("webhook_events")
      .select("*")
      .order("received_at", { ascending: false })
      .limit(1000);
    if (from) query = query.gte("received_at", from.toISOString());
    if (to) query = query.lte("received_at", to.toISOString());
    if (gateway !== "all") query = query.eq("gateway", gateway);
    const { data } = await query;
    setRows((data ?? []) as WebhookEvent[]);
    setUpdatedAt(new Date());
    setLoading(false);
  }, [period, gateway]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const channel = supabase
      .channel("webhook_events_stream")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "webhook_events" },
        () => void load(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load]);

  return { rows, loading, updatedAt, reload: load };
}

export function customerName(r: WebhookEvent) {
  const name = [r.first_name, r.last_name].filter(Boolean).join(" ").trim();
  return name || r.username || r.telegram_id || "—";
}

export function isPaid(r: WebhookEvent) {
  return r.event === "payment_approved" || r.status === "paid";
}

export function isPending(r: WebhookEvent) {
  return r.event === "payment_created" || r.status === "pending";
}
