import { metadata as storeMetadata } from "@/app/en/store/page";
import { StorePage } from "@/components/pages/store";
import { storeHostMetadata } from "@/lib/store-seo";
import { MAIN_ORIGIN } from "@/lib/store-host";

// Not reachable at /store-site: the proxy shows this page at the root of store.futels.com
// (and sends /store-site to /store everywhere else). Same store, with links back to www.futels.com.
export const metadata = storeHostMetadata(storeMetadata, "en");

export default function Page() {
  return <StorePage lang="en" origin={MAIN_ORIGIN} />;
}
