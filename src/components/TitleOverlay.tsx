interface TitleOverlayProps {
  onStart: () => void;
  discoveredCount: number;
  totalCount: number;
}

export function TitleOverlay({ onStart, discoveredCount, totalCount }: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between px-4 sm:px-5 md:px-8 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] md:py-8">
      {/* Compact title lockup anchored top-left over calm ocean negative space */}
      <div
        className="pointer-events-auto w-full max-w-[356px] rounded-2xl p-4 sm:p-5"
        style={{
          backgroundColor: 'rgba(18, 43, 52, 0.88)',
          border: '1px solid rgba(236, 224, 198, 0.28)',
          boxShadow: '0 20px 44px rgba(7, 22, 29, 0.42)',
        }}
      >
        <div className="flex items-center gap-3 sm:gap-3.5 mb-2.5 sm:mb-3">
          {/* Custom inline SVG island-and-fish seal emblem */}
          <svg
            viewBox="0 0 48 48"
            className="w-10 h-10 sm:w-11 sm:h-11 shrink-0"
            aria-hidden="true"
          >
            <circle
              cx="24"
              cy="24"
              r="21"
              fill="#f4ebd8"
              stroke="#c99d55"
              strokeWidth="2.2"
            />
            <path
              d="M11 28 Q17 22 24 26 Q31 30 37 25"
              fill="none"
              stroke="#1f6f78"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M13 33 Q20 29 27 32 Q32 34 36 31"
              fill="none"
              stroke="#2a8c96"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M32 19 C28 14 20 14 16 19 C20 24 28 24 32 19 Z"
              fill="#d95b38"
              stroke="#241d17"
              strokeWidth="1.6"
            />
            <path
              d="M16 19 L11 15 L12.5 19 L11 23 Z"
              fill="#d95b38"
              stroke="#241d17"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <circle cx="28" cy="18.3" r="1.1" fill="#241d17" />
          </svg>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-wide text-[#faf5e8] leading-tight">
              汐屿鱼歌
            </h1>
            <p className="text-xs sm:text-sm text-[#d6cbb5] tracking-wider mt-0.5">
              海岛水系与生灵图鉴
            </p>
          </div>
        </div>

        <p className="text-xs sm:text-sm leading-relaxed text-[#e8e1d1] mt-2.5 sm:mt-3">
          漫游被蔚蓝大海环抱的手绘海岛，探访山湖、石溪、滩涂、珊瑚浅湾与外海中的多样鱼类，逗逗岸边生灵，随岛上渔翁一同抛竿垂钓。
        </p>

        <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-3 sm:gap-4">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#d68c3a] hover:bg-[#e19947] active:scale-[0.98] text-[#fffaf0] font-semibold text-base tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7dfa8]"
          >
            {discoveredCount > 0 ? '继续踏岛探索' : '踏岛探索'}
          </button>

          {discoveredCount > 0 && (
            <span className="text-xs text-[#d6cbb5] tabular-nums">
              已记录 {discoveredCount}/{totalCount} 种生灵
            </span>
          )}
        </div>
      </div>

      {/* Single flat borderless bottom control hint adapted for touch vs desktop */}
      <div className="w-full flex justify-center">
        <p
          className="md:hidden text-xs text-[#f7f2e4] tracking-wide px-3 py-1 text-center"
          style={{ textShadow: '0 2px 6px rgba(6, 20, 28, 0.88)' }}
        >
          点按陆地与生灵互动 · 单指拖拽漫游 · 双指捏合缩放
        </p>
        <p
          className="hidden md:block text-xs md:text-sm text-[#f7f2e4] tracking-wide px-3 py-1 text-center"
          style={{ textShadow: '0 2px 6px rgba(6, 20, 28, 0.85)' }}
        >
          点击鱼儿与小动物互动 · 拖拽漫游海岛 · 滚轮缩放 · 按 Enter 或 Space 开始
        </p>
      </div>
    </div>
  );
}
