import type { FootprintType, CropSettings } from '../types';
import { getRotatedBounds } from './isoMath';

// Helper to generate filename based on user request
export const getExportFileName = (
    baseName: string,
    frameCount: number,
    width: number,
    height: number,
    isSpritesheet: boolean = true
): string => {
    const cleanBase = baseName.replace(/\.[^/.]+$/, ""); // Remove extension
    const type = isSpritesheet ? `${frameCount}f` : '1f';
    return `${cleanBase}_${type}_${Math.round(width)}x${Math.round(height)}.png`;
};

export const exportCanvasAsPng = (
    tileWidth: number,
    tileHeight: number,
    footprint: FootprintType,
    scale: number,
    opacity: number,
    rotation: number,
    crop: CropSettings,
    image: HTMLImageElement | null
): string | null => {
    if (!image) return null;

    // 1. Calculate image dimensions after crop
    const sourceWidth = image.width - (crop.left + crop.right);
    const sourceHeight = image.height - (crop.top + crop.bottom);

    if (sourceWidth <= 0 || sourceHeight <= 0) return null;

    // 2. Apply scale
    const scaledWidth = sourceWidth * scale;
    const scaledHeight = sourceHeight * scale;

    // 3. Calculate bounding box after rotation
    const bounds = getRotatedBounds(scaledWidth, scaledHeight, rotation);

    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(bounds.width);
    canvas.height = Math.ceil(bounds.height);
    const ctx = canvas.getContext('2d', { alpha: true });

    if (!ctx) return null;

    // Ensure transparency
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 4. Render Object with Transformation (Transparent Background)
    ctx.save();
    ctx.globalAlpha = opacity;

    // Center and rotate
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);

    ctx.drawImage(
        image,
        crop.left, crop.top, sourceWidth, sourceHeight, // Source
        -scaledWidth / 2, -scaledHeight / 2, scaledWidth, scaledHeight // Destination
    );

    ctx.restore();

    return canvas.toDataURL('image/png');
};

export const exportSpritesheetFromFrames = (
    frames: HTMLCanvasElement[],
    columns: number,
    scale: number,
    opacity: number,
    rotation: number,
    crop: CropSettings,
    footprint: FootprintType
): string | null => {
    if (frames.length === 0) return null;

    // 1. Calculate dimensions for a single baked frame
    const sampleFrame = frames[0];
    const sourceWidth = sampleFrame.width - (crop.left + crop.right);
    const sourceHeight = sampleFrame.height - (crop.top + crop.bottom);

    if (sourceWidth <= 0 || sourceHeight <= 0) return null;

    const scaledWidth = sourceWidth * scale;
    const scaledHeight = sourceHeight * scale;
    const bounds = getRotatedBounds(scaledWidth, scaledHeight, rotation);

    const frameW = Math.ceil(bounds.width);
    const frameH = Math.ceil(bounds.height);

    // 2. Calculate spritesheet size
    const rows = Math.ceil(frames.length / columns);
    const sheetW = frameW * columns;
    const sheetH = frameH * rows;

    const canvas = document.createElement('canvas');
    canvas.width = sheetW;
    canvas.height = sheetH;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;

    ctx.clearRect(0, 0, sheetW, sheetH);

    // 3. Bake each frame into the sheet
    for (let i = 0; i < frames.length; i++) {
        const frame = frames[i];
        const col = i % columns;
        const row = Math.floor(i / columns);

        const posX = col * frameW + frameW / 2;
        const posY = row * frameH + frameH / 2;

        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.translate(posX, posY);
        ctx.rotate((rotation * Math.PI) / 180);

        ctx.drawImage(
            frame,
            crop.left, crop.top, sourceWidth, sourceHeight,
            -scaledWidth / 2, -scaledHeight / 2, scaledWidth, scaledHeight
        );
        ctx.restore();
    }

    return canvas.toDataURL('image/png');
};
