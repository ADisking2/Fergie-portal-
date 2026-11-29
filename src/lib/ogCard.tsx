// The 1200x630 preview card shown when a page is shared or read by an assistant.
export const OG_SIZE = { width: 1200, height: 630 };

export function OgCard({ town, kicker, title, footer }: { town: string; kicker: string; title: string; footer: string }) {
  const t = title.length > 90 ? `${title.slice(0, 87)}…` : title;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#faf7f1", padding: 72, borderBottom: "24px solid #1e5a5c" }}>
      <div style={{ display: "flex", fontSize: 40, color: "#1e5a5c", fontWeight: 700 }}>{town}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", fontSize: 34, color: "#9c3d24", textTransform: "uppercase", letterSpacing: 2 }}>{kicker}</div>
        <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1, color: "#1f2a2a", fontWeight: 700 }}>{t}</div>
      </div>
      <div style={{ display: "flex", fontSize: 30, color: "#4a5553" }}>{footer}</div>
    </div>
  );
}
