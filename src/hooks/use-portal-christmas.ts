import { useEffect, useState } from "react";
import { isPortalChristmas } from "@/lib/portal-christmas";

/** One calendar state drives both the picture and decorations, including an open page at midnight. */
export function usePortalChristmas() {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const update = () => setActive(isPortalChristmas(new Date()));
    update();
    const timer = window.setInterval(update, 1_000);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", update);
      window.removeEventListener("focus", update);
    };
  }, []);
  return active;
}