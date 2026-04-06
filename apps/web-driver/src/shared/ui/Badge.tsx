import React from "react";

export default function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 10px",
        borderRadius: "999px",
        border: "1px solid color-mix(in srgb, var(--primary) 22%, transparent)",
        background: "color-mix(in srgb, var(--primary) 10%, transparent)",
        color: "var(--fg)",
        fontWeight: 800,
        fontSize: 12,
      }}
    >
      {children}
    </span>
  );
}
