export interface SpritesheetConfig {
  columns: number;
  frameCount: number;
  quality: number;
  format: 'image/png' | 'image/jpeg';
  resize: { enabled: boolean; width: number; height: number };
}

export interface ExtractedFrame {
  id: string;
  canvas: HTMLCanvasElement;
  dataUrl: string;
  isHidden: boolean;
}

export interface LibraryItem {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: number;
}

export interface FootprintType {
  rows: number;
  cols: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface CropSettings {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
