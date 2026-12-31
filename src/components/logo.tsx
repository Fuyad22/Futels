import { useId, type CSSProperties } from "react";

// The Futels mark: three rounded blocks, one per brand colour, that snap
// together into an F. Each block is a tool; together they make the company.
// Drawn on a 52x56 grid; the favicon (src/app/icon.svg), the generated apple-icon and
// brand/scripts/render_logo_enhanced.mjs use the same blocks. Each block has a soft
// same-hue gradient (light top-left, deeper bottom-right) and a light tinted shadow.
export const MARK_VIEWBOX = { width: 52, height: 56 } as const;
export const MARK_RADIUS = 6.5;
export const MARK_BLOCKS = [
  { x: 0, y: 0, width: 17, height: 56, fill: "#C97A22", shades: ["#D98B31", "#C97A22", "#B4691A"] }, // stem, brass
  { x: 21, y: 0, width: 31, height: 17, fill: "#E1512B", shades: ["#EA6139", "#E1512B", "#CC4220"] }, // top bar, vermilion
  { x: 21, y: 21, width: 21, height: 17, fill: "#5C7C6E", shades: ["#719485", "#5C7C6E", "#4E6B5E"] }, // middle bar, sage
] as const;

export function LogoMark({ className, style }: { className?: string; style?: CSSProperties }) {
  // Unique gradient/filter ids: the mark can appear several times on one page.
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      viewBox={`0 0 ${MARK_VIEWBOX.width} ${MARK_VIEWBOX.height}`}
      className={className}
      style={{ overflow: "visible", ...style }}
      aria-hidden="true"
      focusable="false"
    >
      {/* The rects come first so CSS can address them as rect:nth-child(1..3). */}
      {MARK_BLOCKS.map(({ x, y, width, height, fill }, i) => (
        <rect key={fill} x={x} y={y} width={width} height={height} rx={MARK_RADIUS} fill={`url(#${id}g${i})`} filter={`url(#${id}s${i})`} />
      ))}
      <defs>
        {MARK_BLOCKS.map(({ x, y, width, height, shades }, i) => (
          <linearGradient key={`g${i}`} id={`${id}g${i}`} gradientUnits="userSpaceOnUse" x1={x} y1={y} x2={x + width} y2={y + height}>
            <stop offset="0" stopColor={shades[0]} />
            <stop offset=".5" stopColor={shades[1]} />
            <stop offset="1" stopColor={shades[2]} />
          </linearGradient>
        ))}
        {MARK_BLOCKS.map(({ shades }, i) => (
          <filter key={`s${i}`} id={`${id}s${i}`} x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="1" stdDeviation="1.1" floodColor={shades[2]} floodOpacity=".32" />
          </filter>
        ))}
      </defs>
    </svg>
  );
}

// The word "Futels" as a shape: the heading font at weight 680, made by brand/scripts/draw_wordmark.py. It is there with the
// first paint and looks the same on every page, whichever fonts that page loads. 1000 units to the font size, baseline at 840.
const WORD =
  "M74 840L74 124L513 124L513 267L228 267L228 840ZM162 564L162 431L497 431L497 564ZM749 857Q659 857 608 806Q558 755 558 661L558 326L709 326L709 637Q709 689 733 716Q757 743 801 743Q847 743 878 708Q909 673 909 622L909 326L1061 326L1061 840L918 840L918 703L987 772L914 772Q893 810 850 834Q806 857 749 857ZM1364 857Q1282 857 1236 814Q1190 770 1190 684L1190 186L1340 186L1340 663Q1340 700 1356 718Q1372 737 1402 737Q1415 737 1430 734Q1445 730 1464 723L1464 841Q1435 849 1412 853Q1390 857 1364 857ZM1112 441L1112 326L1463 326L1463 441ZM1767 857Q1643 857 1570 781Q1497 705 1497 585Q1497 465 1572 388Q1647 310 1769 310Q1879 310 1952 383Q2024 456 2024 578Q2024 591 2023 602Q2022 613 2019 630L1568 630L1568 519L1879 519Q1873 478 1844 452Q1816 427 1769 427Q1714 427 1680 467Q1645 507 1645 578Q1645 657 1684 702Q1722 746 1788 746Q1831 746 1866 728Q1900 709 1928 673L2010 746Q1965 801 1908 829Q1851 857 1767 857ZM2084 840L2084 124L2236 124L2236 840ZM2525 857Q2445 857 2386 830Q2328 802 2282 742L2374 667Q2404 707 2442 726Q2481 745 2532 745Q2570 745 2590 732Q2611 719 2611 694Q2611 674 2592 661Q2572 648 2494 629Q2395 606 2350 568Q2306 529 2306 469Q2306 394 2367 352Q2428 309 2522 309Q2591 309 2645 332Q2699 354 2742 402L2655 476Q2628 448 2595 434Q2562 420 2522 420Q2489 420 2468 432Q2446 443 2446 465Q2446 484 2466 496Q2486 508 2566 527Q2665 550 2709 589Q2753 628 2753 688Q2753 764 2691 810Q2629 857 2525 857Z";

/** Mark + "Futels" lockup. The word takes the surrounding colour (white on dark, ink on light). */
export function Wordmark({ size = 19 }: { size?: number | string }) {
  return (
    <span className="inline-flex items-center" style={{ fontSize: size, gap: "0.28em", lineHeight: 1 }}>
      <LogoMark style={{ height: "0.92em", width: "auto", flex: "none" }} />
      <svg viewBox="0 0 2748 1000" role="img" aria-label="Futels" style={{ width: "2.748em", height: "1em", flex: "none", overflow: "visible", fill: "currentColor" }}>
        <path d={WORD} />
      </svg>
    </span>
  );
}

/** Just a product's name ("Education"), in the same type as the lockup. For lists where every
 *  row would otherwise start with "Futels" (the product menu). */
export function ProductName({ size = 17, children }: { size?: number | string; children: string }) {
  return (
    <span
      style={{
        fontSize: size,
        lineHeight: 1,
        fontFamily: "var(--font-google-sans-flex), ui-sans-serif, system-ui, sans-serif",
        fontWeight: 500,
        letterSpacing: "-0.02em",
      }}
    >
      {children}
    </span>
  );
}
