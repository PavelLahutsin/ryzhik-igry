import { isCapacitorNative } from "./platform/capacitor";

/**
 * Registers the offline worker (dist/sw.js) on the production web site only.
 * Dev servers, Capacitor shells and file:// pages never see it.
 */

export type SwEnv = {
  prod?: boolean;
  base?: string;
  location?: { protocol: string; hostname: string; hash?: string };
  /** null simulates a browser without serviceWorker support. */
  sw?: {
    register: (url: string, options?: { scope?: string }) => Promise<unknown>;
    controller?: unknown;
    addEventListener?: (type: string, fn: () => void) => void;
  } | null;
  reload?: () => void;
  native?: boolean;
};

function resolveEnv(env: SwEnv): Required<Pick<SwEnv, "prod" | "base" | "location" | "native">> & { sw: SwEnv["sw"]; reload: () => void } {
  return {
    prod: env.prod ?? Boolean(import.meta.env.PROD),
    base: env.base ?? import.meta.env.BASE_URL,
    location: env.location ?? window.location,
    sw: env.sw !== undefined ? env.sw : typeof navigator === "undefined" ? null : (navigator.serviceWorker ?? null),
    native: env.native ?? isCapacitorNative(),
    reload: env.reload ?? (() => window.location.reload()),
  };
}

export function shouldRegisterSw(env: SwEnv = {}): boolean {
  const r = resolveEnv(env);
  if (!r.prod) return false;
  // Relative base ("./") means a Capacitor/file build without a server scope.
  if (!r.base.startsWith("/")) return false;
  if (r.native) return false;
  if (r.location.protocol !== "https:" && r.location.protocol !== "http:") return false;
  const host = r.location.hostname;
  if (host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1") return false;
  return Boolean(r.sw);
}

/** Never delays the first paint: waits for window load, never throws. */
export function registerSw(env: SwEnv = {}): void {
  if (!shouldRegisterSw(env)) return;
  const r = resolveEnv(env);
  const register = (): void => {
    try {
      // First visit: claim() also fires controllerchange — do not reload then.
      // A later update takes over an already controlled page: reload so the
      // old hashed chunks are not requested after the previous shell is gone.
      const hadController = Boolean(r.sw!.controller);
      let refreshing = false;
      const onHome = (): boolean => {
        const hash = typeof window === "undefined" ? (r.location.hash ?? "") : window.location.hash;
        return hash === "" || hash === "#" || hash === "#/";
      };
      const reloadWhenHome = (): void => {
        if (!hadController || refreshing) return;
        // A child in the middle of a game keeps playing. Reload on the way home.
        if (!onHome()) {
          window.addEventListener("hashchange", reloadWhenHome);
          return;
        }
        refreshing = true;
        window.removeEventListener("hashchange", reloadWhenHome);
        r.reload();
      };
      r.sw!.addEventListener?.("controllerchange", reloadWhenHome);
      void r.sw!.register(`${r.base}sw.js`, { scope: r.base }).catch(() => {});
    } catch {
      /* Registration must never break the app. */
    }
  };
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}
