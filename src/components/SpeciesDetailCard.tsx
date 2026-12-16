import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Crown, Fish, Gift, Heart, Sparkles, X } from 'lucide-react';
import type {
  FishSpecies,
  HabitatId,
  LandAnimalDefinition,
} from '../game/types';
import { getHabitatById } from '../game/worldData';
import { ANIMAL_BOND_PROFILES, MAX_ANIMAL_BOND } from '../game/gameplay';
import { getCreatureSpriteUrl } from '../game/spriteStore';
import { CreatureBadgeSvg } from './CreatureBadgeSvg';

export type InspectedEntity =
  | {
      kind: 'fish';
      species: FishSpecies;
      caughtLengthCm?: number;
      caughtIsKing?: boolean;
      caughtKingName?: string;
      caughtShellReward?: number;
    }
  | { kind: 'animal'; animal: LandAnimalDefinition }
  | { kind: 'fisherman'; habitatId: HabitatId; tip: string };

interface SpeciesDetailCardProps {
  entity: InspectedEntity;
  animalBondLevel?: number;
  bestLengthCm?: number;
  feedNotice?: { ok: boolean; text: string } | null;
  onFeedAnimal?: (animalId: string) => void;
  onTriggerAgain: () => void;
  onFishHabitat?: (habitatId: HabitatId) => void;
  onClose: () => void;
}

export function SpeciesDetailCard({
  entity,
  animalBondLevel = 0,
  bestLengthCm,
  feedNotice,
  onFeedAnimal,
  onTriggerAgain,
  onFishHabitat,
  onClose,
}: SpeciesDetailCardProps) {
  const [expanded, setExpanded] = useState(false);

  const entityKey =
    entity.kind === 'animal'
      ? entity.animal.id
      : entity.kind === 'fish'
        ? `${entity.species.id}-${entity.caughtLengthCm ?? 'view'}`
        : `fisherman-${entity.habitatId}`;

  useEffect(() => {
    setExpanded(false);
  }, [entityKey]);

  if (entity.kind === 'fisherman') {
    const habitat = getHabitatById(entity.habitatId);
    return (
      <section
        aria-label="海岛渔翁详情"
        className="parchment-panel pointer-events-auto w-full max-w-[380px] rounded-2xl px-3.5 py-2.5 text-[#2c251d]"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#ebe2ce] border border-[#d6c7ac] flex items-center justify-center shrink-0 p-0.5">
            <img
              src={getCreatureSpriteUrl('fisherman')}
              alt=""
              aria-hidden="true"
              draggable={false}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain select-none"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-1.5 text-xs">
              <h2 className="font-display text-sm font-bold text-[#262018] whitespace-nowrap">
                汐屿渔翁
              </h2>
              <span className="text-[#6d5c48] truncate">· 就近{habitat.name}</span>
            </div>
            <p className="text-xs text-[#43392e] truncate mt-0.5">“{entity.tip}”</p>
          </div>
          {onFishHabitat && (
            <button
              type="button"
              onClick={() => onFishHabitat(entity.habitatId)}
              className="min-h-[38px] sm:min-h-0 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1f6f78] hover:bg-[#195b63] active:scale-95 text-[#fdfaf3] text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Fish className="w-3.5 h-3.5" />
              <span>甩竿</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭渔翁对话"
            className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-[#6d5c48] hover:text-[#262018] hover:bg-[#ebe1cd] active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          </button>
        </div>
      </section>
    );
  }

  if (entity.kind === 'animal') {
    const a = entity.animal;
    const bondProfile = ANIMAL_BOND_PROFILES[a.kind];
    const foodShort = bondProfile.favoriteFoodLabel.replace('（免费）', '');

    return (
      <section
        aria-label={`${a.name}介绍`}
        className="parchment-panel pointer-events-auto w-full max-w-[390px] rounded-2xl px-3.5 py-2.5 text-[#2c251d]"
      >
        {/* Compact Primary Row */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#efe7d5] border border-[#d6c7ac] flex items-center justify-center shrink-0 p-0.5">
            <CreatureBadgeSvg
              kind={a.kind}
              primaryColor={a.primaryColor}
              accentColor={a.accentColor}
              className="w-8 h-8"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm font-bold text-[#262018] whitespace-nowrap">
                {a.name}
              </h2>
              <span
                className="inline-flex items-center gap-0.5 shrink-0"
                aria-label={`羁绊好感度 ${animalBondLevel}/${MAX_ANIMAL_BOND}`}
              >
                {Array.from({ length: MAX_ANIMAL_BOND }, (_, idx) => (
                  <Heart
                    key={idx}
                    className={`w-3 h-3 ${
                      idx < animalBondLevel
                        ? 'text-[#d9534f] fill-[#d9534f]'
                        : 'text-[#c2b59f]'
                    }`}
                  />
                ))}
              </span>
            </div>
            <p className="text-[11px] text-[#6d5c48] truncate mt-0.5">
              {bondProfile.skillTitle} · 偏爱{bondProfile.favoriteFoodLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭动物介绍"
            className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-[#6d5c48] hover:text-[#262018] hover:bg-[#ebe1cd] active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          </button>
        </div>

        {/* Inline micro-feedback only when feedNotice exists */}
        {feedNotice && (
          <p
            className={`mt-2 text-[11px] rounded-lg px-2.5 py-1 font-medium leading-snug ${
              feedNotice.ok
                ? 'bg-[#e6f4ee] text-[#175948]'
                : 'bg-[#fcece7] text-[#943227]'
            }`}
          >
            {feedNotice.text}
          </p>
        )}

        {/* Optional Expanded Ecological Lore & Skill Description */}
        {expanded && (
          <div className="mt-2 pt-2 border-t border-[#d8cbb4]/75 space-y-1 text-xs text-[#4a3f33] leading-relaxed">
            <p>{a.fact}</p>
            <p className="text-[#2a4a4e] font-medium">{bondProfile.skillSummary}</p>
          </div>
        )}

        {/* Compact Action Row */}
        <div className="mt-2 pt-2 border-t border-[#d8cbb4]/70 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTriggerAgain}
              className="min-h-[38px] sm:min-h-0 flex items-center gap-1 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg bg-[#efe6d3] hover:bg-[#e5d8bd] active:scale-95 text-[#3a3026] text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-[#c57d2e]" />
              <span>逗逗它</span>
            </button>
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="min-h-[38px] sm:min-h-0 flex items-center gap-0.5 px-2.5 sm:px-2 py-1.5 sm:py-1 rounded-lg text-[#6d5c48] hover:text-[#262018] hover:bg-[#efe6d3]/70 active:scale-95 text-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{expanded ? '收起' : '图鉴'}</span>
              {expanded ? (
                <ChevronDown className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              )}
            </button>
          </div>

          {onFeedAnimal && (
            <button
              type="button"
              onClick={() => onFeedAnimal(a.id)}
              className="min-h-[38px] sm:min-h-0 flex items-center gap-1 px-3 py-1.5 sm:py-1 rounded-lg bg-[#1f8a70] hover:bg-[#19725c] active:scale-95 text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>投喂{foodShort}</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  const sp = entity.species;
  const habitat = getHabitatById(sp.habitatId);
  const displayName =
    entity.caughtIsKing && entity.caughtKingName ? entity.caughtKingName : sp.name;

  return (
    <section
      aria-label={`${displayName}介绍`}
      className="parchment-panel pointer-events-auto w-full max-w-[390px] rounded-2xl px-3.5 py-2.5 text-[#2c251d]"
    >
      {/* Compact Primary Row */}
      <div className="flex items-center gap-2.5">
        <div
          className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 p-0.5 ${
            entity.caughtIsKing
              ? 'bg-[#fbf0d4] border-[#dfb861]'
              : 'bg-[#e6f1f0] border-[#bfd5d2]'
          }`}
        >
          <CreatureBadgeSvg
            kind={sp.visualKind}
            primaryColor={sp.primaryColor}
            secondaryColor={sp.secondaryColor}
            accentColor={sp.accentColor}
            className="w-8 h-8"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {entity.caughtIsKing && (
              <Crown className="w-3.5 h-3.5 text-[#c97e12] shrink-0" />
            )}
            <h2 className="font-display text-sm font-bold text-[#262018] truncate">
              {displayName}
            </h2>
            <span className="text-[11px] text-[#6d5c48] whitespace-nowrap shrink-0">
              · {habitat.name}
            </span>
          </div>
          <p className="text-[11px] text-[#1f6f78] font-medium truncate mt-0.5 tabular-nums">
            {entity.caughtLengthCm
              ? `钓获 ${entity.caughtLengthCm} cm${
                  entity.caughtShellReward ? ` · +${entity.caughtShellReward} 贝壳` : ''
                }${bestLengthCm ? ` · 纪录 ${bestLengthCm} cm` : ''}`
              : `${habitat.salinityLabel} · ${sp.diet}${
                  bestLengthCm ? ` · 纪录 ${bestLengthCm} cm` : ''
                }`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭鱼类介绍"
          className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-[#6d5c48] hover:text-[#262018] hover:bg-[#ebe1cd] active:scale-95 transition-all shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
        </button>
      </div>

      {/* Optional Expanded Lore */}
      {expanded && (
        <div className="mt-2 pt-2 border-t border-[#d8cbb4]/75 text-xs text-[#4a3f33] leading-relaxed">
          <p>{sp.fact}</p>
        </div>
      )}

      {/* Compact Action Row */}
      <div className="mt-2 pt-2 border-t border-[#d8cbb4]/70 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTriggerAgain}
            className="min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg bg-[#efe6d3] hover:bg-[#e5d8bd] active:scale-95 text-[#3a3026] text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            轻拍水面
          </button>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="min-h-[38px] sm:min-h-0 flex items-center gap-0.5 px-2.5 sm:px-2 py-1.5 sm:py-1 rounded-lg text-[#6d5c48] hover:text-[#262018] hover:bg-[#efe6d3]/70 active:scale-95 text-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{expanded ? '收起' : '图鉴'}</span>
            {expanded ? (
              <ChevronDown className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
            )}
          </button>
        </div>

        {onFishHabitat && (
          <button
            type="button"
            onClick={() => onFishHabitat(sp.habitatId)}
            className="min-h-[38px] sm:min-h-0 flex items-center gap-1 px-3 py-1.5 sm:py-1 rounded-lg bg-[#1f6f78] hover:bg-[#195b63] active:scale-95 text-[#fdfaf3] text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Fish className="w-3.5 h-3.5" />
            <span>在此垂钓</span>
          </button>
        )}
      </div>
    </section>
  );
}
