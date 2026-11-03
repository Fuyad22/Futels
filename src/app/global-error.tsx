"use client";

// Last-resort page when the root layout itself fails. It replaces the whole
// document, so it carries its own minimal styles instead of the site's CSS.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px",
          background: "#ffffff", color: "#121212", fontFamily: "ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <title>Something went wrong | Futels</title>
        <main style={{ maxWidth: 560 }}>
          <h1 style={{ fontSize: 34, lineHeight: 1.1, margin: "0 0 14px" }}>Something went wrong.</h1>
          <p style={{ fontSize: 17, lineHeight: 1.6, color: "#3c3b40", margin: "0 0 24px" }}>
            Futels couldn&rsquo;t load this page. Please try again, or email{" "}
            <a href="mailto:support@futels.tech" style={{ color: "#a8651a" }}>support@futels.tech</a>.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              height: 48, padding: "0 24px", border: 0, borderRadius: 999,
              background: "#121212", color: "#ffffff", fontSize: 16, cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
