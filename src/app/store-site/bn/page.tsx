import { metadata as storeMetadata } from "@/app/bn/store/page";
import { StorePage } from "@/components/pages/store";
import { storeHostMetadata } from "@/lib/store-seo";
import { MAIN_ORIGIN } from "@/lib/store-host";

// The Bangla store at store.futels.com/bn (see ../page.tsx).
export const metadata = storeHostMetadata(storeMetadata, "bn");

export default function Page() {
  return <StorePage lang="bn" origin={MAIN_ORIGIN} />;
}
