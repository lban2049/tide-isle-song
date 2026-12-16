import { Anchor, Crown, Shield } from 'lucide-react';
import type { FightingState, HabitatId, RodTier } from '../game/types';
import { getHabitatById } from '../game/worldData';

interface FishingDuelPanelProps {
  fighting: FightingState;
  habitatId: HabitatId;
  rodTier: RodTier;
  hasDeerCalm: boolean;
  onReelStart: () => void;
  onReelEnd: () => void;
}

export function FishingDuelPanel({
  fighting,
  habitatId,
  hasDeerCalm,
  onReelStart,
  onReelEnd,
}: FishingDuelPanelProps) {
  const habitat = getHabitatById(habitatId);
  const tensionPct = Math.round(fighting.tension);
  const progressPct = Math.round(fighting.progress);

  const tensionColor =
    tensionPct >= 75
      ? '#d9483b'
      : tensionPct >= 48
        ? '#d98a2b'
        : '#3a8c5f';

  return (
    <section
      aria-label="遛鱼控线面板"
      data-testid="fishing-duel-panel"
      className="parchment-panel pointer-events-auto w-full max-w-[430px] rounded-2xl px-3 py-2 text-[#2c251d] flex items-center gap-3"
    >
      {/* Left: Compact Meters & Live State */}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 min-w-0">
            {fighting.isKing ? (
              <Crown className="w-3.5 h-3.5 text-[#c97e12] shrink-0" />
            ) : (
              <Anchor className="w-3.5 h-3.5 text-[#1f6f78] shrink-0" />
            )}
            <span className="font-display font-bold text-[#262018] truncate">
              {fighting.isKing ? fighting.speciesName : habitat.name}
            </span>
            {hasDeerCalm && (
              <Shield
                className="w-3 h-3 text-[#1f8a70] shrink-0"
                aria-label="林涧静气生效中"
              />
            )}
          </div>
          <span
            className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
              fighting.fishPulling ? 'text-[#c2412d]' : 'text-[#1f6f78]'
            }`}
          >
            {fighting.fishPulling ? '冲刺·松手' : '按住收线'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-medium text-[#6d5c48] shrink-0">进</span>
            <div className="h-2 flex-1 rounded-full bg-[#e3d9c5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1f8a70] transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[10px] font-semibold text-[#1f6f78] tabular-nums w-7 text-right">
              {progressPct}%
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-medium text-[#6d5c48] shrink-0">张</span>
            <div className="h-2 flex-1 rounded-full bg-[#e3d9c5] overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-75"
                style={{
                  width: `${tensionPct}%`,
                  backgroundColor: tensionColor,
                }}
              />
            </div>
            <span
              className="text-[10px] font-semibold tabular-nums w-7 text-right"
              style={{ color: tensionColor }}
            >
              {tensionPct}%
            </span>
          </div>
        </div>
      </div>

      {/* Right: Tactile Hold-to-Reel Button */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          onReelStart();
        }}
        onPointerUp={onReelEnd}
        onPointerLeave={onReelEnd}
        onPointerCancel={onReelEnd}
        className={`min-h-[48px] sm:min-h-[40px] px-4 sm:px-3.5 py-2.5 sm:py-2 rounded-xl text-xs sm:text-xs font-semibold active:scale-[0.97] transition-all select-none touch-none cursor-pointer whitespace-nowrap shrink-0 ${
          fighting.reelingInput
            ? 'bg-[#17555d] text-[#fffdf6] shadow-inner'
            : fighting.fishPulling
              ? 'bg-[#c96245] hover:bg-[#b85337] text-white shadow-sm'
              : 'bg-[#1f6f78] hover:bg-[#195b63] text-[#fdfaf3] shadow-sm'
        }`}
      >
        {fighting.reelingInput ? '收线中…' : '按住收线'}
      </button>
    </section>
  );
}
