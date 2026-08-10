import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { FieldSelect } from "@/components/FieldSelect";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useGateways } from "@/lib/useGateways";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/taxas")({
  head: () => ({
    meta: [
      { title: "Taxas dos gateways | SYNOTI" },
      {
        name: "description",
        content:
          "Crie regras de taxa por gateway e forma de pagamento para calcular o valor líquido das suas vendas.",
      },
      { property: "og:title", content: "Taxas dos gateways | SYNOTI" },
      {
        property: "og:description",
        content: "Regras de taxa por gateway e forma de pagamento.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TaxasPage,
});

type Fee = { kind: "percent" | "fixed"; value: string };

type Rule = {
  id: string;
  name: string;
  gateway_id: string | null;
  calc_rule: string;
  payment_method: string;
  fees: Fee[];
};

function TaxasPage() {
  const { gateways } = useGateways();
  const [rules, setRules] = useState<Rule[]>([]);
  const [name, setName] = useState("");
  const [gatewayId, setGatewayId] = useState("");
  const [calcRule, setCalcRule] = useState("gross");
  const [paymentMethod, setPaymentMethod] = useState("all");
  const [fees, setFees] = useState<Fee[]>([{ kind: "percent", value: "" }]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("fee_rules")
      .select("id,name,gateway_id,calc_rule,payment_method,fees")
      .order("created_at", { ascending: false });
    setRules((data ?? []) as Rule[]);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createRule() {
    if (!name.trim()) {
      toast.error("Informe o nome da regra");
      return;
    }
    setSaving(true);
    const { data: session } = await supabase.auth.getSession();
    const userId = session.session?.user.id;
    if (!userId) return;
    const { error } = await supabase.from("fee_rules").insert({
      user_id: userId,
      name,
      gateway_id: gatewayId || null,
      calc_rule: calcRule,
      payment_method: paymentMethod,
      fees: fees.filter((f) => f.value.trim() !== ""),
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Regra criada");
    setName("");
    setFees([{ kind: "percent", value: "" }]);
    void load();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("fee_rules").delete().eq("id", id);
    if (error) toast.error(error.message);
    else void load();
  }

  return (
    <AppShell title="Taxas" subtitle={`${gateways.length} gateways`}>
      <div className="panel space-y-5 p-6">
        <div className="space-y-2">
          <p className="label-caps">Nome da regra</p>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Bynet Pix"
            className="h-14 rounded-xl"
          />
        </div>

        <div className="space-y-2">
          <p className="label-caps">Gateway de pagamento</p>
          <FieldSelect
            ariaLabel="Gateway de pagamento"
            value={gatewayId}
            onChange={setGatewayId}
            options={[
              { value: "", label: "Selecione um gateway" },
              ...gateways.map((g) => ({ value: g.id, label: g.name })),
            ]}
          />
        </div>

        <div className="space-y-2">
          <p className="label-caps">Regra de cálculo</p>
          <FieldSelect
            ariaLabel="Regra de cálculo"
            value={calcRule}
            onChange={setCalcRule}
            options={[
              { value: "gross", label: "Valor bruto" },
              { value: "net", label: "Valor líquido" },
            ]}
          />
        </div>

        <div className="space-y-2">
          <p className="label-caps">Forma de pagamento</p>
          <FieldSelect
            ariaLabel="Forma de pagamento"
            value={paymentMethod}
            onChange={setPaymentMethod}
            options={[
              { value: "all", label: "Todas as formas" },
              { value: "pix", label: "PIX" },
              { value: "credit_card", label: "Cartão de crédito" },
              { value: "boleto", label: "Boleto" },
            ]}
          />
        </div>

        <div className="space-y-3">
          <p className="label-caps">Taxas</p>
          {fees.map((fee, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="flex h-14 overflow-hidden rounded-xl border border-border">
                {(["percent", "fixed"] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() =>
                      setFees((f) =>
                        f.map((x, xi) => (xi === i ? { ...x, kind } : x)),
                      )
                    }
                    className={cn(
                      "w-14 text-[15px] font-semibold",
                      fee.kind === kind
                        ? "bg-accent text-accent-foreground"
                        : "bg-card text-foreground",
                    )}
                  >
                    {kind === "percent" ? "%" : "R$"}
                  </button>
                ))}
              </div>
              <Input
                value={fee.value}
                onChange={(e) =>
                  setFees((f) =>
                    f.map((x, xi) =>
                      xi === i ? { ...x, value: e.target.value } : x,
                    ),
                  )
                }
                placeholder="0,00"
                inputMode="decimal"
                className="h-14 flex-1 rounded-xl"
              />
              <button
                type="button"
                aria-label="Remover taxa"
                onClick={() => setFees((f) => f.filter((_, xi) => xi !== i))}
                className="flex size-14 items-center justify-center rounded-xl border border-border text-muted-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setFees((f) => [...f, { kind: "percent", value: "" }])}
            className="h-14 w-full rounded-xl border border-dashed border-border text-[15px] font-medium text-muted-foreground"
          >
            + Adicionar taxa
          </button>
        </div>

        <Button
          onClick={createRule}
          disabled={saving}
          className="h-14 w-full rounded-xl text-base font-semibold"
        >
          {saving ? "Salvando..." : "Criar regra"}
        </Button>
      </div>

      <p className="label-caps mt-10">Regras cadastradas</p>
      <div className="mt-3 space-y-3">
        {rules.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">
            Nenhuma regra de taxa cadastrada ainda.
          </p>
        ) : (
          rules.map((r) => (
            <div key={r.id} className="panel flex items-center justify-between p-5">
              <div>
                <p className="font-semibold">{r.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(r.fees ?? [])
                    .map((f) => (f.kind === "percent" ? `${f.value}%` : `R$ ${f.value}`))
                    .join(" + ") || "sem taxa"}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Remover ${r.name}`}
                onClick={() => remove(r.id)}
                className="flex size-10 items-center justify-center rounded-xl border border-border text-muted-foreground"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </AppShell>
  );
}
