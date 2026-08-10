import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { FieldSelect } from "@/components/FieldSelect";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { GATEWAY_PROVIDERS } from "@/lib/synoti";
import { useGateways } from "@/lib/useGateways";

export const Route = createFileRoute("/gateways")({
  head: () => ({
    meta: [
      { title: "Gateways de pagamento | SYNOTI" },
      {
        name: "description",
        content:
          "Cadastre e gerencie os gateways de pagamento conectados ao seu painel de vendas SYNOTI.",
      },
      { property: "og:title", content: "Gateways de pagamento | SYNOTI" },
      {
        property: "og:description",
        content: "Cadastre e gerencie seus gateways de pagamento.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GatewaysPage,
});

function GatewaysPage() {
  const { gateways, reload } = useGateways();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [provider, setProvider] = useState<string>(GATEWAY_PROVIDERS[0] ?? "Bynet");
  const [saving, setSaving] = useState(false);

  async function createGateway() {
    setSaving(true);
    const { data: session } = await supabase.auth.getSession();
    const userId = session.session?.user.id;
    if (!userId) return;
    const { error } = await supabase
      .from("gateways")
      .insert({ user_id: userId, name: name || provider, provider });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Gateway criado");
    setOpen(false);
    setName("");
    void reload();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("gateways").delete().eq("id", id);
    if (error) toast.error(error.message);
    else void reload();
  }

  return (
    <AppShell title="Gateways" subtitle={`${gateways.length} gateways`}>
      <p className="label-caps">Gateways cadastrados</p>
      <div className="mt-3 space-y-3">
        {gateways.map((g) => (
          <div key={g.id} className="panel flex items-center justify-between p-5">
            <div>
              <p className="font-semibold">{g.name}</p>
              <p className="text-sm text-muted-foreground">{g.provider}</p>
            </div>
            <button
              type="button"
              aria-label={`Remover ${g.name}`}
              onClick={() => remove(g.id)}
              className="flex size-10 items-center justify-center rounded-xl border border-border text-muted-foreground"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-16 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border text-[15px] font-medium text-muted-foreground"
        >
          <Plus className="size-4" /> Novo gateway
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Novo gateway</DialogTitle>
          </DialogHeader>
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="label-caps">Nome (ex: sócio ou loja)</p>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: João - Bynet"
                className="h-14 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <p className="label-caps">Gateway de pagamento</p>
              <FieldSelect
                ariaLabel="Gateway de pagamento"
                value={provider}
                onChange={setProvider}
                options={GATEWAY_PROVIDERS.map((p) => ({ value: p, label: p }))}
              />
            </div>
            <Button
              onClick={createGateway}
              disabled={saving}
              className="h-14 w-full rounded-xl text-base font-semibold"
            >
              {saving ? "Salvando..." : "Criar gateway"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
