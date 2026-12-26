import { useMemo } from "react";
import { X } from "lucide-react";
import { GUIDE_PAGES } from "../data/presets";
import { renderHelpDiagramSvg } from "../utils/guideDiagrams";

interface HelpModalProps {
  pageIndex: number;
  onSelectPage: (idx: number) => void;
  onClose: () => void;
}

export function HelpModal({ pageIndex, onSelectPage, onClose }: HelpModalProps) {
  const safeIndex = Math.max(0, Math.min(GUIDE_PAGES.length - 1, pageIndex));
  const page = GUIDE_PAGES[safeIndex];

  const diagramDataUrl = useMemo(() => {
    const svg = renderHelpDiagramSvg(page.diagramId, page);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [page]);

  return (
    <div
      className="w-[500px] max-w-[92vw] rounded-2xl border border-slate-700 bg-slate-800 p-4 text-white shadow-2xl flex flex-col gap-2.5"
      role="dialog"
      aria-label="徹底図解ヘルプガイド 全12ページ"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[16px] font-bold leading-snug text-white">
            {page.title}
          </h2>
          <p className="mt-0.5 text-[11.5px] leading-snug text-slate-300">
            {page.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="ヘルプを閉じる"
          className="h-7 w-7 shrink-0 rounded-full bg-slate-700 text-slate-200 flex items-center justify-center hover:bg-slate-600 hover:text-white transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* White Diagram Box */}
      <div className="rounded-[14px] bg-white p-2 overflow-hidden">
        <img
          src={diagramDataUrl}
          alt={page.title}
          className="block w-full h-auto select-none"
          draggable={false}
        />
      </div>

      {/* White Steps Box */}
      <div className="rounded-[14px] bg-white px-3 py-2.5 text-slate-800">
        <div className="flex flex-col gap-2">
          {page.steps.map((step) => (
            <div key={step.heading}>
              <div className="text-[12.5px] font-bold text-blue-700 leading-snug">
                {step.heading}
              </div>
              <div className="mt-0.5 pl-3.5 text-[11.5px] leading-relaxed text-slate-800">
                {step.detail}
              </div>
            </div>
          ))}
        </div>
        {page.tip && (
          <div className="mt-2 pt-2 border-t border-slate-200 text-[11.5px] font-semibold text-slate-800 leading-snug">
            {page.tip}
          </div>
        )}
      </div>

      {/* 1..12 Pagination Dots */}
      <div className="flex items-center justify-center gap-1.5 flex-wrap pt-0.5">
        {GUIDE_PAGES.map((p, idx) => {
          const active = idx === safeIndex;
          return (
            <button
              key={p.diagramId}
              type="button"
              onClick={() => onSelectPage(idx)}
              aria-label={`ページ ${idx + 1}: ${p.title}`}
              aria-current={active ? "page" : undefined}
              className={`h-[26px] w-[26px] rounded-full text-[11.5px] font-bold tabular-nums transition-colors cursor-pointer ${
                active
                  ? "bg-blue-500 text-white"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600 hover:text-white"
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
