import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { FieldSelect } from "@/components/FieldSelect";
import {
  PERIODS,
  brl,
  mask,
  shortDateTime,
  usePrivacy,
  type PeriodKey,
} from "@/lib/synoti";
import { isPaid, isPending, useEvents } from "@/lib/useEvents";
import { useGateways } from "@/lib/useGateways";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard de vendas | SYNOTI" },
      {
        name: "description",
        content:
          "Acompanhe vendas pagas, PIX gerados, ticket médio e conversão em tempo real no painel SYNOTI.",
      },
      { property: "og:title", content: "Dashboard de vendas | SYNOTI" },
      {
        property: "og:description",
        content: "Vendas pagas, PIX gerados, ticket médio e conversão em tempo real.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

function StatCard({
  label,
  value,
  hint,
  highlight,
}: {
  label: string;
  value: string;
  hint?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={
        highlight
          ? "rounded-2xl bg-primary p-6 text-primary-foreground"
          : "panel p-6"
      }
    >
      <p
        className={
          highlight
            ? "text-[0.7rem] font-medium uppercase tracking-[0.12em] text-primary-foreground/80"
            : "label-caps"
        }
      >
        {label}
      </p>
      <p className="mt-2 text-4xl font-bold tracking-tight">{value}</p>
      {hint ? (
        <p
          className={
            highlight
              ? "mt-1 text-sm text-primary-foreground/80"
              : "mt-1 text-sm text-muted-foreground"
          }
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function DashboardPage() {
  const [period, setPeriod] = useState<PeriodKey>("today");
  const [gateway, setGateway] = useState("all");
  const { rows, updatedAt, reload } = useEvents(period, gateway);
  const { gateways } = useGateways();
  const { hidden } = usePrivacy();

  const stats = useMemo(() => {
    const paid = rows.filter(isPaid);
    const pending = rows.filter(isPending);
    const totalPaid = paid.reduce((s, r) => s + Number(r.amount ?? 0), 0);
    const totalGenerated =
      totalPaid + pending.reduce((s, r) => s + Number(r.amount ?? 0), 0);
    const conversion =
      paid.length + pending.length > 0
        ? (paid.length / (paid.length + pending.length)) * 100
        : 0;
    const times = paid
      .filter((r) => r.paid_at && r.tx_created_at)
      .map(
        (r) =>
          (new Date(r.paid_at as string).getTime() -
            new Date(r.tx_created_at as string).getTime()) /
          60000,
      )
      .filter((m) => m >= 0);
    const avgTime =
      times.length > 0 ? times.reduce((s, m) => s + m, 0) / times.length : null;

    const byProduct = new Map<string, { count: number; total: number }>();
    for (const r of paid) {
      const key = r.plan_name || "Sem produto";
      const cur = byProduct.get(key) ?? { count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(r.amount ?? 0);
      byProduct.set(key, cur);
    }

    return {
      totalPaid,
      totalGenerated,
      paidCount: paid.length,
      generatedCount: paid.length + pending.length,
      ticket: paid.length ? totalPaid / paid.length : 0,
      conversion,
      avgTime,
      products: [...byProduct.entries()].sort((a, b) => b[1].total - a[1].total),
    };
  }, [rows]);

  const gatewayOptions = [
    { value: "all", label: "Todos os gateways" },
    ...gateways.map((g) => ({ value: g.provider, label: g.name })),
  ];

  return (
    <AppShell
      title="Dashboard"
      subtitle={`atualizado ${shortDateTime(updatedAt.toISOString())}`}
      onRefresh={reload}
    >
      <div className="space-y-3">
        <FieldSelect
          ariaLabel="Período"
          value={period}
          onChange={(v) => setPeriod(v as PeriodKey)}
          options={PERIODS.map((p) => ({ value: p.key, label: p.label }))}
        />
        <FieldSelect
          ariaLabel="Gateway"
          value={gateway}
          onChange={setGateway}
          options={gatewayOptions}
        />
        <button
          type="button"
          onClick={reload}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card text-[15px] font-medium"
        >
          <RefreshCw className="size-4" /> Atualizar
        </button>
      </div>

      <div className="mt-8 space-y-3">
        <StatCard
          highlight
          label="Total pago"
          value={mask(hidden, brl(stats.totalPaid))}
          hint={`${stats.paidCount} vendas`}
        />
        <StatCard
          label="Total gerado"
          value={mask(hidden, brl(stats.totalGenerated))}
          hint={`${stats.generatedCount} vendas`}
        />
        <div className="grid grid-cols-2 gap-3">
          <div className="panel p-5">
            <p className="label-caps">Ticket médio</p>
            <p className="mt-2 text-2xl font-bold">
              {mask(hidden, brl(stats.ticket))}
            </p>
          </div>
          <div className="panel p-5">
            <p className="label-caps">Taxa de conversão</p>
            <p className="mt-2 text-2xl font-bold">
              {stats.conversion.toFixed(1)}%
            </p>
          </div>
          <div className="panel p-5">
            <p className="label-caps">Tempo até pagamento</p>
            <p className="mt-2 text-2xl font-bold">
              {stats.avgTime === null ? "—" : `${Math.round(stats.avgTime)} min`}
            </p>
          </div>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="label-caps">Vendas por produto</h2>
        <div className="panel mt-3 divide-y divide-border">
          {stats.products.length === 0 ? (
            <p className="p-8 text-center text-muted-foreground">
              Nenhuma venda nesse período.
            </p>
          ) : (
            stats.products.map(([name, v]) => (
              <div key={name} className="flex items-center justify-between p-5">
                <div>
                  <p className="font-medium">{name}</p>
                  <p className="text-sm text-muted-foreground">{v.count} vendas</p>
                </div>
                <p className="font-semibold">{mask(hidden, brl(v.total))}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </AppShell>
  );
}
