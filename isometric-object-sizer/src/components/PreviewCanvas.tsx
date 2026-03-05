import React, { useRef, useEffect } from 'react';
import type { AppState } from '../types';
import { drawDiamond, getTileCenters } from '../lib/isoMath';

interface PreviewCanvasProps {
    state: AppState;
}

const PreviewCanvas: React.FC<PreviewCanvasProps> = ({ state }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;

        const render = () => {
            const { width, height } = canvas;
            const { tileWidth, tileHeight, footprint, scale, opacity, image } = state;

            // Clear
            ctx.clearRect(0, 0, width, height);

            const cx = width / 2;
            const cy = height / 2;

            // 1. Draw Centered Grid / Footprint
            const tileCenters = getTileCenters(footprint, tileWidth, tileHeight);
            tileCenters.forEach(center => {
                drawDiamond(ctx, cx + center.x, cy + center.y, tileWidth, tileHeight, 'rgba(20, 20, 20, 0.1)');
            });

            // 2. Draw Center Cross (Visual Aid)
            ctx.strokeStyle = 'rgba(255, 0, 0, 0.3)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx - 20, cy);
            ctx.lineTo(cx + 20, cy);
            ctx.moveTo(cx, cy - 20);
            ctx.lineTo(cx, cy + 20);
            ctx.stroke();

            // 3. Draw Object
            if (image) {
                ctx.save();
                ctx.globalAlpha = opacity;

                const drawWidth = image.width * scale;
                const drawHeight = image.height * scale;

                // Centered Draw: Image bottom-center is usually anchored to tile center, 
                // but requirement says "footprint center 기준으로 배치" and "centered draw".
                // Draw image such that its center is at (cx, cy)
                ctx.drawImage(
                    image,
                    cx - drawWidth / 2,
                    cy - drawHeight / 2,
                    drawWidth,
                    drawHeight
                );

                ctx.restore();
            }

            animationFrameId = requestAnimationFrame(render);
        };

        render();

        return () => {
            cancelAnimationFrame(animationFrameId);
        };
    }, [state]);

    return (
        <div className="w-full h-full bg-[#F5F5F3] border border-[#141414]/10 rounded-sm overflow-hidden flex items-center justify-center p-4">
            <canvas
                ref={canvasRef}
                width={1024}
                height={1024}
                className="max-w-full max-h-full object-contain bg-white shadow-inner"
            />
        </div>
    );
};

export default PreviewCanvas;
