// store.futels.com: the Futels Store on its own address. The store pages live in this app
// (/store and /bn/store); the proxy (src/proxy.ts) shows them at the root of the store address.

export const STORE_HOST = "store.futels.com";
export const STORE_ORIGIN = `https://${STORE_HOST}`;
export const MAIN_ORIGIN = "https://www.futels.com";

/**
 * A link as it should read on a page shown at the store's own address: the store itself stays on
 * the store address, downloads stay put (the files are served from there too), and everything
 * else points back to the main site. Pass no origin to leave the link as it is.
 */
export function storeSiteLink(path: string, origin?: string): string {
  if (!origin) return path;
  if (path === "/store") return "/";
  if (path === "/bn/store") return "/bn";
  if (!path.startsWith("/") || path.startsWith("/downloads")) return path;
  return origin + path;
}
