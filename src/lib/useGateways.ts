import { useCallback, useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

export type Gateway = {
  id: string;
  name: string;
  provider: string;
  active: boolean;
};

export function useGateways() {
  const [gateways, setGateways] = useState<Gateway[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("gateways")
      .select("id,name,provider,active")
      .order("created_at", { ascending: true });
    setGateways((data ?? []) as Gateway[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { gateways, loading, reload: load };
}
