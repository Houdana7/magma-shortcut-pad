export interface SlotItem {
  id: string;
  label: string;
  keyHint: string;
  keyCode: string;
}

export interface ThemeConfig {
  id: number;
  name: string;
  bar: string;
  dot: string;
  border: string;
  tint: string;
  text: string;
  accentHover: string;
}

export interface GuideStep {
  heading: string;
  detail: string;
}

export interface GuidePage {
  category: string;
  title: string;
  subtitle: string;
  steps: GuideStep[];
  tip: string;
  diagramId: string;
}

export interface DeviceConfig {
  rows: number;
  cols: number;
  slots: Array<SlotItem | null>;
  sizeCol: number;
  sizeStartRow: number;
  scale: number;
  themeIdx: number;
}

export interface LayoutTemplate {
  id: string;
  name: string;
  description: string;
  rows: number;
  cols: number;
  sizeCol: number;
  sizeStartRow: number;
  slots: Array<SlotItem | null>;
}

export type TimerMode = "wandoro" | "elapsed";

export interface TimerSettings {
  mode: TimerMode;
  initialSec: number;
  muted: boolean;
  volume: number;
}

export type CanvasToolId =
  | "pen"
  | "eraser"
  | "eyedrop"
  | "lasso"
  | "fill"
  | "hand";

export interface BrushPreset {
  id: number;
  name: string;
  color: string;
  size: number;
  opacity: number;
}
