import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Bell,
  ChevronDown,
  Code2,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  LayoutDashboard,
  LayoutTemplate,
  Menu,
  Percent,
  RefreshCw,
  Settings,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { PrivacyContext } from "@/lib/synoti";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transacoes", label: "Transações", icon: FileText },
  { to: "/gateways", label: "Gateways", icon: CreditCard },
  { to: "/taxas", label: "Taxas", icon: Percent },
  { to: "/notificacoes", label: "Notificações", icon: Bell },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
  { to: "/avancado", label: "Avançado", icon: Code2 },
] as const;

export function AppShell({
  title,
  subtitle,
  onRefresh,
  children,
}: {
  title: string;
  subtitle?: string;
  onRefresh?: () => void;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [email, setEmail] = useState<string>("");

  useEffect(() => {
    setHidden(localStorage.getItem("synoti:hidden") === "1");
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) navigate({ to: "/auth" });
      else setEmail(data.session.user.email ?? "");
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) navigate({ to: "/auth" });
      else setEmail(session.user.email ?? "");
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  const privacy = useMemo(
    () => ({
      hidden,
      toggle: () =>
        setHidden((h) => {
          localStorage.setItem("synoti:hidden", h ? "0" : "1");
          return !h;
        }),
    }),
    [hidden],
  );

  return (
    <PrivacyContext.Provider value={privacy}>
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/95 px-4 py-4 backdrop-blur">
          <button
            type="button"
            aria-label="Abrir menu"
            onClick={() => setOpen(true)}
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card"
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold">{title}</h1>
            {subtitle ? (
              <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label={hidden ? "Mostrar valores" : "Ocultar valores"}
            onClick={privacy.toggle}
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card"
          >
            {hidden ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
          {onRefresh ? (
            <button
              type="button"
              aria-label="Atualizar"
              onClick={onRefresh}
              className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card"
            >
              <RefreshCw className="size-5" />
            </button>
          ) : null}
        </header>

        <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-5">{children}</main>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="left" className="w-[86%] max-w-sm p-0 sm:max-w-sm">
            <div className="flex h-full flex-col">
              <div className="px-6 pt-8">
                <SheetTitle className="text-2xl font-bold tracking-tight">
                  SYNOTI
                </SheetTitle>
                <div className="mt-6 flex items-center gap-3 text-[15px] font-medium">
                  <LayoutTemplate className="size-5 text-muted-foreground" />
                  <span className="flex-1">Principal</span>
                  <ChevronDown className="size-4 text-muted-foreground" />
                </div>
              </div>
              <div className="mt-4 border-t border-border" />
              <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
                {NAV.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-medium transition-colors",
                        active
                          ? "bg-accent text-accent-foreground"
                          : "text-foreground hover:bg-muted",
                      )}
                    >
                      <Icon className="size-5" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              <div className="border-t border-border px-5 py-5">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                    {(email[0] ?? "?").toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {email.split("@")[0] || "Conta"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{email}</p>
                  </div>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </PrivacyContext.Provider>
  );
}
