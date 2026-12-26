import {
  BrushPreset,
  DeviceConfig,
  GuidePage,
  LayoutTemplate,
  SlotItem,
  ThemeConfig,
} from "../types/device";

export const THEMES: ThemeConfig[] = [
  {
    id: 0,
    name: "ブルー",
    bar: "#659df6",
    dot: "#659df6",
    border: "#93c5fd",
    tint: "#eef4ff",
    text: "#1d4ed8",
    accentHover: "#dbeafe",
  },
  {
    id: 1,
    name: "ピンク",
    bar: "#ec709b",
    dot: "#f472b6",
    border: "#f9a8d4",
    tint: "#fdf2f8",
    text: "#be185d",
    accentHover: "#fce7f3",
  },
  {
    id: 2,
    name: "グリーン",
    bar: "#4ade80",
    dot: "#4ade80",
    border: "#86efac",
    tint: "#f0fdf4",
    text: "#15803d",
    accentHover: "#dcfce7",
  },
  {
    id: 3,
    name: "パープル",
    bar: "#a78bfa",
    dot: "#a78bfa",
    border: "#c4b5fd",
    tint: "#f5f3ff",
    text: "#6d28d9",
    accentHover: "#ede9fe",
  },
];

export const BG_SWATCHES = [
  { hex: "#ffffff", label: "ホワイト", checkColor: "#1557b0" },
  { hex: "#eff6ff", label: "ソフトブルー", checkColor: "#1557b0" },
  { hex: "#fdf2f8", label: "ソフトピンク", checkColor: "#1557b0" },
  { hex: "#fefce8", label: "ウォームクリーム", checkColor: "#1557b0" },
  { hex: "#1e293b", label: "ダークスレート", checkColor: "#ffffff" },
];

export const DEFAULT_SLOTS: Array<SlotItem | null> = [
  { id: "redo", label: "やり直す", keyHint: "Ctrl+Y", keyCode: "KeyY" },
  { id: "eraser", label: "消しゴム", keyHint: "E", keyCode: "KeyE" },
  { id: "undo", label: "戻す", keyHint: "Ctrl+Z", keyCode: "KeyZ" },
  { id: "pen", label: "ペン", keyHint: "B", keyCode: "KeyB" },
];

export const DEFAULT_DEVICE_CONFIG: DeviceConfig = {
  rows: 2,
  cols: 2,
  slots: DEFAULT_SLOTS.map((s) => (s ? { ...s } : null)),
  sizeCol: 2,
  sizeStartRow: 0,
  scale: 100,
  themeIdx: 0,
};

export const PRESET_MAP: Record<string, Omit<SlotItem, "id">> = {
  redo: { label: "やり直す", keyHint: "Ctrl+Y", keyCode: "KeyY" },
  undo: { label: "戻す", keyHint: "Ctrl+Z", keyCode: "KeyZ" },
  pen: { label: "ペン", keyHint: "B", keyCode: "KeyB" },
  eraser: { label: "消しゴム", keyHint: "E", keyCode: "KeyE" },
  eyedrop: { label: "スポイト", keyHint: "I", keyCode: "KeyI" },
  flip: { label: "左右反転", keyHint: "H", keyCode: "KeyH" },
  lasso: { label: "投げ縄", keyHint: "L", keyCode: "KeyL" },
  fill: { label: "塗りつぶし", keyHint: "G", keyCode: "KeyG" },
  hand: { label: "手のひら", keyHint: "Space", keyCode: "Space" },
  zoomIn: { label: "拡大", keyHint: "+", keyCode: "Equal" },
  zoomOut: { label: "縮小", keyHint: "-", keyCode: "Minus" },
  clear: { label: "全消去", keyHint: "Del", keyCode: "Delete" },
  preset1: { label: "プリセット1", keyHint: "1", keyCode: "Digit1" },
  preset2: { label: "プリセット2", keyHint: "2", keyCode: "Digit2" },
  preset3: { label: "プリセット3", keyHint: "3", keyCode: "Digit3" },
  preset4: { label: "プリセット4", keyHint: "4", keyCode: "Digit4" },
  preset5: { label: "プリセット5", keyHint: "5", keyCode: "Digit5" },
  preset6: { label: "プリセット6", keyHint: "6", keyCode: "Digit6" },
};

export const PRESET_ORDER = [
  "redo",
  "undo",
  "pen",
  "eraser",
  "eyedrop",
  "flip",
  "lasso",
  "fill",
  "hand",
  "zoomIn",
  "zoomOut",
  "clear",
  "preset1",
  "preset2",
  "preset3",
  "preset4",
  "preset5",
  "preset6",
] as const;

export const LAYOUT_TEMPLATES: LayoutTemplate[] = [
  {
    id: "standard",
    name: "標準（2×2 + サイズ）",
    description: "戻す・やり直す・ペン・消しゴムの最小王道セット",
    rows: 2,
    cols: 2,
    sizeCol: 2,
    sizeStartRow: 0,
    slots: [
      { id: "redo", label: "やり直す", keyHint: "Ctrl+Y", keyCode: "KeyY" },
      { id: "eraser", label: "消しゴム", keyHint: "E", keyCode: "KeyE" },
      { id: "undo", label: "戻す", keyHint: "Ctrl+Z", keyCode: "KeyZ" },
      { id: "pen", label: "ペン", keyHint: "B", keyCode: "KeyB" },
    ],
  },
  {
    id: "painter",
    name: "厚塗り・イラスト特化",
    description: "左右反転・スポイト・プリセット1〜2を含む4×2配置",
    rows: 2,
    cols: 4,
    sizeCol: 4,
    sizeStartRow: 0,
    slots: [
      { id: "redo", label: "やり直す", keyHint: "Ctrl+Y", keyCode: "KeyY" },
      { id: "eraser", label: "消しゴム", keyHint: "E", keyCode: "KeyE" },
      { id: "pen", label: "ペン", keyHint: "B", keyCode: "KeyB" },
      { id: "undo", label: "戻す", keyHint: "Ctrl+Z", keyCode: "KeyZ" },
      { id: "flip", label: "左右反転", keyHint: "H", keyCode: "KeyH" },
      { id: "eyedrop", label: "スポイト", keyHint: "I", keyCode: "KeyI" },
      { id: "preset1", label: "プリセット1", keyHint: "1", keyCode: "Digit1" },
      { id: "preset2", label: "プリセット2", keyHint: "2", keyCode: "Digit2" },
    ],
  },
  {
    id: "artjam",
    name: "Art Jam 速描きセット",
    description: "投げ縄・塗り・手のひら・プリセットを素早く切替",
    rows: 3,
    cols: 3,
    sizeCol: 3,
    sizeStartRow: 0,
    slots: [
      { id: "undo", label: "戻す", keyHint: "Ctrl+Z", keyCode: "KeyZ" },
      { id: "redo", label: "やり直す", keyHint: "Ctrl+Y", keyCode: "KeyY" },
      { id: "flip", label: "左右反転", keyHint: "H", keyCode: "KeyH" },
      { id: "pen", label: "ペン", keyHint: "B", keyCode: "KeyB" },
      { id: "eraser", label: "消しゴム", keyHint: "E", keyCode: "KeyE" },
      { id: "eyedrop", label: "スポイト", keyHint: "I", keyCode: "KeyI" },
      { id: "lasso", label: "投げ縄", keyHint: "L", keyCode: "KeyL" },
      { id: "fill", label: "塗りつぶし", keyHint: "G", keyCode: "KeyG" },
      { id: "hand", label: "手のひら", keyHint: "Space", keyCode: "Space" },
    ],
  },
];

export const TEST_BRUSH_PRESETS: BrushPreset[] = [
  { id: 1, name: "下描き鉛筆", color: "#64748b", size: 8, opacity: 0.55 },
  { id: 2, name: "主線Gペン", color: "#0f172a", size: 4, opacity: 1.0 },
  { id: 3, name: "塗り丸ペン", color: "#3b82f6", size: 22, opacity: 0.85 },
];

export const GUIDE_PAGES: GuidePage[] = [
  {
    category: "1 / 12",
    title: "Magma 左手デバイスとは？",
    subtitle: "iPad・ペンタブ・片手操作を劇的に快適にする仮想左手キーパッド",
    steps: [
      {
        heading: "① ブラウザ上のMagmaキャンバスに直接浮かぶ補助パッド",
        detail:
          "専用アプリのインストール不要。Magmaの描画画面を開いた状態でお気に入りをタップするだけで、画面上にコンパクトな左手デバイスが表示されます。",
      },
      {
        heading: "② ワンタップでショートカットキーを自動送信",
        detail:
          "「戻す(Ctrl+Z)」「やり直す(Ctrl+Y)」「ペン(B)」「消しゴム(E)」「サイズ変更」など、頻繁に使うキーを親指や左手で直感的に押せます。",
      },
      {
        heading: "③ 上部バーで移動・テーマ色変更・タイマー管理も完結",
        detail:
          "青いヘッダーをドラッグして好きな場所へ移動でき、Art Jam用のカウントダウンタイマーや4色のテーマ切替も搭載しています。",
      },
    ],
    tip: "描画の邪魔にならないよう、右上の「－」ボタンでいつでも細長いバーに折りたためます。",
    diagramId: "p1_overview",
  },
  {
    category: "2 / 12",
    title: "移動・65〜160%拡大縮小・バー最小化の操作",
    subtitle:
      "iPad miniから大型液タブまで、手の大きさやキャンバス位置に合わせて自在にフィット",
    steps: [
      {
        heading: "① 上部カラーバーをドラッグして画面の好きな場所へ移動",
        detail:
          "デバイス上部の色付きヘッダー部分を指やペン・マウスでつかんで動かすと、利き手（左手・右手）やツールバーの位置に合わせて画面内のどこへでも配置できます。",
      },
      {
        heading:
          "② 右下角の斜めグリップ（または編集バーの倍率－/＋）で65%〜160%拡大縮小",
        detail:
          "デバイス右下角の斜め線ハンドルをドラッグすると、文字やボタンの比率を保ったまま65%〜160%まで無段階にサイズ変更できます。編集モード下部の「100% － / ＋」でも10%刻みで調整可能です。",
      },
      {
        heading:
          "③ 右上の「－」ボタンで細長いヘッダーバーだけに折りたたみ（最小化）",
        detail:
          "キャンバス全体を広く見渡したい時は、右上の「－」を1タップ。キーパッド部分だけが折りたたまれ、タイマーだけを表示したスリムバーになります。もう一度「－」を押すと元の大きさに戻ります。",
      },
    ],
    tip: "もう一度お気に入りを押すか、右上の「×」ボタンを押すといつでもスッキリ閉じられます。",
    diagramId: "p2_move_scale_minimize",
  },
  {
    category: "3 / 12",
    title: "4色テーマ着せ替え＆静音タイマーの使い方",
    subtitle:
      "気分に合わせたカラー変更と、深夜・図書館・カフェでも安心な無音＆極小音量設計",
    steps: [
      {
        heading:
          "① ヘッダー左端の4色の丸ボタン（青・ピンク・緑・紫）で即時着せ替え",
        detail:
          "左上の4つの丸アイコンをタップするだけで、ヘッダーバー・ボタン枠線・サイズカードの色合いが「ブルー／ピンク／グリーン／パープル」へ瞬時に切り替わります。",
      },
      {
        heading: "② タイマー表示（60:00など）をタップして設定パネルを開く",
        detail:
          "丸ボタン横のタイマーチップを押すと設定パネルが開き、「カウントダウン（ワンドロ60分/30分/15分/5分・自由入力）」と「カウントアップ（経過時間計測）」を切り替えられます。",
      },
      {
        heading:
          "③ 音量0〜100%スライダー・完全無音（点滅のみ）・テスト鳴らし対応",
        detail:
          "初期音量は周囲に漏れない極小12%に設定済み。「無音・点滅のみにする」を押せば音を一切鳴らさず赤い画面点滅だけで終了を通知します。事前に「テスト鳴らし」で実際の音を確認できます。",
      },
    ],
    tip: "カウントダウンが「00:00」になるとタイマーチップが赤く点滅してお知らせします。「リセット」でいつでも元の時間に戻せます。",
    diagramId: "p3_themes_silent_timer",
  },
  {
    category: "4 / 12",
    title: "縦長「▲ サイズ / ▼」カードとリアルタイムpx表示",
    subtitle:
      "目視で太さを確認しながら、ストロークの合間に一瞬でブラシ径を上下させる",
    steps: [
      {
        heading:
          "① 上半分「▲ サイズ」タップで太く、下半分「▼」タップで細く調整",
        detail:
          "縦2マス分の大きなサイズカードは、上半分を押すとブラシサイズが増加（＋2px / ]キー送信）、色付きの下半分を押すと減少（－2px / [キー送信）します。親指を見ずに押し分けられる設計です。",
      },
      {
        heading: "② カード中央に現在のブラシ太さ（px数値）をリアルタイム表示",
        detail:
          "サイズを変更するとカード中央の「--」が「16px」「24px」のようにリアルタイム更新されるため、キャンバスに試し描きする前から現在のペン太さを一目で把握できます。",
      },
      {
        heading: "③ サイズカード自体も編集モードで好きな列へドラッグ移動可能",
        detail:
          "初期状態では右端に配置されていますが、「編集」を押してドラッグすれば、左端や中央など自分の親指が最も届きやすい列へ自由に移動できます。",
      },
    ],
    tip: "ラフ描きは大きく（30〜60px）、主線入れは細く（4〜12px）とメリハリをつけると描画スピードが格段に上がります。",
    diagramId: "p4_realtime_brush_sync",
  },
  {
    category: "5 / 12",
    title: "iPad・液タブで疲れない！片手お絵描き配置のコツ",
    subtitle:
      "視線移動と腕の往復を減らして、長時間でもサクサク描けるゴールデン配置",
    steps: [
      {
        heading: "① 最上段（1行目）に「やり直す・消しゴム・ペン・戻す」を集約",
        detail:
          "お絵描きで最も押す回数が多い「戻す(Ctrl+Z)」「やり直す(Ctrl+Y)」「ペン(B)」「消しゴム(E)」を1段目に並べることで、画面端のツールバーまで手を伸ばす動作をゼロにします。",
      },
      {
        heading:
          "② 2段目に「左右反転(H)・スポイト(I)・手のひら(Space)・プリセット」を配置",
        detail:
          "デッサンの歪みを瞬時に確認する「左右反転(H)」と色拾い「スポイト(I)」を親指の届く2段目に入れると、キャンバスのバランス確認と着彩テンポが劇的に向上します。",
      },
      {
        heading:
          "③ 迷ったら「標準」「厚塗り・イラスト特化」「Art Jam 速描き」から一括適用",
        detail:
          "「編集」からいずれかのボタンをタップすると開くパネル下部に、用途別の3大おすすめテンプレートを用意。1タップで理想の配列へ切り替えられます。",
      },
    ],
    tip: "左手デバイスをキャンバスのすぐ隣に浮かべておくと、視線をキャンバスから外さずにブラインドタッチ感覚で操作できます。",
    diagramId: "p5_one_handed_tips",
  },
  {
    category: "6 / 12",
    title: "編集モードでのドラッグ＆ドロップ位置入替",
    subtitle:
      "ボタン同士も、縦2マス分の「サイズ」カードも、つかんで離すだけで直感入替",
    steps: [
      {
        heading: "① 右上の「編集」ボタンを押して編集モードへ切り替える",
        detail:
          "ヘッダー右上の「編集」をタップするとボタン表示が「完了」に変わり、各キーの下に割り当てキー名が表示され、空き枠には「＋」マークが現れます。",
      },
      {
        heading:
          "② 動かしたいボタンをつかんで、入れ替え先の枠へドラッグ＆ドロップ",
        detail:
          "入れ替えたいボタンをドラッグして別のボタン（または空き枠）の上で離すと、2つの枠の中身がそのまま入れ替わります。表示名もキー設定も自動で追従します。",
      },
      {
        heading: "③ 縦長「▲ サイズ / ▼」カードもドラッグで列ごと入替可能",
        detail:
          "右端の縦2マス「サイズ」カードをつかんで左側の列へドロップすると、縦2マス形状を保ったまま指定した列へ移動し、元の列のボタンは空いた列へ綺麗にスライドします。",
      },
    ],
    tip: "配置を整え終わったら右上の「完了」を押すと、通常のお絵描きモードに戻り誤ドラッグを防げます。",
    diagramId: "p6_edit_dnd_swap",
  },
  {
    category: "7 / 12",
    title: "Magma（JAM）のツールプリセット 1〜6 の登録方法",
    subtitle:
      "下描き鉛筆・主線ペン・塗りブラシ・ぼかしを1ボタンで切り替える基本設定",
    steps: [
      {
        heading:
          "① Magmaのブラシ設定で好みのペン（種類・太さ・不透明度）を作る",
        detail:
          "Magmaのキャンバス画面で、ブラシの種類（鉛筆・Gペン・エアブラシ等）、太さ（Size）、不透明度（Opacity）を自分の描きやすい状態に調整します。",
      },
      {
        heading: "② プリセット枠（1〜6番）へ現在のブラシ状態を保存する",
        detail:
          "Magma上部のツールバー／プリセットスロット（1〜6番）を右クリック（またはメニューから「Save to Tool Preset 1〜6」）して、調整したブラシを登録します。",
      },
      {
        heading: "③ 数字キー「1」〜「6」を押すだけでいつでも瞬時に呼び出し！",
        detail:
          "プリセット1〜6に保存したブラシは、キーボードの数字キー「1」「2」「3」「4」「5」「6」を押すだけで、パネルを開かずに一瞬で切り替わります。",
      },
    ],
    tip: "おすすめ例：1＝下描き鉛筆、2＝主線Gペン、3＝塗り丸ペン、4＝エアブラシ、5＝水彩ぼかし、6＝細部修正ペン にすると迷いません！",
    diagramId: "p7_jam_presets_register",
  },
  {
    category: "8 / 12",
    title: "好きな表示名とショートカットキーを自由に登録",
    subtitle:
      "プリセット選択から自由なキー入力（Ctrl+Z / Shift+Alt+S / 数字キー等）まで完全対応",
    steps: [
      {
        heading:
          "① 「編集」モード中に登録したいボタン（または「＋」空き枠）をタップ",
        detail:
          "編集モード状態で任意の枠をタップすると、デバイスのすぐ横に「機能割り当て」パネルが開き、選択中の枠番号（例：枠 #5）が表示されます。",
      },
      {
        heading:
          "② プルダウンから定番機能を選ぶか「カスタムキー（自由入力）」を選択",
        detail:
          "一覧から「スポイト(I)」「左右反転(H)」「投げ縄(L)」「プリセット1〜3」などを選ぶだけで即登録。独自のキーを使いたい時は一番下の「カスタムキー（自由入力）」を選びます。",
      },
      {
        heading: "③ 「表示名」と「割り当てキー」を入力して「完了」を押すだけ",
        detail:
          "例えば表示名に「主線ペン」、割り当てキーに「2」と入力すれば、ボタン表面に「主線ペン」、下に小さく「2」と表示され、タップ時にそのキーが送信されます。",
      },
    ],
    tip: "不要になった枠はプルダウンから「空き枠（ブランク）」を選ぶと、すっきりした空白スロットに戻せます。",
    diagramId: "p8_custom_key_register",
  },
  {
    category: "9 / 12",
    title: "行・列の増減（1〜4行 × 2〜6列）と自動再配置",
    subtitle:
      "画面サイズに合わせてボタン数を増減しても、大切な登録ボタンが消えない安心設計",
    steps: [
      {
        heading:
          "① 「編集」モード下部のスリムバーにある「行 －/＋」「列 －/＋」をタップ",
        detail:
          "編集モードにするとデバイス下端にスリム操作バーが現れます。「行」は1〜4行、「列」は2〜6列の範囲でワンタップずつ増減できます。",
      },
      {
        heading:
          "② 座標保持＆自動再配置（オートリロケート）でボタンを自動保護！",
        detail:
          "行や列を減らした際、内側にあるボタンの座標はそのまま維持され、はみ出した列・行にあったボタンも空き枠があれば自動的に空きスロットへ移動して保護されます。",
      },
      {
        heading: "③ 空き枠がゼロで消去が発生する時だけ確認バーを表示",
        detail:
          "すべての枠が埋まっている状態でさらに縮小する場合のみ、「ボタン◯個が消去されます。縮小しますか？」と確認バーが出るため、誤操作で設定を失う心配がありません。",
      },
    ],
    tip: "間違えて変更してしまった時は、スリムバー右端の「初期化」ボタンでいつでも初期の3列×2行レイアウトへ戻せます。",
    diagramId: "p9_row_col_auto_relocate",
  },
  {
    category: "10 / 12",
    title: "M1共有コードを使った設定のバックアップ＆復元",
    subtitle:
      "行数・列数・全ボタンのキー配置・サイズカード位置・倍率まで1本の文字列に凝縮",
    steps: [
      {
        heading: "① 編集バーの「共有」ボタンを押して「M1コピー」をタップ",
        detail:
          "「編集 ＞ 共有」を開くと、現在のレイアウト全体が「M1:eyJ2Ijox...」という専用コードに自動変換されています。「M1コピー」を押すとクリップボードにコピーされます。",
      },
      {
        heading: "② メモ帳・Discordの自分専用サーバー・Keepなどに貼り付けて保管",
        detail:
          "ブラウザの履歴やCookieを削除した時の保険として、お気に入りのボタン配置が完成したらM1コードをメモアプリへ保存しておくのがおすすめです。",
      },
      {
        heading:
          "③ 復元・別端末移行時は入力欄にM1コードを貼り付けて「読込」を押す",
        detail:
          "iPadとPCで同じ配置を使いたい時や設定を戻したい時は、入力欄に「M1:...」を貼り付けて「読込」を押すだけで、すべてのボタン配置・倍率まで一瞬で完全復元されます。",
      },
    ],
    tip: "お絵描き仲間やフォロワーさんに自分のおすすめ左手デバイス配置をSNSでシェアするのにもそのまま使えます！",
    diagramId: "p10_m1_share_backup",
  },
  {
    category: "11 / 12",
    title: "JAM標準ショートカット（Edit ＞ Keyboard Shortcuts）連携",
    subtitle:
      "Magma側の自由なキー設定と左手デバイスを噛み合わせて最強の作業環境を作る",
    steps: [
      {
        heading:
          "① Magma画面左上メニュー「Edit ＞ Keyboard Shortcuts」を開く",
        detail:
          "Magmaのキャンバス画面左上にある「Edit」をクリックし、メニュー下部の「Keyboard Shortcuts...」を選択すると、Magmaの全機能キー割り当て一覧が開きます。",
      },
      {
        heading:
          "② 検索欄で機能を探し、右側のキー枠をクリックして好きなキーを割り当て",
        detail:
          "検索ボックスに「Preset」「Flip」「Brush」などと入力し、変更したい項目の右側キー枠をクリックして割り当てたいキー（例：1, 2, H, [ , ] ）を1回押します。",
      },
      {
        heading:
          "③ 左手デバイスの「割り当てキー」に同じ文字を設定して完全連携！",
        detail:
          "Magma側で設定したキー文字と、本ツールの「編集 ＞ カスタムキー」に入力した文字を一致させれば、ブラシプリセット切替もキャンバス操作もすべて左手デバイスから一発操作できます。",
      },
    ],
    tip: "※必ずキーボードが「半角英数（IMEオフ）」の状態で操作してください。全角ひらがな入力状態だとショートカットが反応しません。",
    diagramId: "p11_jam_shortcuts_integration",
  },
  {
    category: "12 / 12",
    title: "このツール気に入ったらフォローしてね！",
    subtitle:
      "MagmaやArt Jamでのお絵描きがもっと楽しくなったら、ぜひ応援よろしくお願いします！",
    steps: [
      {
        heading: "① このツール気に入ったらフォローしてね！（by Houdana✦）",
        detail:
          "最後まで全12ページの図解ガイドをご覧いただきありがとうございます！日々のイラスト作品やArt Jamでの制作物をMagmaギャラリーで公開していますので、ぜひフォローやいいねで応援していただけると嬉しいです！",
      },
      {
        heading: "② Magma ギャラリー＆BOOTHショップのご案内",
        detail:
          "登録ページの「Magmaで Houdana✦ をフォローする ↗」および「BOOTHショップを見る ↗」から、作品一覧や他の便利な制作支援アイテムもご覧いただけます。",
      },
      {
        heading: "③ さっそく右上の「×」または「？」を押して使ってみよう！",
        detail:
          "このヘルプを閉じるとすぐに左手デバイスの操作画面に戻ります。素敵な Magma ＆ Art Jam ライフをお楽しみください！",
      },
    ],
    tip: "by Houdana✦ ｜ ギャラリーURL：https://magma.com/artist/eieieo/gallery",
    diagramId: "p12_closing_follow",
  },
];
