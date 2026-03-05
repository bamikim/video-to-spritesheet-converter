export type FootprintType = '1x1' | '2x1' | '1x2' | '2x2';

export interface AppState {
    tileWidth: number;
    tileHeight: number;
    footprint: FootprintType;
    scale: number;
    opacity: number;
    image: HTMLImageElement | null;
}

export interface Point {
    x: number;
    y: number;
}
