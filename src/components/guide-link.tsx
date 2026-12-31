import { Link } from "@/components/link";
import { href, type Lang } from "@/lib/i18n-paths";

/** "Read the guide": a quiet link from a product page to its help guide (/docs/<slug>, src/lib/docs.ts). */
export function GuideLink({ slug, lang, className }: { slug: string; lang: Lang; className?: string }) {
  return (
    <Link className={`guide-link${className ? ` ${className}` : ""}`} href={href(lang, `/docs/${slug}`)}>
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 1 4 17.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 0 1.5-1.5z" />
      </svg>
      {lang === "bn" ? "ব্যবহারের গাইড পড়ুন" : "Read the guide"}
      <span aria-hidden="true">→</span>
    </Link>
  );
}
