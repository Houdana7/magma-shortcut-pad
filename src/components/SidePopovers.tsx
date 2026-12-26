import { useEffect, useMemo, useState } from "react";
import jsQR from "jsqr";
import qrcode from "qrcode-generator";
import { Bell, Keyboard, Volume2, VolumeX, X } from "lucide-react";
import {
  LAYOUT_TEMPLATES,
  PRESET_MAP,
  PRESET_ORDER,
} from "../data/presets";
import {
  LayoutTemplate,
  SlotItem,
  TimerMode,
  TimerSettings,
} from "../types/device";
import { getVolumeLabel } from "../utils/audio";
import { formatCapturedKeyEvent } from "../utils/keyDispatch";

interface TimerPopoverProps {
  settings: TimerSettings;
  running: boolean;
  remainingSec: number;
  onUpdateSettings: (next: Partial<TimerSettings>) => void;
  onToggleRunning: () => void;
  onReset: () => void;
  onApplyTime: (mode: TimerMode, seconds: number) => void;
  onTestSound: () => void;
  onClose: () => void;
}

export function TimerPopover({
  settings,
  running,
  onUpdateSettings,
  onToggleRunning,
  onReset,
  onApplyTime,
  onTestSound,
  onClose,
}: TimerPopoverProps) {
  const [customMin, setCustomMin] = useState(
    String(Math.floor(settings.initialSec / 60))
  );
  const [customSec, setCustomSec] = useState(
    String(settings.initialSec % 60).padStart(2, "0")
  );

  useEffect(() => {
    setCustomMin(String(Math.floor(settings.initialSec / 60)));
    setCustomSec(String(settings.initialSec % 60).padStart(2, "0"));
  }, [settings.initialSec]);

  const isSilent = settings.muted || settings.volume <= 0;

  return (
    <div className="w-[280px] max-w-[90vw] rounded-2xl border border-blue-300 bg-white p-3 text-xs text-slate-800 shadow-xl flex flex-col gap-2.5">
      <div className="flex items-center justify-between font-semibold text-blue-700">
        <span>ワンドロ・作業タイマー設定</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="タイマー設定を閉じる"
          className="h-6 w-6 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Sound / Volume Box */}
      <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-2.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (isSilent) {
                onUpdateSettings({
                  muted: false,
                  volume: settings.volume === 0 ? 12 : settings.volume,
                });
              } else {
                onUpdateSettings({ muted: true });
              }
            }}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
              isSilent
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            }`}
          >
            {isSilent ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
            <span>{isSilent ? "完全無音ON" : "無音・点滅のみ"}</span>
          </button>
          <button
            type="button"
            onClick={onTestSound}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Bell className="h-3.5 w-3.5" />
            <span>テスト鳴らし</span>
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-600">終了チャイム音量</span>
          <strong className="text-blue-700 tabular-nums">
            {getVolumeLabel(settings.volume, settings.muted)}
          </strong>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={settings.muted ? 0 : settings.volume}
          onChange={(e) => {
            const v = Number(e.target.value);
            onUpdateSettings({ volume: v, muted: v === 0 });
          }}
          aria-label="終了チャイム音量スライダー"
          className="w-full accent-blue-500 cursor-pointer"
        />
      </div>

      {/* Countdown / Countup switch */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onUpdateSettings({ mode: "wandoro" })}
          className={`h-7 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            settings.mode === "wandoro"
              ? "bg-blue-100 text-blue-800 border border-blue-300"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          カウントダウン
        </button>
        <button
          type="button"
          onClick={() => onUpdateSettings({ mode: "elapsed" })}
          className={`h-7 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            settings.mode === "elapsed"
              ? "bg-blue-100 text-blue-800 border border-blue-300"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          カウントアップ
        </button>
      </div>

      {/* Presets & custom inputs */}
      {settings.mode === "wandoro" && (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-4 gap-1">
            {[60, 30, 15, 5].map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => onApplyTime("wandoro", min * 60)}
                className="h-7 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-800 hover:bg-blue-50 hover:border-blue-300 tabular-nums cursor-pointer"
              >
                {min}分
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              max={999}
              value={customMin}
              onChange={(e) => setCustomMin(e.target.value)}
              aria-label="分"
              className="h-8 w-full rounded-lg border border-slate-300 px-2 text-center text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <span className="shrink-0 text-slate-600">分</span>
            <input
              type="number"
              min={0}
              max={59}
              value={customSec}
              onChange={(e) => setCustomSec(e.target.value)}
              aria-label="秒"
              className="h-8 w-full rounded-lg border border-slate-300 px-2 text-center text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <span className="shrink-0 text-slate-600">秒</span>
            <button
              type="button"
              onClick={() => {
                const m = Math.max(0, Math.min(999, parseInt(customMin || "0", 10) || 0));
                const s = Math.max(0, Math.min(59, parseInt(customSec || "0", 10) || 0));
                onApplyTime("wandoro", m * 60 + s);
              }}
              className="h-8 shrink-0 rounded-lg bg-blue-100 px-2.5 text-[11px] font-semibold text-blue-800 hover:bg-blue-200 cursor-pointer whitespace-nowrap"
            >
              セット
            </button>
          </div>
        </div>
      )}

      {/* Start/Pause & Reset */}
      <div className="flex items-center gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={onToggleRunning}
          className="h-8 flex-1 rounded-lg bg-blue-500 text-xs font-semibold text-white hover:bg-blue-600 transition-colors cursor-pointer whitespace-nowrap"
        >
          {running ? "一時停止" : "スタート"}
        </button>
        <button
          type="button"
          onClick={onReset}
          className="h-8 rounded-lg border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          リセット
        </button>
      </div>
    </div>
  );
}

interface CellEditPopoverProps {
  slotIndex: number;
  slot: SlotItem | null;
  onChangeSlot: (idx: number, next: SlotItem | null) => void;
  onApplyTemplate: (tpl: LayoutTemplate) => void;
  onClose: () => void;
}

export function CellEditPopover({
  slotIndex,
  slot,
  onChangeSlot,
  onApplyTemplate,
  onClose,
}: CellEditPopoverProps) {
  const [capturing, setCapturing] = useState(false);

  const selectValue = !slot
    ? "__blank__"
    : PRESET_MAP[slot.id]
      ? slot.id
      : "__custom__";

  useEffect(() => {
    if (!capturing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const formatted = formatCapturedKeyEvent(e);
      if (!formatted) return;
      const cur: SlotItem = slot ?? {
        id: `custom-${Date.now()}`,
        label: formatted.keyHint,
        keyHint: formatted.keyHint,
        keyCode: formatted.keyCode,
      };
      onChangeSlot(slotIndex, {
        ...cur,
        id: PRESET_MAP[cur.id] ? `custom-${Date.now()}` : cur.id,
        keyHint: formatted.keyHint,
        keyCode: formatted.keyCode,
      });
      setCapturing(false);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [capturing, slot, slotIndex, onChangeSlot]);

  return (
    <div className="w-[280px] max-w-[90vw] rounded-2xl border border-blue-300 bg-white p-3 text-xs text-slate-800 shadow-xl flex flex-col gap-2.5">
      <div className="flex items-center justify-between font-semibold text-blue-700">
        <span>枠 #{slotIndex + 1} 機能割り当て</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="枠割り当てを閉じる"
          className="h-6 w-6 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Preset select */}
      <select
        value={selectValue}
        onChange={(e) => {
          const val = e.target.value;
          if (val === "__blank__") {
            onChangeSlot(slotIndex, null);
          } else if (PRESET_MAP[val]) {
            const p = PRESET_MAP[val];
            onChangeSlot(slotIndex, { id: val, ...p });
          } else {
            onChangeSlot(
              slotIndex,
              slot ?? {
                id: `custom-${Date.now()}`,
                label: "カスタム",
                keyHint: "A",
                keyCode: "KeyA",
              }
            );
          }
        }}
        aria-label="機能プリセット選択"
        className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400"
      >
        <option value="__blank__">空き枠（ブランク）</option>
        {PRESET_ORDER.map((id) => {
          const p = PRESET_MAP[id];
          return (
            <option key={id} value={id}>
              {p.label} ({p.keyHint})
            </option>
          );
        })}
        <option value="__custom__">カスタムキー（自由入力）</option>
      </select>

      {/* Custom Label */}
      <div className="flex flex-col gap-1">
        <label className="text-[11px] font-medium text-slate-600">
          表示名
        </label>
        <input
          type="text"
          value={slot?.label ?? ""}
          placeholder="表示名（例: 主線ペン）"
          onChange={(e) => {
            const val = e.target.value;
            if (!val.trim() && !(slot?.keyHint ?? "").trim()) {
              onChangeSlot(slotIndex, null);
              return;
            }
            const cur: SlotItem = slot ?? {
              id: `custom-${Date.now()}`,
              label: "",
              keyHint: "A",
              keyCode: "KeyA",
            };
            onChangeSlot(slotIndex, {
              ...cur,
              label: val,
            });
          }}
          className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      {/* Key hint + capture */}
      <div className="flex flex-col gap-1">
        <label className="text-[11px] font-medium text-slate-600">
          割り当てキー
        </label>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={slot?.keyHint ?? ""}
            placeholder="例: Ctrl+Z / 2 / H"
            onChange={(e) => {
              const cur: SlotItem = slot ?? {
                id: `custom-${Date.now()}`,
                label: "新規",
                keyHint: "",
                keyCode: "",
              };
              onChangeSlot(slotIndex, {
                ...cur,
                id: PRESET_MAP[cur.id] ? `custom-${Date.now()}` : cur.id,
                keyHint: e.target.value,
              });
            }}
            className="h-8 flex-1 rounded-lg border border-slate-300 bg-white px-2 text-xs font-mono-code text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <button
            type="button"
            onClick={() => setCapturing((v) => !v)}
            className={`h-8 shrink-0 inline-flex items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              capturing
                ? "border-blue-500 bg-blue-500 text-white"
                : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>{capturing ? "キー待機中" : "自動取得"}</span>
          </button>
        </div>
        {capturing && (
          <p className="text-[10.5px] text-blue-700">
            登録したいキー（例：Ctrl+Shift+S や 2）を押してください
          </p>
        )}
      </div>

      {/* Layout Templates */}
      <div className="border-t border-slate-200 pt-2 flex flex-col gap-1">
        <div className="text-[11px] font-semibold text-slate-600">
          配置テンプレート一括適用
        </div>
        {LAYOUT_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => onApplyTemplate(tpl)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left hover:bg-blue-50 hover:border-blue-300 transition-colors cursor-pointer"
          >
            <div className="text-[11.5px] font-semibold text-slate-800">
              {tpl.name}
            </div>
            <div className="text-[10px] text-slate-500">{tpl.description}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

interface SharePopoverProps {
  m1Code: string;
  onCopy: (text: string) => void;
  onLoad: (code: string) => boolean;
  onClose: () => void;
}

export function SharePopover({
  m1Code,
  onCopy,
  onLoad,
  onClose,
}: SharePopoverProps) {
  const [inputCode, setInputCode] = useState(m1Code);
  const [error, setError] = useState("");

  useEffect(() => {
    setInputCode(m1Code);
  }, [m1Code]);

  const qrSrc = useMemo(() => {
    try {
      const qr = qrcode(0, "M");
      qr.addData(m1Code);
      qr.make();
      return qr.createDataURL(4, 16);
    } catch {
      return "";
    }
  }, [m1Code]);

  const loadQrImage = async (file: File) => {
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(bmp.width * k);
      cv.height = Math.round(bmp.height * k);
      const ctx = cv.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
      const img = ctx.getImageData(0, 0, cv.width, cv.height);
      const found = jsQR(img.data, cv.width, cv.height);
      if (found && onLoad(found.data)) {
        setInputCode(found.data);
        setError("");
      } else {
        setError("画像から設定を読み取れませんでした");
      }
    } catch {
      setError("画像を開けませんでした");
    }
  };

  return (
    <div className="w-[280px] max-w-[90vw] rounded-2xl border border-blue-300 bg-white p-3 text-xs text-slate-800 shadow-xl flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-blue-700 whitespace-nowrap">
          M1共有コード（保存・読込）
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onCopy(m1Code)}
            className="h-6 rounded-md bg-blue-100 px-2 text-[11px] font-semibold text-blue-800 hover:bg-blue-200 cursor-pointer whitespace-nowrap"
          >
            M1コピー
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="共有コードを閉じる"
            className="h-6 w-6 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={inputCode}
          onChange={(e) => {
            setInputCode(e.target.value);
            if (error) setError("");
          }}
          aria-label="M1共有コード入力欄"
          className="h-8 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2 font-mono-code text-[11px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <button
          type="button"
          onClick={() => {
            const ok = onLoad(inputCode);
            if (!ok) {
              setError("M1コードの形式が正しくありません");
            } else {
              setError("");
            }
          }}
          className="h-8 shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
        >
          読込
        </button>
      </div>
      {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
      <p className="text-[10.5px] leading-snug text-slate-500">
        行数・列数・全キー配置・サイズカード位置・倍率・テーマ色を1本の文字列で保存・復元できます。
      </p>
      <label className="rounded-lg border border-blue-300 px-3 py-1.5 text-center text-[11px] font-semibold text-blue-700 cursor-pointer">
        QR画像を選んで読み込む
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) loadQrImage(f);
            e.target.value = "";
          }}
        />
      </label>
      {qrSrc && (
        <div className="flex flex-col items-center gap-1">
          <img src={qrSrc} alt="M1共有コードのQRコード" className="w-40 h-40" />
          <a href={qrSrc} download="magma-settings-qr.gif" onClick={(e) => {
            // append the code so the Magma pad can read this image too
            const bytes = Uint8Array.from(atob(qrSrc.split(",")[1]), (c) => c.charCodeAt(0));
            e.currentTarget.href = URL.createObjectURL(new Blob([bytes, m1Code], { type: "image/gif" }));
          }} className="rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white">
            QR画像を保存
          </a>
        </div>
      )}
    </div>
  );
}
