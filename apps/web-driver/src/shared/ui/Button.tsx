import React from "react";

type Variant = "primary" | "ghost";

export default function Button({
  children,
  onClick,
  disabled,
  variant = "ghost",
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void | Promise<void>;
  disabled?: boolean;
  variant?: Variant;
  type?: "button" | "submit";
}) {
  const base: React.CSSProperties = {
    borderRadius: "var(--radius-xs)",
    padding: "10px 14px",
    border: "1px solid var(--border)",
    background: "rgba(255,255,255,0.04)",
    color: "var(--fg)",
    fontWeight: 800,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.6 : 1,
    boxShadow: "0 10px 22px rgba(15,23,42,0.08)",
    transition: "transform .2s ease, box-shadow .2s ease, background .2s ease, border-color .2s ease",
  };

  const primary: React.CSSProperties = {
    background: "linear-gradient(180deg, var(--primary) 0%, var(--primary-strong) 100%)",
    color: "var(--primary-fg)",
    border: "1px solid transparent",
    boxShadow: "0 16px 28px rgba(79,70,229,0.18)",
  };

  return (
    <button
      type={type}
      onClick={disabled ? undefined : onClick}
      style={{ ...base, ...(variant === "primary" ? primary : {}) }}
    >
      {children}
    </button>
  );
}
