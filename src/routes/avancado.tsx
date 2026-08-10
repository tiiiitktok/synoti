import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { useGateways } from "@/lib/useGateways";

export const Route = createFileRoute("/avancado")({
  head: () => ({
    meta: [
      { title: "Configurações avançadas | SYNOTI" },
      {
        name: "description",
        content:
          "Copie a URL do webhook, veja os eventos aceitos e organize os dashboards do seu painel SYNOTI.",
      },
      { property: "og:title", content: "Configurações avançadas | SYNOTI" },
      {
        property: "og:description",
        content: "URL do webhook, eventos aceitos e dashboards.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AvancadoPage,
});

function AvancadoPage() {
  const { gateways } = useGateways();
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const url = `${origin}/api/public/webhooks/notify`;

  return (
    <AppShell title="Avançado" subtitle={`${gateways.length} gateways`}>
      <p className="label-caps">Webhook</p>
      <div className="panel mt-3 p-5">
        <p className="text-sm text-muted-foreground">
          Envie um POST com o JSON do evento para a URL abaixo.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <code className="min-w-0 flex-1 truncate rounded-xl bg-muted px-4 py-3 text-sm">
            {url}
          </code>
          <button
            type="button"
            aria-label="Copiar URL"
            onClick={() => {
              void navigator.clipboard.writeText(url);
              toast.success("URL copiada");
            }}
            className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-border"
          >
            <Copy className="size-4" />
          </button>
        </div>
        <ul className="mt-4 space-y-1 text-sm text-muted-foreground">
          <li>• payment_approved — pagamento aprovado</li>
          <li>• payment_created — PIX gerado</li>
          <li>• user_joined — novo lead</li>
        </ul>
      </div>

      <p className="label-caps mt-10">Dashboards</p>
      <div className="mt-3 space-y-3">
        <div className="panel flex items-center justify-between p-5">
          <div>
            <p className="font-semibold">Principal</p>
            <p className="text-sm text-muted-foreground">Dashboard padrão</p>
          </div>
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            ativo
          </span>
        </div>
        <button
          type="button"
          onClick={() => toast.info("Em breve: múltiplos dashboards")}
          className="h-16 w-full rounded-xl border border-dashed border-border text-[15px] font-medium text-muted-foreground"
        >
          + Novo Dashboard
        </button>
      </div>
    </AppShell>
  );
}
