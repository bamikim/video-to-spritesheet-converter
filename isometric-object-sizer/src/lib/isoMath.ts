import type { Point, FootprintType } from '../types';

/**
 * Draws an isometric diamond centered at (cx, cy)
 */
export const drawDiamond = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    w: number,
    h: number,
    color: string = 'rgba(20, 20, 20, 0.2)',
    fill: boolean = true
) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h / 2); // Top
    ctx.lineTo(cx + w / 2, cy); // Right
    ctx.lineTo(cx, cy + h / 2); // Bottom
    ctx.lineTo(cx - w / 2, cy); // Left
    ctx.closePath();

    if (fill) {
        ctx.fillStyle = color;
        ctx.fill();
    }
    ctx.strokeStyle = 'rgba(20, 20, 20, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
};

/**
 * Gets the relative tile offsets for a given footprint
 */
export const getFootprintOffsets = (footprint: FootprintType): Point[] => {
    switch (footprint) {
        case '1x1': return [{ x: 0, y: 0 }];
        case '2x1': return [{ x: -0.5, y: -0.25 }, { x: 0.5, y: 0.25 }]; // This is tricky. 
        // In iso, 2x1 footprint means two tiles side-by-side along the X-axis.
        case '1x2': return [{ x: 0.5, y: -0.25 }, { x: -0.5, y: 0.25 }];
        case '2x2': return [
            { x: 0, y: -0.5 }, // Top
            { x: 1, y: 0 },    // Right
            { x: -1, y: 0 },   // Left
            { x: 0, y: 0.5 }   // Bottom
        ];
        default: return [{ x: 0, y: 0 }];
    }
};

/**
 * Simplified: Returns the center of each tile in the footprint relative to the footprint center
 */
export const getTileCenters = (
    footprint: FootprintType,
    tw: number,
    th: number
): Point[] => {
    // Let's use a simpler approach. 
    // 1x1: (0,0)
    // 2x1: (-tw/4, -th/4), (tw/4, th/4) -> actually along the X (right-down) axis
    // In isometric view:
    // Tile X axis moves by (tw/2, th/2)
    // Tile Y axis moves by (-tw/2, th/2)

    const centers: Point[] = [];
    let rows = 1;
    let cols = 1;

    if (footprint === '2x1') { cols = 2; rows = 1; }
    else if (footprint === '1x2') { cols = 1; rows = 2; }
    else if (footprint === '2x2') { cols = 2; rows = 2; }

    // Offset to center the group of tiles
    const offsetX = (cols - 1) * (tw / 2) - (rows - 1) * (tw / 2);
    const offsetY = (cols - 1) * (th / 2) + (rows - 1) * (th / 2);

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            // (c * tw/2 - r * tw/2), (c * th/2 + r * th/2)
            centers.push({
                x: (c * tw / 2 - r * tw / 2) - offsetX / 2,
                y: (c * th / 2 + r * th / 2) - offsetY / 2
            });
        }
    }

    return centers;
};
