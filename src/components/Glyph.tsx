/**
 * A very small set of functional marks. No icon library, no decorative icons:
 * each of these exists because a control needs a non-text affordance.
 */
export function Chevron({ open = false, size = 12 }: { open?: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      aria-hidden="true"
      style={{
        transform: open ? "rotate(180deg)" : "none",
        transition: "transform var(--duration) ease",
      }}
    >
      <path d="M2 4.5L6 8.5L10 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function Check({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 6.5L4.7 9L10 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function Cross({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3 3L9 9M9 3L3 9" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function Dash({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3 6H9" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
