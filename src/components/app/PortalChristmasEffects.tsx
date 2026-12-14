import { useEffect, useState, type CSSProperties } from "react";
import { isPortalChristmas, portalSnowRunning } from "@/lib/portal-christmas";

/** Presentation only; stays inside the protected Home subtree. */
export function PortalChristmasEffects() {
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setActive(isPortalChristmas(new Date()));
      setReduced(preference.matches);
      setVisible(document.visibilityState === "visible");
    };
    update();
    const timer = window.setInterval(update, 1_000);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
    window.addEventListener("focus", update);
    preference.addEventListener("change", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", update);
      window.removeEventListener("focus", update);
      preference.removeEventListener("change", update);
    };
  }, []);

  if (!active) return null;
  const running = portalSnowRunning(active, paused, reduced, visible);
  return (
    <div className="portal-christmas" data-testid="portal-christmas" data-running={running}>
      <div className="portal-christmas__decoration" aria-hidden="true">
        <div className="portal-christmas__lights">
          {Array.from({ length: 24 }, (_, i) => <span key={i} className="portal-christmas__bulb" />)}
        </div>
        {!reduced && <div className="portal-christmas__snow">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className="portal-christmas__flake" style={{
              left: `${(i * 37 + 7) % 100}%`,
              "--snow-duration": `${18 + (i % 7) * 3}s`,
              "--snow-delay": `${-i * 2.7}s`,
              "--snow-size": `${2 + i % 3}px`,
              "--snow-drift": `${(i % 2 ? 1 : -1) * (15 + i % 20)}px`,
            } as CSSProperties} />
          ))}
        </div>}
      </div>
      {!reduced && <button type="button" className="portal-christmas__pause" onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Resume Christmas snow" : "Pause Christmas snow"} aria-pressed={paused}>
        {paused ? "Resume snow" : "Pause snow"}
      </button>}
    </div>
  );
}