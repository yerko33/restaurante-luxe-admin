import type { PointerEvent as ReactPointerEvent } from 'react';
import type { DiningTable } from '../../lib/types';

interface FloorTableNodeProps {
  table: DiningTable;
  isHighlighted?: boolean;
  onClick?: () => void;
  onPointerDown?: (e: ReactPointerEvent<HTMLElement>) => void;
  interactive?: boolean;
  draggable?: boolean;
}

const STATUS_THEMES: Record<
  DiningTable['status'],
  {
    ring: string;
    chair: string;
    glow: string;
    badge: string;
    dot: string;
  }
> = {
  available: {
    ring: 'border-emerald-400/75 bg-gradient-to-br from-[#1a2824] via-[#151c1b] to-[#111317]',
    chair: 'bg-emerald-400/35 border-emerald-400/60',
    glow: 'shadow-[0_0_22px_rgba(52,211,153,0.18)]',
    badge: 'text-emerald-300',
    dot: 'bg-emerald-400',
  },
  booked: {
    ring: 'border-amber-400/80 bg-gradient-to-br from-[#2b2316] via-[#1c1813] to-[#131214]',
    chair: 'bg-amber-400/35 border-amber-400/60',
    glow: 'shadow-[0_0_22px_rgba(251,191,36,0.2)]',
    badge: 'text-amber-300',
    dot: 'bg-amber-400',
  },
  maintenance: {
    ring: 'border-red-400/70 bg-gradient-to-br from-[#2a1719] via-[#1c1315] to-[#131214]',
    chair: 'bg-red-400/30 border-red-400/50',
    glow: 'shadow-[0_0_18px_rgba(248,113,113,0.16)]',
    badge: 'text-red-300',
    dot: 'bg-red-400',
  },
};

export default function FloorTableNode({
  table,
  isHighlighted = false,
  onClick,
  onPointerDown,
  interactive = true,
  draggable = false,
}: FloorTableNodeProps) {
  const theme = STATUS_THEMES[table.status];
  const isBarStool = table.areaId === 'barra' || table.capacity <= 1;
  const isRoundTwo = !isBarStool && table.capacity === 2;
  const isLarge = table.capacity >= 5;

  const Wrapper = interactive ? 'button' : 'div';

  return (
    <Wrapper
      {...(interactive ? { type: 'button' as const, onClick } : {})}
      onPointerDown={onPointerDown}
      style={{ left: `${table.x}%`, top: `${table.y}%` }}
      title={`${table.label} · ${table.capacity} pers. · ${table.location}`}
      className={`-translate-x-1/2 -translate-y-1/2 absolute group flex flex-col items-center select-none touch-none transition-transform duration-150 ${
        draggable
          ? 'cursor-grab active:cursor-grabbing'
          : interactive
            ? 'cursor-pointer'
            : ''
      } ${isHighlighted ? 'scale-115 z-30' : 'hover:scale-108 z-10 hover:z-20'}`}
    >
      {/* Top-down Table + Chairs Silhouette */}
      <div className="relative flex items-center justify-center p-2.5">
        {isBarStool ? (
          /* Bar stool silhouette */
          <div className="relative flex items-center justify-center">
            <span
              className={`absolute -bottom-1.5 w-6 h-1.5 rounded-full border ${theme.chair}`}
              aria-hidden="true"
            />
            <div
              className={`size-11 rounded-full border-2 flex flex-col items-center justify-center ${theme.ring} ${theme.glow} ${
                isHighlighted ? 'ring-2 ring-white/90' : ''
              }`}
            >
              <span className={`text-[10px] font-mono font-bold leading-none ${theme.badge}`}>
                {table.code}
              </span>
              <span className="text-[8px] text-white/75 mt-0.5">{table.capacity}p</span>
            </div>
          </div>
        ) : isRoundTwo ? (
          /* Intimate round bistro table with 2 opposing chairs */
          <div className="relative flex items-center justify-center">
            <span
              className={`absolute -left-2 w-2 h-5 rounded-l-full border ${theme.chair}`}
              aria-hidden="true"
            />
            <span
              className={`absolute -right-2 w-2 h-5 rounded-r-full border ${theme.chair}`}
              aria-hidden="true"
            />
            <div
              className={`size-12 rounded-full border-2 flex flex-col items-center justify-center ${theme.ring} ${theme.glow} ${
                isHighlighted ? 'ring-2 ring-white/90' : ''
              }`}
            >
              <span className={`text-[10px] font-mono font-bold leading-none ${theme.badge}`}>
                {table.code}
              </span>
              <span className="text-[9px] text-white/75 mt-0.5 tabular-nums">
                {table.capacity}p
              </span>
            </div>
          </div>
        ) : isLarge ? (
          /* Grand rectangular banquet table with 6+ chairs */
          <div className="relative flex items-center justify-center">
            {/* Top chairs */}
            <div className="absolute -top-2 inset-x-3 flex justify-around" aria-hidden="true">
              <span className={`w-4 h-1.5 rounded-t-full border ${theme.chair}`} />
              <span className={`w-4 h-1.5 rounded-t-full border ${theme.chair}`} />
              {table.capacity >= 8 && (
                <span className={`w-4 h-1.5 rounded-t-full border ${theme.chair}`} />
              )}
            </div>
            {/* Bottom chairs */}
            <div className="absolute -bottom-2 inset-x-3 flex justify-around" aria-hidden="true">
              <span className={`w-4 h-1.5 rounded-b-full border ${theme.chair}`} />
              <span className={`w-4 h-1.5 rounded-b-full border ${theme.chair}`} />
              {table.capacity >= 8 && (
                <span className={`w-4 h-1.5 rounded-b-full border ${theme.chair}`} />
              )}
            </div>
            {/* Side chairs */}
            <span
              className={`absolute -left-2 w-1.5 h-5 rounded-l-full border ${theme.chair}`}
              aria-hidden="true"
            />
            <span
              className={`absolute -right-2 w-1.5 h-5 rounded-r-full border ${theme.chair}`}
              aria-hidden="true"
            />

            <div
              className={`w-24 h-12 rounded-xl border-2 flex flex-col items-center justify-center px-2 ${theme.ring} ${theme.glow} ${
                isHighlighted ? 'ring-2 ring-white/90' : ''
              }`}
            >
              <span className={`text-[11px] font-mono font-bold leading-none ${theme.badge}`}>
                {table.code}
              </span>
              <span className="text-[9px] text-white/80 mt-0.5 tabular-nums">
                {table.capacity} pers.
              </span>
            </div>
          </div>
        ) : (
          /* Standard 4-seat rounded square table with 4 chairs */
          <div className="relative flex items-center justify-center">
            <span
              className={`absolute -top-2 w-5 h-1.5 rounded-t-full border ${theme.chair}`}
              aria-hidden="true"
            />
            <span
              className={`absolute -bottom-2 w-5 h-1.5 rounded-b-full border ${theme.chair}`}
              aria-hidden="true"
            />
            <span
              className={`absolute -left-2 w-1.5 h-5 rounded-l-full border ${theme.chair}`}
              aria-hidden="true"
            />
            <span
              className={`absolute -right-2 w-1.5 h-5 rounded-r-full border ${theme.chair}`}
              aria-hidden="true"
            />

            <div
              className={`size-13 rounded-xl border-2 flex flex-col items-center justify-center ${theme.ring} ${theme.glow} ${
                isHighlighted ? 'ring-2 ring-white/90' : ''
              }`}
            >
              <span className={`text-[10px] font-mono font-bold leading-none ${theme.badge}`}>
                {table.code}
              </span>
              <span className="text-[9px] text-white/75 mt-0.5 tabular-nums">
                {table.capacity}p
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Floating Pill Caption */}
      <span
        className={`mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-medium tracking-wide border backdrop-blur-sm transition-colors max-w-[100px] truncate ${
          isHighlighted
            ? 'bg-white text-[#131417] border-white font-semibold'
            : 'bg-[#131417]/85 text-[#dcdcdc] border-[#6a6a6a]/60 group-hover:border-white/70'
        }`}
      >
        {table.label}
      </span>
    </Wrapper>
  );
}
