import { TOTAL_DISCOVERABLE_COUNT, HABITATS } from '../game/worldData';
import type { SavedProgress } from '../game/types';

interface PauseModalProps {
  progress: SavedProgress;
  onResume: () => void;
  onResetProgress: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  progress,
  onResume,
  onResetProgress,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="休整片刻"
      onClick={(e) => {
        if (e.target === e.currentTarget) onResume();
      }}
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0b1f26]/65"
    >
      <div className="parchment-panel w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl px-6 pt-3 sm:pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 text-[#2c251d]">
        {/* Mobile Bottom-Sheet Drag Handle */}
        <div className="sm:hidden flex justify-center pb-3" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-[#c9baa0]" />
        </div>

        <h2 className="font-display text-2xl font-bold text-[#262018] text-center">
          海岛小憩
        </h2>
        <p className="text-xs text-[#6d5c48] text-center mt-1">
          潮汐轻拍海岸，随时可以继续漫游探索
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center py-3 border-y border-[#d8cbb4]">
          <div>
            <p className="text-lg font-bold text-[#1f6f78] tabular-nums">
              {progress.discoveredIds.length}/{TOTAL_DISCOVERABLE_COUNT}
            </p>
            <p className="text-xs text-[#6d5c48]">生灵图鉴</p>
          </div>
          <div>
            <p className="text-lg font-bold text-[#c47a2c] tabular-nums">
              {progress.solvedQuizzes.length}/{HABITATS.length}
            </p>
            <p className="text-xs text-[#6d5c48]">水域考题</p>
          </div>
          <div>
            <p className="text-lg font-bold text-[#2b6f5b] tabular-nums">
              {progress.caughtFish.length}
            </p>
            <p className="text-xs text-[#6d5c48]">垂钓鱼获</p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="min-h-[46px] w-full py-2.5 rounded-xl bg-[#1f6f78] hover:bg-[#195b63] active:scale-[0.98] text-[#fdfaf3] text-sm font-semibold transition-all cursor-pointer"
          >
            继续探索
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[46px] w-full py-2.5 rounded-xl bg-[#efe6d3] hover:bg-[#e5d8bd] active:scale-[0.98] text-[#3a3026] text-sm font-medium transition-all cursor-pointer"
          >
            返回标题画面
          </button>
          <button
            type="button"
            onClick={onResetProgress}
            className="min-h-[42px] w-full py-2 rounded-xl text-xs text-[#9c3227] hover:bg-[#fceae6] active:scale-[0.98] transition-all cursor-pointer"
          >
            清空图鉴与垂钓记录
          </button>
        </div>
      </div>
    </div>
  );
}
