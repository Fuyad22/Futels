import { Link } from "@/components/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import "./marketing.css";
import "./marketing-legal.css";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="futels-marketing">
      <SiteNav />
      <main id="top" className="band band-light legal-sec oops-sec">
        <div className="wrap-narrow">
          <p className="oops-code">404</p>
          <h1 className="legal-title">We couldn&rsquo;t find that page.</h1>
          <p className="legal-intro">
            The link may be old or mistyped, or the page may have moved. Try one of these instead.
          </p>
          <div className="oops-actions">
            <Link className="pill pill-dark pill-lg" href="/en">Go to the homepage</Link>
            <Link className="pill pill-soft pill-lg" href="/en/contact">Contact us</Link>
          </div>
          <ul className="oops-links" aria-label="Popular pages">
            <li><Link href="/en#tools">Products</Link></li>
            <li><Link href="/en/futels-web">Futels Web</Link></li>
            <li><Link href="/en/work">Work</Link></li>
            <li><Link href="/en/founder">Founder</Link></li>
            <li><Link href="/en/trust">Trust &amp; security</Link></li>
          </ul>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
