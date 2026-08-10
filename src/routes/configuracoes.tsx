import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useGateways } from "@/lib/useGateways";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações da conta | SYNOTI" },
      {
        name: "description",
        content:
          "Altere seu nome de exibição, troque a senha de acesso e encerre a sessão do painel SYNOTI.",
      },
      { property: "og:title", content: "Configurações da conta | SYNOTI" },
      {
        property: "og:description",
        content: "Perfil, segurança e sessão da sua conta.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ConfiguracoesPage,
});

function PasswordInput({
  value,
  onChange,
  placeholder,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  id: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-14 rounded-xl pr-12"
      />
      <button
        type="button"
        aria-label={show ? "Ocultar senha" : "Mostrar senha"}
        onClick={() => setShow((s) => !s)}
        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function ConfiguracoesPage() {
  const navigate = useNavigate();
  const { gateways } = useGateways();
  const [displayName, setDisplayName] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  useEffect(() => {
    supabase
      .from("profiles")
      .select("display_name")
      .maybeSingle()
      .then(({ data }) => setDisplayName(data?.display_name ?? ""));
  }, []);

  async function saveName() {
    const { data: session } = await supabase.auth.getSession();
    const userId = session.session?.user.id;
    if (!userId) return;
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: userId, display_name: displayName }, { onConflict: "id" });
    if (error) toast.error(error.message);
    else toast.success("Nome salvo");
  }

  async function changePassword() {
    if (next.length < 6) {
      toast.error("A nova senha precisa ter ao menos 6 caracteres");
      return;
    }
    if (next !== confirm) {
      toast.error("As senhas não coincidem");
      return;
    }
    const { data: session } = await supabase.auth.getSession();
    const email = session.session?.user.email;
    if (email) {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: current,
      });
      if (signInError) {
        toast.error("Senha atual incorreta");
        return;
      }
    }
    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) toast.error(error.message);
    else {
      toast.success("Senha alterada");
      setCurrent("");
      setNext("");
      setConfirm("");
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  return (
    <AppShell title="Configurações" subtitle={`${gateways.length} gateways`}>
      <p className="label-caps">Perfil</p>
      <div className="mt-3 space-y-2">
        <label htmlFor="displayName" className="label-caps">
          Nome de exibição
        </label>
        <Input
          id="displayName"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Seu nome"
          className="h-14 rounded-xl"
        />
        <Button
          onClick={saveName}
          className="h-14 w-full rounded-xl text-base font-semibold"
        >
          Salvar nome
        </Button>
      </div>

      <p className="label-caps mt-12">Segurança</p>
      <div className="mt-3 space-y-4">
        <div className="space-y-2">
          <label htmlFor="current" className="label-caps">
            Senha atual
          </label>
          <PasswordInput
            id="current"
            value={current}
            onChange={setCurrent}
            placeholder="••••••••"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="next" className="label-caps">
            Nova senha
          </label>
          <PasswordInput
            id="next"
            value={next}
            onChange={setNext}
            placeholder="••••••••"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="confirm" className="label-caps">
            Confirmar nova senha
          </label>
          <PasswordInput
            id="confirm"
            value={confirm}
            onChange={setConfirm}
            placeholder="••••••••"
          />
        </div>
        <Button
          onClick={changePassword}
          className="h-14 w-full rounded-xl text-base font-semibold"
        >
          Alterar senha
        </Button>
      </div>

      <div className="mt-12 border-t border-border pt-8">
        <p className="label-caps">Sessão</p>
        <button
          type="button"
          onClick={signOut}
          className="mt-3 h-14 w-full rounded-xl border border-border bg-card text-base font-semibold"
        >
          Sair
        </button>
      </div>
    </AppShell>
  );
}
