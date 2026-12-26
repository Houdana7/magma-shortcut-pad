import {
  GUIDE_PAGES,
  LAYOUT_TEMPLATES,
  PRESET_MAP,
  PRESET_ORDER,
  THEMES,
} from "../data/presets";
import { DeviceConfig } from "../types/device";
import {
  buildBookmarkletCode,
  buildCompactBookmarkletCode,
  buildLoaderBookmarkletCode,
  DEFAULT_CLOUDFLARE_URL,
  normalizeBaseUrl,
} from "./bookmarklet";
import { renderHelpDiagramSvg } from "./guideDiagrams";
import { encodeM1 } from "./m1Codec";

function escHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Generates a fully self-contained, Cloudflare Workers/Pages ready single-file index.html containing:
 * - Page background customizer
 * - Bookmarklet mode switcher: 短縮版 / 標準版 / Cloudflare 1行ローダー
 * - OS-specific guide tabs (iPad 学タブ / Chromebook / PC / Windows)
 * - School-tablet Split View Mode (also accessible directly via ?mode=split)
 * - Full interactive floating device (DnD swap, row/col resize + shrink confirm, 3 templates,
 *   silent/chime timer, M1 share code import/export)
 * - All 12 SVG-illustrated help pages embedded inline
 */
export function buildStandaloneHtml(
  config: DeviceConfig,
  bgColor: string,
  hostUrl: string = DEFAULT_CLOUDFLARE_URL
): string {
  const cleanHost = normalizeBaseUrl(hostUrl);
  const spellFull = buildBookmarkletCode(config, `${cleanHost}/help.html`);
  const spellShort = buildCompactBookmarkletCode(config);
  const spellLoader = buildLoaderBookmarkletCode(cleanHost);
  const m1 = encodeM1(config);
  const safeBg = /^#[0-9a-fA-F]{6}$/.test(bgColor)
    ? bgColor.toLowerCase()
    : "#ffffff";

  const diagramsMap: Record<string, string> = {};
  for (const p of GUIDE_PAGES) {
    diagramsMap[p.diagramId] = renderHelpDiagramSvg(p.diagramId, p);
  }

  const presetOptions = PRESET_ORDER.map((k) => {
    const p = PRESET_MAP[k];
    return `<option value="${k}">${escHtml(p.label)} (${escHtml(p.keyHint)})</option>`;
  }).join("");

  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Magma 左手デバイス 簡単登録&amp;徹底図解ガイド (v9) - by Houdana✦</title>
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0;
    background: ${safeBg}; color: #1f2937;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif;
    line-height: 1.55;
    transition: background-color 0.15s ease, color 0.15s ease;
  }
  .hidden { display: none !important; }
  .page-wrap { max-width: 780px; margin: 0 auto; padding: 16px; display: flex; flex-direction: column; gap: 14px; }
  .split-wrap { max-width: 540px; margin: 0 auto; padding: 12px; display: flex; flex-direction: column; gap: 12px; }
  .card { background: #fff; color: #1f2937; border: 1px solid #dbeafe; border-radius: 16px; padding: 16px; box-shadow: 0 1px 2px rgba(15,23,42,0.03); }
  .bg-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 8px 14px; }
  .swatch { width: 24px; height: 24px; border-radius: 999px; border: 1.5px solid #cbd5e1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; padding: 0; }
  .swatch.active { outline: 2px solid #3b82f6; outline-offset: 1px; }
  .btn-xs { height: 26px; padding: 0 9px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; color: #1f2937; font-size: 11px; font-weight: 600; cursor: pointer; }
  .btn-xs:hover { background: #f1f5f9; }
  .btn-xs.active { background: #dbeafe; border-color: #60a5fa; color: #1d4ed8; }
  .tab-bar { display: inline-flex; gap: 3px; background: #f1f5f9; padding: 3px; border-radius: 9px; flex-wrap: wrap; }
  .tab-btn { border: none; background: transparent; color: #475569; padding: 4px 10px; border-radius: 7px; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }
  .tab-btn.active { background: #fff; color: #1d4ed8; box-shadow: 0 1px 2px rgba(15,23,42,0.08); }
  .primary-drag-btn { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; height: 44px; border-radius: 12px; background: #3b82f6; color: #fff; text-decoration: none; font-size: 14px; font-weight: 600; margin-bottom: 10px; }
  .primary-drag-btn:hover { background: #2563eb; }
  .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  @media (max-width: 560px) { .grid-2, .grid-3 { grid-template-columns: 1fr; } }
  .btn-outline { height: 36px; border-radius: 10px; border: 1px solid #bfdbfe; background: #fff; color: #1557b0; font-size: 12px; font-weight: 600; cursor: pointer; padding: 0 10px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; text-decoration: none; }
  .btn-outline:hover { background: #eff6ff; }
  .btn-launch { background: #eff6ff; border-color: #60a5fa; color: #1d4ed8; }
  .btn-amber { background: #fffbeb; border-color: #fcd34d; color: #92400e; }
  .spell-box { display: none; width: 100%; height: 82px; margin-top: 10px; border-radius: 10px; border: 1px solid #bfdbfe; background: #f8fafc; padding: 8px 10px; font-family: ui-monospace, monospace; font-size: 11px; color: #1f2937; resize: none; }
  .spell-box.show { display: block; }
  .toast-badge { display: none; background: #eff6ff; color: #1557b0; border: 1px solid #bfdbfe; border-radius: 999px; padding: 2px 10px; font-size: 11px; font-weight: 600; }
  .toast-badge.show { display: inline-block; }
  .note-box { background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 10px 12px; font-size: 11.5px; color: #78350f; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
  .split-clock { text-align: center; font-family: ui-monospace, monospace; font-size: clamp(2.8rem, 12vw, 4.2rem); font-weight: 700; font-variant-numeric: tabular-nums; padding: 14px 8px; border-radius: 14px; background: #eef4ff; color: #1d4ed8; }
  .split-clock.flash { background: #ef4444; color: #fff; animation: lhPulse 0.7s infinite; }
  .shortcut-chip { border: 1px solid #93c5fd; background: #fff; border-radius: 11px; padding: 8px 10px; display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 12px; font-weight: 600; }
  .shortcut-chip code { font-family: ui-monospace, monospace; color: #1d4ed8; font-size: 11.5px; }
  .lh-stage { position: fixed; top: 16px; left: 16px; z-index: 99999; display: none; align-items: flex-start; gap: 12px; user-select: none; }
  .lh-stage.open { display: flex; }
  .lh-stage.dock-left { flex-direction: row-reverse; }
  .lh-device-wrap { display: flex; flex-direction: column; align-items: center; flex-shrink: 0; }
  .lh-device { position: relative; background: #fff; border: 1px solid #dbeafe; border-radius: 16px; box-shadow: 0 10px 28px rgba(15,23,42,0.14); overflow: hidden; }
  .lh-header { padding: 7px 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: grab; touch-action: none; }
  .lh-header-left, .lh-header-right { display: flex; align-items: center; gap: 5px; }
  .theme-dot { width: 14px; height: 14px; border-radius: 999px; cursor: pointer; border: 1.5px solid rgba(255,255,255,0.75); }
  .theme-dot.active { border: 2px solid #fff; }
  .timer-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; background: rgba(255,255,255,0.25); color: #fff; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; cursor: pointer; }
  .timer-pill.paused { background: rgba(15,23,42,0.35); }
  .timer-pill.flash { background: #ef4444; animation: lhPulse 0.7s infinite; }
  @keyframes lhPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
  .hdr-btn { height: 22px; min-width: 22px; padding: 0 7px; border: none; border-radius: 999px; background: rgba(255,255,255,0.24); color: #fff; font-size: 11px; font-weight: 600; cursor: pointer; }
  .hdr-btn.active { background: rgba(255,255,255,0.44); }
  .lh-body { padding: 10px; background: #fff; }
  .lh-body.hidden { display: none; }
  .lh-grid { display: grid; gap: 8px; }
  .lh-key { border-radius: 12px; border: 1px solid #93c5fd; background: #fff; padding: 6px 4px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; cursor: pointer; }
  .lh-empty { border-radius: 12px; background: #f5f6f8; border: 1px dashed #cbd5e1; display: flex; align-items: center; justify-content: center; color: #9ca3af; font-size: 12px; cursor: pointer; }
  .lh-size-card { border-radius: 12px; border: 1px solid #93c5fd; background: #fff; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; }
  .lh-size-top { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 8px 4px 4px; cursor: pointer; }
  .lh-size-bot { display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 12px; font-weight: 600; color: #374151; }
  .lh-edit-bar { border-top: 1px solid #dbeafe; background: #f8fbff; padding: 3px 6px; display: none; align-items: center; justify-content: space-between; gap: 4px; flex-wrap: nowrap; }
  .lh-edit-bar.show { display: flex; }
  .mini-grp { display: inline-flex; align-items: center; gap: 2px; border: 1px solid #dbeafe; background: #fff; border-radius: 4px; padding: 0 3px; height: 18px; font-size: 10px; font-weight: 600; color: #1f2937; }
  .mini-btn { width: 15px; height: 15px; padding: 0; border: none; border-radius: 999px; background: #eff6ff; color: #1557b0; font-size: 10px; font-weight: 700; cursor: pointer; }
  .mini-act { height: 18px; padding: 0 5px; border-radius: 4px; border: 1px solid #bfdbfe; background: #fff; color: #1557b0; font-size: 10px; font-weight: 600; cursor: pointer; }
  .mini-act.danger { border-color: #fecaca; color: #dc2626; }
  .shrink-bar { border-top: 1px solid #fecaca; background: #fef2f2; color: #991b1b; padding: 6px 8px; display: none; align-items: center; justify-content: space-between; gap: 6px; font-size: 11px; }
  .shrink-bar.show { display: flex; }
  .resize-grip { position: absolute; right: 0; bottom: 0; width: 18px; height: 18px; cursor: nwse-resize; display: flex; align-items: flex-end; justify-content: flex-end; padding: 3px; touch-action: none; }
  .lh-status-pill { margin-top: 6px; background: #fff; color: #1557b0; border: 1px solid #bfdbfe; border-radius: 999px; padding: 2px 10px; font-size: 11px; font-weight: 600; box-shadow: 0 2px 6px rgba(15,23,42,0.08); display: none; }
  .lh-status-pill.show { display: inline-block; }
  .side-card { width: 280px; max-width: 90vw; background: #fff; color: #1f2937; border: 1px solid #93c5fd; border-radius: 16px; padding: 12px; box-shadow: 0 10px 25px rgba(15,23,42,0.14); display: none; flex-direction: column; gap: 8px; font-size: 12px; }
  .side-card.show { display: flex; }
  .side-hdr { display: flex; align-items: center; justify-content: space-between; font-weight: 600; color: #1557b0; }
  .side-close { width: 22px; height: 22px; border: none; border-radius: 6px; background: #f1f5f9; cursor: pointer; font-weight: 700; }
  .side-input, .side-select { width: 100%; height: 30px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; color: #1f2937; padding: 0 8px; font-size: 12px; }
  .row-between { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
  .help-panel { width: 500px; max-width: 92vw; background: #1e293b; color: #fff; border: 1px solid #334155; border-radius: 16px; padding: 16px; box-shadow: 0 14px 34px rgba(15,23,42,0.28); display: none; flex-direction: column; gap: 10px; }
  .help-panel.show { display: flex; }
  .help-white-box { background: #fff; color: #1f2937; border-radius: 14px; padding: 10px 12px; }
  .help-step { margin-bottom: 8px; }
  .help-step-h { font-size: 12.5px; font-weight: 700; color: #1557b0; }
  .help-step-d { font-size: 11.5px; color: #1f2937; padding-left: 14px; margin-top: 2px; }
  .help-tip { margin-top: 8px; padding-top: 8px; border-top: 1px solid #e2e8f0; font-size: 11.5px; font-weight: 600; }
  .help-pager { display: flex; align-items: center; justify-content: center; gap: 5px; flex-wrap: wrap; }
  .page-dot { width: 26px; height: 26px; border-radius: 999px; border: none; background: #334155; color: #cbd5e1; font-size: 11.5px; font-weight: 700; cursor: pointer; }
  .page-dot.active { background: #3b82f6; color: #fff; }
</style>
</head>
<body>

<!-- MAIN REGISTRATION PAGE -->
<div id="main-view" class="page-wrap">
  <div class="card bg-bar">
    <div style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;">
      <span>背景色カスタマイズ</span>
      <span id="bg-hex-label" style="font-family:monospace;font-size:11px;color:#4b5563;">${safeBg}</span>
    </div>
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
      <button type="button" class="swatch" data-bg="#ffffff" style="background:#ffffff;color:#1557b0;"></button>
      <button type="button" class="swatch" data-bg="#eff6ff" style="background:#eff6ff;color:#1557b0;"></button>
      <button type="button" class="swatch" data-bg="#fdf2f8" style="background:#fdf2f8;color:#1557b0;"></button>
      <button type="button" class="swatch" data-bg="#fefce8" style="background:#fefce8;color:#1557b0;"></button>
      <button type="button" class="swatch" data-bg="#1e293b" style="background:#1e293b;color:#ffffff;"></button>
      <input type="color" id="bg-color-picker" value="${safeBg}" aria-label="背景色ピッカー">
      <button type="button" class="btn-xs" id="bg-reset-btn">リセット</button>
    </div>
  </div>

  <div class="card">
    <div class="row-between" style="margin-bottom:6px;">
      <div style="font-size:18px;font-weight:600;">Magma 左手デバイス</div>
      <span id="landing-toast" class="toast-badge"></span>
    </div>
    <p style="font-size:12px;color:#374151;margin:0 0 10px;">PCの方は下の青いボタンをブックマークバーへドラッグ。学タブ・iPadの方は「短縮版」または「2画面用モード」をご利用ください。</p>

    <a id="bookmarklet-link" class="primary-drag-btn" href="${escHtml(spellFull)}">Magma左手デバイス</a>

    <!-- Bookmarklet variant selector -->
    <div class="row-between" style="margin-bottom:8px;">
      <div class="tab-bar" role="tablist">
        <button type="button" class="tab-btn active" data-spell="short">短縮版（学タブ推奨）</button>
        <button type="button" class="tab-btn" data-spell="full">標準版（高機能）</button>
        <button type="button" class="tab-btn" data-spell="loader">1行ローダー（CF用）</button>
      </div>
      <span id="spell-len-label" style="font-size:11px;color:#64748b;font-family:monospace;"></span>
    </div>

    <div class="grid-2" style="margin-bottom:10px;">
      <button type="button" class="btn-outline" id="copy-spell-btn">呪文をワンタップコピー</button>
      <button type="button" class="btn-outline" id="toggle-spell-btn">呪文を直接表示</button>
    </div>
    <textarea id="spell-textarea" class="spell-box" readonly>${escHtml(spellShort)}</textarea>

    <div class="grid-3">
      <button type="button" class="btn-outline btn-launch" id="launch-device-btn">▶ 動作テスト</button>
      <button type="button" class="btn-outline btn-amber" id="open-split-btn">2画面用（学タブ）</button>
      <button type="button" class="btn-outline" id="open-help-direct-btn">全12ページ図解</button>
    </div>
  </div>

  <!-- OS-Specific Registration Guide Tabs -->
  <div class="card">
    <div class="row-between" style="margin-bottom:10px;">
      <div style="font-size:14px;font-weight:600;color:#1557b0;">端末別の登録から起動までの使い方</div>
      <div class="tab-bar">
        <button type="button" class="tab-btn active" data-os="ipad">iPad / 学タブ</button>
        <button type="button" class="tab-btn" data-os="chromebook">Chromebook</button>
        <button type="button" class="tab-btn" data-os="pc">PC</button>
        <button type="button" class="tab-btn" data-os="windows">Windows</button>
      </div>
    </div>
    <div id="os-guide-body" style="font-size:12px;"></div>
  </div>

  <div class="card">
    <div style="font-size:14px;font-weight:600;color:#1f2937;margin-bottom:6px;">ご利用上の注意</div>
    <ul style="margin:0;padding-left:18px;font-size:12px;display:flex;flex-direction:column;gap:4px;">
      <li>「新しいタブ」や「検索画面」では動きません。必ず Magma のキャンバス画面で起動してください。</li>
      <li>キーが反応しない時はキーボードが「半角英数（IMEオフ）」か確認してください。</li>
      <li>1行ローダー版を使う場合は Cloudflare に <code>pad.js</code> も同じ場所へアップロードしてください。</li>
      <li>学タブで <code>javascript:</code> が禁止されている場合は「2画面用（学タブ）」モードをご利用ください。</li>
    </ul>
  </div>

  <div class="card" style="text-align:center;">
    <div style="font-size:14px;font-weight:600;color:#1557b0;margin-bottom:6px;">使ってよかったら Houdana✦ をフォロー！</div>
    <div class="grid-2" style="margin-top:8px;">
      <a class="btn-outline" style="background:#3b82f6;color:#fff;border:none;" href="https://magma.com/artist/eieieo/gallery" target="_blank" rel="noopener noreferrer">Magmaで Houdana✦ をフォローする ↗</a>
      <a class="btn-outline" style="background:#0ea5e9;color:#fff;border:none;" href="https://booth.pm/" target="_blank" rel="noopener noreferrer">BOOTHショップを見る ↗</a>
    </div>
    <div style="font-size:11px;color:#4b5563;margin-top:8px;">ギャラリーURL：https://magma.com/artist/eieieo/gallery ／ by Houdana✦</div>
  </div>
</div>

<!-- SCHOOL TABLET SPLIT VIEW COMPANION MODE (?mode=split) -->
<div id="split-view" class="split-wrap hidden">
  <div id="split-hdr" class="card" style="background:#659df6;color:#fff;border:none;padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
    <button type="button" id="split-back-btn" class="hdr-btn" style="padding:0 10px;">← 登録画面</button>
    <span style="font-size:12px;font-weight:600;">2画面用コンパニオン</span>
    <button type="button" id="split-help-btn" class="hdr-btn" style="padding:0 10px;">図解</button>
  </div>
  <div class="card" style="font-size:11.5px;color:#334155;padding:10px 12px;">
    iPad の Split View / Slide Over や Chromebook の2画面分割で Magma の横に置いて使えます（ブックマークレット禁止端末でも動作）。
  </div>
  <div class="card" style="display:flex;flex-direction:column;gap:10px;">
    <div class="row-between">
      <div class="tab-bar">
        <button type="button" class="tab-btn active" id="sp-mode-down">カウントダウン</button>
        <button type="button" class="tab-btn" id="sp-mode-up">カウントアップ</button>
      </div>
      <button type="button" class="btn-xs" id="sp-mute-btn">無音（点滅のみ）</button>
    </div>
    <div id="sp-clock" class="split-clock">60:00</div>
    <div style="display:flex;gap:8px;">
      <button type="button" id="sp-toggle-btn" class="primary-drag-btn" style="margin:0;flex:1;height:42px;">スタート</button>
      <button type="button" id="sp-reset-btn" class="btn-outline" style="height:42px;padding:0 16px;">リセット</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">
      <button type="button" class="btn-xs sp-pre" data-min="60">60分</button>
      <button type="button" class="btn-xs sp-pre" data-min="30">30分</button>
      <button type="button" class="btn-xs sp-pre" data-min="15">15分</button>
      <button type="button" class="btn-xs sp-pre" data-min="5">5分</button>
    </div>
    <div class="row-between" style="font-size:11px;">
      <span>音量</span>
      <input type="range" id="sp-vol" min="0" max="100" value="12" style="flex:1;">
      <span id="sp-vol-lbl">0%（無音）</span>
      <button type="button" class="btn-xs" id="sp-test-btn">テスト</button>
    </div>
  </div>
  <div class="card">
    <div style="font-size:13px;font-weight:600;margin-bottom:8px;">ショートカット早見表</div>
    <div id="sp-shortcuts" class="grid-2" style="gap:6px;"></div>
  </div>
  <div class="card">
    <div style="font-size:13px;font-weight:600;margin-bottom:6px;">お題メモ（自動保存）</div>
    <textarea id="sp-memo" class="side-input" style="height:70px;padding:8px;resize:none;" placeholder="ワンドロのお題・使いたい色・注意点などをメモ"></textarea>
  </div>
</div>

<!-- FLOATING INTERACTIVE DEVICE -->
<div id="lh-stage" class="lh-stage">
  <div class="lh-device-wrap">
    <div id="lh-device" class="lh-device">
      <div id="lh-header" class="lh-header">
        <div class="lh-header-left">
          <span class="theme-dot" data-theme="0" style="background:#659df6;"></span>
          <span class="theme-dot" data-theme="1" style="background:#f472b6;"></span>
          <span class="theme-dot" data-theme="2" style="background:#4ade80;"></span>
          <span class="theme-dot" data-theme="3" style="background:#a78bfa;"></span>
          <span id="lh-timer-pill" class="timer-pill">⏱ <span id="lh-timer-text">60:00</span></span>
        </div>
        <div class="lh-header-right">
          <button type="button" id="lh-help-btn" class="hdr-btn">？</button>
          <button type="button" id="lh-edit-btn" class="hdr-btn">編集</button>
          <button type="button" id="lh-min-btn" class="hdr-btn">－</button>
          <button type="button" id="lh-close-btn" class="hdr-btn">×</button>
        </div>
      </div>
      <div id="lh-body" class="lh-body"><div id="lh-grid" class="lh-grid"></div></div>
      <div id="lh-shrink-bar" class="shrink-bar">
        <span id="shrink-msg"></span>
        <div style="display:flex;gap:4px;">
          <button type="button" class="mini-act danger" id="shrink-confirm-btn">縮小する</button>
          <button type="button" class="mini-act" id="shrink-cancel-btn">中止</button>
        </div>
      </div>
      <div id="lh-edit-bar" class="lh-edit-bar">
        <div style="display:flex;align-items:center;gap:2px;">
          <span class="mini-grp">行<span id="lbl-rows">2</span><button type="button" class="mini-btn" id="row-dec">-</button><button type="button" class="mini-btn" id="row-inc">+</button></span>
          <span class="mini-grp">列<span id="lbl-cols">2</span><button type="button" class="mini-btn" id="col-dec">-</button><button type="button" class="mini-btn" id="col-inc">+</button></span>
          <span class="mini-grp"><span id="lbl-scale">100%</span><button type="button" class="mini-btn" id="scale-dec">-</button><button type="button" class="mini-btn" id="scale-inc">+</button></span>
        </div>
        <div style="display:flex;gap:2px;">
          <button type="button" class="mini-act" id="share-open-btn">共有</button>
          <button type="button" class="mini-act danger" id="reset-dev-btn">初期化</button>
        </div>
      </div>
      <div id="lh-resize-grip" class="resize-grip"><svg width="11" height="11" viewBox="0 0 11 11" style="color:#659df6;"><path d="M10 2L2 10M10 6L6 10" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg></div>
    </div>
    <div id="lh-status-pill" class="lh-status-pill"></div>
  </div>
  <div id="timer-side-card" class="side-card">
    <div class="side-hdr"><span>⏱ ワンドロ・作業タイマー設定</span><button type="button" class="side-close" id="close-timer-card">×</button></div>
    <div class="row-between">
      <button type="button" class="btn-xs" id="timer-mute-btn">無音・点滅のみにする</button>
      <button type="button" class="btn-xs" id="timer-test-btn">テスト鳴らし</button>
    </div>
    <div class="row-between" style="font-size:11px;"><span>終了チャイム音量</span><strong id="timer-vol-label">12%（極小・安心）</strong></div>
    <input type="range" id="timer-vol-slider" min="0" max="100" value="12">
    <div class="grid-2" style="gap:4px;">
      <button type="button" class="btn-xs" id="mode-down-btn">カウントダウン</button>
      <button type="button" class="btn-xs" id="mode-up-btn">カウントアップ</button>
    </div>
    <div id="preset-wrap" style="display:flex;flex-direction:column;gap:6px;">
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;">
        <button type="button" class="btn-xs preset-min" data-min="60">60分</button>
        <button type="button" class="btn-xs preset-min" data-min="30">30分</button>
        <button type="button" class="btn-xs preset-min" data-min="15">15分</button>
        <button type="button" class="btn-xs preset-min" data-min="5">5分</button>
      </div>
      <div class="row-between">
        <input type="number" id="custom-min" class="side-input" value="60" style="text-align:center;"><span>分</span>
        <input type="number" id="custom-sec" class="side-input" value="00" style="text-align:center;"><span>秒</span>
        <button type="button" class="btn-xs" id="apply-timer-btn">セット</button>
      </div>
    </div>
    <div class="row-between">
      <button type="button" class="btn-outline" id="timer-toggle-btn" style="flex:1;height:30px;background:#3b82f6;color:#fff;border:none;">一時停止</button>
      <button type="button" class="btn-outline" id="timer-reset-btn" style="height:30px;">リセット</button>
    </div>
  </div>
  <div id="cell-side-card" class="side-card">
    <div class="side-hdr"><span id="cell-card-title">枠 #1 機能割り当て</span><button type="button" class="side-close" id="close-cell-card">×</button></div>
    <div style="display:flex;flex-direction:column;gap:4px;">
      <div style="font-size:10px;color:#4b5563;font-weight:600;">配置テンプレート一括適用</div>
      <div id="template-list" style="display:flex;flex-direction:column;gap:3px;"></div>
    </div>
    <select id="cell-preset-select" class="side-select">
      <option value="__blank__">空き枠（ブランク）</option>
      ${presetOptions}
      <option value="__custom__">カスタムキー（自由入力）</option>
    </select>
    <input type="text" id="cell-label-input" class="side-input" placeholder="表示名（例: 主線ペン）">
    <input type="text" id="cell-key-input" class="side-input" placeholder="キー（例: Ctrl+Z）">
  </div>
  <div id="share-side-card" class="side-card">
    <div class="side-hdr"><span>M1共有コード（保存・読込）</span><div style="display:flex;gap:4px;"><button type="button" class="btn-xs" id="copy-m1-btn">M1コピー</button><button type="button" class="side-close" id="close-share-card">×</button></div></div>
    <div class="row-between"><input type="text" id="m1-code-input" class="side-input" value="${escHtml(m1)}" style="font-family:monospace;font-size:11px;"><button type="button" class="btn-xs" id="load-m1-btn">読込</button></div>
  </div>
  <div id="help-panel" class="help-panel">
    <div class="row-between" style="align-items:flex-start;">
      <div><h2 id="help-title" style="margin:0;font-size:16px;"></h2><p id="help-sub" style="margin:2px 0 0;font-size:11.5px;color:#94a3b8;"></p></div>
      <button type="button" id="help-close-btn" class="side-close" style="background:#334155;color:#fff;border-radius:999px;">×</button>
    </div>
    <div id="help-diagram-box" class="help-white-box"></div>
    <div id="help-steps-box" class="help-white-box"></div>
    <div id="help-pager" class="help-pager"></div>
  </div>
</div>

<script>
(function(){
  var SPELLS = {
    short: ${JSON.stringify(spellShort)},
    full: ${JSON.stringify(spellFull)},
    loader: ${JSON.stringify(spellLoader)}
  };
  var activeSpell = 'short';
  var GUIDE_PAGES = ${JSON.stringify(GUIDE_PAGES)};
  var DIAGRAMS = ${JSON.stringify(diagramsMap)};
  var PRESET_MAP = ${JSON.stringify(PRESET_MAP)};
  var PRESET_ORDER = ${JSON.stringify(PRESET_ORDER)};
  var TEMPLATES = ${JSON.stringify(LAYOUT_TEMPLATES)};
  var THEMES = ${JSON.stringify(THEMES)};
  var INIT_CFG = ${JSON.stringify(config)};
  var state = {
    rows: INIT_CFG.rows, cols: INIT_CFG.cols, slots: INIT_CFG.slots.slice(),
    sizeCol: INIT_CFG.sizeCol, sizeStartRow: INIT_CFG.sizeStartRow,
    brushSize: null, scale: INIT_CFG.scale, themeIdx: INIT_CFG.themeIdx,
    editMode: false, minimized: false, selectedIdx: 0, guidePage: 0,
    timerMode: 'wandoro', timerInitial: 3600, timerSec: 3600, timerRunning: true, timerMuted: false, timerVol: 12,
    posX: 16, posY: 16, pendingResize: null
  };
  var spState = { mode: 'wandoro', init: 3600, sec: 3600, run: false, muted: true, vol: 12 };
  var dragFromIdx = null;
  function toast(id, msg) { var el = document.getElementById(id); if(!el)return; el.textContent = msg; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(function(){ el.classList.remove('show'); }, 2200); }
  function copyStr(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function(){ toast('landing-toast', label + 'をコピーしました'); toast('lh-status-pill', label + 'をコピーしました'); });
    }
  }
  function applySpell(kind) {
    activeSpell = kind;
    var code = SPELLS[kind] || SPELLS.short;
    document.getElementById('spell-textarea').value = code;
    document.getElementById('bookmarklet-link').href = code;
    document.getElementById('spell-len-label').textContent = code.length.toLocaleString() + ' 文字';
    document.querySelectorAll('[data-spell]').forEach(function(b){ b.classList.toggle('active', b.getAttribute('data-spell') === kind); });
  }
  applySpell('short');
  document.querySelectorAll('[data-spell]').forEach(function(b){ b.onclick = function(){ applySpell(b.getAttribute('data-spell')); }; });

  var OS_GUIDES = {
    ipad: '<ol style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px;"><li>上の呪文で「短縮版」または「1行ローダー版」を選んでコピーします。</li><li>Safari/Chromeで適当なページをお気に入り登録し、長押し→「編集」を開きます。</li><li>URL欄を消して呪文を貼り付け保存。Magmaキャンバスでタップすると出現します。</li></ol><div class="note-box"><span>学タブで <strong>javascript:</strong> が禁止されている場合は「2画面用（学タブ）」モードをご利用ください。</span><button type="button" class="btn-xs" id="go-split-os">2画面用を開く</button></div>',
    chromebook: '<ol style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px;"><li><strong>Ctrl+Shift+B</strong> でブックマークバーを表示します。</li><li>青いボタンをバーへドラッグ（または短縮版を「ページを追加」のURL欄に貼り付け）。</li><li>外付け／内蔵キーボードは<strong>半角英数</strong>で操作してください。</li></ol><div class="note-box"><span>ブックマークレット制限端末では画面分割＋「2画面用（学タブ）」モードが使えます。</span><button type="button" class="btn-xs" id="go-split-os">2画面用を開く</button></div>',
    pc: '<ol style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px;"><li>Windowsは<strong>Ctrl+Shift+B</strong>、Macは<strong>Cmd+Shift+B</strong>でブックマークバーを表示します。</li><li>青いボタン「Magma左手デバイス」をバーへそのままドラッグ＆ドロップします。</li><li>Magmaのキャンバス画面でクリックすると出現します（もう一度押すと閉じます）。</li></ol>',
    windows: '<ol style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px;"><li>Edge/Chromeでお気に入りを1件追加し、編集からURL欄に短縮版呪文を貼り付けます。</li><li>Magmaキャンバス上でタップすると出現します。</li></ol><div class="note-box"><span>スナップ機能（画面分割）で横に2画面用モードを並べても快適です。</span><button type="button" class="btn-xs" id="go-split-os">2画面用を開く</button></div>'
  };
  function renderOsGuide(os) {
    document.getElementById('os-guide-body').innerHTML = OS_GUIDES[os] || OS_GUIDES.ipad;
    document.querySelectorAll('[data-os]').forEach(function(b){ b.classList.toggle('active', b.getAttribute('data-os') === os); });
    var gs = document.getElementById('go-split-os'); if (gs) gs.onclick = function(){ showSplitView(true); };
  }
  renderOsGuide('ipad');
  document.querySelectorAll('[data-os]').forEach(function(b){ b.onclick = function(){ renderOsGuide(b.getAttribute('data-os')); }; });

  function renderSplitShortcuts() {
    var box = document.getElementById('sp-shortcuts'); box.innerHTML = '';
    state.slots.filter(Boolean).forEach(function(s){
      var d = document.createElement('div'); d.className = 'shortcut-chip';
      d.innerHTML = '<span>' + s.label + '</span><code>' + s.keyHint + '</code>';
      box.appendChild(d);
    });
    var sz = document.createElement('div'); sz.className = 'shortcut-chip'; sz.style.background = '#eef4ff';
    sz.innerHTML = '<span>ブラシ太さ</span><code>] / [</code>'; box.appendChild(sz);
  }
  function showSplitView(show) {
    document.getElementById('main-view').classList.toggle('hidden', show);
    document.getElementById('split-view').classList.toggle('hidden', !show);
    if (show) { renderSplitShortcuts(); updSplitClock(); }
  }
  if (location.search.indexOf('mode=split') !== -1) showSplitView(true);
  document.getElementById('open-split-btn').onclick = function(){ showSplitView(true); };
  document.getElementById('split-back-btn').onclick = function(){ showSplitView(false); };
  document.getElementById('split-help-btn').onclick = function(){ openDev(true); };
  function updSplitClock(){
    var c = document.getElementById('sp-clock');
    c.textContent = String(Math.floor(spState.sec/60)).padStart(2,'0')+':'+String(spState.sec%60).padStart(2,'0');
    document.getElementById('sp-toggle-btn').textContent = spState.run ? '一時停止' : 'スタート';
    document.getElementById('sp-mute-btn').textContent = spState.muted || spState.vol<=0 ? '無音（点滅のみ）' : '音あり';
    document.getElementById('sp-vol-lbl').textContent = spState.muted || spState.vol<=0 ? '0%（無音）' : spState.vol+'%';
  }
  setInterval(function(){
    if (!spState.run) return;
    if (spState.mode === 'wandoro') {
      if (spState.sec > 1) spState.sec--;
      else if (spState.sec === 1) {
        spState.sec = 0; spState.run = false;
        var c = document.getElementById('sp-clock'); c.classList.add('flash');
        if (!spState.muted && spState.vol > 0) playChimeCustom(spState.vol);
        setTimeout(function(){ c.classList.remove('flash'); }, 3500);
      }
    } else spState.sec++;
    updSplitClock();
  }, 1000);
  document.getElementById('sp-mode-down').onclick = function(){ spState.mode='wandoro'; spState.run=false; spState.sec=spState.init; this.classList.add('active'); document.getElementById('sp-mode-up').classList.remove('active'); updSplitClock(); };
  document.getElementById('sp-mode-up').onclick = function(){ spState.mode='elapsed'; spState.run=false; spState.sec=0; this.classList.add('active'); document.getElementById('sp-mode-down').classList.remove('active'); updSplitClock(); };
  document.getElementById('sp-toggle-btn').onclick = function(){ if(spState.mode==='wandoro'&&spState.sec===0) spState.sec=spState.init; spState.run=!spState.run; updSplitClock(); };
  document.getElementById('sp-reset-btn').onclick = function(){ spState.run=false; spState.sec=spState.mode==='wandoro'?spState.init:0; document.getElementById('sp-clock').classList.remove('flash'); updSplitClock(); };
  document.querySelectorAll('.sp-pre').forEach(function(b){ b.onclick=function(){ var m=Number(b.getAttribute('data-min')); spState.mode='wandoro'; spState.init=m*60; spState.sec=m*60; spState.run=false; updSplitClock(); }; });
  document.getElementById('sp-mute-btn').onclick = function(){ spState.muted=!spState.muted; if(!spState.muted&&spState.vol===0) spState.vol=12; document.getElementById('sp-vol').value=spState.muted?'0':String(spState.vol); updSplitClock(); };
  document.getElementById('sp-vol').oninput = function(e){ spState.vol=Number(e.target.value); spState.muted=spState.vol===0; updSplitClock(); };
  document.getElementById('sp-test-btn').onclick = function(){ if(spState.muted||spState.vol<=0){ var c=document.getElementById('sp-clock'); c.classList.add('flash'); setTimeout(function(){c.classList.remove('flash');},1200);} else playChimeCustom(spState.vol); };
  try { var sm=localStorage.getItem('magma-lh-sp-memo'); if(sm) document.getElementById('sp-memo').value=sm; } catch(e){}
  document.getElementById('sp-memo').oninput = function(e){ try{ localStorage.setItem('magma-lh-sp-memo', e.target.value); }catch(err){} };

  function applyBg(hex) {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) hex = '#ffffff';
    document.documentElement.style.backgroundColor = hex; document.body.style.backgroundColor = hex;
    document.getElementById('bg-hex-label').textContent = hex; document.getElementById('bg-color-picker').value = hex;
    document.querySelectorAll('.swatch').forEach(function(s){ var a = s.getAttribute('data-bg') === hex; s.classList.toggle('active', a); s.textContent = a ? '✓' : ''; });
  }
  applyBg('${safeBg}');
  document.querySelectorAll('.swatch').forEach(function(s){ s.onclick = function(){ applyBg(s.getAttribute('data-bg')); }; });
  document.getElementById('bg-color-picker').oninput = function(e){ applyBg(e.target.value); };
  document.getElementById('bg-reset-btn').onclick = function(){ applyBg('#ffffff'); };
  document.getElementById('copy-spell-btn').onclick = function(){ copyStr(document.getElementById('spell-textarea').value, '呪文'); };
  document.getElementById('toggle-spell-btn').onclick = function(){ document.getElementById('spell-textarea').classList.toggle('show'); };
  document.getElementById('bookmarklet-link').onclick = function(e){ e.preventDefault(); openDev(false); };
  document.getElementById('launch-device-btn').onclick = function(){ openDev(false); };
  document.getElementById('open-help-direct-btn').onclick = function(){ openDev(true); };

  var tplBox = document.getElementById('template-list');
  TEMPLATES.forEach(function(t){
    var b = document.createElement('button'); b.type='button'; b.className='btn-xs'; b.style.textAlign='left'; b.textContent=t.name;
    b.onclick = function(){ state.rows=t.rows; state.cols=t.cols; state.slots=t.slots.map(function(x){return x?Object.assign({},x):null;}); state.sizeCol=t.sizeCol; state.sizeStartRow=t.sizeStartRow; render(); toast('lh-status-pill', t.name+'を適用しました'); };
    tplBox.appendChild(b);
  });
  function encodeM1() {
    var ps = [];
    for (var i = 0; i < state.rows * state.cols; i++) {
      var it = state.slots[i];
      if (!it || !it.label) { ps.push(-1); continue; }
      var pi = -1;
      for (var j = 0; j < PRESET_ORDER.length; j++) {
        var pid = PRESET_ORDER[j], pm = PRESET_MAP[pid];
        if (pm && it.id === pid && it.label === pm.label && it.keyHint === pm.keyHint && (it.keyCode || '') === (pm.keyCode || '')) { pi = j; break; }
      }
      if (pi >= 0) ps.push(pi);
      else if (it.keyCode) ps.push([it.label, it.keyHint || '', it.keyCode]);
      else ps.push([it.label, it.keyHint || '']);
    }
    var arr = [state.rows, state.cols, state.sizeCol, state.sizeStartRow, state.scale, state.themeIdx].concat(ps);
    var bin = '', bytes = new TextEncoder().encode(JSON.stringify(arr));
    for (var k = 0; k < bytes.length; k++) bin += String.fromCharCode(bytes[k]);
    return 'M1:' + btoa(bin).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  }
  function decodeM1(c) {
    try {
      var nm = String(c || '').trim().replace(/^M1:/i, '').replace(/\\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
      while (nm.length % 4) nm += '=';
      var b = atob(nm), by = new Uint8Array(b.length);
      for (var i = 0; i < b.length; i++) by[i] = b.charCodeAt(i);
      var p = JSON.parse(new TextDecoder().decode(by));
      if (Array.isArray(p) && p.length >= 6) {
        var r = Math.max(1, Math.min(4, Math.round(p[0]))), cl = Math.max(2, Math.min(6, Math.round(p[1]))), sp = Math.min(2, r), sl = [];
        for (var j = 0; j < r * cl; j++) {
          var en = p[6 + j];
          if (typeof en === 'number' && en >= 0) {
            var pid = PRESET_ORDER[en], pm = pid ? PRESET_MAP[pid] : null;
            sl.push(pm ? { id: pid, label: pm.label, keyHint: pm.keyHint, keyCode: pm.keyCode || '' } : null);
          } else if (Array.isArray(en) && typeof en[0] === 'string' && en[0].trim()) {
            sl.push({ id: 'slot-' + j, label: en[0], keyHint: en[1] || '', keyCode: en[2] || '' });
          } else { sl.push(null); }
        }
        state.rows = r; state.cols = cl; state.slots = sl;
        state.sizeCol = typeof p[2] === 'number' ? Math.max(0, Math.min(cl, p[2])) : cl;
        state.sizeStartRow = typeof p[3] === 'number' ? Math.max(0, Math.min(r - sp, p[3])) : 0;
        state.scale = typeof p[4] === 'number' ? Math.max(65, Math.min(160, p[4])) : 100;
        state.themeIdx = typeof p[5] === 'number' ? Math.max(0, Math.min(3, p[5])) : 0;
        return true;
      }
      if (!p || typeof p.r !== 'number' || typeof p.c !== 'number' || !Array.isArray(p.s)) return false;
      state.rows = Math.max(1, Math.min(4, p.r)); state.cols = Math.max(2, Math.min(6, p.c)); state.slots = p.s;
      var sp2 = Math.min(2, state.rows); state.sizeCol = typeof p.sc === 'number' ? Math.max(0, Math.min(state.cols, p.sc)) : state.cols;
      state.sizeStartRow = typeof p.sr === 'number' ? Math.max(0, Math.min(state.rows - sp2, p.sr)) : 0;
      state.scale = typeof p.z === 'number' ? Math.max(65, Math.min(160, p.z)) : 100;
      state.themeIdx = typeof p.t === 'number' ? Math.max(0, Math.min(3, p.t)) : 0;
      return true;
    } catch(e) { return false; }
  }
  function requestResize(nr, nc) {
    nr=Math.max(1,Math.min(4,nr)); nc=Math.max(2,Math.min(6,nc));
    if (nr===state.rows && nc===state.cols) return;
    var ns=new Array(nr*nc).fill(null), disp=[];
    for (var r=0;r<state.rows;r++) for (var c=0;c<state.cols;c++) {
      var it=state.slots[r*state.cols+c]||null; if (!it) continue;
      if (r<nr && c<nc) ns[r*nc+c]=it; else disp.push(it);
    }
    var rel=0, drop=0;
    disp.forEach(function(it){ var ei=ns.indexOf(null); if (ei!==-1){ns[ei]=it; rel++;} else drop++; });
    var sp=Math.min(2,nr);
    var res={r:nr,c:nc,s:ns,sc:Math.max(0,Math.min(nc,state.sizeCol)),sr:Math.max(0,Math.min(nr-sp,state.sizeStartRow)),rel:rel,drop:drop};
    if (drop>0) {
      state.pendingResize=res;
      document.getElementById('shrink-msg').textContent='ボタン'+drop+'個が消去されます。縮小しますか？';
      document.getElementById('lh-shrink-bar').classList.add('show');
    } else { applyResize(res); }
  }
  function applyResize(res) {
    state.rows=res.r; state.cols=res.c; state.slots=res.s; state.sizeCol=res.sc; state.sizeStartRow=res.sr;
    state.pendingResize=null; document.getElementById('lh-shrink-bar').classList.remove('show');
    render(); toast('lh-status-pill', res.r+'行×'+res.c+'列に変更'+(res.rel>0?'（'+res.rel+'個自動移動）':''));
  }
  document.getElementById('shrink-confirm-btn').onclick=function(){ if(state.pendingResize) applyResize(state.pendingResize); };
  document.getElementById('shrink-cancel-btn').onclick=function(){ state.pendingResize=null; document.getElementById('lh-shrink-bar').classList.remove('show'); };
  function closeSide(){ ['timer-side-card','cell-side-card','share-side-card','help-panel'].forEach(function(id){document.getElementById(id).classList.remove('show');}); document.getElementById('lh-help-btn').classList.remove('active'); }
  function openDev(help){ var st=document.getElementById('lh-stage'); st.classList.add('open'); st.style.left=state.posX+'px'; st.style.top=state.posY+'px'; render(); if(help){ closeSide(); document.getElementById('help-panel').classList.add('show'); document.getElementById('lh-help-btn').classList.add('active'); renderHelp(); } }
  function renderHelp(){
    var p=GUIDE_PAGES[state.guidePage]||GUIDE_PAGES[0];
    document.getElementById('help-title').textContent=p.title; document.getElementById('help-sub').textContent=p.subtitle;
    document.getElementById('help-diagram-box').innerHTML=DIAGRAMS[p.diagramId]||'';
    document.getElementById('help-steps-box').innerHTML=p.steps.map(function(s){return '<div class="help-step"><div class="help-step-h">'+s.heading+'</div><div class="help-step-d">'+s.detail+'</div></div>';}).join('')+'<div class="help-tip">💡 '+p.tip+'</div>';
    var pg=document.getElementById('help-pager'); pg.innerHTML='';
    GUIDE_PAGES.forEach(function(_,i){ var b=document.createElement('button'); b.type='button'; b.className='page-dot'+(i===state.guidePage?' active':''); b.textContent=String(i+1); b.onclick=function(){state.guidePage=i;renderHelp();}; pg.appendChild(b); });
  }
  function render(){
    var th=THEMES[state.themeIdx%THEMES.length], sf=state.scale/100;
    document.getElementById('lh-device').style.width=Math.round((state.cols<=2?360:Math.min(640,360+(state.cols-2)*86))*sf)+'px';
    document.getElementById('lh-header').style.background=th.bar;
    document.querySelectorAll('.theme-dot').forEach(function(d){d.classList.toggle('active',Number(d.getAttribute('data-theme'))===state.themeIdx);});
    document.getElementById('lh-edit-btn').textContent=state.editMode?'完了':'編集';
    document.getElementById('lh-body').classList.toggle('hidden',state.minimized);
    document.getElementById('lh-edit-bar').classList.toggle('show',!state.minimized&&state.editMode);
    document.getElementById('lbl-rows').textContent=String(state.rows); document.getElementById('lbl-cols').textContent=String(state.cols); document.getElementById('lbl-scale').textContent=state.scale+'%';
    var g=document.getElementById('lh-grid'), tc=state.cols+1, rh=Math.max(46,Math.round(64*sf));
    g.style.gridTemplateColumns='repeat('+tc+',minmax(0,1fr))'; g.style.gridTemplateRows='repeat('+state.rows+',minmax('+rh+'px,1fr))'; g.innerHTML='';
    var csc=Math.max(0,Math.min(state.cols,state.sizeCol)), sp=Math.min(2,state.rows), csr=Math.max(0,Math.min(state.rows-sp,state.sizeStartRow));
    for (var r=0;r<state.rows;r++) for (var c=0;c<state.cols;c++) (function(ri,rc){
      var gc=rc>=csc?rc+1:rc, si=ri*state.cols+rc, sl=state.slots[si]||null, el=document.createElement('div');
      el.style.gridRow=String(ri+1); el.style.gridColumn=String(gc+1);
      if (state.editMode) {
        el.draggable=true;
        el.ondragstart=function(){dragFromIdx=si;};
        el.ondragover=function(e){e.preventDefault();};
        el.ondrop=function(e){e.preventDefault();if(dragFromIdx!==null&&dragFromIdx!==si){var t=state.slots[dragFromIdx];state.slots[dragFromIdx]=state.slots[si];state.slots[si]=t;render();}dragFromIdx=null;};
      }
      if (sl) {
        el.className='lh-key'; el.style.borderColor=th.border;
        el.innerHTML='<span style="font-size:'+Math.max(11,Math.round(14*sf))+'px;font-weight:600;">'+sl.label+'</span><span style="font-size:'+Math.max(10,Math.round(12*sf))+'px;color:#6b7280;">'+sl.keyHint+'</span>';
        el.onclick=function(){ if(state.editMode){openCell(si);} else { el.style.background=th.tint; toast('lh-status-pill',sl.label+' ('+sl.keyHint+') を送信'); setTimeout(function(){el.style.background='#fff';},200); } };
      } else {
        el.className='lh-empty'; if(state.editMode) el.textContent='＋'; el.onclick=function(){ if(state.editMode) openCell(si); };
      }
      g.appendChild(el);
    })(r,c);
    var sc=document.createElement('div'); sc.className='lh-size-card'; sc.style.gridColumn=String(csc+1); sc.style.gridRow=(csr+1)+' / span '+sp; sc.style.borderColor=th.border;
    sc.innerHTML='<div class="lh-size-top"><span style="font-size:'+Math.max(10,Math.round(12*sf))+'px;font-weight:600;">▲ サイズ</span><span style="font-size:14px;font-weight:600;color:'+th.text+';">'+(state.brushSize===null?'--':state.brushSize+'px')+'</span></div><div class="lh-size-bot" style="background:'+th.tint+';height:'+Math.max(32,Math.round(44*sf))+'px;">▼</div>';
    sc.children[0].onclick=function(){ if(state.editMode)return; state.brushSize=Math.min(200,(state.brushSize===null?16:state.brushSize)+2); render(); };
    sc.children[1].onclick=function(){ if(state.editMode)return; state.brushSize=Math.max(1,(state.brushSize===null?16:state.brushSize)-2); render(); };
    g.appendChild(sc);
  }
  function openCell(i){
    state.selectedIdx=i; closeSide(); var sl=state.slots[i];
    document.getElementById('cell-card-title').textContent='枠 #'+(i+1)+' 機能割り当て';
    document.getElementById('cell-label-input').value=sl?sl.label:''; document.getElementById('cell-key-input').value=sl?sl.keyHint:'';
    document.getElementById('cell-preset-select').value=!sl?'__blank__':(PRESET_MAP[sl.id]?sl.id:'__custom__');
    document.getElementById('cell-side-card').classList.add('show');
  }
  document.getElementById('cell-preset-select').onchange=function(e){ var v=e.target.value; if(v==='__blank__') state.slots[state.selectedIdx]=null; else if(PRESET_MAP[v]) state.slots[state.selectedIdx]=Object.assign({id:v},PRESET_MAP[v]); render(); openCell(state.selectedIdx); };
  document.getElementById('cell-label-input').oninput=function(e){ var c=state.slots[state.selectedIdx]||{id:'c-'+Date.now(),label:'',keyHint:'A',keyCode:'KeyA'}; c.label=e.target.value; state.slots[state.selectedIdx]=c.label.trim()?c:null; render(); };
  document.getElementById('cell-key-input').oninput=function(e){ var c=state.slots[state.selectedIdx]||{id:'c-'+Date.now(),label:'新規',keyHint:'',keyCode:''}; c.keyHint=e.target.value; state.slots[state.selectedIdx]=c; render(); };
  document.querySelectorAll('.theme-dot').forEach(function(d){ d.onclick=function(){ state.themeIdx=Number(d.getAttribute('data-theme')); render(); }; });
  document.getElementById('lh-help-btn').onclick=function(){ var o=document.getElementById('help-panel').classList.contains('show'); closeSide(); if(!o){document.getElementById('help-panel').classList.add('show');document.getElementById('lh-help-btn').classList.add('active');renderHelp();} };
  document.getElementById('help-close-btn').onclick=closeSide;
  document.getElementById('lh-edit-btn').onclick=function(){ state.minimized=false; state.editMode=!state.editMode; if(!state.editMode) closeSide(); render(); };
  document.getElementById('lh-min-btn').onclick=function(){ state.minimized=!state.minimized; render(); };
  document.getElementById('lh-close-btn').onclick=function(){ closeSide(); document.getElementById('lh-stage').classList.remove('open'); };
  document.getElementById('row-dec').onclick=function(){ requestResize(state.rows-1,state.cols); };
  document.getElementById('row-inc').onclick=function(){ requestResize(state.rows+1,state.cols); };
  document.getElementById('col-dec').onclick=function(){ requestResize(state.rows,state.cols-1); };
  document.getElementById('col-inc').onclick=function(){ requestResize(state.rows,state.cols+1); };
  document.getElementById('scale-dec').onclick=function(){ state.scale=Math.max(65,state.scale-10); render(); };
  document.getElementById('scale-inc').onclick=function(){ state.scale=Math.min(160,state.scale+10); render(); };
  document.getElementById('share-open-btn').onclick=function(){ var o=document.getElementById('share-side-card').classList.contains('show'); closeSide(); if(!o){document.getElementById('m1-code-input').value=encodeM1();document.getElementById('share-side-card').classList.add('show');} };
  document.getElementById('copy-m1-btn').onclick=function(){ copyStr(encodeM1(),'M1共有コード'); };
  document.getElementById('load-m1-btn').onclick=function(){ if(decodeM1(document.getElementById('m1-code-input').value)){render();closeSide();toast('lh-status-pill','M1コードを読み込みました');} else toast('lh-status-pill','コード形式が正しくありません'); };
  document.getElementById('reset-dev-btn').onclick=function(){ state.rows=INIT_CFG.rows; state.cols=INIT_CFG.cols; state.slots=INIT_CFG.slots.slice(); state.sizeCol=INIT_CFG.sizeCol; state.sizeStartRow=INIT_CFG.sizeStartRow; state.scale=100; render(); toast('lh-status-pill','初期配置にリセットしました'); };
  ['close-timer-card','close-cell-card','close-share-card'].forEach(function(id){ document.getElementById(id).onclick=closeSide; });
  function playChimeCustom(vol){ try{ var A=window.AudioContext||window.webkitAudioContext; if(!A)return; var ctx=new A(), pk=Math.max(0.0005,Math.pow(vol/100,1.8)*0.28); [523.25,659.25,783.99,1046.5].forEach(function(f,i){ var o=ctx.createOscillator(),g=ctx.createGain(); o.type='sine'; o.frequency.setValueAtTime(f,ctx.currentTime+i*0.14); g.gain.setValueAtTime(0.0001,ctx.currentTime+i*0.14); g.gain.exponentialRampToValueAtTime(pk,ctx.currentTime+i*0.14+0.03); g.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+i*0.14+0.55); o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime+i*0.14); o.stop(ctx.currentTime+i*0.14+0.6); }); }catch(e){} }
  function playChime(){ if(state.timerMuted||state.timerVol<=0)return; playChimeCustom(state.timerVol); }
  function updTmr(){ document.getElementById('lh-timer-text').textContent=String(Math.floor(state.timerSec/60)).padStart(2,'0')+':'+String(state.timerSec%60).padStart(2,'0'); document.getElementById('lh-timer-pill').classList.toggle('paused',!state.timerRunning); document.getElementById('timer-toggle-btn').textContent=state.timerRunning?'一時停止':'スタート'; }
  setInterval(function(){ if(!state.timerRunning)return; if(state.timerMode==='wandoro'){ if(state.timerSec>1) state.timerSec--; else if(state.timerSec===1){ state.timerSec=0; state.timerRunning=false; var p=document.getElementById('lh-timer-pill'); p.classList.add('flash'); playChime(); setTimeout(function(){p.classList.remove('flash');},3200); } } else state.timerSec++; updTmr(); },1000);
  document.getElementById('lh-timer-pill').onclick=function(){ var o=document.getElementById('timer-side-card').classList.contains('show'); closeSide(); if(!o) document.getElementById('timer-side-card').classList.add('show'); };
  document.getElementById('timer-mute-btn').onclick=function(){ state.timerMuted=!state.timerMuted; document.getElementById('timer-vol-label').textContent=state.timerMuted?'0%（無音）':state.timerVol+'%'; };
  document.getElementById('timer-vol-slider').oninput=function(e){ state.timerVol=Number(e.target.value); state.timerMuted=state.timerVol===0; document.getElementById('timer-vol-label').textContent=state.timerMuted?'0%（無音）':state.timerVol+'%'; };
  document.getElementById('timer-test-btn').onclick=function(){ if(state.timerMuted||state.timerVol===0){var p=document.getElementById('lh-timer-pill');p.classList.add('flash');setTimeout(function(){p.classList.remove('flash');},1400);} else playChime(); };
  document.getElementById('mode-down-btn').onclick=function(){ state.timerMode='wandoro'; document.getElementById('preset-wrap').style.display='flex'; updTmr(); };
  document.getElementById('mode-up-btn').onclick=function(){ state.timerMode='elapsed'; document.getElementById('preset-wrap').style.display='none'; updTmr(); };
  document.querySelectorAll('.preset-min').forEach(function(b){ b.onclick=function(){ var m=Number(b.getAttribute('data-min')); state.timerInitial=m*60; state.timerSec=m*60; state.timerRunning=false; updTmr(); }; });
  document.getElementById('apply-timer-btn').onclick=function(){ var m=Number(document.getElementById('custom-min').value||0), s=Number(document.getElementById('custom-sec').value||0); state.timerInitial=m*60+s; state.timerSec=state.timerInitial; state.timerRunning=false; updTmr(); };
  document.getElementById('timer-toggle-btn').onclick=function(){ state.timerRunning=!state.timerRunning; updTmr(); };
  document.getElementById('timer-reset-btn').onclick=function(){ state.timerRunning=false; state.timerSec=state.timerMode==='wandoro'?state.timerInitial:0; updTmr(); };
  var hEl=document.getElementById('lh-header'), dr=null;
  hEl.onpointerdown=function(e){ if(e.target.closest('button')||e.target.closest('.theme-dot')||e.target.closest('.timer-pill'))return; hEl.setPointerCapture(e.pointerId); dr={sx:e.clientX,sy:e.clientY,ox:state.posX,oy:state.posY}; };
  hEl.onpointermove=function(e){ if(!dr)return; state.posX=Math.max(0,Math.min(window.innerWidth-180,dr.ox+e.clientX-dr.sx)); state.posY=Math.max(0,Math.min(window.innerHeight-60,dr.oy+e.clientY-dr.sy)); var st=document.getElementById('lh-stage'); st.style.left=state.posX+'px'; st.style.top=state.posY+'px'; st.classList.toggle('dock-left',state.posX>window.innerWidth*0.55); };
  hEl.onpointerup=function(){ dr=null; };
  var gEl=document.getElementById('lh-resize-grip'), rz=null;
  gEl.onpointerdown=function(e){ e.stopPropagation(); gEl.setPointerCapture(e.pointerId); rz={sx:e.clientX,sy:e.clientY,sc:state.scale}; };
  gEl.onpointermove=function(e){ if(!rz)return; state.scale=Math.max(65,Math.min(160,Math.round(rz.sc+((e.clientX-rz.sx)+(e.clientY-rz.sy))*0.28))); render(); };
  gEl.onpointerup=function(){ rz=null; };
})();
</script>
</body>
</html>`;
}

/**
 * Generates a standalone, zero-dependency, 12-page illustrated help.html matching
 * the in-app HelpModal (full inline SVG diagrams, numbered steps, tips, 1..12 pager,
 * arrow-key & touch swipe navigation). Upload alongside index.html / pad.js on
 * Cloudflare, share via Google Drive, or open directly offline.
 */
export function buildStandaloneHelpHtml(): string {
  const diagramsMap: Record<string, string> = {};
  for (const p of GUIDE_PAGES) {
    diagramsMap[p.diagramId] = renderHelpDiagramSvg(p.diagramId, p);
  }
  const pagesJson = JSON.stringify(GUIDE_PAGES).replace(/</g, "\\u003c");
  const diagramsJson = JSON.stringify(diagramsMap).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Magma 左手デバイス 徹底図解ヘルプ（全12ページ） - by Houdana✦</title>
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 16px; min-height: 100vh;
    background: #0f172a; color: #f8fafc;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif;
    display: flex; align-items: flex-start; justify-content: center;
  }
  .card {
    width: 100%; max-width: 560px; margin: 0 auto;
    border-radius: 18px; border: 1px solid #334155; background: #1e293b;
    padding: 18px; box-shadow: 0 20px 50px rgba(0,0,0,0.45);
    display: flex; flex-direction: column; gap: 12px;
  }
  .hdr { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
  .cat { font-size: 11px; font-weight: 700; color: #93c5fd; margin-bottom: 2px; }
  h1 { margin: 0; font-size: 17px; line-height: 1.35; color: #fff; }
  .sub { margin: 3px 0 0; font-size: 12px; line-height: 1.45; color: #cbd5e1; }
  .white-box { background: #fff; border-radius: 14px; padding: 10px; overflow: hidden; }
  .white-box img { display: block; width: 100%; height: auto; }
  .steps { background: #fff; color: #1e293b; border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
  .step-h { font-size: 13px; font-weight: 700; color: #1d4ed8; line-height: 1.4; }
  .step-d { font-size: 12px; color: #1e293b; line-height: 1.6; padding-left: 14px; margin-top: 2px; }
  .tip { border-top: 1px solid #e2e8f0; padding-top: 9px; font-size: 12px; font-weight: 600; color: #0f172a; line-height: 1.5; }
  .nav-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .nav-btn {
    height: 32px; padding: 0 14px; border-radius: 999px; border: 1px solid #475569;
    background: #334155; color: #fff; font-size: 12px; font-weight: 600; cursor: pointer;
    touch-action: manipulation;
  }
  .nav-btn:hover { background: #475569; }
  .dots { display: flex; align-items: center; justify-content: center; gap: 6px; flex-wrap: wrap; }
  .dot {
    width: 28px; height: 28px; border-radius: 999px; border: none;
    background: #334155; color: #cbd5e1; font-size: 12px; font-weight: 700;
    cursor: pointer; touch-action: manipulation; font-variant-numeric: tabular-nums;
  }
  .dot:hover { background: #475569; color: #fff; }
  .dot.active { background: #3b82f6; color: #fff; }
  .foot { text-align: center; font-size: 11px; color: #94a3b8; }
</style>
</head>
<body>
<main class="card" id="help-card" role="main" aria-label="徹底図解ヘルプガイド 全12ページ">
  <div class="hdr">
    <div>
      <div class="cat" id="h-cat"></div>
      <h1 id="h-title"></h1>
      <p class="sub" id="h-sub"></p>
    </div>
  </div>
  <div class="white-box"><img id="h-img" alt=""></div>
  <div class="steps" id="h-steps"></div>
  <div class="nav-row">
    <button type="button" class="nav-btn" id="h-prev">◀ 前へ</button>
    <span class="foot" id="h-counter"></span>
    <button type="button" class="nav-btn" id="h-next">次へ ▶</button>
  </div>
  <div class="dots" id="h-dots"></div>
  <div class="foot">Magma 左手デバイス 徹底図解ガイド (v9) — by Houdana✦</div>
</main>
<script>
(function(){
  var PAGES = ${pagesJson};
  var DIAGRAMS = ${diagramsJson};
  var idx = 0;
  try {
    var q = new URLSearchParams(location.search).get('p');
    if (q) idx = Math.max(0, Math.min(PAGES.length - 1, parseInt(q, 10) - 1 || 0));
  } catch(e){}
  function render(){
    var pg = PAGES[idx] || PAGES[0];
    document.getElementById('h-cat').textContent = pg.category || ((idx + 1) + ' / ' + PAGES.length);
    document.getElementById('h-title').textContent = pg.title;
    document.getElementById('h-sub').textContent = pg.subtitle;
    var svg = DIAGRAMS[pg.diagramId] || '';
    var img = document.getElementById('h-img');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    img.alt = pg.title;
    var sb = document.getElementById('h-steps');
    while (sb.firstChild) sb.removeChild(sb.firstChild);
    (pg.steps || []).forEach(function(st){
      var w = document.createElement('div');
      var h = document.createElement('div'); h.className = 'step-h'; h.textContent = st.heading;
      var d = document.createElement('div'); d.className = 'step-d'; d.textContent = st.detail;
      w.appendChild(h); w.appendChild(d); sb.appendChild(w);
    });
    if (pg.tip) {
      var tp = document.createElement('div'); tp.className = 'tip'; tp.textContent = pg.tip;
      sb.appendChild(tp);
    }
    document.getElementById('h-counter').textContent = (idx + 1) + ' / ' + PAGES.length + ' ページ';
    var dots = document.getElementById('h-dots');
    while (dots.firstChild) dots.removeChild(dots.firstChild);
    PAGES.forEach(function(_, i){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dot' + (i === idx ? ' active' : '');
      b.textContent = String(i + 1);
      b.setAttribute('aria-label', 'ページ ' + (i + 1));
      b.onclick = function(){ idx = i; render(); window.scrollTo(0, 0); };
      dots.appendChild(b);
    });
  }
  document.getElementById('h-prev').onclick = function(){ idx = (idx - 1 + PAGES.length) % PAGES.length; render(); };
  document.getElementById('h-next').onclick = function(){ idx = (idx + 1) % PAGES.length; render(); };
  document.addEventListener('keydown', function(e){
    if (e.key === 'ArrowLeft') { idx = (idx - 1 + PAGES.length) % PAGES.length; render(); }
    if (e.key === 'ArrowRight') { idx = (idx + 1) % PAGES.length; render(); }
  });
  var tx = null;
  var card = document.getElementById('help-card');
  card.addEventListener('touchstart', function(e){ if (e.touches && e.touches[0]) tx = e.touches[0].clientX; }, { passive: true });
  card.addEventListener('touchend', function(e){
    if (tx === null || !e.changedTouches || !e.changedTouches[0]) return;
    var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (dx > 55) { idx = (idx - 1 + PAGES.length) % PAGES.length; render(); }
    else if (dx < -55) { idx = (idx + 1) % PAGES.length; render(); }
  }, { passive: true });
  render();
})();
</script>
</body>
</html>`;
}

