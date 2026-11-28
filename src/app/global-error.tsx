"use client";

// Last resort if the whole layout fails (e.g. the database is down when the
// header loads). Plain HTML, no data needed.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en-CA">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#faf7f1", color: "#1f2a2a", padding: "2rem", maxWidth: "40rem" }}>
        <h1>The town site is having trouble</h1>
        <p>We couldn&apos;t load this page. Please try again in a minute.</p>
        <button onClick={reset} style={{ minHeight: 44, padding: "0 1.25rem", background: "#1e5a5c", color: "white", border: 0, borderRadius: 8, fontSize: 16 }}>
          Try again
        </button>
      </body>
    </html>
  );
}
