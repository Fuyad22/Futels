// A drawn rice leaf with leaf blast lesions, each inside a detection box: the idea behind
// Futels Agriculture's disease check. An illustration, not a real photo or a real result.
// Same blade and lesion layout as the Instagram post (brand/scripts/render_instagram_agriculture.mjs).

const W = 300;
const H = 64;
const CY = H / 2;
const HW = H * 0.36; // half the blade's width at its base

const BLADE = `M0 ${CY - HW} C${W * 0.35} ${CY - HW * 1.05} ${W * 0.7} ${CY - HW * 0.85} ${W * 0.86} ${CY - HW * 0.45}
  Q${W * 0.95} ${CY - HW * 0.15} ${W} ${CY} Q${W * 0.95} ${CY + HW * 0.15} ${W * 0.86} ${CY + HW * 0.45}
  C${W * 0.7} ${CY + HW * 0.85} ${W * 0.35} ${CY + HW * 1.05} 0 ${CY + HW} Z`;

const VEINS = [-0.6, -0.3, 0, 0.3, 0.6].map(
  (k) => `M0 ${CY + HW * k} C${W * 0.5} ${CY + HW * k * 0.9} ${W * 0.8} ${CY + HW * k * 0.5} ${W} ${CY}`,
);

// Lesion centres as fractions of the leaf's width and height.
const LESIONS = [
  [0.2, 0.54],
  [0.45, 0.44],
  [0.68, 0.56],
] as const;

// Each box pops in as the scan line (see marketing.css, futels-leaf-scan) reaches its lesion.
const SCAN_SECONDS = 0.9;
const BOX_W = 46;
const BOX_H = 28;

export function RiceLeaf() {
  return (
    <svg className="rice-leaf" viewBox={`-4 -22 ${W + 8} ${H + 30}`} role="img" aria-label="Illustration: a rice leaf with three leaf blast spots, each marked with a box">
      <defs>
        <clipPath id="rice-leaf-blade">
          <path d={BLADE} />
        </clipPath>
        <linearGradient id="rice-leaf-green" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6ea25c" />
          <stop offset="1" stopColor="#467d3f" />
        </linearGradient>
      </defs>
      <g clipPath="url(#rice-leaf-blade)">
        <path d={BLADE} fill="url(#rice-leaf-green)" />
        {VEINS.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#fff" strokeOpacity={i === 2 ? 0.32 : 0.14} strokeWidth={i === 2 ? 1.4 : 0.9} />
        ))}
        {LESIONS.map(([fx, fy], i) => {
          const x = W * fx;
          const y = H * fy;
          const a = 13;
          const b = 5.5;
          return (
            <path
              key={i}
              d={`M${x - a} ${y} L${x} ${y - b} L${x + a} ${y} L${x} ${y + b} Z`}
              fill="#a39d90"
              stroke="#6b3d1e"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          );
        })}
        <rect className="rice-leaf-scan" x="-6" y="0" width="4" height={H} rx="2" />
      </g>
      {LESIONS.map(([fx, fy], i) => {
        const x = W * fx - BOX_W / 2;
        const y = H * fy - BOX_H / 2;
        return (
          <g key={i} className="rice-leaf-box" style={{ animationDelay: `${(SCAN_SECONDS * fx + 0.08).toFixed(2)}s` }}>
            <rect x={x} y={y} width={BOX_W} height={BOX_H} rx="5" fill="none" stroke="#c97a22" strokeWidth="2" />
            <rect x={x - 1} y={y - 15} width="52" height="14" rx="4" fill="#c97a22" />
            <text x={x + 5} y={y - 5} fontSize="9" fontWeight="600" fill="#fff">
              leaf blast
            </text>
          </g>
        );
      })}
    </svg>
  );
}
