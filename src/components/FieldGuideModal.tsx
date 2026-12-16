import { useState } from 'react';
import { CheckCircle2, Crown, Heart, X } from 'lucide-react';
import type {
  FishSpecies,
  HabitatId,
  LandAnimalDefinition,
  SavedProgress,
} from '../game/types';
import {
  FISH_SPECIES,
  getHabitatById,
  HABITATS,
  LAND_ANIMALS,
  TOTAL_DISCOVERABLE_COUNT,
} from '../game/worldData';
import { ANIMAL_BOND_PROFILES, FISH_KINGS, MAX_ANIMAL_BOND } from '../game/gameplay';
import { CreatureBadgeSvg } from './CreatureBadgeSvg';

interface FieldGuideModalProps {
  progress: SavedProgress;
  onFocusFish: (species: FishSpecies) => void;
  onFocusAnimal: (animal: LandAnimalDefinition) => void;
  onFocusHabitat: (habitatId: HabitatId) => void;
  onClose: () => void;
}

type TabKey = 'fish' | 'animals' | 'creel';

export function FieldGuideModal({
  progress,
  onFocusFish,
  onFocusAnimal,
  onFocusHabitat,
  onClose,
}: FieldGuideModalProps) {
  const [tab, setTab] = useState<TabKey>('fish');

  const fishFound = FISH_SPECIES.filter((f) => progress.discoveredIds.includes(f.id)).length;
  const animalsFound = LAND_ANIMALS.filter((a) => progress.discoveredIds.includes(a.id)).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="汐屿生态图鉴"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 bg-[#0b1f26]/65"
    >
      <div className="parchment-panel w-full max-w-3xl max-h-[86dvh] sm:max-h-[84dvh] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden text-[#2c251d]">
        {/* Mobile Bottom-Sheet Drag Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-[#c9baa0]" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-[#d8cbb4] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#262018]">
              汐屿生态图鉴
            </h2>
            <p className="text-xs text-[#6d5c48] mt-0.5 tabular-nums leading-snug">
              已收集 {progress.discoveredIds.length}/{TOTAL_DISCOVERABLE_COUNT} 种生灵 ·
              考题 {progress.solvedQuizzes.length}/{HABITATS.length} ·
              鱼篓 {progress.caughtFish.length} 尾
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭生态图鉴"
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-[#6d5c48] hover:text-[#262018] hover:bg-[#ebe1cd] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Tab Controls */}
        <div className="px-4 sm:px-5 pt-2 sm:pt-3 flex items-center gap-1 border-b border-[#e2d7c3] overflow-x-auto scrollbar-none shrink-0">
          <button
            type="button"
            onClick={() => setTab('fish')}
            className={`min-h-[42px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
              tab === 'fish'
                ? 'border-[#1f6f78] text-[#1f6f78] bg-[#f4ede0]'
                : 'border-transparent text-[#6d5c48] hover:text-[#262018]'
            }`}
          >
            水域鱼类 ({fishFound}/{FISH_SPECIES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('animals')}
            className={`min-h-[42px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
              tab === 'animals'
                ? 'border-[#1f6f78] text-[#1f6f78] bg-[#f4ede0]'
                : 'border-transparent text-[#6d5c48] hover:text-[#262018]'
            }`}
          >
            海岛生灵 ({animalsFound}/{LAND_ANIMALS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('creel')}
            className={`min-h-[42px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
              tab === 'creel'
                ? 'border-[#1f6f78] text-[#1f6f78] bg-[#f4ede0]'
                : 'border-transparent text-[#6d5c48] hover:text-[#262018]'
            }`}
          >
            渔翁鱼篓 ({progress.caughtFish.length})
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain flex-1 space-y-5">
          {tab === 'fish' &&
            HABITATS.map((habitat) => {
              const list = FISH_SPECIES.filter((s) => s.habitatId === habitat.id);
              const kingCaught = progress.caughtKings.includes(habitat.id);
              const kingDef = FISH_KINGS[habitat.id];
              return (
                <div key={habitat.id}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center flex-wrap gap-2">
                      <h3 className="font-display text-base font-bold text-[#2c251d]">
                        {habitat.name}
                      </h3>
                      <span className="text-xs text-[#73624d]">
                        {habitat.waterType} · {habitat.salinityLabel}
                      </span>
                      {kingCaught && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9a6319] bg-[#f7e5bc] px-1.5 py-0.5 rounded">
                          <Crown className="w-3 h-3 text-[#c97e12]" />
                          鱼王「{kingDef.kingName}」已征服
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onFocusHabitat(habitat.id);
                      }}
                      className="text-xs font-medium text-[#1f6f78] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      前往查看
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {list.map((sp) => {
                      const discovered = progress.discoveredIds.includes(sp.id);
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onFocusFish(sp);
                          }}
                          className={`text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                            discovered
                              ? 'bg-[#fbf7ee] border-[#d3c3a8] hover:bg-[#f3ebda]'
                              : 'bg-[#f2ebdc]/70 border-[#dfd4be] hover:bg-[#ece3cf]'
                          }`}
                        >
                          <div
                            className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${
                              discovered ? 'bg-[#e6f1f0]' : 'bg-[#e4dccb] opacity-60'
                            }`}
                          >
                            <CreatureBadgeSvg
                              kind={sp.visualKind}
                              primaryColor={discovered ? sp.primaryColor : '#8e8474'}
                              secondaryColor={discovered ? sp.secondaryColor : '#b3aa9b'}
                              accentColor={discovered ? sp.accentColor : '#6e6558'}
                              muted={!discovered}
                              className="w-10 h-10"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-sm text-[#262018]">
                                {sp.name}
                              </span>
                              {progress.bestLengths[sp.id] ? (
                                <span className="text-xs font-semibold text-[#1f6f78] tabular-nums shrink-0">
                                  最大 {progress.bestLengths[sp.id]} cm
                                </span>
                              ) : discovered ? (
                                <CheckCircle2 className="w-4 h-4 text-[#1f8a70] shrink-0" />
                              ) : (
                                <span className="text-xs text-[#8a7a63]">待观察</span>
                              )}
                            </div>
                            <p className="text-xs text-[#645542] mt-1 line-clamp-2 leading-relaxed">
                              {discovered ? sp.fact : `栖息于${habitat.name}，点击前往水域观察或垂钓。`}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

          {tab === 'animals' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LAND_ANIMALS.map((animal) => {
                const discovered = progress.discoveredIds.includes(animal.id);
                return (
                  <button
                    key={animal.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onFocusAnimal(animal);
                    }}
                    className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                      discovered
                        ? 'bg-[#fbf7ee] border-[#d3c3a8] hover:bg-[#f3ebda]'
                        : 'bg-[#f2ebdc]/70 border-[#dfd4be] hover:bg-[#ece3cf]'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${
                        discovered ? 'bg-[#f0e7d4]' : 'bg-[#e4dccb] opacity-60'
                      }`}
                    >
                      <CreatureBadgeSvg
                        kind={animal.kind}
                        primaryColor={discovered ? animal.primaryColor : '#8e8474'}
                        accentColor={discovered ? animal.accentColor : '#b3aa9b'}
                        muted={!discovered}
                        className="w-10 h-10"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#262018]">
                          {animal.name}
                        </span>
                        <span className="inline-flex items-center gap-0.5 shrink-0">
                          {Array.from({ length: MAX_ANIMAL_BOND }, (_, idx) => (
                            <Heart
                              key={idx}
                              className={`w-3.5 h-3.5 ${
                                idx < (progress.animalBonds[animal.id] ?? 0)
                                  ? 'text-[#d9534f] fill-[#d9534f]'
                                  : 'text-[#c9bda8]'
                              }`}
                            />
                          ))}
                        </span>
                      </div>
                      <p className="text-xs text-[#73624d] mt-0.5">
                        {animal.zoneLabel} · {ANIMAL_BOND_PROFILES[animal.kind].skillTitle}
                      </p>
                      <p className="text-xs text-[#544738] mt-1 leading-relaxed">
                        {discovered ? animal.fact : '在岛上找到它并点击互动投喂，解锁它的伙伴技能。'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'creel' && (
            <div>
              {progress.caughtFish.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="font-display text-base font-semibold text-[#3a3026]">
                    渔翁的竹篓还是空的
                  </p>
                  <p className="text-xs text-[#73624d] mt-1.5">
                    点击任意水域或木栈码头上的渔翁抛竿垂钓，咬钩时点击收竿即可收获海岛鱼鲜。
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#dfd4be]">
                  {progress.caughtFish.map((item, index) => {
                    const sp = FISH_SPECIES.find((s) => s.id === item.speciesId);
                    const hab = getHabitatById(item.habitatId);
                    return (
                      <div
                        key={`${item.speciesId}-${item.caughtAt}-${index}`}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          {sp && (
                            <CreatureBadgeSvg
                              kind={sp.visualKind}
                              primaryColor={sp.primaryColor}
                              secondaryColor={sp.secondaryColor}
                              accentColor={sp.accentColor}
                              className="w-9 h-9 shrink-0"
                            />
                          )}
                          <div>
                            <div className="flex items-center gap-1.5">
                              {item.isKing && <Crown className="w-3.5 h-3.5 text-[#c97e12]" />}
                              <p className="text-sm font-semibold text-[#262018]">{item.name}</p>
                              {item.fedToAnimal && (
                                <span className="text-[11px] text-[#7c6a54]">（已赠伙伴）</span>
                              )}
                            </div>
                            <p className="text-xs text-[#6d5c48]">
                              钓获水域：{hab.name} · {hab.waterType}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-semibold text-[#1f6f78] tabular-nums">
                          {item.lengthCm} cm
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
