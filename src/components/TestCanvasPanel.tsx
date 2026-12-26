import React, { useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  Eraser,
  FlipHorizontal2,
  Hand,
  PaintBucket,
  PenLine,
  Pipette,
  Redo2,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { TEST_BRUSH_PRESETS } from "../data/presets";
import { CanvasToolId } from "../types/device";

export interface TestCanvasHandle {
  executeCommand: (cmd: string) => void;
}

interface TestCanvasPanelProps {
  brushSize: number;
  onBrushSizeChange: (nextSize: number) => void;
  onNotify: (msg: string) => void;
}

const COLOR_OPTIONS = [
  "#0f172a",
  "#3b82f6",
  "#ec709b",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
];

const CANVAS_W = 720;
const CANVAS_H = 300;
const MAX_HISTORY = 24;

export const TestCanvasPanel = React.forwardRef<
  TestCanvasHandle,
  TestCanvasPanelProps
>(({ brushSize, onBrushSizeChange, onNotify }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const panStartRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(
    null
  );

  const [tool, setTool] = useState<CanvasToolId>("pen");
  const [color, setColor] = useState("#0f172a");
  const [opacity, setOpacity] = useState(1);
  const [activePresetId, setActivePresetId] = useState<number | null>(2);
  const [flipped, setFlipped] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [history, setHistory] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);

  const saveSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), url]);
    setFuture([]);
  };

  const restoreDataUrl = (url: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.drawImage(img, 0, 0);
    };
    img.src = url;
  };

  // Paint initial soft white canvas once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    // Subtle light sketch guide dots
    ctx.fillStyle = "#e2e8f0";
    for (let x = 36; x < CANVAS_W; x += 36) {
      for (let y = 36; y < CANVAS_H; y += 36) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
    setHistory([canvas.toDataURL("image/png")]);
  }, []);

  const handleUndo = () => {
    setHistory((prev) => {
      if (prev.length <= 1) {
        onNotify("これ以上戻せません");
        return prev;
      }
      const next = prev.slice(0, -1);
      const popped = prev[prev.length - 1];
      setFuture((f) => [popped, ...f.slice(0, MAX_HISTORY - 1)]);
      restoreDataUrl(next[next.length - 1]);
      return next;
    });
  };

  const handleRedo = () => {
    setFuture((prev) => {
      if (prev.length === 0) {
        onNotify("やり直す操作がありません");
        return prev;
      }
      const [restored, ...rest] = prev;
      setHistory((h) => [...h, restored]);
      restoreDataUrl(restored);
      return rest;
    });
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    saveSnapshot();
    onNotify("キャンバスを全消去しました");
  };

  const applyPreset = (id: number) => {
    const preset = TEST_BRUSH_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setTool("pen");
    setActivePresetId(preset.id);
    setColor(preset.color);
    setOpacity(preset.opacity);
    onBrushSizeChange(preset.size);
    onNotify(`プリセット${preset.id}「${preset.name}」に切替`);
  };

  useImperativeHandle(ref, () => ({
    executeCommand(cmd: string) {
      switch (cmd) {
        case "undo":
          handleUndo();
          break;
        case "redo":
          handleRedo();
          break;
        case "pen":
          setTool("pen");
          break;
        case "eraser":
          setTool("eraser");
          break;
        case "eyedrop":
          setTool("eyedrop");
          break;
        case "flip":
          setFlipped((v) => !v);
          break;
        case "lasso":
          setTool("lasso");
          break;
        case "fill":
          setTool("fill");
          break;
        case "hand":
          setTool("hand");
          break;
        case "zoomIn":
          setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))));
          break;
        case "zoomOut":
          setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))));
          break;
        case "clear":
          handleClear();
          break;
        case "preset1":
          applyPreset(1);
          break;
        case "preset2":
          applyPreset(2);
          break;
        case "preset3":
          applyPreset(3);
          break;
        default:
          break;
      }
    },
  }));

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    let x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    if (flipped) {
      x = CANVAS_W - x;
    }
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (tool === "hand") {
      e.currentTarget.setPointerCapture(e.pointerId);
      panStartRef.current = {
        sx: e.clientX,
        sy: e.clientY,
        ox: pan.x,
        oy: pan.y,
      };
      return;
    }

    const pt = getCanvasPoint(e);

    if (tool === "eyedrop") {
      const px = Math.max(0, Math.min(CANVAS_W - 1, Math.round(pt.x)));
      const py = Math.max(0, Math.min(CANVAS_H - 1, Math.round(pt.y)));
      const data = ctx.getImageData(px, py, 1, 1).data;
      const hex =
        "#" +
        [data[0], data[1], data[2]]
          .map((n) => n.toString(16).padStart(2, "0"))
          .join("");
      setColor(hex);
      setTool("pen");
      onNotify(`スポイトで色 ${hex.toUpperCase()} を取得`);
      return;
    }

    if (tool === "fill") {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.globalAlpha = 1;
      saveSnapshot();
      onNotify(`キャンバスを ${color.toUpperCase()} で塗りつぶし`);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPtRef.current = pt;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = tool === "eraser" ? "#ffffff" : color;
    ctx.fillStyle = tool === "eraser" ? "#ffffff" : color;
    ctx.globalAlpha = tool === "eraser" ? 1 : opacity;
    ctx.lineWidth = Math.max(1, brushSize);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(0.5, brushSize / 2), 0, Math.PI * 2);
    ctx.fill();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === "hand" && panStartRef.current) {
      setPan({
        x: panStartRef.current.ox + (e.clientX - panStartRef.current.sx),
        y: panStartRef.current.oy + (e.clientY - panStartRef.current.sy),
      });
      return;
    }
    if (!drawingRef.current || !lastPtRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pt = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === "hand") {
      panStartRef.current = null;
      return;
    }
    if (!drawingRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    drawingRef.current = false;
    lastPtRef.current = null;
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) ctx.globalAlpha = 1;
    saveSnapshot();
  };

  const activeToolLabel =
    tool === "pen"
      ? "ペン"
      : tool === "eraser"
        ? "消しゴム"
        : tool === "eyedrop"
          ? "スポイト"
          : tool === "fill"
            ? "塗りつぶし"
            : tool === "hand"
              ? "手のひら"
              : "投げ縄";

  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-4 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h3 className="text-[14px] font-semibold text-blue-700">
            お絵描きテストキャンバス（左手デバイス連動）
          </h3>
          <p className="text-[11.5px] text-slate-500">
            ツール：{activeToolLabel} · 太さ：{brushSize}px · 倍率：
            {Math.round(zoom * 100)}%{flipped ? " · 左右反転中" : ""}
          </p>
        </div>

        {/* Presets & Color Swatches */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {TEST_BRUSH_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`h-7 rounded-lg border px-2 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                activePresetId === p.id && tool === "pen"
                  ? "border-blue-400 bg-blue-50 text-blue-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {p.id}:{p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Tool Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={() => setTool("pen")}
            aria-label="ペン"
            className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${
              tool === "pen"
                ? "border-blue-400 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <PenLine className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setTool("eraser")}
            aria-label="消しゴム"
            className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${
              tool === "eraser"
                ? "border-blue-400 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Eraser className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setTool("eyedrop")}
            aria-label="スポイト"
            className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${
              tool === "eyedrop"
                ? "border-blue-400 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Pipette className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setTool("fill")}
            aria-label="塗りつぶし"
            className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${
              tool === "fill"
                ? "border-blue-400 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <PaintBucket className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setTool("hand")}
            aria-label="手のひら移動"
            className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${
              tool === "hand"
                ? "border-blue-400 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Hand className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setFlipped((v) => !v)}
            aria-label="左右反転"
            className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${
              flipped
                ? "border-amber-400 bg-amber-50 text-amber-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <FlipHorizontal2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length <= 1}
            aria-label="戻す"
            className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            aria-label="やり直す"
            className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            aria-label="縮小"
            className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            aria-label="拡大"
            className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            aria-label="全消去"
            className="h-8 w-8 rounded-lg border border-red-200 bg-white text-red-600 flex items-center justify-center hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {COLOR_OPTIONS.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => {
                setColor(hex);
                setActivePresetId(null);
                if (tool === "eraser") setTool("pen");
              }}
              aria-label={`色 ${hex}`}
              className={`h-5 w-5 rounded-full border cursor-pointer transition-transform ${
                color === hex
                  ? "ring-2 ring-blue-500 ring-offset-1 scale-110 border-white"
                  : "border-slate-300"
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>

      {/* Drawing Surface */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 h-[260px] flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block rounded-md shadow-sm bg-white touch-none"
          style={{
            width: "100%",
            maxWidth: CANVAS_W,
            height: "auto",
            cursor:
              tool === "hand"
                ? "grab"
                : tool === "eyedrop"
                  ? "crosshair"
                  : "crosshair",
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${
              flipped ? -zoom : zoom
            }, ${zoom})`,
            transformOrigin: "center center",
          }}
        />
      </div>
    </div>
  );
});
TestCanvasPanel.displayName = "TestCanvasPanel";
