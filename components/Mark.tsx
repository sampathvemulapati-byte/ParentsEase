export default function Mark({ size = 30 }: { size?: number }) {
  // A house outline with a handrail running into it: the audit in one mark.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--brand)" />
      <path d="M8 16.5 16 9l8 7.5V24a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z" fill="none" stroke="var(--brand-ink)" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M5 21.5h10.5" stroke="var(--brand-ink)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="16" cy="19" r="1.6" fill="var(--brand-ink)" />
    </svg>
  );
}
