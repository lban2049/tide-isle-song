import { useState } from 'react';
import { Award, CheckCircle2, Mail, ShoppingBag, Sparkles, X } from 'lucide-react';
import type { BaitId, SavedProgress } from '../game/types';
import {
  BAITS,
  BOTTLE_QUESTS,
  evaluateQuestProgress,
  getBaitById,
  getRodByTier,
  ROD_TIERS,
} from '../game/gameplay';

interface BottleQuestModalProps {
  progress: SavedProgress;
  justPickedBottle: boolean;
  onClaimQuest: (questId: string) => void;
  onBuyBait: (baitId: BaitId) => void;
  onUpgradeRod: () => void;
  onClose: () => void;
}

type ModalTab = 'quests' | 'shop';

export function BottleQuestModal({
  progress,
  justPickedBottle,
  onClaimQuest,
  onBuyBait,
  onUpgradeRod,
  onClose,
}: BottleQuestModalProps) {
  const [tab, setTab] = useState<ModalTab>('quests');

  const questViews = BOTTLE_QUESTS.map((q) => evaluateQuestProgress(q, progress)).sort((a, b) => {
    // Claimable first, then active, then claimed
    const rank = (v: typeof a) => (v.completed && !v.claimed ? 0 : !v.claimed ? 1 : 2);
    return rank(a) - rank(b);
  });

  const claimableCount = questViews.filter((v) => v.completed && !v.claimed).length;
  const completedCount = questViews.filter((v) => v.claimed).length;
  const currentRod = getRodByTier(progress.rodTier);
  const nextRod = progress.rodTier < 3 ? ROD_TIERS.find((r) => r.tier === progress.rodTier + 1) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="漂流瓶委托与渔具小铺"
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
            <div className="flex items-center flex-wrap gap-2">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#262018]">
                漂流瓶来信与渔具铺
              </h2>
              <span className="text-xs font-semibold text-[#9a6319] bg-[#f4e4bf] px-2 py-0.5 rounded-md tabular-nums whitespace-nowrap">
                贝壳币 {progress.shells}
              </span>
            </div>
            <p className="text-xs text-[#6d5c48] mt-0.5 tabular-nums leading-snug">
              漂流瓶 {progress.bottlesOpened} 只 · 委托 {completedCount}/{BOTTLE_QUESTS.length} · 钓竿：{currentRod.name}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭漂流瓶与渔具铺"
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-[#6d5c48] hover:text-[#262018] hover:bg-[#ebe1cd] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {justPickedBottle && (
          <div className="mx-4 sm:mx-5 mt-3 px-3.5 py-2 rounded-xl bg-[#e7f3ee] border border-[#b7d9cb] text-xs text-[#195a49] flex items-center gap-2 shrink-0">
            <Sparkles className="w-4 h-4 text-[#1f8a70] shrink-0" />
            <span>从海面捞起一只玻璃漂流瓶！获得 +8 贝壳币，快看看信笺里的委托进展吧。</span>
          </div>
        )}

        {/* Tabs */}
        <div className="px-4 sm:px-5 pt-2 sm:pt-3 flex items-center gap-1.5 border-b border-[#e2d7c3] overflow-x-auto scrollbar-none shrink-0">
          <button
            type="button"
            onClick={() => setTab('quests')}
            className={`min-h-[42px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 flex items-center gap-1.5 ${
              tab === 'quests'
                ? 'border-[#1f6f78] text-[#1f6f78] bg-[#f4ede0]'
                : 'border-transparent text-[#6d5c48] hover:text-[#262018]'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>
              漂流瓶委托{claimableCount > 0 ? ` (${claimableCount} 可领)` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('shop')}
            className={`min-h-[42px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 flex items-center gap-1.5 ${
              tab === 'shop'
                ? 'border-[#1f6f78] text-[#1f6f78] bg-[#f4ede0]'
                : 'border-transparent text-[#6d5c48] hover:text-[#262018]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>鱼饵与竹竿工坊</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain flex-1 space-y-3.5">
          {tab === 'quests' &&
            questViews.map(({ quest, current, target, completed, claimed }) => {
              const baitSummary = quest.reward.baits
                ? Object.entries(quest.reward.baits)
                    .map(([id, n]) => `${getBaitById(id as BaitId).name}×${n}`)
                    .join(' · ')
                : null;

              return (
                <div
                  key={quest.id}
                  className={`p-3.5 rounded-xl border transition-colors ${
                    completed && !claimed
                      ? 'bg-[#edf7f2] border-[#6cb89c]'
                      : claimed
                        ? 'bg-[#f4eee2]/70 border-[#dfd4be]'
                        : 'bg-[#fbf7ee] border-[#d6c7ac]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-baseline flex-wrap gap-x-2">
                        <h3 className="font-display text-base font-bold text-[#262018]">
                          《{quest.title}》
                        </h3>
                        <span className="text-xs text-[#7a6852]">寄信人：{quest.sender}</span>
                      </div>
                      <p className="text-xs text-[#4f4335] mt-1 leading-relaxed">{quest.story}</p>
                    </div>

                    {claimed ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#1f8a70] shrink-0 whitespace-nowrap">
                        <CheckCircle2 className="w-4 h-4" />
                        已完成
                      </span>
                    ) : completed ? (
                      <button
                        type="button"
                        onClick={() => onClaimQuest(quest.id)}
                        className="min-h-[38px] sm:min-h-0 px-3.5 py-1.5 rounded-lg bg-[#1f8a70] hover:bg-[#18705b] active:scale-95 text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
                      >
                        领取谢礼
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[#6d5c48] tabular-nums shrink-0 whitespace-nowrap">
                        进度 {current}/{target}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-[#e1d6c1] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#2c251d]">目标：{quest.objectiveText}</span>
                    <span className="text-[#8f5e1a] font-medium">
                      谢礼：+{quest.reward.shells} 贝壳币
                      {baitSummary ? ` · ${baitSummary}` : ''}
                      {quest.reward.badgeLabel ? ` · 「${quest.reward.badgeLabel}」勋章` : ''}
                    </span>
                  </div>
                </div>
              );
            })}

          {tab === 'shop' && (
            <div className="space-y-5">
              {/* Rod Upgrade Section */}
              <div>
                <h3 className="font-display text-base font-bold text-[#262018] mb-2">
                  渔翁竹竿工坊
                </h3>
                <div className="p-4 rounded-xl bg-[#fbf7ee] border border-[#d6c7ac] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-[#c27d2e]" />
                      <span className="font-semibold text-sm text-[#262018]">
                        当前装备：{currentRod.name}（{progress.rodTier}/3 阶）
                      </span>
                    </div>
                    <p className="text-xs text-[#5d4f3f] mt-1 leading-relaxed">
                      {nextRod
                        ? `下一阶「${nextRod.name}」：${nextRod.description}`
                        : '已锻造至海岛最高阶灵竹竿，遛鱼与遇鱼王加成均已满级！'}
                    </p>
                  </div>

                  {nextRod ? (
                    <button
                      type="button"
                      disabled={progress.shells < nextRod.costShells}
                      onClick={onUpgradeRod}
                      className={`min-h-[42px] sm:min-h-0 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                        progress.shells >= nextRod.costShells
                          ? 'bg-[#1f6f78] hover:bg-[#185a62] active:scale-95 text-white cursor-pointer'
                          : 'bg-[#dfd5c2] text-[#8a7c69] cursor-not-allowed'
                      }`}
                    >
                      升级 · {nextRod.costShells} 贝壳币
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#1f8a70] whitespace-nowrap shrink-0">
                      已满阶
                    </span>
                  )}
                </div>
              </div>

              {/* Bait Supply Grid */}
              <div>
                <h3 className="font-display text-base font-bold text-[#262018] mb-2">
                  特色鱼饵补给
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {BAITS.map((bait) => {
                    const count = bait.infinite ? '无限' : `${progress.baits[bait.id] ?? 0} 份`;
                    const affordable = !bait.infinite && progress.shells >= bait.costShells;
                    return (
                      <div
                        key={bait.id}
                        className="p-3.5 rounded-xl bg-[#fbf7ee] border border-[#d6c7ac] flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                aria-hidden="true"
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: bait.accentColor }}
                              />
                              <span className="font-semibold text-sm text-[#262018]">
                                {bait.name}
                              </span>
                            </div>
                            <span className="text-xs font-medium text-[#6d5c48] tabular-nums">
                              持有 {count}
                            </span>
                          </div>
                          <p className="text-xs text-[#5d4f3f] mt-1 leading-relaxed">
                            {bait.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-end">
                          {bait.infinite ? (
                            <span className="text-xs font-medium text-[#1f8a70]">
                              海岛常备 · 免费无限
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!affordable}
                              onClick={() => onBuyBait(bait.id)}
                              className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                                affordable
                                  ? 'bg-[#c97e24] hover:bg-[#b26d1b] active:scale-95 text-white cursor-pointer'
                                  : 'bg-[#e3dac7] text-[#8f806c] cursor-not-allowed'
                              }`}
                            >
                              购买 {bait.packSize} 份 · {bait.costShells} 贝壳币
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
