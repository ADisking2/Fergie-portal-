// The 1200x630 preview card shown when a page is shared or read by an assistant.
export const OG_SIZE = { width: 1200, height: 630 };

export function OgCard({ town, kicker, title, footer }: { town: string; kicker: string; title: string; footer: string }) {
  const t = title.length > 90 ? `${title.slice(0, 87)}…` : title;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#ffffff", padding: 72, borderBottom: "24px solid #c3b9ff" }}>
      <div style={{ display: "flex", fontSize: 40, color: "#121130", fontWeight: 700 }}>{town}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", alignSelf: "flex-start", fontSize: 32, fontWeight: 600, color: "#564692", background: "#ece8ff", borderRadius: 16, padding: "6px 20px" }}>{kicker}</div>
        <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1, color: "#1e1a16", fontWeight: 700 }}>{t}</div>
      </div>
      <div style={{ display: "flex", fontSize: 30, color: "#68625e" }}>{footer}</div>
    </div>
  );
}
