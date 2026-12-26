import { GuidePage } from "../types/device";

function frameHeader(label: string): string {
  return (
    `<rect x="8" y="6" width="624" height="192" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>` +
    `<path d="M9 20 A13 13 0 0 1 22 7 L618 7 A13 13 0 0 1 631 20 L631 36 L9 36 Z" fill="#f1f7fe"/>` +
    `<circle cx="28" cy="21" r="5" fill="#fca5a5"/>` +
    `<circle cx="44" cy="21" r="5" fill="#fde047"/>` +
    `<circle cx="60" cy="21" r="5" fill="#86efac"/>` +
    `<text x="82" y="25" font-size="11" fill="#2563eb" font-weight="bold">${label}</text>`
  );
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderHelpDiagramSvg(diagramId: string, page?: GuidePage): string {
  const open = `<svg viewBox="0 0 640 206" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;font-family:-apple-system,'Noto Sans JP',sans-serif;">`;
  const close = `</svg>`;

  switch (diagramId) {
    case "p1_overview":
      return (
        open +
        frameHeader("magma.com / キャンバス描画画面") +
        `<rect x="24" y="48" width="328" height="134" rx="12" fill="#ffffff" stroke="#93c5fd" stroke-width="2"/>` +
        `<path d="M25 60 A11 11 0 0 1 36 49 L340 49 A11 11 0 0 1 351 60 L351 74 L25 74 Z" fill="#659df6"/>` +
        `<circle cx="40" cy="61" r="4" fill="#fff"/><circle cx="52" cy="61" r="4" fill="#f9a8d4"/><circle cx="64" cy="61" r="4" fill="#86efac"/><circle cx="76" cy="61" r="4" fill="#c4b5fd"/>` +
        `<rect x="89" y="54" width="46" height="14" rx="7" fill="rgba(255,255,255,0.28)"/><text x="112" y="64" font-size="9" fill="#fff" text-anchor="middle" font-weight="bold">40:26</text>` +
        `<text x="312" y="65" font-size="9.5" fill="#fff" text-anchor="middle" font-weight="bold">？ 編集 － ×</text>` +
        `<rect x="35" y="84" width="56" height="42" rx="8" fill="#fff" stroke="#93c5fd" stroke-width="1.5"/><text x="63" y="109" font-size="10.5" fill="#1e293b" text-anchor="middle" font-weight="bold">やり直す</text>` +
        `<rect x="97" y="84" width="56" height="42" rx="8" fill="#fff" stroke="#93c5fd" stroke-width="1.5"/><text x="125" y="109" font-size="10.5" fill="#1e293b" text-anchor="middle" font-weight="bold">消しゴム</text>` +
        `<rect x="159" y="84" width="56" height="42" rx="8" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/><text x="187" y="109" font-size="10.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">ペン</text>` +
        `<rect x="221" y="84" width="56" height="42" rx="8" fill="#fff" stroke="#93c5fd" stroke-width="1.5"/><text x="249" y="109" font-size="10.5" fill="#1e293b" text-anchor="middle" font-weight="bold">戻す</text>` +
        `<rect x="35" y="132" width="56" height="40" rx="8" fill="#f3f4f6"/><rect x="97" y="132" width="56" height="40" rx="8" fill="#f3f4f6"/>` +
        `<rect x="159" y="132" width="56" height="40" rx="8" fill="#f3f4f6"/><rect x="221" y="132" width="56" height="40" rx="8" fill="#f3f4f6"/>` +
        `<rect x="284" y="84" width="58" height="88" rx="8" fill="#fff" stroke="#93c5fd" stroke-width="1.5"/><rect x="285" y="142" width="56" height="29" rx="7" fill="#eef4ff"/>` +
        `<text x="313" y="101" font-size="9.5" fill="#334155" text-anchor="middle" font-weight="bold">▲ サイズ</text>` +
        `<text x="313" y="125" font-size="12" fill="#2563eb" text-anchor="middle" font-weight="bold">16px</text>` +
        `<text x="313" y="161" font-size="10.5" fill="#334155" text-anchor="middle" font-weight="bold">▼</text>` +
        `<text x="401" y="103" font-size="10.5" fill="#2563eb" text-anchor="middle" font-weight="bold">ワンタップ送信</text>` +
        `<line x1="360" y1="115" x2="434" y2="115" stroke="#3b82f6" stroke-width="2.5"/><polygon points="434,110 444,115 434,120" fill="#3b82f6"/>` +
        `<circle cx="516" cy="110" r="52" fill="#f4f8ff" stroke="#93c5fd" stroke-width="2" stroke-dasharray="5 4"/>` +
        `<path d="M492 114 Q516 84 540 114" fill="none" stroke="#60a5fa" stroke-width="3" stroke-linecap="round"/>` +
        `<circle cx="501" cy="106" r="3.5" fill="#3b82f6"/><circle cx="531" cy="106" r="3.5" fill="#3b82f6"/>` +
        `<path d="M503 125 Q516 136 529 125" fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-linecap="round"/>` +
        `<text x="516" y="182" font-size="10" fill="#475569" text-anchor="middle">Magmaのキャンバス上に直接オーバーレイ表示！</text>` +
        close
      );

    case "p2_move_scale_minimize":
      return (
        open +
        frameHeader("デバイス位置移動・拡大縮小・スリムバー最小化") +
        // Left box: move & scale
        `<rect x="24" y="48" width="320" height="136" rx="10" fill="#f8fbff" stroke="#bfdbfe" stroke-width="1.5"/>` +
        `<text x="38" y="68" font-size="10.5" fill="#1d4ed8" font-weight="bold">① 上部バーで自由移動 ／ ② 右下角で65〜160%拡大縮小</text>` +
        `<rect x="44" y="80" width="220" height="88" rx="10" fill="#ffffff" stroke="#93c5fd" stroke-width="1.5"/>` +
        `<path d="M45 90 A9 9 0 0 1 54 81 L254 81 A9 9 0 0 1 263 90 L263 103 L45 103 Z" fill="#659df6"/>` +
        `<text x="154" y="95" font-size="9" fill="#ffffff" text-anchor="middle" font-weight="bold">⇄ ここをドラッグして移動 ⇄</text>` +
        `<text x="154" y="128" font-size="11" fill="#1e293b" text-anchor="middle" font-weight="bold">65%〜160% 無段階リサイズ</text>` +
        `<text x="154" y="145" font-size="9.5" fill="#64748b" text-anchor="middle">編集バー下端の「100% − / ＋」でも10%刻み可能</text>` +
        // corner grip handle callout
        `<path d="M250 163 L260 153 M254 166 L262 158" stroke="#2563eb" stroke-width="2" stroke-linecap="round"/>` +
        `<circle cx="262" cy="166" r="14" fill="none" stroke="#ef4444" stroke-width="1.8" stroke-dasharray="3 2"/>` +
        `<line x1="274" y1="168" x2="306" y2="174" stroke="#2563eb" stroke-width="1.8"/>` +
        `<polygon points="306,170 314,175 304,178" fill="#2563eb"/>` +
        `<text x="304" y="156" font-size="9" fill="#2563eb" font-weight="bold" text-anchor="middle">右下角グリップ</text>` +
        // Right box: minimized bar
        `<rect x="360" y="48" width="256" height="136" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
        `<text x="374" y="68" font-size="10.5" fill="#1d4ed8" font-weight="bold">③「－」ボタンで細長いバーに折りたたみ</text>` +
        `<rect x="380" y="84" width="216" height="28" rx="10" fill="#659df6"/>` +
        `<circle cx="395" cy="98" r="4" fill="#fff"/><circle cx="407" cy="98" r="4" fill="#f9a8d4"/><circle cx="419" cy="98" r="4" fill="#86efac"/><circle cx="431" cy="98" r="4" fill="#c4b5fd"/>` +
        `<rect x="444" y="90" width="46" height="16" rx="8" fill="rgba(255,255,255,0.28)"/><text x="467" y="101" font-size="9.5" fill="#fff" text-anchor="middle" font-weight="bold">45:12</text>` +
        `<text x="562" y="102" font-size="9.5" fill="#fff" text-anchor="middle" font-weight="bold">？ － ×</text>` +
        `<circle cx="564" cy="98" r="10" fill="none" stroke="#fde047" stroke-width="2"/>` +
        `<text x="488" y="136" font-size="10" fill="#334155" text-anchor="middle" font-weight="bold">キャンバス全体を広く見渡したい時に！</text>` +
        `<text x="488" y="153" font-size="9" fill="#64748b" text-anchor="middle">タイマーだけを残したスリムバーになります</text>` +
        `<text x="488" y="168" font-size="9" fill="#2563eb" text-anchor="middle">もう一度「－」を押すと元の大きさに復帰</text>` +
        close
      );

    case "p3_themes_silent_timer":
      return (
        open +
        frameHeader("4色テーマ着せ替え＆静音タイマー（音量0〜100%・無音点滅）") +
        // Bar mockup
        `<rect x="44" y="54" width="552" height="38" rx="12" fill="#659df6"/>` +
        `<circle cx="72" cy="73" r="9" fill="#659df6" stroke="#fff" stroke-width="2.5"/>` +
        `<circle cx="96" cy="73" r="9" fill="#ec709b" stroke="#fff" stroke-width="1.5"/>` +
        `<circle cx="120" cy="73" r="9" fill="#4ade80" stroke="#fff" stroke-width="1.5"/>` +
        `<circle cx="144" cy="73" r="9" fill="#a78bfa" stroke="#fff" stroke-width="1.5"/>` +
        `<rect x="172" y="61" width="90" height="24" rx="12" fill="rgba(255,255,255,0.28)" stroke="#fff" stroke-width="1.2"/>` +
        `<text x="217" y="77" font-size="12" fill="#fff" text-anchor="middle" font-weight="bold">⏱ 60:00</text>` +
        `<text x="530" y="77" font-size="11" fill="#fff" text-anchor="middle" font-weight="bold">？   編集   －   ×</text>` +
        // Callout 1
        `<line x1="108" y1="92" x2="108" y2="112" stroke="#3b82f6" stroke-width="1.5"/>` +
        `<rect x="30" y="112" width="180" height="66" rx="10" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.5"/>` +
        `<text x="120" y="131" font-size="10" fill="#1d4ed8" text-anchor="middle" font-weight="bold">① ヘッダー左上の4色の丸ボタン</text>` +
        `<text x="120" y="148" font-size="9" fill="#334155" text-anchor="middle">ブルー・ピンク・グリーン・パープルへ</text>` +
        `<text x="120" y="162" font-size="9" fill="#334155" text-anchor="middle">1タップで瞬時に着せ替え</text>` +
        // Callout 2
        `<line x1="217" y1="88" x2="292" y2="112" stroke="#3b82f6" stroke-width="1.5"/>` +
        `<rect x="224" y="112" width="192" height="66" rx="10" fill="#f8fafc" stroke="#93c5fd" stroke-width="1.5"/>` +
        `<text x="320" y="131" font-size="10" fill="#1d4ed8" text-anchor="middle" font-weight="bold">② タイマー表示をタップ</text>` +
        `<text x="320" y="148" font-size="9" fill="#334155" text-anchor="middle">ワンドロ 60/30/15/5分・自由入力と</text>` +
        `<text x="320" y="162" font-size="9" fill="#334155" text-anchor="middle">カウントアップを自由に切替</text>` +
        // Callout 3
        `<rect x="430" y="112" width="182" height="66" rx="10" fill="#fefce8" stroke="#fcd34d" stroke-width="1.5"/>` +
        `<text x="521" y="131" font-size="10" fill="#92400e" text-anchor="middle" font-weight="bold">③ 無音点滅 ＆ 音量0〜100%</text>` +
        `<text x="521" y="148" font-size="9" fill="#334155" text-anchor="middle">初期値12%の極小・安心設計</text>` +
        `<text x="521" y="162" font-size="9" fill="#334155" text-anchor="middle">「テスト鳴らし」で事前確認OK</text>` +
        close
      );

    case "p4_realtime_brush_sync":
      return (
        open +
        frameHeader("縦長「▲ サイズ / ▼」カード ＆ リアルタイムpx表示") +
        // Vertical size card mockup
        `<rect x="64" y="52" width="136" height="132" rx="14" fill="#ffffff" stroke="#659df6" stroke-width="2.5"/>` +
        `<rect x="66" y="140" width="132" height="42" rx="12" fill="#eef4ff"/>` +
        `<text x="132" y="79" font-size="14" fill="#334155" text-anchor="middle" font-weight="bold">▲ サイズ</text>` +
        `<text x="132" y="116" font-size="22" fill="#1d4ed8" text-anchor="middle" font-weight="bold">16px</text>` +
        `<text x="132" y="167" font-size="18" fill="#1e293b" text-anchor="middle" font-weight="bold">▼</text>` +
        // Arrows + descriptions
        `<line x1="204" y1="75" x2="254" y2="75" stroke="#3b82f6" stroke-width="2"/><polygon points="254,70 264,75 254,80" fill="#3b82f6"/>` +
        `<rect x="268" y="54" width="332" height="38" rx="9" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.2"/>` +
        `<text x="282" y="71" font-size="10.5" fill="#1d4ed8" font-weight="bold">① 上半分「▲ サイズ」タップ：ブラシを太くする（＋2px）</text>` +
        `<text x="282" y="84" font-size="9" fill="#475569">Magmaへ ] キーを送信してワンタップで太くできます</text>` +

        `<line x1="204" y1="114" x2="254" y2="114" stroke="#2563eb" stroke-width="2"/><polygon points="254,109 264,114 254,119" fill="#2563eb"/>` +
        `<rect x="268" y="96" width="332" height="38" rx="9" fill="#f8fafc" stroke="#93c5fd" stroke-width="1.2"/>` +
        `<text x="282" y="113" font-size="10.5" fill="#1d4ed8" font-weight="bold">② 中央のpx表示：現在のブラシ径をリアルタイム更新</text>` +
        `<text x="282" y="126" font-size="9" fill="#475569">「--」→「16px」→「18px」と試し描き前に太さを目視確認</text>` +

        `<line x1="204" y1="160" x2="254" y2="160" stroke="#3b82f6" stroke-width="2"/><polygon points="254,155 264,160 254,165" fill="#3b82f6"/>` +
        `<rect x="268" y="140" width="332" height="38" rx="9" fill="#eef4ff" stroke="#93c5fd" stroke-width="1.2"/>` +
        `<text x="282" y="157" font-size="10.5" fill="#1d4ed8" font-weight="bold">③ 下半分「▼」タップ：ブラシを細くする（－2px）</text>` +
        `<text x="282" y="170" font-size="9" fill="#475569">色付きエリアで親指を見ずに押し分け可能（[ キー送信）</text>` +
        close
      );

    case "p5_one_handed_tips":
      return (
        open +
        frameHeader("片手お絵描き＆長時間作業のゴールデンレイアウト例（4×2 + サイズ）") +
        `<rect x="34" y="48" width="572" height="120" rx="12" fill="#f8fbff" stroke="#93c5fd" stroke-width="1.8"/>` +
        // Row 1
        `<rect x="46" y="60" width="102" height="44" rx="9" fill="#fff" stroke="#60a5fa" stroke-width="1.5"/><text x="97" y="80" font-size="11" fill="#1e293b" text-anchor="middle" font-weight="bold">やり直す</text><text x="97" y="95" font-size="9" fill="#64748b" text-anchor="middle">Ctrl+Y</text>` +
        `<rect x="156" y="60" width="102" height="44" rx="9" fill="#fff" stroke="#60a5fa" stroke-width="1.5"/><text x="207" y="80" font-size="11" fill="#1e293b" text-anchor="middle" font-weight="bold">消しゴム</text><text x="207" y="95" font-size="9" fill="#64748b" text-anchor="middle">E</text>` +
        `<rect x="266" y="60" width="102" height="44" rx="9" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/><text x="317" y="80" font-size="11" fill="#1d4ed8" text-anchor="middle" font-weight="bold">ペン</text><text x="317" y="95" font-size="9" fill="#1d4ed8" text-anchor="middle">B</text>` +
        `<rect x="376" y="60" width="102" height="44" rx="9" fill="#fff" stroke="#60a5fa" stroke-width="1.5"/><text x="427" y="80" font-size="11" fill="#1e293b" text-anchor="middle" font-weight="bold">戻す</text><text x="427" y="95" font-size="9" fill="#64748b" text-anchor="middle">Ctrl+Z</text>` +
        // Row 2
        `<rect x="46" y="112" width="102" height="44" rx="9" fill="#fefce8" stroke="#f59e0b" stroke-width="1.5"/><text x="97" y="132" font-size="11" fill="#92400e" text-anchor="middle" font-weight="bold">左右反転</text><text x="97" y="147" font-size="9" fill="#b45309" text-anchor="middle">H</text>` +
        `<rect x="156" y="112" width="102" height="44" rx="9" fill="#fefce8" stroke="#f59e0b" stroke-width="1.5"/><text x="207" y="132" font-size="11" fill="#92400e" text-anchor="middle" font-weight="bold">スポイト</text><text x="207" y="147" font-size="9" fill="#b45309" text-anchor="middle">I</text>` +
        `<rect x="266" y="112" width="102" height="44" rx="9" fill="#f0fdf4" stroke="#4ade80" stroke-width="1.5"/><text x="317" y="132" font-size="11" fill="#15803d" text-anchor="middle" font-weight="bold">プリセット1</text><text x="317" y="147" font-size="9" fill="#15803d" text-anchor="middle">1</text>` +
        `<rect x="376" y="112" width="102" height="44" rx="9" fill="#f0fdf4" stroke="#4ade80" stroke-width="1.5"/><text x="427" y="132" font-size="11" fill="#15803d" text-anchor="middle" font-weight="bold">プリセット2</text><text x="427" y="147" font-size="9" fill="#15803d" text-anchor="middle">2</text>` +
        // Vertical Size card
        `<rect x="488" y="60" width="106" height="96" rx="9" fill="#fff" stroke="#659df6" stroke-width="1.8"/>` +
        `<rect x="489" y="126" width="104" height="29" rx="8" fill="#eef4ff"/>` +
        `<text x="541" y="80" font-size="10.5" fill="#334155" text-anchor="middle" font-weight="bold">▲ サイズ</text>` +
        `<text x="541" y="106" font-size="13" fill="#1d4ed8" text-anchor="middle" font-weight="bold">左2段目</text>` +
        `<text x="541" y="145" font-size="12" fill="#334155" text-anchor="middle" font-weight="bold">▼</text>` +
        `<text x="320" y="186" font-size="10" fill="#475569" text-anchor="middle">「編集」から「厚塗り・イラスト特化」テンプレートを選ぶだけで1タップ再現できます！</text>` +
        close
      );

    case "p6_edit_dnd_swap":
      return (
        open +
        frameHeader("編集モードでのドラッグ＆ドロップ位置入替（ボタン同士 ＆ サイズカード）") +
        // Left: regular button swap
        `<rect x="24" y="48" width="288" height="136" rx="10" fill="#f8fbff" stroke="#bfdbfe" stroke-width="1.5"/>` +
        `<text x="168" y="68" font-size="10.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">① ボタン同士のドラッグ入替</text>` +
        `<rect x="44" y="88" width="96" height="58" rx="10" fill="#fff" stroke="#3b82f6" stroke-width="2" stroke-dasharray="4 3"/>` +
        `<text x="92" y="115" font-size="12" fill="#1e293b" text-anchor="middle" font-weight="bold">消しゴム (E)</text>` +
        `<text x="92" y="131" font-size="9" fill="#64748b" text-anchor="middle">ドラッグ</text>` +
        `<path d="M144 108 Q168 88 192 108" fill="none" stroke="#2563eb" stroke-width="2"/><polygon points="192,102 199,110 188,112" fill="#2563eb"/>` +
        `<path d="M192 128 Q168 148 144 128" fill="none" stroke="#ec709b" stroke-width="2"/><polygon points="144,134 137,126 148,124" fill="#ec709b"/>` +
        `<rect x="196" y="88" width="96" height="58" rx="10" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/>` +
        `<text x="244" y="115" font-size="12" fill="#1d4ed8" text-anchor="middle" font-weight="bold">ペン (B)</text>` +
        `<text x="244" y="131" font-size="9" fill="#2563eb" text-anchor="middle">ドロップ先</text>` +
        `<text x="168" y="168" font-size="9.5" fill="#475569" text-anchor="middle">空き枠（＋）へドロップするとそのまま移動できます</text>` +
        // Right: size card column move
        `<rect x="328" y="48" width="288" height="136" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
        `<text x="472" y="68" font-size="10.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">② 縦2マス「サイズ」カードも列ごと移動</text>` +
        `<rect x="348" y="84" width="66" height="72" rx="9" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/>` +
        `<text x="381" y="106" font-size="9.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">▲ サイズ</text>` +
        `<text x="381" y="124" font-size="11" fill="#1d4ed8" text-anchor="middle" font-weight="bold">16px</text>` +
        `<text x="381" y="144" font-size="10" fill="#334155" text-anchor="middle" font-weight="bold">▼</text>` +
        `<path d="M518 120 Q468 78 420 112" fill="none" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="4 3"/><polygon points="420,106 414,115 426,115" fill="#2563eb"/>` +
        `<rect x="430" y="84" width="76" height="33" rx="7" fill="#fff" stroke="#93c5fd" stroke-width="1.2"/><text x="468" y="104" font-size="9.5" fill="#334155" text-anchor="middle">やり直す</text>` +
        `<rect x="430" y="123" width="76" height="33" rx="7" fill="#fff" stroke="#93c5fd" stroke-width="1.2"/><text x="468" y="143" font-size="9.5" fill="#334155" text-anchor="middle">戻す</text>` +
        `<rect x="520" y="84" width="76" height="72" rx="9" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 3"/>` +
        `<text x="558" y="116" font-size="9.5" fill="#64748b" text-anchor="middle">元の列</text>` +
        `<text x="558" y="132" font-size="8.5" fill="#94a3b8" text-anchor="middle">(自動でスライド)</text>` +
        `<text x="472" y="172" font-size="9.5" fill="#475569" text-anchor="middle">右端→左端など親指が届きやすい列へ自在に配置！</text>` +
        close
      );

    case "p7_jam_presets_register":
      return (
        open +
        frameHeader("Magma（JAM）ブラシ設定 ＆ ツールプリセット1〜6の登録手順") +
        // Step 1
        `<rect x="24" y="52" width="182" height="128" rx="10" fill="#f8fbff" stroke="#93c5fd" stroke-width="1.5"/>` +
        `<text x="115" y="72" font-size="10.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">① 好みのブラシを調整</text>` +
        `<text x="40" y="96" font-size="9.5" fill="#334155">・種類：Gペン / 鉛筆</text>` +
        `<text x="40" y="116" font-size="9.5" fill="#334155">・太さ (Size)：12px</text>` +
        `<line x1="40" y1="126" x2="180" y2="126" stroke="#dbeafe" stroke-width="4" stroke-linecap="round"/>` +
        `<line x1="40" y1="126" x2="112" y2="126" stroke="#3b82f6" stroke-width="4" stroke-linecap="round"/><circle cx="112" cy="126" r="5" fill="#1d4ed8"/>` +
        `<text x="40" y="148" font-size="9.5" fill="#334155">・不透明度 (Opacity)：100%</text>` +
        `<line x1="40" y1="158" x2="180" y2="158" stroke="#3b82f6" stroke-width="4" stroke-linecap="round"/><circle cx="180" cy="158" r="5" fill="#1d4ed8"/>` +
        // Arrow
        `<line x1="210" y1="116" x2="226" y2="116" stroke="#3b82f6" stroke-width="2"/><polygon points="226,111 234,116 226,121" fill="#3b82f6"/>` +
        // Step 2
        `<rect x="236" y="52" width="184" height="128" rx="10" fill="#f8fafc" stroke="#93c5fd" stroke-width="1.5"/>` +
        `<text x="328" y="72" font-size="10.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">② Tool Preset 1〜6へ保存</text>` +
        `<rect x="252" y="86" width="152" height="24" rx="6" fill="#3b82f6"/><text x="328" y="102" font-size="9.5" fill="#fff" text-anchor="middle" font-weight="bold">[1] 下描き鉛筆</text>` +
        `<rect x="252" y="114" width="152" height="24" rx="6" fill="#eff6ff" stroke="#93c5fd"/><text x="328" y="130" font-size="9.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">[2] 主線Gペン</text>` +
        `<rect x="252" y="142" width="152" height="24" rx="6" fill="#f1f5f9" stroke="#cbd5e1"/><text x="328" y="158" font-size="9.5" fill="#475569" text-anchor="middle">[3]〜[6] 塗り・エアブラシ</text>` +
        // Arrow
        `<line x1="424" y1="116" x2="440" y2="116" stroke="#3b82f6" stroke-width="2"/><polygon points="440,111 448,116 440,121" fill="#3b82f6"/>` +
        // Step 3
        `<rect x="450" y="52" width="166" height="128" rx="10" fill="#fefce8" stroke="#fcd34d" stroke-width="1.5"/>` +
        `<text x="533" y="72" font-size="10.5" fill="#92400e" text-anchor="middle" font-weight="bold">③ キー1〜6で瞬時呼出</text>` +
        `<rect x="468" y="90" width="38" height="38" rx="8" fill="#fff" stroke="#f59e0b" stroke-width="1.8"/><text x="487" y="114" font-size="14" fill="#92400e" text-anchor="middle" font-weight="bold">1</text>` +
        `<rect x="514" y="90" width="38" height="38" rx="8" fill="#fff" stroke="#f59e0b" stroke-width="1.8"/><text x="533" y="114" font-size="14" fill="#92400e" text-anchor="middle" font-weight="bold">2</text>` +
        `<rect x="560" y="90" width="38" height="38" rx="8" fill="#fff" stroke="#f59e0b" stroke-width="1.8"/><text x="579" y="114" font-size="14" fill="#92400e" text-anchor="middle" font-weight="bold">3</text>` +
        `<text x="533" y="148" font-size="9" fill="#78350f" text-anchor="middle">右クリック → Save to</text>` +
        `<text x="533" y="162" font-size="9" fill="#78350f" text-anchor="middle">Tool Preset で一発登録！</text>` +
        close
      );

    case "p8_custom_key_register":
      return (
        open +
        frameHeader("好きな表示名とショートカットキーを自由に登録する方法") +
        // Left: tap slot in edit mode
        `<rect x="28" y="52" width="234" height="128" rx="10" fill="#f8fbff" stroke="#bfdbfe" stroke-width="1.5"/>` +
        `<text x="145" y="74" font-size="10.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">①「編集」中に枠または「＋」をタップ</text>` +
        `<rect x="46" y="92" width="88" height="58" rx="10" fill="#fff" stroke="#3b82f6" stroke-width="2"/>` +
        `<text x="90" y="118" font-size="12" fill="#1e293b" text-anchor="middle" font-weight="bold">ペン (B)</text>` +
        `<text x="90" y="136" font-size="9" fill="#2563eb" text-anchor="middle">タップして編集</text>` +
        `<rect x="146" y="92" width="96" height="58" rx="10" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 3"/>` +
        `<text x="194" y="124" font-size="18" fill="#64748b" text-anchor="middle" font-weight="bold">＋</text>` +
        `<text x="145" y="169" font-size="9" fill="#64748b" text-anchor="middle">空き枠から新しいボタンも追加OK</text>` +
        // Arrow
        `<line x1="266" y1="116" x2="292" y2="116" stroke="#3b82f6" stroke-width="2"/><polygon points="292,111 300,116 292,121" fill="#3b82f6"/>` +
        // Right: popover form
        `<rect x="304" y="52" width="308" height="128" rx="10" fill="#ffffff" stroke="#60a5fa" stroke-width="1.8"/>` +
        `<text x="458" y="72" font-size="10.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">② プルダウン選択 または カスタムキー入力</text>` +
        `<rect x="324" y="82" width="268" height="24" rx="6" fill="#f8fafc" stroke="#93c5fd"/><text x="334" y="98" font-size="9.5" fill="#1e293b">▼ カスタムキー（自由入力）を選択</text>` +
        `<rect x="324" y="114" width="268" height="24" rx="6" fill="#fff" stroke="#cbd5e1"/><text x="334" y="130" font-size="9.5" fill="#1e293b">表示名：主線ペン</text>` +
        `<rect x="324" y="144" width="176" height="24" rx="6" fill="#fff" stroke="#cbd5e1"/><text x="334" y="160" font-size="9.5" fill="#1d4ed8" font-weight="bold">キー：2  （Ctrl+Shift+S 等もOK）</text>` +
        `<rect x="506" y="144" width="86" height="24" rx="6" fill="#dbeafe" stroke="#60a5fa"/><text x="549" y="160" font-size="9.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">キー自動取得</text>` +
        close
      );

    case "p9_row_col_auto_relocate":
      return (
        open +
        frameHeader("行（1〜4）・列（2〜6）増減時の自動移動 ＆ 消去保護") +
        // Left: mini bar & confirm warning
        `<rect x="24" y="50" width="286" height="134" rx="10" fill="#f8fbff" stroke="#bfdbfe" stroke-width="1.5"/>` +
        `<text x="167" y="70" font-size="10.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">① 編集バーの「行 / 列」ボタンで調整</text>` +
        `<rect x="38" y="84" width="258" height="28" rx="6" fill="#eef4ff" stroke="#93c5fd"/>` +
        `<text x="167" y="102" font-size="9.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">[行2 − / ＋]  [列3 − / ＋]  [100% − / ＋]  共有  初期化</text>` +
        `<text x="44" y="132" font-size="9" fill="#334155">・行：1〜4行の範囲で自由に増減</text>` +
        `<text x="44" y="148" font-size="9" fill="#334155">・列：2〜6列の範囲でワンタップ調整</text>` +
        `<text x="44" y="164" font-size="9" fill="#dc2626" font-weight="bold">・空き枠ゼロの時だけ消去確認バーを表示！</text>` +
        // Right: auto relocate arrow
        `<rect x="326" y="50" width="290" height="134" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
        `<text x="471" y="70" font-size="10.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">② はみ出したボタンは空き枠へ自動移動</text>` +
        // 3x2 grid turning into 2x2
        `<rect x="348" y="86" width="60" height="36" rx="7" fill="#fff" stroke="#60a5fa"/><text x="378" y="108" font-size="9.5" fill="#1e293b" text-anchor="middle">やり直す</text>` +
        `<rect x="414" y="86" width="60" height="36" rx="7" fill="#f1f5f9" stroke="#3b82f6" stroke-width="1.8" stroke-dasharray="3 2"/><text x="444" y="108" font-size="9.5" fill="#2563eb" text-anchor="middle" font-weight="bold">空き枠</text>` +
        `<rect x="488" y="86" width="60" height="36" rx="7" fill="#fef2f8" stroke="#ec709b" stroke-dasharray="3 2"/><text x="518" y="108" font-size="9.5" fill="#be185d" text-anchor="middle">スポイト</text>` +
        `<rect x="348" y="128" width="60" height="36" rx="7" fill="#fff" stroke="#60a5fa"/><text x="378" y="150" font-size="9.5" fill="#1e293b" text-anchor="middle">戻す</text>` +
        `<rect x="414" y="128" width="60" height="36" rx="7" fill="#fff" stroke="#60a5fa"/><text x="444" y="150" font-size="9.5" fill="#1e293b" text-anchor="middle">ペン</text>` +
        `<path d="M518 82 Q486 64 446 82" fill="none" stroke="#ec709b" stroke-width="2.2"/><polygon points="446,76 440,84 452,85" fill="#ec709b"/>` +
        `<text x="562" y="112" font-size="8.5" fill="#dc2626" text-anchor="middle" font-weight="bold">縮小で</text>` +
        `<text x="562" y="124" font-size="8.5" fill="#dc2626" text-anchor="middle" font-weight="bold">はみ出す</text>` +
        `<text x="471" y="177" font-size="9" fill="#475569" text-anchor="middle">大切な設定が消えないオートリロケート設計</text>` +
        close
      );

    case "p10_m1_share_backup":
      return (
        open +
        frameHeader("M1共有コード：配置・サイズ・倍率を1本の文字列で保存＆復元") +
        `<rect x="34" y="50" width="572" height="32" rx="8" fill="#f1f5f9" stroke="#93c5fd" stroke-width="1.5"/>` +
        `<text x="320" y="70" font-size="11" fill="#1d4ed8" text-anchor="middle" font-family="monospace" font-weight="bold">M1:eyJ2IjoxLCJyIjoyLCJjIjoyLCJzIjpbeyJpZCI6InJlZG8iLCJsYWJlbCI6IuOChOOCiuebtOOBmSJ9XSwieiI6MTAwfQ==</text>` +
        // Left: backup
        `<rect x="34" y="96" width="272" height="88" rx="10" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.5"/>` +
        `<text x="170" y="118" font-size="11" fill="#1d4ed8" text-anchor="middle" font-weight="bold">① 保存（バックアップ）の手順</text>` +
        `<text x="50" y="140" font-size="9.5" fill="#334155">1.「編集 ＞ 共有」を開く</text>` +
        `<text x="50" y="156" font-size="9.5" fill="#334155">2.「M1コピー」を押してクリップボードへ</text>` +
        `<text x="50" y="172" font-size="9.5" fill="#334155">3. メモ帳・Discord・Keepへ保管！</text>` +
        // Arrow
        `<line x1="310" y1="140" x2="326" y2="140" stroke="#3b82f6" stroke-width="2"/><polygon points="326,135 334,140 326,145" fill="#3b82f6"/>` +
        // Right: restore
        `<rect x="336" y="96" width="270" height="88" rx="10" fill="#f0fdf4" stroke="#86efac" stroke-width="1.5"/>` +
        `<text x="471" y="118" font-size="11" fill="#15803d" text-anchor="middle" font-weight="bold">② 復元・別端末移行の手順</text>` +
        `<text x="352" y="140" font-size="9.5" fill="#334155">1. 入力欄に「M1:...」コードを貼り付け</text>` +
        `<text x="352" y="156" font-size="9.5" fill="#334155">2. 右の「読込」ボタンをタップ</text>` +
        `<text x="352" y="172" font-size="9.5" fill="#15803d" font-weight="bold">3. PCでもiPadでも一瞬で同じ配置に完全復元！</text>` +
        close
      );

    case "p11_jam_shortcuts_integration":
      return (
        open +
        frameHeader("JAM標準ショートカット（Edit ＞ Keyboard Shortcuts）と本ツールの連携") +
        // Left dark menu mockup
        `<rect x="28" y="50" width="286" height="134" rx="10" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>` +
        `<text x="44" y="72" font-size="10.5" fill="#93c5fd" font-weight="bold">Magma Edit ＞ Keyboard Shortcuts</text>` +
        `<rect x="42" y="84" width="258" height="26" rx="6" fill="#334155"/>` +
        `<text x="54" y="101" font-size="9.5" fill="#f1f5f9">Select Tool Preset 2</text>` +
        `<rect x="242" y="88" width="48" height="18" rx="4" fill="#3b82f6"/><text x="266" y="100" font-size="9.5" fill="#fff" text-anchor="middle" font-weight="bold">2</text>` +
        `<rect x="42" y="116" width="258" height="26" rx="6" fill="#334155"/>` +
        `<text x="54" y="133" font-size="9.5" fill="#f1f5f9">Flip Horizontal (左右反転)</text>` +
        `<rect x="242" y="120" width="48" height="18" rx="4" fill="#3b82f6"/><text x="266" y="132" font-size="9.5" fill="#fff" text-anchor="middle" font-weight="bold">H</text>` +
        `<rect x="42" y="148" width="258" height="26" rx="6" fill="#334155"/>` +
        `<text x="54" y="165" font-size="9.5" fill="#f1f5f9">Brush Size - / +</text>` +
        `<rect x="242" y="152" width="48" height="18" rx="4" fill="#3b82f6"/><text x="266" y="164" font-size="9.5" fill="#fff" text-anchor="middle" font-weight="bold">[  ]</text>` +
        // Bidirectional link
        `<line x1="318" y1="118" x2="348" y2="118" stroke="#3b82f6" stroke-width="2.5"/>` +
        `<polygon points="348,113 356,118 348,123" fill="#3b82f6"/>` +
        `<polygon points="324,113 316,118 324,123" fill="#3b82f6"/>` +
        `<text x="336" y="106" font-size="9" fill="#2563eb" text-anchor="middle" font-weight="bold">一致</text>` +
        // Right side
        `<rect x="358" y="50" width="254" height="134" rx="10" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.5"/>` +
        `<text x="485" y="72" font-size="10.5" fill="#1d4ed8" text-anchor="middle" font-weight="bold">左手デバイス側へ同じキーを登録</text>` +
        `<rect x="376" y="86" width="218" height="26" rx="6" fill="#fff" stroke="#60a5fa"/><text x="485" y="103" font-size="9.5" fill="#1e293b" text-anchor="middle" font-weight="bold">表示名：主線ペン ／ キー：2</text>` +
        `<rect x="376" y="118" width="218" height="26" rx="6" fill="#fff" stroke="#60a5fa"/><text x="485" y="135" font-size="9.5" fill="#1e293b" text-anchor="middle" font-weight="bold">表示名：左右反転 ／ キー：H</text>` +
        `<text x="485" y="166" font-size="9" fill="#dc2626" text-anchor="middle" font-weight="bold">※キーボードを「半角英数(IMEオフ)」に！</text>` +
        close
      );

    case "p12_closing_follow":
      return (
        open +
        frameHeader("magma.com / artist / eieieo / gallery") +
        `<rect x="44" y="54" width="552" height="128" rx="14" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.8"/>` +
        `<text x="320" y="88" font-size="16" fill="#1d4ed8" text-anchor="middle" font-weight="bold">✨ このツール気に入ったらフォローしてね！ ✨</text>` +
        `<text x="320" y="111" font-size="10.5" fill="#334155" text-anchor="middle">お絵描きやArt Jamでの制作物をMagmaギャラリーで公開中です！ぜひ応援よろしくお願いします！</text>` +
        `<rect x="114" y="126" width="200" height="34" rx="10" fill="#3b82f6"/>` +
        `<text x="214" y="147" font-size="11" fill="#ffffff" text-anchor="middle" font-weight="bold">🎨 Magmaで Houdana✦ をフォロー</text>` +
        `<rect x="326" y="126" width="200" height="34" rx="10" fill="#0ea5e9"/>` +
        `<text x="426" y="147" font-size="11" fill="#ffffff" text-anchor="middle" font-weight="bold">🛍 BOOTHショップを見る</text>` +
        `<text x="320" y="176" font-size="9.5" fill="#475569" text-anchor="middle">by Houdana✦ ｜ ギャラリーURL：https://magma.com/artist/eieieo/gallery</text>` +
        close
      );

    default: {
      const title = page ? escapeXml(page.title) : "Magma 左手デバイス";
      const sub = page ? escapeXml(page.subtitle) : "";
      const cat = page ? escapeXml(page.category) : "";
      return (
        open +
        frameHeader(`${cat} : ${title}`) +
        `<rect x="24" y="48" width="592" height="134" rx="12" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.5"/>` +
        `<text x="320" y="106" font-size="15" fill="#1e3a8a" text-anchor="middle" font-weight="bold">${title}</text>` +
        `<text x="320" y="132" font-size="11" fill="#334155" text-anchor="middle">${sub}</text>` +
        close
      );
    }
  }
}
