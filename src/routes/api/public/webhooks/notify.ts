import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const payloadSchema = z.object({
  event: z.string().min(1).max(64),
  timestamp: z.string().max(64).optional(),
  customer: z
    .object({
      telegram_id: z.union([z.string(), z.number()]).optional(),
      first_name: z.string().max(200).optional().nullable(),
      last_name: z.string().max(200).optional().nullable(),
      username: z.string().max(200).optional().nullable(),
    })
    .optional(),
  bot: z
    .object({
      id: z.string().max(200).optional(),
      username: z.string().max(200).optional(),
    })
    .optional(),
  flow: z
    .object({
      id: z.string().max(200).optional(),
      name: z.string().max(200).optional(),
    })
    .optional(),
  transaction: z
    .object({
      id: z.string().max(200).optional(),
      external_id: z.string().max(200).optional(),
      status: z.string().max(64).optional(),
      amount: z.number().optional(),
      currency: z.string().max(16).optional(),
      gateway: z.string().max(64).optional(),
      plan_name: z.string().max(200).optional(),
      plan_id: z.string().max(200).optional(),
      type: z.string().max(64).optional(),
      payment_method: z.string().max(64).optional(),
      pix_code: z.string().max(4000).optional(),
      sales_code: z.string().max(200).optional(),
      created_at: z.string().max(64).optional(),
      paid_at: z.string().max(64).optional(),
    })
    .optional(),
  tracking: z
    .object({
      utm_source: z.string().max(200).optional(),
      utm_campaign: z.string().max(200).optional(),
      ip: z.string().max(64).optional(),
      user_agent: z.string().max(500).optional(),
      country: z.string().max(64).optional(),
      city: z.string().max(120).optional(),
    })
    .optional(),
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-webhook-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...corsHeaders },
  });
}

function toDate(value?: string | null) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export const Route = createFileRoute("/api/public/webhooks/notify")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: corsHeaders }),
      GET: async () => json({ ok: true, message: "Endpoint de webhook ativo. Use POST." }),
      POST: async ({ request }) => {
        const secret = process.env["WEBHOOK_SECRET"];
        if (secret && request.headers.get("x-webhook-secret") !== secret) {
          return json({ error: "unauthorized" }, 401);
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return json({ error: "invalid_json" }, 400);
        }

        const parsed = payloadSchema.safeParse(raw);
        if (!parsed.success) {
          return json({ error: "invalid_payload", issues: parsed.error.issues }, 400);
        }

        const p = parsed.data;
        const tx = p.transaction;
        const tr = p.tracking;
        const c = p.customer;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin.from("webhook_events").insert({
          event: p.event,
          event_timestamp: toDate(p.timestamp),
          telegram_id: c?.telegram_id != null ? String(c.telegram_id) : null,
          first_name: c?.first_name ?? null,
          last_name: c?.last_name ?? null,
          username: c?.username ?? null,
          bot_id: p.bot?.id ?? null,
          bot_username: p.bot?.username ?? null,
          flow_id: p.flow?.id ?? null,
          flow_name: p.flow?.name ?? null,
          transaction_id: tx?.id ?? null,
          external_id: tx?.external_id ?? null,
          status: tx?.status ?? null,
          amount: tx?.amount ?? null,
          currency: tx?.currency ?? null,
          gateway: tx?.gateway ?? null,
          plan_name: tx?.plan_name ?? null,
          plan_id: tx?.plan_id ?? null,
          tx_type: tx?.type ?? null,
          payment_method: tx?.payment_method ?? null,
          pix_code: tx?.pix_code ?? null,
          sales_code: tx?.sales_code ?? null,
          tx_created_at: toDate(tx?.created_at),
          paid_at: toDate(tx?.paid_at),
          utm_source: tr?.utm_source ?? null,
          utm_campaign: tr?.utm_campaign ?? null,
          ip: tr?.ip ?? null,
          user_agent: tr?.user_agent ?? null,
          country: tr?.country ?? null,
          city: tr?.city ?? null,
          payload: raw as never,
        });

        if (error) {
          console.error("webhook insert failed", error.message);
          return json({ error: "storage_error" }, 500);
        }

        return json({ ok: true });
      },
    },
  },
});
