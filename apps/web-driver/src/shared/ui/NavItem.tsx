import React from "react";
import { NavLink } from "react-router-dom";

export default function NavItem({
  to,
  end,
  children,
}: {
  to: string;
  end?: boolean;
  children: React.ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      style={({ isActive }: { isActive: boolean }) => ({
        textDecoration: "none",
        padding: "10px 12px",
        borderRadius: 14,
        border: "1px solid " + (isActive ? "color-mix(in srgb, var(--primary) 30%, transparent)" : "transparent"),
        background: isActive
          ? "linear-gradient(180deg, var(--primary) 0%, var(--primary-strong) 100%)"
          : "rgba(255,255,255,0.06)",
        color: isActive ? "var(--primary-fg)" : "var(--fg)",
        fontWeight: 800,
        boxShadow: isActive ? "0 14px 24px rgba(79,70,229,0.18)" : "none",
      })}
    >
      {children}
    </NavLink>
  );
}
