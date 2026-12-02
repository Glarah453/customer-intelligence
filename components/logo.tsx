

export default function Logo({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#2563eb" />
      <rect x="7" y="17" width="4" height="8" rx="1" fill="#fff" fillOpacity=".75" />
      <rect x="14" y="12" width="4" height="13" rx="1" fill="#fff" fillOpacity=".9" />
      <rect x="21" y="7" width="4" height="18" rx="1" fill="#fff" />
    </svg>
  );
}
