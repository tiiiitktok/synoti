import { createContext, useContext } from "react";

export type PeriodKey =
  | "max"
  | "today"
  | "yesterday"
  | "last7"
  | "thisMonth"
  | "lastMonth";

export const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: "max", label: "Máximo" },
  { key: "today", label: "Hoje" },
  { key: "yesterday", label: "Ontem" },
  { key: "last7", label: "Últimos 7 dias" },
  { key: "thisMonth", label: "Esse mês" },
  { key: "lastMonth", label: "Mês passado" },
];

export const GATEWAY_PROVIDERS = [
  "Bynet",
  "Mangofy",
  "Vega Checkout",
  "BravoPay",
  "PinPay",
  "Cloudfy Checkout",
];

export function periodRange(key: PeriodKey): { from: Date | null; to: Date | null } {
  const now = new Date();
  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  switch (key) {
    case "today":
      return { from: startOfDay(now), to: endOfDay(now) };
    case "yesterday": {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      return { from: startOfDay(y), to: endOfDay(y) };
    }
    case "last7": {
      const s = new Date(now);
      s.setDate(s.getDate() - 6);
      return { from: startOfDay(s), to: endOfDay(now) };
    }
    case "thisMonth":
      return {
        from: new Date(now.getFullYear(), now.getMonth(), 1),
        to: endOfDay(now),
      };
    case "lastMonth":
      return {
        from: new Date(now.getFullYear(), now.getMonth() - 1, 1),
        to: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999),
      };
    default:
      return { from: null, to: null };
  }
}

export function brl(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  });
}

export function shortDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const PrivacyContext = createContext<{
  hidden: boolean;
  toggle: () => void;
}>({ hidden: false, toggle: () => {} });

export function usePrivacy() {
  return useContext(PrivacyContext);
}

export function mask(hidden: boolean, value: string) {
  return hidden ? "••••" : value;
}
