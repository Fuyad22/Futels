import { FirstFonts } from "@/components/first-fonts";
import { LayOutLater } from "@/components/lay-out-later";
import { NavBar, type NavLabels, type NavLink, type NavProduct } from "@/components/nav-bar";
import { OffscreenPause } from "@/components/offscreen-pause";
import { href, translator, type Lang } from "@/lib/i18n";
import { PRODUCT_LINES, STATUS_LABEL } from "@/lib/products";
import { storeSiteLink } from "@/lib/store-host";

// "/#…" so the links also work from the legal and trust pages.
// Kept short on purpose: Finance is under Product, and Approach, Founder and FAQ are in the footer.
const LINKS: NavLink[] = [
  { href: "/store", label: "Store" },
  { href: "/upcoming", label: "Upcoming" },
  { href: "/news", label: "News" },
  { href: "/docs", label: "Guides" },
];

/** The site's top bar in English or Bangla: translates here on the server, renders in NavBar. */
/** `origin`: set on the store's own address, so links to the rest of the site point back to the main site. */
export function SiteNav({ lang = "en", origin }: { lang?: Lang; origin?: string }) {
  const t = translator(lang);
  const labels: NavLabels = {
    home: t("Futels home"),
    primary: t("Primary"),
    product: t("Products"),
    products: t("Products"),
    allProducts: t("All products"),
    tagline: t("Software for everyday work."),
    logIn: t("Log in"),
    dashboard: t("Dashboard"),
    contactUs: t("Contact us"),
    contact: t("Contact"),
    openMenu: t("Open menu"),
    closeMenu: t("Close menu"),
  };
  const links = LINKS.map((link) => ({ href: storeSiteLink(href(lang, link.href), origin), label: t(link.label) }));
  const products: NavProduct[] = PRODUCT_LINES.map((product) => ({
    key: product.key,
    name: product.name,
    brand: product.brand,
    status: product.status,
    statusLabel: t(STATUS_LABEL[product.status]),
    summary: t(product.summary),
    href: storeSiteLink(href(lang, product.href), origin),
  }));
  return (
    <>
      <FirstFonts lang={lang} />
      <NavBar lang={lang} labels={labels} links={links} products={products} origin={origin} />
      <OffscreenPause />
      <LayOutLater />
    </>
  );
}
