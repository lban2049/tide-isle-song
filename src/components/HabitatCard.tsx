import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Crown,
  Fish,
  HelpCircle,
  X,
} from 'lucide-react';
import type {
  BaitId,
  FishSpecies,
  FishingPhase,
  HabitatDefinition,
  HabitatId,
} from '../game/types';
import { BAITS, isBaitMatchedToHabitat } from '../game/gameplay';
import { CreatureBadgeSvg } from './CreatureBadgeSvg';

interface HabitatCardProps {
  habitat: HabitatDefinition;
  species: FishSpecies[];
  discoveredIds: string[];
  quizSolved: boolean;
  selectedOption: number | null;
  onSelectQuizOption: (habitatId: HabitatId, optionIndex: 0 | 1) => void;
  onSelectSpecies: (species: FishSpecies) => void;
  selectedBait: BaitId;
  baitCounts: Record<BaitId, number>;
  onSelectBait: (baitId: BaitId) => void;
  egretMarkedHere: boolean;
  onCastFishing: (habitatId: HabitatId) => void;
  onReelIn: () => void;
  fishermanPhase: FishingPhase;
  fishermanHabitatId: HabitatId;
  onClose: () => void;
}

export function HabitatCard({
  habitat,
  species,
  discoveredIds,
  quizSolved,
  selectedOption,
  onSelectQuizOption,
  onSelectSpecies,
  selectedBait,
  baitCounts,
  onSelectBait,
  egretMarkedHere,
  onCastFishing,
  onReelIn,
  fishermanPhase,
  fishermanHabitatId,
  onClose,
}: HabitatCardProps) {
  const [showQuiz, setShowQuiz] = useState(false);

  useEffect(() => {
    setShowQuiz(false);
  }, [habitat.id]);

  const isFishingHere = fishermanHabitatId === habitat.id;
  const isBitingHere = isFishingHere && fishermanPhase === 'biting';
  const isBusyHere =
    isFishingHere &&
    (fishermanPhase === 'casting' ||
      fishermanPhase === 'waiting' ||
      fishermanPhase === 'fighting');

  const answeredWrong =
    selectedOption !== null && selectedOption !== habitat.quiz.correctIndex;
  const showExplanation = quizSolved || selectedOption === habitat.quiz.correctIndex;

  return (
    <section
      aria-label={`${habitat.name}生态详情`}
      className="parchment-panel pointer-events-auto w-full max-w-[490px] rounded-2xl px-3.5 py-2.5 text-[#2c251d]"
    >
      {/* Row 1: Compact Title + Primary Cast Action + Optional Quiz Toggle */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2">
          <h2 className="font-display text-sm md:text-base font-bold text-[#262018] whitespace-nowrap">
            {habitat.name}
          </h2>
          <span className="text-[11px] text-[#6d5c48] truncate hidden sm:inline">
            {habitat.salinityLabel} · {habitat.flowLabel}
          </span>
          {egretMarkedHere && (
            <span
              title="白鹭标记了此处金纹，下一竿必引出传说鱼王"
              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#9a6319] whitespace-nowrap shrink-0"
            >
              <Crown className="w-3.5 h-3.5 text-[#c97e12]" />
              <span>鱼王现身</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isBitingHere ? (
            <button
              type="button"
              onClick={onReelIn}
              className="min-h-[38px] sm:min-h-0 flex items-center gap-1 px-3 py-1.5 sm:py-1 rounded-lg bg-[#d9483b] hover:bg-[#c63b2f] active:scale-95 text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
            >
              <Fish className="w-3.5 h-3.5" />
              <span>开始遛鱼</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isBusyHere}
              onClick={() => onCastFishing(habitat.id)}
              className={`min-h-[38px] sm:min-h-0 flex items-center gap-1 px-3 py-1.5 sm:py-1 rounded-lg text-xs font-semibold active:scale-95 transition-all whitespace-nowrap shrink-0 ${
                isBusyHere
                  ? 'bg-[#d8cbb4] text-[#6d5c48] cursor-wait'
                  : 'bg-[#1f6f78] hover:bg-[#195b63] text-[#fdfaf3] cursor-pointer'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{isBusyHere ? '候鱼中…' : '抛竿垂钓'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowQuiz((prev) => !prev)}
            aria-expanded={showQuiz}
            title={quizSolved ? '生态趣问（已完成）' : '答生态趣问领 15 贝壳'}
            className={`min-h-[38px] sm:min-h-0 flex items-center gap-1 px-2.5 sm:px-2 py-1.5 sm:py-1 rounded-lg border text-xs font-medium active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              showQuiz
                ? 'bg-[#28454a] border-[#28454a] text-[#fbf6ea]'
                : quizSolved
                  ? 'bg-[#e7f3ee] border-[#b7dccb] text-[#1a5c4b]'
                  : 'bg-[#f4ecda] hover:bg-[#eae0c9] border-[#d6c7ac] text-[#4a3f33]'
            }`}
          >
            {quizSolved ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#1f8a70]" />
            ) : (
              <HelpCircle className="w-3.5 h-3.5" />
            )}
            <span>趣问</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭水域介绍"
            className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-[#6d5c48] hover:text-[#262018] hover:bg-[#ebe1cd] active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Compact Bait Selector + Resident Fish Avatars */}
      <div className="mt-2 pt-2 border-t border-[#d8cbb4]/70 flex items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none min-w-0 flex-1">
          {BAITS.map((bait) => {
            const isSelected = selectedBait === bait.id;
            const count = baitCounts[bait.id] ?? 0;
            const disabled = !bait.infinite && count <= 0;
            const matched = isBaitMatchedToHabitat(bait.id, habitat.id);
            return (
              <button
                key={bait.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelectBait(bait.id)}
                title={`${bait.name}：${bait.description}`}
                className={`min-h-[34px] sm:min-h-0 px-1.5 sm:px-2 py-1 rounded-lg border text-[11px] transition-colors flex items-center gap-0.5 sm:gap-1 whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#28454a] border-[#28454a] text-[#fbf6ea] font-semibold cursor-pointer'
                    : disabled
                      ? 'bg-[#efe8da]/60 border-[#dfd5c1] text-[#9b8d79] cursor-not-allowed'
                      : 'bg-[#f6f0e2] hover:bg-[#ece3cf] border-[#d6c7ac] text-[#3a3026] cursor-pointer'
                }`}
              >
                <span>
                  {bait.id === 'lure'
                    ? '拟饵'
                    : bait.id === 'shrimp'
                      ? '鲜虾'
                      : bait.id === 'insect'
                        ? '溪虫'
                        : bait.name}
                </span>
                <span className="opacity-80 tabular-nums">
                  {bait.infinite ? '∞' : count}
                </span>
                {matched && (
                  <span
                    className={`text-[10px] font-semibold ${
                      isSelected ? 'text-[#f5d27a]' : 'text-[#1f8a70]'
                    }`}
                  >
                    适
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Clickable Mini Fish Avatars */}
        <div className="flex items-center gap-1 shrink-0">
          {species.map((sp) => {
            const seen = discoveredIds.includes(sp.id);
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => onSelectSpecies(sp)}
                title={`${sp.name}${seen ? '（已发现）' : ''}`}
                aria-label={`查看${sp.name}`}
                className={`w-9 h-9 sm:w-7 sm:h-7 rounded-lg border flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0 ${
                  seen
                    ? 'bg-[#e6f3ee] border-[#b7dccb] hover:bg-[#d8ede4]'
                    : 'bg-[#f2ead8] border-[#d6c7ac] hover:bg-[#e8dcc4]'
                }`}
              >
                <CreatureBadgeSvg
                  kind={sp.visualKind}
                  primaryColor={sp.primaryColor}
                  secondaryColor={sp.secondaryColor}
                  accentColor={sp.accentColor}
                  className="w-6 h-6 sm:w-5 sm:h-5"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* On-Demand Ecological Quiz & Water Description Drawer (Collapsed by default) */}
      {showQuiz && (
        <div className="mt-2 pt-2 border-t border-[#d8cbb4]/75 space-y-2">
          <p className="text-xs text-[#4a3f33] leading-relaxed">{habitat.description}</p>
          <p className="text-xs font-semibold text-[#2c251d] leading-snug">
            {habitat.quiz.prompt}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {habitat.quiz.options.map((optionText, idx) => {
              const optionIdx = idx as 0 | 1;
              const isSelected = selectedOption === optionIdx;
              const isCorrectChoice = optionIdx === habitat.quiz.correctIndex;
              const showCorrectStyle =
                (showExplanation && isCorrectChoice) || (isSelected && isCorrectChoice);
              const showWrongStyle = isSelected && !isCorrectChoice;

              return (
                <button
                  key={optionText}
                  type="button"
                  onClick={() => onSelectQuizOption(habitat.id, optionIdx)}
                  className={`min-h-[40px] sm:min-h-0 text-left px-3 sm:px-2.5 py-2 sm:py-1.5 rounded-xl border text-xs leading-snug transition-colors cursor-pointer flex items-start gap-1.5 ${
                    showCorrectStyle
                      ? 'bg-[#e3f2ec] border-[#1f8a70] text-[#144f40] font-medium'
                      : showWrongStyle
                        ? 'bg-[#fceae6] border-[#d9483b] text-[#7c231b]'
                        : 'bg-[#f6f0e2] hover:bg-[#eee5d2] border-[#d8cbb4] text-[#3a3026]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 w-3 h-3 rounded-full border shrink-0 flex items-center justify-center ${
                      showCorrectStyle
                        ? 'border-[#1f8a70] bg-[#1f8a70]'
                        : showWrongStyle
                          ? 'border-[#d9483b] bg-[#d9483b]'
                          : 'border-[#9c8b74]'
                    }`}
                  >
                    {(showCorrectStyle || showWrongStyle) && (
                      <span className="w-1 h-1 rounded-full bg-white" />
                    )}
                  </span>
                  <span>{optionText}</span>
                </button>
              );
            })}
          </div>

          {showExplanation && (
            <p className="text-xs leading-relaxed text-[#1a5647] bg-[#e9f4ef] rounded-lg px-2.5 py-1.5">
              答对了！{habitat.quiz.explanation}
            </p>
          )}
          {answeredWrong && !quizSolved && (
            <p className="text-xs text-[#9c3227]">再观察一下水面，试试另一个答案吧。</p>
          )}
        </div>
      )}
    </section>
  );
}
