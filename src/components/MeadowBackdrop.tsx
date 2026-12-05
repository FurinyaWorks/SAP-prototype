import React from 'react';
import { GOLDEN_PALETTE, NORMALIZED_LAYOUT } from '../spec/goldenSpec';

interface MeadowBackdropProps {
  variant: 'home' | 'shop' | 'battle';
  showGuides?: boolean;
}

function DirtRoad({ y, height }: { y: number; height: number }) {
  const top = y;
  const bot = y + height;
  // Wavy organic cartoon edges built purely with simple geometric path segments
  const topPath = `M 0 ${top + 4} Q 64 ${top - 5} 128 ${top + 3} T 256 ${top + 2} T 384 ${top + 5} T 512 ${top + 1} T 640 ${top + 4} T 768 ${top + 2} T 896 ${top + 5} T 1024 ${top + 1} T 1152 ${top + 4} T 1280 ${top + 2}`;
  const botPath = `L 1280 ${bot - 2} Q 1216 ${bot + 5} 1152 ${bot - 3} T 1024 ${bot - 1} T 896 ${bot - 4} T 768 ${bot - 1} T 640 ${bot - 5} T 512 ${bot - 2} T 384 ${bot - 4} T 256 ${bot - 1} T 128 ${bot - 4} T 0 ${bot - 2} Z`;

  return (
    <g>
      {/* Subtle dark grass rim under road */}
      <path d={`${topPath} ${botPath}`} fill={GOLDEN_PALETTE.dirtRoadEdge} transform="translate(0, 4)" />
      {/* Main ochre dirt fill */}
      <path d={`${topPath} ${botPath}`} fill={GOLDEN_PALETTE.dirtRoadMain} stroke={GOLDEN_PALETTE.dirtRoadEdge} strokeWidth="3" />
      {/* Lighter sunlit inner band */}
      <rect
        x="0"
        y={y + height * 0.22}
        width="1280"
        height={height * 0.42}
        fill={GOLDEN_PALETTE.dirtRoadHighlight}
        opacity="0.58"
      />
      {/* Simple scattered flat pebbles */}
      {[75, 190, 312, 460, 588, 720, 845, 975, 1110, 1215].map((px, i) => (
        <g key={px}>
          <ellipse
            cx={px}
            cy={y + 18 + (i % 3) * (height * 0.24)}
            rx={6 + (i % 2) * 3}
            ry={3}
            fill={GOLDEN_PALETTE.dirtPebble}
            opacity="0.5"
          />
          <ellipse
            cx={px + 44}
            cy={y + height - 16 - ((i + 1) % 2) * 14}
            rx={4}
            ry={2.2}
            fill={GOLDEN_PALETTE.dirtPebble}
            opacity="0.42"
          />
        </g>
      ))}
    </g>
  );
}

function StoneSlotPad({ cx, cy, width = 90, height = 56 }: { cx: number; cy: number; width?: number; height?: number }) {
  const x = cx - width / 2;
  const y = cy - height / 2;
  return (
    <g>
      {/* Subtle drop shadow on dirt */}
      <rect x={x} y={y + 5} width={width} height={height} rx={22} fill="#8C6B1A" opacity="0.45" />
      {/* Main rounded stone pad */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={22}
        fill={GOLDEN_PALETTE.stonePadFill}
        stroke={GOLDEN_PALETTE.stonePadStroke}
        strokeWidth="2.5"
      />
      {/* Inner bottom stone bevel */}
      <path
        d={`M ${x + 14} ${y + height - 7} H ${x + width - 14}`}
        stroke={GOLDEN_PALETTE.stonePadShadow}
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Tiny stone speckles */}
      <circle cx={x + 18} cy={y + 16} r="2.2" fill={GOLDEN_PALETTE.stonePadShadow} />
      <circle cx={x + width - 22} cy={y + 18} r="1.8" fill={GOLDEN_PALETTE.stonePadShadow} />
    </g>
  );
}

function WoodenSign({
  x,
  y,
  label,
  tiltDeg = -5,
}: {
  x: number;
  y: number;
  label: string;
  tiltDeg?: number;
}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Ground shadow */}
      <ellipse cx="0" cy="54" rx="18" ry="5" fill="#2A6214" opacity="0.6" />
      {/* Wooden post */}
      <rect
        x="-7"
        y="8"
        width="14"
        height="46"
        rx="2"
        fill={GOLDEN_PALETTE.woodSignPost}
        stroke={GOLDEN_PALETTE.woodSignStroke}
        strokeWidth="2.5"
      />
      {/* Pointed arrow board */}
      <g transform={`rotate(${tiltDeg})`}>
        <path
          d="M -46 -18 L 28 -18 L 48 0 L 28 18 L -46 18 Z"
          fill={GOLDEN_PALETTE.woodSignFill}
          stroke={GOLDEN_PALETTE.woodSignStroke}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Wood grain highlight */}
        <line x1="-38" y1="-10" x2="20" y2="-10" stroke="#F4AD5E" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
        {/* Nail dot */}
        <circle cx="-36" cy="0" r="2.3" fill={GOLDEN_PALETTE.woodSignStroke} />
        <text
          x="-2"
          y="6"
          textAnchor="middle"
          fill="#261206"
          fontSize="17"
          fontWeight="900"
          fontFamily="var(--font-display)"
        >
          {label}
        </text>
      </g>
    </g>
  );
}

export const MeadowBackdrop: React.FC<MeadowBackdropProps> = ({ variant, showGuides = false }) => {
  const isBattle = variant === 'battle';
  const forestOffsetY = isBattle ? 132 : variant === 'home' ? 92 : 0;
  const grassStartY = isBattle ? 378 : variant === 'home' ? 356 : 210;

  return (
    <svg
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sap-sky-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={GOLDEN_PALETTE.skyTop} />
          <stop offset="100%" stopColor={GOLDEN_PALETTE.skyBottom} />
        </linearGradient>
      </defs>

      {/* 1. Bright Cerulean Sky */}
      <rect x="0" y="0" width="1280" height="720" fill="url(#sap-sky-grad)" />

      {/* 2. Puffy Storybook Cumulus Clouds */}
      <g transform={`translate(0, ${isBattle ? 48 : variant === 'home' ? 20 : -24})`}>
        <g fill={GOLDEN_PALETTE.cloudFill}>
          <circle cx="80" cy="148" r="70" />
          <circle cx="165" cy="138" r="56" />
          <circle cx="240" cy="158" r="46" />
          <circle cx="370" cy="164" r="52" />
          <circle cx="465" cy="148" r="64" />
          <circle cx="560" cy="132" r="54" />
          <circle cx="655" cy="156" r="62" />
          <circle cx="775" cy="142" r="68" />
          <circle cx="860" cy="118" r="76" />
          <circle cx="965" cy="140" r="60" />
          <circle cx="1075" cy="154" r="55" />
          <circle cx="1185" cy="138" r="74" />
          <circle cx="1265" cy="152" r="60" />
          <rect x="0" y="146" width="1280" height="120" />
        </g>
        <g fill={GOLDEN_PALETTE.cloudHighlight} opacity="0.65">
          <circle cx="92" cy="142" r="50" />
          <circle cx="560" cy="126" r="40" />
          <circle cx="858" cy="112" r="54" />
          <circle cx="1185" cy="132" r="52" />
        </g>
      </g>

      {/* 3. Faceted Cool Blue-Teal Distant Mountains */}
      <g transform={`translate(0, ${isBattle ? 68 : variant === 'home' ? 32 : -34})`}>
        {/* Back mountain silhouette */}
        <polygon
          points="0,250 110,162 240,215 395,126 535,198 695,152 845,122 1005,192 1155,146 1280,204 1280,310 0,310"
          fill={GOLDEN_PALETTE.mountainMid}
        />
        {/* Sunlit left facets */}
        <polygon points="110,162 162,230 28,238" fill={GOLDEN_PALETTE.mountainLight} />
        <polygon points="395,126 452,216 268,225" fill={GOLDEN_PALETTE.mountainLight} />
        <polygon points="695,152 745,222 575,225" fill={GOLDEN_PALETTE.mountainLight} />
        <polygon points="845,122 908,215 735,220" fill={GOLDEN_PALETTE.mountainLight} />
        <polygon points="1155,146 1205,222 1030,224" fill={GOLDEN_PALETTE.mountainLight} />
        {/* Shaded right facets */}
        <polygon points="395,126 535,198 446,218" fill={GOLDEN_PALETTE.mountainShadow} opacity="0.65" />
        <polygon points="845,122 1005,192 902,216" fill={GOLDEN_PALETTE.mountainShadow} opacity="0.65" />
      </g>

      {/* 4. Multi-Layer Scalloped Emerald Bush / Forest Canopy */}
      <g transform={`translate(0, ${forestOffsetY})`}>
        {/* Back dark forest hills */}
        <g fill={GOLDEN_PALETTE.forestBack}>
          <circle cx="38" cy="215" r="78" />
          <circle cx="155" cy="182" r="82" />
          <circle cx="290" cy="208" r="70" />
          <circle cx="430" cy="176" r="88" />
          <circle cx="565" cy="204" r="68" />
          <circle cx="695" cy="212" r="64" />
          <circle cx="835" cy="178" r="84" />
          <circle cx="975" cy="196" r="76" />
          <circle cx="1115" cy="172" r="88" />
          <circle cx="1245" cy="202" r="78" />
          <rect x="0" y="210" width="1280" height="90" />
        </g>
        {/* Foreground brighter scalloped bushes */}
        <g fill={GOLDEN_PALETTE.forestMid}>
          <circle cx="90" cy="234" r="56" />
          <circle cx="220" cy="242" r="48" />
          <circle cx="355" cy="226" r="58" />
          <circle cx="495" cy="234" r="54" />
          <circle cx="635" cy="246" r="44" />
          <circle cx="775" cy="228" r="56" />
          <circle cx="915" cy="236" r="52" />
          <circle cx="1055" cy="224" r="60" />
          <circle cx="1195" cy="238" r="54" />
        </g>
        {/* Crisp shadow rim at bush base */}
        <g fill={GOLDEN_PALETTE.forestShadow}>
          {[0, 95, 195, 290, 390, 485, 580, 680, 775, 875, 970, 1070, 1170, 1260].map((cx, idx) => (
            <circle key={cx} cx={cx} cy={262 + (idx % 2) * 8} r={32 + (idx % 3) * 6} />
          ))}
        </g>
      </g>

      {/* 5. Striped Mowed Grass Meadow */}
      <g>
        <rect x="0" y={grassStartY} width="1280" height={720 - grassStartY} fill={GOLDEN_PALETTE.grassDark} />
        {/* Alternating horizontal mowed stripes matching Steam reference */}
        {Array.from({ length: 14 }).map((_, i) => {
          const sy = grassStartY + i * 38;
          if (i % 2 === 1) return null;
          return <rect key={sy} x="0" y={sy} width="1280" height="22" fill={GOLDEN_PALETTE.grassLight} opacity="0.65" />;
        })}
        {/* Simple crisp flat grass blades */}
        {[
          [60, 585],
          [185, 595],
          [340, 578],
          [510, 610],
          [645, 586],
          [795, 608],
          [945, 582],
          [1120, 600],
          [1220, 584],
        ].map(([gx, gy]) => (
          <path
            key={`${gx}-${gy}`}
            d={`M ${gx} ${gy} l -5 -10 l 4 3 l 2 -9 l 2 9 l 4 -3 z`}
            fill={GOLDEN_PALETTE.grassDeep}
            opacity="0.7"
          />
        ))}
      </g>

      {/* 6. Variant-Specific Dirt Roads, Stone Pads, & Wooden Signs */}
      {variant === 'shop' && (
        <g>
          {/* Upper Road (Team Formation) */}
          <DirtRoad y={258} height={106} />
          {/* Lower Road (Shop Pets + Shop Foods) */}
          <DirtRoad y={445} height={106} />

          {/* 5 Team Stone Pads on Upper Road */}
          {NORMALIZED_LAYOUT.shop.teamSlotsX.map((nx) => (
            <StoneSlotPad key={`team-pad-${nx}`} cx={nx * 1280} cy={NORMALIZED_LAYOUT.shop.teamSlotsY * 720 + 22} />
          ))}

          {/* 4 Shop Pet Stone Pads on Lower Road */}
          {NORMALIZED_LAYOUT.shop.shopPetSlotsX.map((nx) => (
            <StoneSlotPad key={`shop-pad-${nx}`} cx={nx * 1280} cy={NORMALIZED_LAYOUT.shop.shopRowY * 720 + 22} />
          ))}

          {/* 2 Shop Food Stone Pads on Lower Road */}
          {NORMALIZED_LAYOUT.shop.shopFoodSlotsX.map((nx) => (
            <StoneSlotPad key={`food-pad-${nx}`} cx={nx * 1280} cy={NORMALIZED_LAYOUT.shop.shopRowY * 720 + 22} />
          ))}

          {/* Wooden Road Signs */}
          <WoodenSign
            x={NORMALIZED_LAYOUT.shop.battleSignPos.x * 1280}
            y={NORMALIZED_LAYOUT.shop.battleSignPos.y * 720}
            label="战斗"
            tiltDeg={-6}
          />
          <WoodenSign
            x={NORMALIZED_LAYOUT.shop.goldSignPos.x * 1280}
            y={NORMALIZED_LAYOUT.shop.goldSignPos.y * 720}
            label="3金币"
            tiltDeg={4}
          />
        </g>
      )}

      {variant === 'battle' && (
        <g>
          {/* Single Unified Full-Width Ochre Dirt Battle Track */}
          <DirtRoad y={422} height={128} />
        </g>
      )}

      {variant === 'home' && (
        <g>
          {/* Warm Meadow Parade Path along bottom */}
          <DirtRoad y={548} height={96} />
        </g>
      )}

      {/* Optional Golden Spec Normalized Layout Guides (toggled in Settings) */}
      {showGuides && (
        <g stroke="#ffffff" strokeDasharray="6 6" strokeWidth="1.5" opacity="0.55">
          <line x1="640" y1="0" x2="640" y2="720" />
          <line x1="0" y1="360" x2="1280" y2="360" />
          <rect x="24" y="16" width="1232" height="688" fill="none" />
        </g>
      )}
    </svg>
  );
};
