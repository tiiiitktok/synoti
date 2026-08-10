import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { FieldSelect } from "@/components/FieldSelect";
import { supabase } from "@/integrations/supabase/client";
import { useGateways } from "@/lib/useGateways";

export const Route = createFileRoute("/notificacoes")({
  head: () => ({
    meta: [
      { title: "Notificações de vendas | SYNOTI" },
      {
        name: "description",
        content:
          "Escolha quais vendas geram notificação no navegador e o que aparece em cada alerta do painel SYNOTI.",
      },
      { property: "og:title", content: "Notificações de vendas | SYNOTI" },
      {
        property: "og:description",
        content: "Configure alertas de vendas pendentes, aprovadas e estornadas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotificacoesPage,
});

type Settings = {
  notify_pending: boolean;
  notify_approved: boolean;
  notify_refunded: boolean;
  show_amount: boolean;
  show_customer: boolean;
};

const DEFAULTS: Settings = {
  notify_pending: true,
  notify_approved: true,
  notify_refunded: true,
  show_amount: true,
  show_customer: true,
};

function NotificacoesPage() {
  const { gateways } = useGateways();
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    "default",
  );

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    } else {
      setPermission("unsupported");
    }
  }, []);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("notification_settings")
      .select("notify_pending,notify_approved,notify_refunded,show_amount,show_customer")
      .maybeSingle();
    if (data) setSettings(data as Settings);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function update(patch: Partial<Settings>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    const { data: session } = await supabase.auth.getSession();
    const userId = session.session?.user.id;
    if (!userId) return;
    const { error } = await supabase
      .from("notification_settings")
      .upsert({ user_id: userId, ...next }, { onConflict: "user_id" });
    if (error) toast.error(error.message);
  }

  async function askPermission() {
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
  }

  const boolOptions = [
    { value: "true", label: "Habilitado" },
    { value: "false", label: "Desabilitado" },
  ];
  const showOptions = [
    { value: "true", label: "Mostrar" },
    { value: "false", label: "Esconder" },
  ];

  return (
    <AppShell title="Notificações" subtitle={`${gateways.length} gateways`}>
      <p className="label-caps">Permissão do navegador</p>
      <button
        type="button"
        onClick={askPermission}
        disabled={permission === "granted"}
        className="mt-3 h-14 w-full rounded-xl bg-primary text-base font-semibold text-primary-foreground disabled:opacity-100"
      >
        {permission === "granted"
          ? "notificações ativadas"
          : permission === "denied"
            ? "notificações bloqueadas"
            : "ativar notificações"}
      </button>

      <p className="label-caps mt-10">O que notificar</p>
      <div className="mt-3 divide-y divide-border">
        {[
          {
            key: "notify_pending" as const,
            title: "Enviar vendas pendentes",
            hint: "PIX gerado, aguardando pagamento",
          },
          {
            key: "notify_approved" as const,
            title: "Enviar vendas aprovadas",
            hint: "Pagamento confirmado",
          },
          {
            key: "notify_refunded" as const,
            title: "Enviar vendas estornadas",
            hint: "Reembolso ou cancelamento",
          },
        ].map((row) => (
          <div key={row.key} className="flex items-center gap-4 py-5">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{row.title}</p>
              <p className="text-sm text-muted-foreground">{row.hint}</p>
            </div>
            <FieldSelect
              ariaLabel={row.title}
              className="w-44"
              value={String(settings[row.key])}
              onChange={(v) => update({ [row.key]: v === "true" } as Partial<Settings>)}
              options={boolOptions}
            />
          </div>
        ))}
      </div>

      <p className="label-caps mt-10">O que mostrar na notificação</p>
      <div className="mt-3 divide-y divide-border">
        {[
          { key: "show_amount" as const, title: "Valor da venda" },
          { key: "show_customer" as const, title: "Nome do cliente" },
        ].map((row) => (
          <div key={row.key} className="flex items-center gap-4 py-5">
            <p className="min-w-0 flex-1 font-semibold">{row.title}</p>
            <FieldSelect
              ariaLabel={row.title}
              className="w-44"
              value={String(settings[row.key])}
              onChange={(v) => update({ [row.key]: v === "true" } as Partial<Settings>)}
              options={showOptions}
            />
          </div>
        ))}
      </div>
    </AppShell>
  );
}
