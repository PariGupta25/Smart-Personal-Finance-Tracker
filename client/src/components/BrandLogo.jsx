function BrandLogo({ theme = "dark", compact = false }) {
  const textColor = theme === "light" ? "#ffffff" : "#0f172a";
  const subColor = theme === "light" ? "#94a3b8" : "#64748b";

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "12px",
      }}
    >
      <svg
        width={compact ? 34 : 40}
        height={compact ? 34 : 40}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="brand-grad"
            x1="0"
            y1="0"
            x2="64"
            y2="64"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#brand-grad)" />
        <rect x="14" y="34" width="8" height="16" rx="3" fill="#ffffff" fillOpacity="0.88" />
        <rect x="28" y="24" width="8" height="26" rx="3" fill="#ffffff" fillOpacity="0.94" />
        <rect x="42" y="14" width="8" height="36" rx="3" fill="#ffffff" />
        <path
          d="M14 27L28 17L40 21L50 11"
          stroke="#fde047"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="50" cy="11" r="3" fill="#fde047" />
      </svg>

      <div style={{ textAlign: "left", lineHeight: 1.15 }}>
        <div
          style={{
            fontSize: compact ? "1.125rem" : "1.35rem",
            fontWeight: 700,
            color: textColor,
            letterSpacing: "-0.02em",
          }}
        >
          FinTrack
        </div>
        {!compact && (
          <div
            style={{
              fontSize: "0.75rem",
              fontWeight: 500,
              color: subColor,
              marginTop: "2px",
            }}
          >
            Personal Finance Tracker
          </div>
        )}
      </div>
    </div>
  );
}

export default BrandLogo;
