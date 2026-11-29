import { useEffect } from "react";
import { useDesk } from "./store";

export function useDeskReady() {
  const setHydrated = useDesk((state) => state.setHydrated);

  useEffect(() => {
    let timer = 0;
    void Promise.resolve(useDesk.persist.rehydrate()).then(() => {
      setHydrated(true);
      useDesk.setState({ accrualAt: Date.now() });
      timer = window.setInterval(() => {
        useDesk.getState().tickAccrual();
      }, 1000);
    });
    return () => window.clearInterval(timer);
  }, [setHydrated]);
}
