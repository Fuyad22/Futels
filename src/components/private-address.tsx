import { takeOutOfAddress } from "@/lib/private-address";

/** Keeps the website's address in ?url=… or ?site=… from Google Analytics. Put it first on the page. */
export function PrivateAddress({ name }: { name: "url" | "site" }) {
  return <script dangerouslySetInnerHTML={{ __html: takeOutOfAddress(name) }} />;
}
