export default function Badge({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" role="img" aria-label="Assemble ton laptop" className={className}>
            <path d="M120 12 L208 42 V118 C208 172 172 206 120 228 C68 206 32 172 32 118 V42 Z" fill="#16171b" stroke="#ff4f00" strokeWidth="8" strokeLinejoin="round"/>
            <path d="M120 28 L194 53 V118 C194 162 164 190 120 210 C76 190 46 162 46 118 V53 Z" fill="none" stroke="#2e3036" strokeWidth="3"/>
            <rect x="74" y="58" width="92" height="64" rx="6" fill="#f2f3f5"/>
            <rect x="81" y="65" width="78" height="50" rx="3" fill="#ff4f00"/>
            <path d="M120 77 v13" stroke="#16171b" strokeWidth="5" strokeLinecap="round"/>
            <path d="M112 83 a11 11 0 1 0 16 0" fill="none" stroke="#16171b" strokeWidth="5" strokeLinecap="round"/>
            <path d="M58 126 H182 L172 140 H68 Z" fill="#f2f3f5"/>
            <path d="M98 88 L148 128" stroke="#c3c7cd" strokeWidth="5" strokeLinecap="round"/>
            <g transform="translate(148 128) rotate(-50)"><rect x="-7" y="-2" width="14" height="30" rx="5" fill="#ff4f00" stroke="#16171b" strokeWidth="3"/>
            </g><path d="M14 150 H226 L214 166 L226 182 H14 L26 166 Z" fill="#ff4f00"/>
            <path d="M14 182 L32 194 V182 Z M226 182 L208 194 V182 Z" fill="#b23700"/>
            <text x="120" y="175" textAnchor="middle" style={{ fontFamily: "var(--font-russo), 'Russo One', Impact, sans-serif" }} fontSize="25" fill="#16171b" letterSpacing="2">ASSEMBLE</text>
    </svg>
  );
}
