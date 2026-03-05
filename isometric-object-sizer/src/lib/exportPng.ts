import type { AppState } from '../types';
import { drawDiamond, getTileCenters } from './isoMath';

export const exportCanvasAsPng = (state: AppState) => {
    const { tileWidth, tileHeight, footprint, scale, opacity, image } = state;

    // 1. Create offscreen canvas (fixed 1024x1024 as per requirement)
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    // 2. Draw Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 1024, 1024);

    const cx = 512;
    const cy = 512;

    // 3. Draw Grid
    const tileCenters = getTileCenters(footprint, tileWidth, tileHeight);
    tileCenters.forEach(center => {
        drawDiamond(ctx, cx + center.x, cy + center.y, tileWidth, tileHeight, 'rgba(20, 20, 20, 0.1)');
    });

    // 4. Draw Center Cross
    ctx.strokeStyle = 'rgba(255, 0, 0, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy);
    ctx.lineTo(cx + 20, cy);
    ctx.moveTo(cx, cy - 20);
    ctx.lineTo(cx, cy + 20);
    ctx.stroke();

    // 5. Draw Object
    if (image) {
        ctx.save();
        ctx.globalAlpha = opacity;

        const drawWidth = image.width * scale;
        const drawHeight = image.height * scale;

        ctx.drawImage(
            image,
            cx - drawWidth / 2,
            cy - drawHeight / 2,
            drawWidth,
            drawHeight
        );

        ctx.restore();
    }

    // 6. Trigger Download
    const link = document.createElement('a');
    link.download = 'preview_export.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
};
