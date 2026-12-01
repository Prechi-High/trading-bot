import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getSessionEmail } from "@/lib/tradebot/accounts";
import { useDesk } from "./store";

export function useDeskReady() {
  const setHydrated = useDesk((state) => state.setHydrated);
  const navigate = useNavigate();

  useEffect(() => {
    let timer = 0;
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.removeItem("tradebot-desk-v2");
      } catch {
        /* ignore restricted storage errors */
      }
    }
    void Promise.resolve(useDesk.persist.rehydrate()).then(async () => {
      const email = getSessionEmail();
      if (!email) {
        await useDesk.getState().hydrateFromServer(null);
        setHydrated(true);
        void navigate({ to: "/login" });
        return;
      }
      await useDesk.getState().hydrateFromServer(email);
      setHydrated(true);
      useDesk.setState({ accrualAt: Date.now() });
      timer = window.setInterval(() => {
        useDesk.getState().tickAccrual();
      }, 1000);
    });
    return () => window.clearInterval(timer);
  }, [navigate, setHydrated]);
}
