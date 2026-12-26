import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  Copy,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { PRESET_MAP, PRESET_ORDER, THEMES } from "../data/presets";
import { DeviceConfig, TimerMode, TimerSettings } from "../types/device";
import { getVolumeLabel, playTimerChime } from "../utils/audio";

interface SplitViewModeProps {
  config: DeviceConfig;
  onChangeTheme: (themeIdx: number) => void;
  onOpenHelp: () => void;
  onExit: () => void;
}

const SPLIT_TIMER_KEY = "magma-lh-split-timer-v1";
const SPLIT_MEMO_KEY = "magma-lh-split-memo-v1";

function loadSplitTimerSettings(): TimerSettings {
  try {
    const raw = localStorage.getItem(SPLIT_TIMER_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<TimerSettings>;
      return {
        mode: p.mode === "elapsed" ? "elapsed" : "wandoro",
        initialSec:
          typeof p.initialSec === "number" && p.initialSec > 0
            ? p.initialSec
            : 3600,
        muted: Boolean(p.muted),
        volume:
          typeof p.volume === "number"
            ? Math.max(0, Math.min(100, p.volume))
            : 12,
      };
    }
  } catch {
    // ignore
  }
  return { mode: "wandoro", initialSec: 3600, muted: true, volume: 12 };
}

export function SplitViewMode({
  config,
  onChangeTheme,
  onOpenHelp,
  onExit,
}: SplitViewModeProps) {
  const theme = THEMES[config.themeIdx % THEMES.length] ?? THEMES[0];

  const [settings, setSettings] = useState<TimerSettings>(() =>
    loadSplitTimerSettings()
  );
  const [timerSec, setTimerSec] = useState(() => loadSplitTimerSettings().initialSec);
  const [running, setRunning] = useState(false);
  const [flashing, setFlashing] = useState(false);
  const [customMin, setCustomMin] = useState(
    String(Math.floor(settings.initialSec / 60))
  );
  const [sheetTab, setSheetTab] = useState<"custom" | "standard">("custom");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [memo, setMemo] = useState(() => {
    try {
      return localStorage.getItem(SPLIT_MEMO_KEY) || "";
    } catch {
      return "";
    }
  });
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const flashRef = useRef<number | null>(null);
  const statusRef = useRef<number | null>(null);

  const notify = (msg: string) => {
    setStatusNote(msg);
    if (statusRef.current) window.clearTimeout(statusRef.current);
    statusRef.current = window.setTimeout(() => setStatusNote(null), 2000);
  };

  useEffect(() => {
    try {
      localStorage.setItem(SPLIT_TIMER_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(SPLIT_MEMO_KEY, memo);
    } catch {
      // ignore
    }
  }, [memo]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => {
        if (settings.mode === "wandoro") {
          if (prev > 1) return prev - 1;
          if (prev === 1) {
            setRunning(false);
            setFlashing(true);
            if (!settings.muted && settings.volume > 0) {
              playTimerChime(settings.volume);
            }
            notify("終了しました！（00:00）");
            if (flashRef.current) window.clearTimeout(flashRef.current);
            flashRef.current = window.setTimeout(() => setFlashing(false), 3800);
            return 0;
          }
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, settings.mode, settings.muted, settings.volume]);

  const mins = Math.floor(timerSec / 60);
  const secs = timerSec % 60;
  const formatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const isSilent = settings.muted || settings.volume <= 0;

  const configuredShortcuts = config.slots.filter(
    (s): s is NonNullable<typeof s> => Boolean(s)
  );

  const handleCopyKey = async (keyHint: string, label: string) => {
    try {
      await navigator.clipboard.writeText(keyHint);
    } catch {
      // ignore clipboard errors on restricted browsers
    }
    setCopiedKey(keyHint + label);
    notify(`「${label}」のキー: ${keyHint}`);
    window.setTimeout(() => setCopiedKey(null), 1200);
  };

  const applyPresetMin = (min: number) => {
    const s = min * 60;
    setSettings((prev) => ({ ...prev, mode: "wandoro", initialSec: s }));
    setTimerSec(s);
    setCustomMin(String(min));
    setRunning(false);
    setFlashing(false);
  };

  const applyMode = (mode: TimerMode) => {
    setSettings((prev) => ({ ...prev, mode }));
    setRunning(false);
    setFlashing(false);
    if (mode === "elapsed") setTimerSec(0);
    else setTimerSec(settings.initialSec);
  };

  const workflowSteps = [
    { id: "rough", label: "下描き・構図" },
    { id: "flip", label: "左右反転で確認" },
    { id: "line", label: "主線" },
    { id: "paint", label: "塗り・仕上げ" },
  ];

  return (
    <div
      className={`min-h-screen transition-colors ${
        flashing ? "bg-red-500/20 animate-lh-flash" : "bg-slate-50"
      }`}
    >
      <div className="mx-auto max-w-[540px] px-3 py-3 flex flex-col gap-3">
        {/* Top Bar */}
        <header
          className="rounded-2xl px-3 py-2 text-white flex items-center justify-between gap-2 shadow-sm"
          style={{ backgroundColor: theme.bar }}
        >
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 rounded-full bg-white/25 px-2.5 py-1 text-[12px] font-semibold hover:bg-white/35 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>登録画面</span>
          </button>

          <div className="flex items-center gap-1.5">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTheme(t.id)}
                aria-label={`${t.name}テーマ`}
                className={`h-4 w-4 rounded-full cursor-pointer ${
                  t.id === config.themeIdx
                    ? "border-2 border-white"
                    : "border border-white/70"
                }`}
                style={{ backgroundColor: t.dot }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenHelp}
            className="inline-flex items-center gap-1 rounded-full bg-white/25 px-2.5 py-1 text-[12px] font-semibold hover:bg-white/35 transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>図解</span>
          </button>
        </header>

        {/* Quiet status strip */}
        {statusNote && (
          <div className="rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-center text-[12px] font-semibold text-blue-700 shadow-sm">
            {statusNote}
          </div>
        )}

        {/* Brief explanation tailored for school tablets */}
        <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-[12px] leading-relaxed text-slate-700">
          <strong className="text-slate-900">学タブ向け 2画面用モード：</strong>
          iPad の Split View / Slide Over や Chromebook の画面分割で、Magma の横に置いて使えます（ブックマークレット禁止端末でも動作します）。
        </div>

        {/* Big Glanceable Timer Card */}
        <section
          className="rounded-2xl border bg-white p-4 flex flex-col gap-3 shadow-sm"
          style={{ borderColor: theme.border }}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyMode("wandoro")}
                className={`h-7 rounded-lg px-2.5 text-[11.5px] font-semibold cursor-pointer whitespace-nowrap ${
                  settings.mode === "wandoro"
                    ? "bg-blue-100 text-blue-800"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                カウントダウン
              </button>
              <button
                type="button"
                onClick={() => applyMode("elapsed")}
                className={`h-7 rounded-lg px-2.5 text-[11.5px] font-semibold cursor-pointer whitespace-nowrap ${
                  settings.mode === "elapsed"
                    ? "bg-blue-100 text-blue-800"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                カウントアップ
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (isSilent) {
                  setSettings((prev) => ({
                    ...prev,
                    muted: false,
                    volume: prev.volume === 0 ? 12 : prev.volume,
                  }));
                } else {
                  setSettings((prev) => ({ ...prev, muted: true }));
                }
              }}
              className={`h-7 inline-flex items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                isSilent
                  ? "border-amber-300 bg-amber-50 text-amber-900"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              {isSilent ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              <span>{isSilent ? "無音（点滅のみ）" : "音あり"}</span>
            </button>
          </div>

          <div
            className={`text-center font-mono-code font-bold tabular-nums leading-none py-3 rounded-xl ${
              flashing ? "bg-red-500 text-white" : "text-slate-900"
            }`}
            style={{
              fontSize: "clamp(2.75rem, 12vw, 4.25rem)",
              backgroundColor: flashing ? undefined : theme.tint,
              color: flashing ? "#ffffff" : theme.text,
            }}
          >
            {formatted}
          </div>

          {/* Primary Play / Reset */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (settings.mode === "wandoro" && timerSec === 0) {
                  setTimerSec(settings.initialSec);
                  setRunning(true);
                } else {
                  setRunning((v) => !v);
                }
                setFlashing(false);
              }}
              className="h-11 flex-1 rounded-xl text-[14px] font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: theme.bar }}
            >
              {running ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              <span>{running ? "一時停止" : "スタート"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setFlashing(false);
                setTimerSec(
                  settings.mode === "wandoro" ? settings.initialSec : 0
                );
              }}
              className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-[13px] font-semibold text-slate-700 inline-flex items-center gap-1 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>リセット</span>
            </button>
          </div>

          {settings.mode === "wandoro" && (
            <div className="flex flex-col gap-2 pt-1">
              <div className="grid grid-cols-4 gap-1.5">
                {[60, 30, 15, 5].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => applyPresetMin(m)}
                    className="h-8 rounded-lg border border-slate-200 bg-white text-[12px] font-semibold text-slate-800 hover:bg-slate-50 tabular-nums cursor-pointer"
                  >
                    {m}分
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={customMin}
                  onChange={(e) => setCustomMin(e.target.value)}
                  aria-label="分指定"
                  className="h-8 w-20 rounded-lg border border-slate-300 px-2 text-center text-xs tabular-nums"
                />
                <span className="text-xs text-slate-600">分</span>
                <button
                  type="button"
                  onClick={() => {
                    const n = Math.max(
                      1,
                      Math.min(999, parseInt(customMin || "60", 10) || 60)
                    );
                    applyPresetMin(n);
                  }}
                  className="h-8 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                >
                  セット
                </button>
                <div className="flex-1" />
                <button
                  type="button"
                  onClick={() => {
                    if (isSilent) {
                      setFlashing(true);
                      notify("無音モード：画面点滅で通知します");
                      if (flashRef.current) window.clearTimeout(flashRef.current);
                      flashRef.current = window.setTimeout(
                        () => setFlashing(false),
                        1200
                      );
                    } else {
                      playTimerChime(settings.volume);
                      notify(`音量 ${settings.volume}% でテスト鳴らし`);
                    }
                  }}
                  className="h-8 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  <Bell className="h-3.5 w-3.5" />
                  <span>テスト</span>
                </button>
              </div>
            </div>
          )}

          {/* Volume Slider */}
          <div className="flex items-center gap-2 pt-1 border-t border-slate-100 text-[11px] text-slate-600">
            <span className="shrink-0">音量</span>
            <input
              type="range"
              min={0}
              max={100}
              value={settings.muted ? 0 : settings.volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setSettings((prev) => ({
                  ...prev,
                  volume: v,
                  muted: v === 0,
                }));
              }}
              aria-label="チャイム音量"
              className="flex-1 accent-blue-500 cursor-pointer"
            />
            <span className="shrink-0 font-semibold text-blue-700 tabular-nums">
              {getVolumeLabel(settings.volume, settings.muted)}
            </span>
          </div>
        </section>

        {/* Shortcut Cheat-Sheet */}
        <section
          className="rounded-2xl border bg-white p-3.5 flex flex-col gap-2.5 shadow-sm"
          style={{ borderColor: theme.border }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13.5px] font-semibold text-slate-900">
              ショートカット早見表
            </h2>
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setSheetTab("custom")}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  sheetTab === "custom"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                自分の配置
              </button>
              <button
                type="button"
                onClick={() => setSheetTab("standard")}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  sheetTab === "standard"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Magma標準
              </button>
            </div>
          </div>

          {sheetTab === "custom" ? (
            <div className="grid grid-cols-2 gap-2">
              {configuredShortcuts.map((slot, i) => {
                const isCopied = copiedKey === slot.keyHint + slot.label;
                return (
                  <button
                    key={`${slot.id}-${i}`}
                    type="button"
                    onClick={() => handleCopyKey(slot.keyHint, slot.label)}
                    className="rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 text-left transition-colors hover:bg-slate-50 cursor-pointer"
                    style={{ borderColor: theme.border }}
                  >
                    <span className="text-[12.5px] font-semibold text-slate-800 truncate">
                      {slot.label}
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0 font-mono-code text-[11.5px] font-bold text-blue-700">
                      {isCopied ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3 opacity-50" />
                      )}
                      {slot.keyHint}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleCopyKey("] / [", "ブラシ太さ")}
                className="rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 text-left transition-colors hover:bg-slate-50 cursor-pointer"
                style={{
                  borderColor: theme.border,
                  backgroundColor: theme.tint,
                }}
              >
                <span className="text-[12.5px] font-semibold text-slate-800">
                  ブラシ太さ
                </span>
                <span className="font-mono-code text-[11.5px] font-bold text-blue-700">
                  ] / [
                </span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {PRESET_ORDER.map((id) => {
                const p = PRESET_MAP[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleCopyKey(p.keyHint, p.label)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <span className="text-[12px] text-slate-800 truncate">
                      {p.label}
                    </span>
                    <span className="font-mono-code text-[11px] font-bold text-blue-700 shrink-0">
                      {p.keyHint}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <p className="text-[10.5px] text-slate-500">
            外付けキーボード併用時は、必ず「半角英数（IMEオフ）」で押してください。
          </p>
        </section>

        {/* Quick Art Jam Theme Memo & Checklist */}
        <section className="rounded-2xl border border-slate-200 bg-white p-3.5 flex flex-col gap-2.5 shadow-sm">
          <div className="text-[13px] font-semibold text-slate-900">
            お題メモ ＆ 進行チェック
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {workflowSteps.map((st) => {
              const checked = Boolean(checkedSteps[st.id]);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() =>
                    setCheckedSteps((prev) => ({
                      ...prev,
                      [st.id]: !prev[st.id],
                    }))
                  }
                  className={`h-8 rounded-lg border px-2 text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer text-left ${
                    checked
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800 line-through"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Check
                    className={`h-3.5 w-3.5 shrink-0 ${
                      checked ? "opacity-100" : "opacity-25"
                    }`}
                  />
                  <span className="truncate">{st.label}</span>
                </button>
              );
            })}
          </div>
          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="ワンドロのお題・使いたい色・注意点などをメモ（自動保存）"
            className="h-16 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-[12px] text-slate-800 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </section>
      </div>
    </div>
  );
}
