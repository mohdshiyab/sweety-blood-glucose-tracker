export function BrandMark({ size = 'md', light = false }) {
  const iconSize = size === 'lg' ? 'h-9 w-9' : 'h-8 w-8';
  const textSize = size === 'lg' ? 'text-xl' : 'text-lg';
  const textColor = light ? 'text-white' : 'text-[#14211E]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${iconSize} inline-flex items-center justify-center rounded-xl ${
          light ? 'bg-white/15 ring-1 ring-white/25' : 'bg-[#0F766E]'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M12 3.2C9.5 6.8 6 10.6 6 14.3a6 6 0 0 0 12 0c0-3.7-3.5-7.5-6-11.1Z"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.6 14.4h1.7l1-2.2 1.5 4 1-1.8h1.6"
            stroke="#CCFBF1"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className={`font-display font-bold tracking-tight ${textSize} ${textColor}`}>
        Sweety
      </span>
    </span>
  );
}
