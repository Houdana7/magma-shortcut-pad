import React, { useEffect, useRef, useState } from "react";
import { Timer } from "lucide-react";
import { DEFAULT_DEVICE_CONFIG, THEMES } from "../data/presets";
import {
  DeviceConfig,
  LayoutTemplate,
  SlotItem,
  TimerMode,
  TimerSettings,
} from "../types/device";
import { playTimerChime } from "../utils/audio";
import { dispatchShortcutKey } from "../utils/keyDispatch";
import {
  computeResizedGrid,
  decodeM1,
  encodeM1,
  ResizePreviewResult,
} from "../utils/m1Codec";
import { HelpModal } from "./HelpModal";
import {
  CellEditPopover,
  SharePopover,
  TimerPopover,
} from "./SidePopovers";

type SidePanelType = "none" | "timer" | "cell" | "share" | "help" | "size";

interface FloatingDeviceProps {
  open: boolean;
  initialHelpOpen: boolean;
  config: DeviceConfig;
  brushSize: number | null;
  onChangeConfig: (next: DeviceConfig) => void;
  onTriggerSlot: (slot: SlotItem) => void;
  onChangeBrushSize: (delta: number) => void;
  onSetBrushSize?: (size: number) => void;
  onClose: () => void;
  onHelpConsumed: () => void;
}

const TIMER_SETTINGS_KEY = "magma-lh-timer-settings-v9";

function loadTimerSettings(): TimerSettings {
  try {
    const raw = localStorage.getItem(TIMER_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TimerSettings>;
      return {
        mode: parsed.mode === "elapsed" ? "elapsed" : "wandoro",
        initialSec:
          typeof parsed.initialSec === "number" && parsed.initialSec > 0
            ? parsed.initialSec
            : 3600,
        muted: Boolean(parsed.muted),
        volume:
          typeof parsed.volume === "number"
            ? Math.max(0, Math.min(100, parsed.volume))
            : 12,
      };
    }
  } catch {
    // ignore
  }
  return { mode: "wandoro", initialSec: 3600, muted: false, volume: 12 };
}

export function FloatingDevice({
  open,
  initialHelpOpen,
  config,
  brushSize,
  onChangeConfig,
  onTriggerSlot,
  onChangeBrushSize,
  onSetBrushSize,
  onClose,
  onHelpConsumed,
}: FloatingDeviceProps) {
  const [pos, setPos] = useState({ x: 24, y: 24 });
  const [minimized, setMinimized] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [sidePanel, setSidePanel] = useState<SidePanelType>("none");
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0);
  const [guidePage, setGuidePage] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [activeKeyIdx, setActiveKeyIdx] = useState<number | null>(null);
  const [pendingShrink, setPendingShrink] = useState<ResizePreviewResult | null>(
    null
  );

  // Drag & Drop state (regular keys and vertical size card)
  const [draggingKeyIdx, setDraggingKeyIdx] = useState<number | null>(null);
  const [hoverKeyIdx, setHoverKeyIdx] = useState<number | null>(null);
  const [draggingSize, setDraggingSize] = useState(false);
  const [hoverSizeCol, setHoverSizeCol] = useState<number | null>(null);

  // Timer state
  const [timerSettings, setTimerSettings] = useState<TimerSettings>(() =>
    loadTimerSettings()
  );
  const [timerSec, setTimerSec] = useState(() => loadTimerSettings().initialSec);
  const [timerRunning, setTimerRunning] = useState(true);
  const [timerFlash, setTimerFlash] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const dragMoveRef = useRef<{
    sx: number;
    sy: number;
    ox: number;
    oy: number;
  } | null>(null);
  const resizeRef = useRef<{
    sx: number;
    sy: number;
    startScale: number;
  } | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const pointerDragMovedRef = useRef(false);
  const sizeHoldDelayRef = useRef<number | null>(null);
  const sizeHoldIntervalRef = useRef<number | null>(null);
  const [sizeInputVal, setSizeInputVal] = useState("16");
  const [sizeStep, setSizeStep] = useState<1 | 2 | 5>(2);
  const [sizeIntervalMs, setSizeIntervalMs] = useState<220 | 150 | 90>(150);

  const stopSizeHold = () => {
    if (sizeHoldDelayRef.current !== null) {
      window.clearTimeout(sizeHoldDelayRef.current);
      sizeHoldDelayRef.current = null;
    }
    if (sizeHoldIntervalRef.current !== null) {
      window.clearInterval(sizeHoldIntervalRef.current);
      sizeHoldIntervalRef.current = null;
    }
  };

  useEffect(() => {
    const onBlur = () => stopSizeHold();
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("blur", onBlur);
      stopSizeHold();
    };
  }, []);

  useEffect(() => {
    if (sidePanel === "size") {
      setSizeInputVal(String(brushSize ?? 16));
    }
  }, [sidePanel, brushSize]);

  const showStatus = (msg: string) => {
    setStatusMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setStatusMsg(null), 2200);
  };

  const stepBrushSize = (dir: 1 | -1) => {
    const delta = dir * sizeStep;
    onChangeBrushSize(delta);
    dispatchShortcutKey(
      dir > 0 ? "]" : "[",
      dir > 0 ? "BracketRight" : "BracketLeft"
    );
  };

  const startSizeHold = (
    dir: 1 | -1,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (editMode || e.button > 0) return;
    e.stopPropagation();
    stopSizeHold();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    stepBrushSize(dir);
    showStatus(
      `サイズ ${dir > 0 ? `+${sizeStep}` : `-${sizeStep}`}px (長押しで連続)`
    );
    sizeHoldDelayRef.current = window.setTimeout(() => {
      sizeHoldIntervalRef.current = window.setInterval(() => {
        stepBrushSize(dir);
      }, sizeIntervalMs);
    }, 320);
  };

  const applyManualSize = (raw: number) => {
    const clamped = Math.max(1, Math.min(200, Math.round(raw)));
    if (onSetBrushSize) {
      onSetBrushSize(clamped);
    } else {
      onChangeBrushSize(clamped - (brushSize ?? 16));
    }
    setSizeInputVal(String(clamped));
    setSidePanel("none");
    showStatus(`初期サイズを ${clamped}px に設定`);
  };

  useEffect(() => {
    try {
      localStorage.setItem(TIMER_SETTINGS_KEY, JSON.stringify(timerSettings));
    } catch {
      // ignore
    }
  }, [timerSettings]);

  // Open help immediately if requested from landing page button
  useEffect(() => {
    if (open && initialHelpOpen) {
      setSidePanel("help");
      onHelpConsumed();
    }
  }, [open, initialHelpOpen, onHelpConsumed]);

  // Keep device centered/visible nicely when opened
  useEffect(() => {
    if (open) {
      setPos((cur) => ({
        x: Math.max(12, Math.min(window.innerWidth - 220, cur.x)),
        y: Math.max(12, Math.min(window.innerHeight - 120, cur.y)),
      }));
    }
  }, [open]);

  // Timer interval
  useEffect(() => {
    if (!open || !timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => {
        if (timerSettings.mode === "wandoro") {
          if (prev > 1) return prev - 1;
          if (prev === 1) {
            setTimerRunning(false);
            setTimerFlash(true);
            if (!timerSettings.muted && timerSettings.volume > 0) {
              playTimerChime(timerSettings.volume);
            }
            showStatus("タイマー終了！（00:00）");
            if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
            flashTimerRef.current = window.setTimeout(
              () => setTimerFlash(false),
              3200
            );
            return 0;
          }
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, timerRunning, timerSettings.mode, timerSettings.muted, timerSettings.volume]);

  if (!open) return null;

  const theme = THEMES[config.themeIdx % THEMES.length] ?? THEMES[0];
  const sf = config.scale / 100;
  const baseWidth =
    config.cols <= 2 ? 360 : Math.min(640, 360 + (config.cols - 2) * 86);
  const deviceWidth = Math.round(baseWidth * sf);
  const rowHeight = Math.max(46, Math.round(64 * sf));
  const totalCols = config.cols + 1;
  const clampedSizeCol = Math.max(0, Math.min(config.cols, config.sizeCol));
  const sizeSpan = Math.min(2, config.rows);
  const clampedSizeRow = Math.max(
    0,
    Math.min(config.rows - sizeSpan, config.sizeStartRow)
  );
  const dockLeft =
    typeof window !== "undefined" && pos.x > window.innerWidth * 0.52;

  const formattedTime = `${String(Math.floor(timerSec / 60)).padStart(2, "0")}:${String(
    timerSec % 60
  ).padStart(2, "0")}`;

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (
      target.closest("button") ||
      target.closest("[data-stop-drag='true']")
    ) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragMoveRef.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y };
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragMoveRef.current) return;
    const { sx, sy, ox, oy } = dragMoveRef.current;
    const nextX = Math.max(
      0,
      Math.min(window.innerWidth - 180, ox + (e.clientX - sx))
    );
    const nextY = Math.max(
      0,
      Math.min(window.innerHeight - 60, oy + (e.clientY - sy))
    );
    setPos({ x: nextX, y: nextY });
  };

  const handleHeaderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragMoveRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragMoveRef.current = null;
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeRef.current = {
      sx: e.clientX,
      sy: e.clientY,
      startScale: config.scale,
    };
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    const delta =
      (e.clientX - resizeRef.current.sx + (e.clientY - resizeRef.current.sy)) *
      0.28;
    const nextScale = Math.max(
      65,
      Math.min(160, Math.round(resizeRef.current.startScale + delta))
    );
    onChangeConfig({ ...config, scale: nextScale });
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    resizeRef.current = null;
  };

  const applyResizeResult = (res: ResizePreviewResult) => {
    onChangeConfig({
      ...config,
      rows: res.nextRows,
      cols: res.nextCols,
      slots: res.nextSlots,
      sizeCol: res.nextSizeCol,
      sizeStartRow: res.nextSizeStartRow,
    });
    setPendingShrink(null);
    showStatus(
      res.relocatedCount > 0
        ? `${res.nextRows}行×${res.nextCols}列に変更（ボタン${res.relocatedCount}個を自動移動）`
        : `${res.nextRows}行×${res.nextCols}列に変更しました`
    );
  };

  const requestGridResize = (newRows: number, newCols: number) => {
    if (newRows === config.rows && newCols === config.cols) return;
    const res = computeResizedGrid(config, newRows, newCols);
    if (res.droppedCount > 0) {
      setPendingShrink(res);
    } else {
      applyResizeResult(res);
    }
  };

  const swapSlots = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    const nextSlots = [...config.slots];
    const tmp = nextSlots[fromIdx] ?? null;
    nextSlots[fromIdx] = nextSlots[toIdx] ?? null;
    nextSlots[toIdx] = tmp;
    onChangeConfig({ ...config, slots: nextSlots });
    showStatus(`枠 #${fromIdx + 1} と枠 #${toIdx + 1} を入れ替えました`);
  };

  const handleChangeSlot = (idx: number, next: SlotItem | null) => {
    const nextSlots = [...config.slots];
    nextSlots[idx] = next;
    onChangeConfig({ ...config, slots: nextSlots });
  };

  const handleApplyTemplate = (tpl: LayoutTemplate) => {
    onChangeConfig({
      ...config,
      rows: tpl.rows,
      cols: tpl.cols,
      sizeCol: tpl.sizeCol,
      sizeStartRow: tpl.sizeStartRow,
      slots: tpl.slots.map((s) => (s ? { ...s } : null)),
    });
    setPendingShrink(null);
    showStatus(`「${tpl.name}」を適用しました`);
  };

  const handleResetDevice = () => {
    onChangeConfig({
      ...DEFAULT_DEVICE_CONFIG,
      slots: DEFAULT_DEVICE_CONFIG.slots.map((s) => (s ? { ...s } : null)),
    });
    setPendingShrink(null);
    setSidePanel("none");
    showStatus("初期配置（標準 2×2 + サイズ）に戻しました");
  };

  const copyM1 = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showStatus("M1共有コードをコピーしました");
    } catch {
      showStatus("入力欄からM1コードをコピーしてください");
    }
  };

  const handleLoadM1 = (code: string): boolean => {
    const decoded = decodeM1(code);
    if (!decoded) return false;
    onChangeConfig(decoded);
    setPendingShrink(null);
    setSidePanel("none");
    showStatus("M1共有コードから設定を復元しました");
    return true;
  };

  const handleTimerUpdate = (patch: Partial<TimerSettings>) => {
    setTimerSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.mode && patch.mode !== prev.mode) {
        if (patch.mode === "wandoro") {
          setTimerSec((cur) => (cur === 0 ? next.initialSec : cur));
        }
      }
      return next;
    });
  };

  const handleTestSound = () => {
    if (timerSettings.muted || timerSettings.volume <= 0) {
      setTimerFlash(true);
      showStatus("無音モード中：赤い点滅のみでお知らせします");
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setTimerFlash(false), 1400);
    } else {
      playTimerChime(timerSettings.volume);
      showStatus(`音量 ${timerSettings.volume}% でテスト鳴らし中`);
    }
  };

  // Dragging vertical Size card using HTML5 drag across columns OR pointer
  const handleSizeCardDragOverGrid = (e: React.DragEvent<HTMLDivElement>) => {
    if (!draggingSize || !gridRef.current) return;
    e.preventDefault();
    const rect = gridRef.current.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const colW = rect.width / totalCols;
    const targetCol = Math.max(0, Math.min(config.cols, Math.floor(relX / colW)));
    setHoverSizeCol(targetCol);
  };

  const handleSizeCardDropOnGrid = (e: React.DragEvent<HTMLDivElement>) => {
    if (!draggingSize || !gridRef.current) return;
    e.preventDefault();
    const rect = gridRef.current.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const colW = rect.width / totalCols;
    const targetCol = Math.max(0, Math.min(config.cols, Math.floor(relX / colW)));
    let nextStartRow = config.sizeStartRow;
    if (config.rows > sizeSpan) {
      const relY = e.clientY - rect.top;
      const rowH = rect.height / config.rows;
      nextStartRow = Math.max(
        0,
        Math.min(config.rows - sizeSpan, Math.floor(relY / rowH))
      );
    }
    onChangeConfig({
      ...config,
      sizeCol: targetCol,
      sizeStartRow: nextStartRow,
    });
    setDraggingSize(false);
    setHoverSizeCol(null);
    showStatus(`サイズカードを ${targetCol + 1} 列目へ移動しました`);
  };

  const currentM1 = encodeM1(config);

  return (
    <div
      className={`fixed z-[99990] flex items-start gap-3 select-none ${
        dockLeft ? "flex-row-reverse" : "flex-row"
      }`}
      style={{ left: pos.x, top: pos.y }}
    >
      {/* Floating Device Wrap */}
      <div className="flex flex-col items-center shrink-0">
        <div
          className="relative bg-white border rounded-2xl overflow-hidden shadow-[0_12px_32px_rgba(15,23,42,0.16)]"
          style={{ width: deviceWidth, borderColor: theme.border }}
        >
          {/* Draggable Color Header */}
          <div
            onPointerDown={handleHeaderPointerDown}
            onPointerMove={handleHeaderPointerMove}
            onPointerUp={handleHeaderPointerUp}
            className="px-2.5 py-1.5 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing touch-none"
            style={{ backgroundColor: theme.bar }}
          >
            <div className="flex items-center gap-1.5">
              {THEMES.map((t) => {
                const isSelected = t.id === config.themeIdx;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-stop-drag="true"
                    onClick={() => onChangeConfig({ ...config, themeIdx: t.id })}
                    aria-label={`${t.name}テーマに切替`}
                    className={`h-3.5 w-3.5 rounded-full cursor-pointer transition-transform hover:scale-110 ${
                      isSelected
                        ? "border-2 border-white ring-1 ring-white/40"
                        : "border border-white/75"
                    }`}
                    style={{ backgroundColor: t.dot }}
                  />
                );
              })}

              <button
                type="button"
                data-stop-drag="true"
                onClick={() =>
                  setSidePanel((cur) => (cur === "timer" ? "none" : "timer"))
                }
                aria-label="クリックでタイマー設定"
                className={`ml-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold text-white tabular-nums cursor-pointer transition-colors ${
                  timerFlash
                    ? "bg-red-500 animate-lh-flash"
                    : !timerRunning
                      ? "bg-slate-900/35"
                      : "bg-white/25 hover:bg-white/35"
                }`}
              >
                <Timer className="h-3 w-3 shrink-0" />
                <span>{formattedTime}</span>
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setSidePanel((cur) => (cur === "help" ? "none" : "help"))
                }
                aria-label="全12ページ図解ヘルプ"
                className={`h-[22px] min-w-[22px] rounded-full px-1.5 text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap transition-colors ${
                  sidePanel === "help"
                    ? "bg-white/45"
                    : "bg-white/25 hover:bg-white/35"
                }`}
              >
                ？
              </button>
              <button
                type="button"
                onClick={() => {
                  setMinimized(false);
                  setEditMode((v) => {
                    const next = !v;
                    if (!next && (sidePanel === "cell" || sidePanel === "share")) {
                      setSidePanel("none");
                    }
                    return next;
                  });
                }}
                aria-label={editMode ? "編集を完了" : "ボタン配置を編集"}
                className={`h-[22px] rounded-full px-2 text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap transition-colors ${
                  editMode ? "bg-white/45" : "bg-white/25 hover:bg-white/35"
                }`}
              >
                {editMode ? "完了" : "編集"}
              </button>
              <button
                type="button"
                onClick={() => setMinimized((v) => !v)}
                aria-label={minimized ? "元に戻す" : "最小化"}
                className="h-[22px] min-w-[22px] rounded-full px-1.5 text-[11px] font-semibold text-white bg-white/25 hover:bg-white/35 cursor-pointer"
              >
                －
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidePanel("none");
                  onClose();
                }}
                aria-label="左手デバイスを閉じる"
                className="h-[22px] min-w-[22px] rounded-full px-1.5 text-[11px] font-semibold text-white bg-white/25 hover:bg-white/35 cursor-pointer"
              >
                ×
              </button>
            </div>
          </div>

          {/* Keys Grid */}
          {!minimized && (
            <div className="p-2.5 bg-white">
              <div
                ref={gridRef}
                onDragOver={handleSizeCardDragOverGrid}
                onDrop={handleSizeCardDropOnGrid}
                className="grid gap-2 relative"
                style={{
                  gridTemplateColumns: `repeat(${totalCols}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${config.rows}, minmax(${rowHeight}px, 1fr))`,
                }}
              >
                {Array.from({ length: config.rows }).map((_, rIdx) =>
                  Array.from({ length: config.cols }).map((__, regCol) => {
                    const gCol =
                      regCol >= clampedSizeCol ? regCol + 1 : regCol;
                    const sIdx = rIdx * config.cols + regCol;
                    const slot = config.slots[sIdx] ?? null;
                    const isPressed = activeKeyIdx === sIdx;
                    const isDropHover =
                      hoverKeyIdx === sIdx && draggingKeyIdx !== sIdx;
                    const isSizeHoverCol =
                      draggingSize && hoverSizeCol === gCol;

                    if (slot) {
                      return (
                        <button
                          key={`cell-${sIdx}`}
                          type="button"
                          draggable={editMode}
                          onDragStart={() => {
                            if (!editMode) return;
                            pointerDragMovedRef.current = true;
                            setDraggingKeyIdx(sIdx);
                          }}
                          onDragEnd={() => {
                            setDraggingKeyIdx(null);
                            setHoverKeyIdx(null);
                            window.setTimeout(() => {
                              pointerDragMovedRef.current = false;
                            }, 80);
                          }}
                          onDragOver={(e) => {
                            if (!editMode || draggingKeyIdx === null) return;
                            e.preventDefault();
                            setHoverKeyIdx(sIdx);
                          }}
                          onDrop={(e) => {
                            if (!editMode || draggingKeyIdx === null) return;
                            e.preventDefault();
                            e.stopPropagation();
                            swapSlots(draggingKeyIdx, sIdx);
                            setDraggingKeyIdx(null);
                            setHoverKeyIdx(null);
                          }}
                          onClick={() => {
                            if (pointerDragMovedRef.current) return;
                            if (editMode) {
                              setSelectedSlotIdx(sIdx);
                              setSidePanel("cell");
                            } else {
                              setActiveKeyIdx(sIdx);
                              dispatchShortcutKey(slot.keyHint, slot.keyCode);
                              onTriggerSlot(slot);
                              showStatus(
                                `${slot.label} (${slot.keyHint}) を送信`
                              );
                              window.setTimeout(
                                () =>
                                  setActiveKeyIdx((c) =>
                                    c === sIdx ? null : c
                                  ),
                                180
                              );
                            }
                          }}
                          className={`rounded-xl border px-1 py-1.5 flex flex-col items-center justify-center text-center transition-all cursor-pointer active:scale-[0.97] ${
                            editMode ? "border-dashed cursor-grab active:cursor-grabbing" : ""
                          } ${isDropHover || isSizeHoverCol ? "ring-2 ring-blue-500 scale-[1.02]" : ""}`}
                          style={{
                            gridRow: rIdx + 1,
                            gridColumn: gCol + 1,
                            borderColor: theme.border,
                            backgroundColor: isPressed
                              ? theme.tint
                              : isDropHover
                                ? theme.tint
                                : "#ffffff",
                          }}
                        >
                          <span
                            className="font-semibold text-slate-800 leading-tight truncate max-w-full"
                            style={{ fontSize: Math.max(11, Math.round(14 * sf)) }}
                          >
                            {slot.label}
                          </span>
                          <span
                            className="text-slate-500 mt-0.5 leading-tight truncate max-w-full tabular-nums"
                            style={{ fontSize: Math.max(10, Math.round(11.5 * sf)) }}
                          >
                            {slot.keyHint}
                          </span>
                        </button>
                      );
                    }

                    return (
                      <button
                        key={`empty-${sIdx}`}
                        type="button"
                        onDragOver={(e) => {
                          if (!editMode || draggingKeyIdx === null) return;
                          e.preventDefault();
                          setHoverKeyIdx(sIdx);
                        }}
                        onDrop={(e) => {
                          if (!editMode || draggingKeyIdx === null) return;
                          e.preventDefault();
                          e.stopPropagation();
                          swapSlots(draggingKeyIdx, sIdx);
                          setDraggingKeyIdx(null);
                          setHoverKeyIdx(null);
                        }}
                        onClick={() => {
                          if (!editMode) return;
                          setSelectedSlotIdx(sIdx);
                          setSidePanel("cell");
                        }}
                        aria-label={`空き枠 #${sIdx + 1}`}
                        className={`rounded-xl flex items-center justify-center text-sm transition-colors ${
                          editMode
                            ? "border border-dashed border-slate-300 bg-slate-50 text-slate-500 hover:bg-blue-50 hover:border-blue-400 cursor-pointer"
                            : "bg-slate-100/80 border border-transparent cursor-default"
                        } ${isDropHover ? "ring-2 ring-blue-500 bg-blue-50" : ""}`}
                        style={{
                          gridRow: rIdx + 1,
                          gridColumn: gCol + 1,
                        }}
                      >
                        {editMode ? "＋" : ""}
                      </button>
                    );
                  })
                )}

                {/* Vertical 2-cell Size Card */}
                <div
                  draggable={editMode}
                  onDragStart={() => {
                    if (!editMode) return;
                    setDraggingSize(true);
                  }}
                  onDragEnd={() => {
                    setDraggingSize(false);
                    setHoverSizeCol(null);
                  }}
                  className={`rounded-xl border bg-white overflow-hidden flex flex-col justify-between transition-all ${
                    editMode ? "border-dashed cursor-grab active:cursor-grabbing ring-1 ring-blue-200" : ""
                  } ${draggingSize ? "opacity-60" : ""}`}
                  style={{
                    gridColumn: clampedSizeCol + 1,
                    gridRow: `${clampedSizeRow + 1} / span ${sizeSpan}`,
                    borderColor: theme.border,
                  }}
                >
                  <button
                    type="button"
                    onPointerDown={(e) => startSizeHold(1, e)}
                    onPointerUp={stopSizeHold}
                    onPointerCancel={stopSizeHold}
                    onLostPointerCapture={stopSizeHold}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => {
                      if (editMode || e.detail !== 0) return;
                      stepBrushSize(1);
                    }}
                    className="flex-1 flex flex-col items-center justify-center px-1 py-1 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer touch-none select-none"
                    aria-label="ブラシサイズを太くする（長押しでゆっくり連続）"
                    title="長押しでゆっくり太くなります"
                  >
                    <span
                      className="font-semibold text-slate-700 leading-none whitespace-nowrap"
                      style={{ fontSize: Math.max(10, Math.round(12 * sf)) }}
                    >
                      ▲ サイズ
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editMode) return;
                      setSidePanel((cur) => (cur === "size" ? "none" : "size"));
                    }}
                    className="border-y border-slate-200 bg-slate-50/90 hover:bg-blue-50/70 py-1 px-1 text-center font-bold tabular-nums leading-none cursor-pointer transition-colors"
                    style={{
                      color: theme.text,
                      fontSize: Math.max(12, Math.round(14 * sf)),
                    }}
                    aria-label="初期サイズを入力・変更"
                    title="タップで初期値入力・長押し速度変更"
                  >
                    {brushSize === null ? "--" : `${brushSize}px`}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => startSizeHold(-1, e)}
                    onPointerUp={stopSizeHold}
                    onPointerCancel={stopSizeHold}
                    onLostPointerCapture={stopSizeHold}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => {
                      if (editMode || e.detail !== 0) return;
                      stepBrushSize(-1);
                    }}
                    className="flex items-center justify-center font-bold text-slate-700 hover:brightness-95 active:brightness-90 transition-all cursor-pointer touch-none select-none"
                    style={{
                      backgroundColor: theme.tint,
                      height: Math.max(30, Math.round(42 * sf)),
                      fontSize: Math.max(11, Math.round(12.5 * sf)),
                    }}
                    aria-label="ブラシサイズを細くする（長押しでゆっくり連続）"
                    title="長押しでゆっくり細くなります"
                  >
                    ▼
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Shrink Confirmation Bar (shown only when empty slots = 0 and buttons would be lost) */}
          {!minimized && pendingShrink && (
            <div className="border-t border-red-200 bg-red-50 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] text-red-800">
              <span className="font-medium leading-tight">
                ボタン{pendingShrink.droppedCount}個が消去されます。縮小しますか？
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => applyResizeResult(pendingShrink)}
                  className="rounded border border-red-300 bg-red-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-red-700 cursor-pointer whitespace-nowrap"
                >
                  縮小する
                </button>
                <button
                  type="button"
                  onClick={() => setPendingShrink(null)}
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  中止
                </button>
              </div>
            </div>
          )}

          {/* Slim Edit Mode Bottom Bar */}
          {!minimized && editMode && (
            <div className="border-t border-blue-100 bg-blue-50/70 px-1.5 py-1 flex items-center justify-between gap-1 whitespace-nowrap overflow-x-auto">
              <div className="flex items-center gap-1">
                <span className="inline-flex items-center gap-0.5 rounded border border-blue-100 bg-white px-1 h-[19px] text-[10px] font-semibold text-slate-800 tabular-nums">
                  <span>行{config.rows}</span>
                  <button
                    type="button"
                    disabled={config.rows <= 1}
                    onClick={() => requestGridResize(config.rows - 1, config.cols)}
                    className="h-[15px] w-[15px] rounded-full bg-blue-50 text-blue-700 font-bold leading-none disabled:opacity-35 cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    disabled={config.rows >= 4}
                    onClick={() => requestGridResize(config.rows + 1, config.cols)}
                    className="h-[15px] w-[15px] rounded-full bg-blue-50 text-blue-700 font-bold leading-none disabled:opacity-35 cursor-pointer"
                  >
                    +
                  </button>
                </span>
                <span className="inline-flex items-center gap-0.5 rounded border border-blue-100 bg-white px-1 h-[19px] text-[10px] font-semibold text-slate-800 tabular-nums">
                  <span>列{config.cols}</span>
                  <button
                    type="button"
                    disabled={config.cols <= 2}
                    onClick={() => requestGridResize(config.rows, config.cols - 1)}
                    className="h-[15px] w-[15px] rounded-full bg-blue-50 text-blue-700 font-bold leading-none disabled:opacity-35 cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    disabled={config.cols >= 6}
                    onClick={() => requestGridResize(config.rows, config.cols + 1)}
                    className="h-[15px] w-[15px] rounded-full bg-blue-50 text-blue-700 font-bold leading-none disabled:opacity-35 cursor-pointer"
                  >
                    +
                  </button>
                </span>
                <span className="inline-flex items-center gap-0.5 rounded border border-blue-100 bg-white px-1 h-[19px] text-[10px] font-semibold text-slate-800 tabular-nums">
                  <span>{config.scale}%</span>
                  <button
                    type="button"
                    disabled={config.scale <= 65}
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        scale: Math.max(65, config.scale - 10),
                      })
                    }
                    className="h-[15px] w-[15px] rounded-full bg-blue-50 text-blue-700 font-bold leading-none disabled:opacity-35 cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    disabled={config.scale >= 160}
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        scale: Math.min(160, config.scale + 10),
                      })
                    }
                    className="h-[15px] w-[15px] rounded-full bg-blue-50 text-blue-700 font-bold leading-none disabled:opacity-35 cursor-pointer"
                  >
                    +
                  </button>
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setSidePanel((cur) => (cur === "share" ? "none" : "share"))
                  }
                  className="h-[19px] rounded border border-blue-200 bg-white px-1.5 text-[10px] font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                >
                  共有
                </button>
                <button
                  type="button"
                  onClick={handleResetDevice}
                  className="h-[19px] rounded border border-red-200 bg-white px-1.5 text-[10px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  初期化
                </button>
              </div>
            </div>
          )}

          {/* Corner Diagonal Resize Grip */}
          <div
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handleResizePointerUp}
            aria-label="ドラッグで拡大縮小（65%〜160%）"
            className="absolute right-0 bottom-0 h-[18px] w-[18px] cursor-nwse-resize flex items-end justify-end p-[3px] touch-none"
          >
            <svg width="11" height="11" viewBox="0 0 11 11" style={{ color: theme.bar }}>
              <path
                d="M10 2L2 10M10 6L6 10"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Transient status feedback under device */}
        {statusMsg && (
          <div className="mt-1.5 rounded-full border border-blue-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 shadow-sm whitespace-nowrap">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Side-Docked Popovers */}
      {sidePanel === "timer" && (
        <TimerPopover
          settings={timerSettings}
          running={timerRunning}
          remainingSec={timerSec}
          onUpdateSettings={handleTimerUpdate}
          onToggleRunning={() => {
            if (timerSettings.mode === "wandoro" && timerSec === 0) {
              setTimerSec(timerSettings.initialSec);
              setTimerRunning(true);
            } else {
              setTimerRunning((v) => !v);
            }
          }}
          onReset={() => {
            setTimerRunning(false);
            setTimerFlash(false);
            setTimerSec(
              timerSettings.mode === "wandoro" ? timerSettings.initialSec : 0
            );
          }}
          onApplyTime={(mode: TimerMode, seconds: number) => {
            setTimerSettings((prev) => ({
              ...prev,
              mode,
              initialSec: seconds,
            }));
            setTimerSec(seconds);
            setTimerRunning(false);
            setTimerFlash(false);
            showStatus(
              `タイマーを ${Math.floor(seconds / 60)}分${String(seconds % 60).padStart(2, "0")}秒 にセット`
            );
          }}
          onTestSound={handleTestSound}
          onClose={() => setSidePanel("none")}
        />
      )}

      {sidePanel === "cell" && (
        <CellEditPopover
          slotIndex={selectedSlotIdx}
          slot={config.slots[selectedSlotIdx] ?? null}
          onChangeSlot={handleChangeSlot}
          onApplyTemplate={handleApplyTemplate}
          onClose={() => setSidePanel("none")}
        />
      )}

      {sidePanel === "share" && (
        <SharePopover
          m1Code={currentM1}
          onCopy={copyM1}
          onLoad={handleLoadM1}
          onClose={() => setSidePanel("none")}
        />
      )}

      {sidePanel === "size" && (
        <div
          className="w-[264px] shrink-0 rounded-2xl border bg-white p-3 shadow-[0_12px_30px_rgba(15,23,42,0.22)] flex flex-col gap-2.5"
          style={{ borderColor: theme.border }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold" style={{ color: theme.text }}>
              ブラシサイズ設定
            </span>
            <button
              type="button"
              onClick={() => setSidePanel("none")}
              className="h-6 px-2 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              ×
            </button>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            初期値を入力して設定できます。▲▼は長押しでゆっくり連続変化します。
          </p>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={200}
              value={sizeInputVal}
              onChange={(e) => setSizeInputVal(e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") {
                  const v = parseInt(sizeInputVal, 10);
                  if (v >= 1) applyManualSize(v);
                }
              }}
              className="flex-1 min-w-0 h-8 rounded-lg border border-slate-300 px-2 text-sm font-bold text-slate-900 tabular-nums"
            />
            <span className="text-xs font-semibold text-slate-600">px</span>
            <button
              type="button"
              onClick={() => {
                const v = parseInt(sizeInputVal, 10);
                if (v >= 1) applyManualSize(v);
                else showStatus("1〜200の数値を入力してください");
              }}
              className="h-8 px-3 rounded-lg text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: theme.bar }}
            >
              設定
            </button>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {[5, 15, 30, 60, 100].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => applyManualSize(v)}
                className="h-7 rounded-md border text-[11px] font-semibold cursor-pointer"
                style={{
                  borderColor: brushSize === v ? theme.bar : "#cbd5e1",
                  backgroundColor: brushSize === v ? theme.tint : "#ffffff",
                  color: brushSize === v ? theme.text : "#334155",
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
            <span className="whitespace-nowrap">1回の幅</span>
            {([1, 2, 5] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSizeStep(sp)}
                className="h-6 flex-1 rounded-md border text-[11px] font-semibold cursor-pointer"
                style={{
                  borderColor: sizeStep === sp ? theme.bar : "#cbd5e1",
                  backgroundColor: sizeStep === sp ? theme.bar : "#ffffff",
                  color: sizeStep === sp ? "#ffffff" : "#334155",
                }}
              >
                ±{sp}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
            <span className="whitespace-nowrap">長押し</span>
            {(
              [
                [220, "ゆっくり"],
                [150, "標準"],
                [90, "速め"],
              ] as const
            ).map(([ms, label]) => (
              <button
                key={ms}
                type="button"
                onClick={() => setSizeIntervalMs(ms)}
                className="h-6 flex-1 rounded-md border text-[10.5px] font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  borderColor: sizeIntervalMs === ms ? theme.bar : "#cbd5e1",
                  backgroundColor:
                    sizeIntervalMs === ms ? theme.bar : "#ffffff",
                  color: sizeIntervalMs === ms ? "#ffffff" : "#334155",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {sidePanel === "help" && (
        <HelpModal
          pageIndex={guidePage}
          onSelectPage={setGuidePage}
          onClose={() => setSidePanel("none")}
        />
      )}
    </div>
  );
}
