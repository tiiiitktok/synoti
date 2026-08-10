import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";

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
import { customerName, isPaid, isPending, useEvents } from "@/lib/useEvents";
import { useGateways } from "@/lib/useGateways";

export const Route = createFileRoute("/transacoes")({
  head: () => ({
    meta: [
      { title: "Transações | SYNOTI" },
      {
        name: "description",
        content:
          "Lista completa de transações recebidas por webhook, com filtros por período, gateway e status, além de exportação em CSV.",
      },
      { property: "og:title", content: "Transações | SYNOTI" },
      {
        property: "og:description",
        content: "Filtre e exporte suas transações recebidas por webhook.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TransacoesPage,
});

const PAGE_SIZE = 20;

function TransacoesPage() {
  const [period, setPeriod] = useState<PeriodKey>("today");
  const [gateway, setGateway] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const { rows, updatedAt, reload } = useEvents(period, gateway);
  const { gateways } = useGateways();
  const { hidden } = usePrivacy();

  const filtered = useMemo(() => {
    if (status === "paid") return rows.filter(isPaid);
    if (status === "pending") return rows.filter(isPending);
    if (status === "lead") return rows.filter((r) => r.event === "user_joined");
    return rows;
  }, [rows, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageRows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  function exportCsv() {
    const header = [
      "cliente",
      "produto",
      "pagamento",
      "status",
      "valor",
      "gateway",
      "data",
    ];
    const lines = filtered.map((r) =>
      [
        customerName(r),
        r.plan_name ?? "",
        r.payment_method ?? "",
        r.status ?? r.event,
        String(r.amount ?? ""),
        r.gateway ?? "",
        r.received_at,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transacoes.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell
      title="Transações"
      subtitle={`atualizado ${shortDateTime(updatedAt.toISOString())}`}
      onRefresh={reload}
    >
      <div className="space-y-3">
        <FieldSelect
          ariaLabel="Período"
          value={period}
          onChange={(v) => {
            setPeriod(v as PeriodKey);
            setPage(1);
          }}
          options={PERIODS.map((p) => ({ value: p.key, label: p.label }))}
        />
        <FieldSelect
          ariaLabel="Gateway"
          value={gateway}
          onChange={(v) => {
            setGateway(v);
            setPage(1);
          }}
          options={[
            { value: "all", label: "Todos os gateways" },
            ...gateways.map((g) => ({ value: g.provider, label: g.name })),
          ]}
        />
        <FieldSelect
          ariaLabel="Status"
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          options={[
            { value: "all", label: "Todos os status" },
            { value: "paid", label: "Pagas" },
            { value: "pending", label: "Pendentes" },
            { value: "lead", label: "Leads" },
          ]}
        />
        <button
          type="button"
          onClick={exportCsv}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card text-[15px] font-medium"
        >
          <Download className="size-4" /> Exportar CSV
        </button>
      </div>

      <div className="panel mt-8 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              {["Cliente", "Produto", "Pagamento", "Status", "Valor"].map((h) => (
                <th key={h} className="label-caps whitespace-nowrap px-5 py-4">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-14 text-center text-muted-foreground">
                  Nenhuma transação encontrada nesse período.
                </td>
              </tr>
            ) : (
              pageRows.map((r) => (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-4 font-medium">
                    {mask(hidden, customerName(r))}
                  </td>
                  <td className="px-5 py-4 text-muted-foreground">
                    {r.plan_name ?? "—"}
                  </td>
                  <td className="px-5 py-4 uppercase text-muted-foreground">
                    {r.payment_method ?? "—"}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={
                        isPaid(r)
                          ? "rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground"
                          : "rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground"
                      }
                    >
                      {isPaid(r) ? "pago" : isPending(r) ? "pendente" : "lead"}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-semibold">
                    {mask(hidden, brl(Number(r.amount ?? 0)))}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={current === 1}
          className="flex size-11 items-center justify-center rounded-xl border border-border bg-card disabled:opacity-40"
          aria-label="Página anterior"
        >
          ‹
        </button>
        <span className="text-[15px] font-medium">
          Página {current} de {totalPages}
        </span>
        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={current === totalPages}
          className="flex size-11 items-center justify-center rounded-xl border border-border bg-card disabled:opacity-40"
          aria-label="Próxima página"
        >
          ›
        </button>
      </div>
    </AppShell>
  );
}
