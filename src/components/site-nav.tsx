import { NavBar, type NavLabels, type NavLink, type NavProduct } from "@/components/nav-bar";
import { href, translator, type Lang } from "@/lib/i18n";
import { PRODUCT_LINES, STATUS_LABEL } from "@/lib/products";

// "/#…" so the links also work from the legal and trust pages.
const LINKS: NavLink[] = [
  { href: "/finance", label: "Finance" },
  { href: "/store", label: "Store" },
  { href: "/work", label: "Work" },
  { href: "/news", label: "News" },
  { href: "/#approach", label: "Approach" },
  { href: "/#about", label: "Team" },
  { href: "/#faq", label: "FAQ" },
];

/** The site's top bar in English or Bangla: translates here on the server, renders in NavBar. */
export function SiteNav({ lang = "en" }: { lang?: Lang }) {
  const t = translator(lang);
  const labels: NavLabels = {
    home: t("Futels home"),
    primary: t("Primary"),
    product: t("Product"),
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
  const links = LINKS.map((link) => ({ href: href(lang, link.href), label: t(link.label) }));
  const products: NavProduct[] = PRODUCT_LINES.map((product) => ({
    key: product.key,
    name: product.name,
    brand: product.brand,
    status: product.status,
    statusLabel: t(STATUS_LABEL[product.status]),
    summary: t(product.summary),
    href: href(lang, product.href),
  }));
  return <NavBar lang={lang} labels={labels} links={links} products={products} />;
}
