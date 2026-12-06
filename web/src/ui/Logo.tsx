// The mark: a little tilted sticker with a code sign, like the ones on the hero.
export default function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="lg-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3d5afe" />
          <stop offset="1" stopColor="#8a98ff" />
        </linearGradient>
      </defs>
      <g transform="rotate(-8 24 24)">
        <rect x="5" y="5" width="38" height="38" rx="12" fill="#fff" />
        <rect x="8" y="8" width="32" height="32" rx="9.5" fill="url(#lg-mark)" />
        <path d="M19.5 18 14 24l5.5 6M28.5 18l5.5 6-5.5 6M26 16l-4 16" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
