declare global {
  interface Window {
    /** The website's address that came with this page's address (see takeOutOfAddress). */
    futelsSite?: string;
  }
}

/**
 * A script for the top of a page. It takes a website's address out of the page's own address (/futels-security?url=yourshop.com)
 * the moment the page opens and keeps it in `window.futelsSite`. Google's tag loads later (app/layout.tsx) and reports the
 * page's address, so without this it would be told which websites people check, and we say that we don't keep that.
 */
export const takeOutOfAddress = (name: "url" | "site") =>
  `(function(){var a=new URL(location.href),s=a.searchParams.get("${name}");if(!s)return;window.futelsSite=s;a.searchParams.delete("${name}");history.replaceState(history.state,"",a.href)})()`;
