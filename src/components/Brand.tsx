export function BrandMark({ size = 29 }: { size?: number }) {
  return (
    <span className="grid place-items-center rounded-[8px] bg-ink text-page" style={{ width: size, height: size }}>
      <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3 5 6v5c0 4.6 3 8.1 7 9.5 4-1.4 7-4.9 7-9.5V6l-7-3Z" /><path d="M12 8.5v4M12 15.5v.01" />
      </svg>
    </span>
  );
}
