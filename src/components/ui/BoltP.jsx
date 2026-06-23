// Productivo bolt-P brand mark (bare gradient, matches the landing page + favicon).
let _id = 0;
export default function BoltP({ className }) {
  const gid = `boltp-${_id++}`;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="55%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      <path
        d="M30 84 V20 H58 a21 21 0 0 1 0 42 H43 V84 Z M52 27 L41 48 H48 L44 62 L58 42 H50 L56 27 Z"
        fill={`url(#${gid})`}
        fillRule="evenodd"
      />
    </svg>
  );
}
