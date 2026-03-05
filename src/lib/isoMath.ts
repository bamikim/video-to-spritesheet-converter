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
 * Simplified: Returns the center of each tile in the footprint relative to the footprint center
 */
export const getTileCenters = (
    footprint: FootprintType,
    tw: number,
    th: number
): Point[] => {
    const centers: Point[] = [];
    const { rows, cols } = footprint;

    const offsetX = (cols - 1) * (tw / 2) - (rows - 1) * (tw / 2);
    const offsetY = (cols - 1) * (th / 2) + (rows - 1) * (th / 2);

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            centers.push({
                x: (c * tw / 2 - r * tw / 2) - offsetX / 2,
                y: (c * th / 2 + r * th / 2) - offsetY / 2
            });
        }
    }

    return centers;
};

/**
 * Calculates the total pixel dimensions for a given footprint
 */
export const getFootprintBounds = (
    footprint: FootprintType,
    tw: number,
    th: number
) => {
    const { rows, cols } = footprint;

    return {
        width: (cols + rows) * (tw / 2),
        height: (cols + rows) * (th / 2)
    };
};

/**
 * Calculates the bounding box size for a rotated and scaled image
 */
export const getRotatedBounds = (
    w: number,
    h: number,
    rotationDeg: number
) => {
    const rad = (rotationDeg * Math.PI) / 180;
    const sin = Math.abs(Math.sin(rad));
    const cos = Math.abs(Math.cos(rad));

    return {
        width: w * cos + h * sin,
        height: w * sin + h * cos
    };
};
