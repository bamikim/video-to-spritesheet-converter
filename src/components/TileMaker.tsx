import React, { useState, useRef, useEffect } from 'react';
import {
    Upload,
    Download,
    RotateCcw,
    Layers,
    Maximize,
    Move,
    Info,
    Grid3X3,
    Image as ImageIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { drawDiamond } from '../lib/isoMath';

interface TileMakerProps {
    onSendToLibrary?: (item: { name: string; dataUrl: string }) => void;
}

const TileMaker: React.FC<TileMakerProps> = ({ onSendToLibrary }) => {
    const [image, setImage] = useState<HTMLImageElement | null>(null);
    const [sourceFileName, setSourceFileName] = useState('tile_asset');
    const [tileWidth, setTileWidth] = useState(256);
    const [tileHeight, setTileHeight] = useState(128);
    const [scale, setScale] = useState(1.0);
    const [rotation, setRotation] = useState(0);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [opacity, setOpacity] = useState(1.0);
    const [clipToDiamond, setClipToDiamond] = useState(true);
    const [resultUrl, setResultUrl] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const dragStartRef = useRef<{ x: number, y: number, initialOffset: { x: number, y: number } } | null>(null);

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setSourceFileName(file.name.split('.')[0]);
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    setImage(img);
                    setResultUrl(null);
                };
                img.src = event.target?.result as string;
            };
            reader.readAsDataURL(file);
        }
    };

    const draw = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const cx = canvas.width / 2;
        const cy = canvas.height / 2;

        if (image) {
            ctx.save();
            ctx.translate(cx + offset.x, cy + offset.y);

            // Correct isometric projection: scale then rotate (applied backwards)
            ctx.scale(1, 0.5);
            ctx.rotate((45 + rotation) * Math.PI / 180);

            ctx.globalAlpha = opacity;

            const drawW = image.width * scale;
            const drawH = image.height * scale;

            ctx.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();
        }

        // 2. Draw helper diamond (guide) - Draw AFTER image or with different style
        ctx.setLineDash([5, 5]);
        drawDiamond(ctx, cx, cy, tileWidth, tileHeight, 'rgba(255, 255, 255, 0.5)', false);
        ctx.strokeStyle = '#141414';
        ctx.setLineDash([]);
        drawDiamond(ctx, cx, cy, tileWidth, tileHeight, 'transparent', false);

        // Border for the actual tile area
        ctx.strokeStyle = '#141414';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - tileWidth / 2, cy - tileHeight / 2, tileWidth, tileHeight);
        ctx.setLineDash([]);
    };

    useEffect(() => {
        draw();
    }, [image, tileWidth, tileHeight, scale, rotation, offset, opacity]);

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        dragStartRef.current = { x: e.clientX, y: e.clientY, initialOffset: { ...offset } };
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDragging && dragStartRef.current && canvasRef.current) {
                const rect = canvasRef.current.getBoundingClientRect();
                const scaleX = canvasRef.current.width / rect.width;
                const scaleY = canvasRef.current.height / rect.height;

                const dx = (e.clientX - dragStartRef.current.x) * scaleX;
                const dy = (e.clientY - dragStartRef.current.y) * scaleY;

                setOffset({
                    x: dragStartRef.current.initialOffset.x + dx,
                    y: dragStartRef.current.initialOffset.y + dy
                });
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
            dragStartRef.current = null;
        };

        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    const handleExport = () => {
        // Create a temporary canvas of exact tile size
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = tileWidth;
        exportCanvas.height = tileHeight;
        const eCtx = exportCanvas.getContext('2d');
        if (!eCtx || !image) return;

        if (clipToDiamond) {
            drawDiamond(eCtx, tileWidth / 2, tileHeight / 2, tileWidth, tileHeight, 'white', false);
            eCtx.clip();
        }

        // Background is already transparent by default in new canvas
        eCtx.save();
        eCtx.translate(tileWidth / 2 + offset.x, tileHeight / 2 + offset.y);

        // Correct isometric projection: scale then rotate (applied backwards)
        eCtx.scale(1, 0.5);
        eCtx.rotate((45 + rotation) * Math.PI / 180);

        eCtx.globalAlpha = opacity;

        const drawW = image.width * scale;
        const drawH = image.height * scale;
        eCtx.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH);
        eCtx.restore();

        setResultUrl(exportCanvas.toDataURL('image/png'));
    };

    const handleReset = () => {
        setTileWidth(256);
        setTileHeight(128);
        setScale(1.0);
        setRotation(0);
        setOffset({ x: 0, y: 0 });
        setOpacity(1.0);
        setResultUrl(null);
    };

    return (
        <div className="flex flex-col gap-8 p-8 max-w-[1600px] mx-auto min-h-screen">
            <header className="flex flex-col gap-2">
                <h2 className="text-3xl font-black italic tracking-tighter uppercase flex items-center gap-3">
                    <Grid3X3 className="text-[#141414]" size={32} />
                    Tile_Maker
                </h2>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">Transform flat textures into isometric tiles</p>
            </header>

            <div className="flex flex-col lg:flex-row gap-8 items-start">
                {/* Left Panel: Controls */}
                <div className="w-full lg:w-80 flex flex-col gap-6 sticky top-8">
                    <section className="bg-white border border-[#141414] p-6 rounded-sm shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
                        <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-6 flex items-center gap-2">
                            <Upload size={14} /> 01_Source_Input
                        </h3>
                        <label className="group relative flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-[#141414]/20 rounded-sm hover:border-[#141414] transition-all cursor-pointer bg-[#F9F9F7]">
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <ImageIcon className="text-[#141414]/30 group-hover:text-[#141414] transition-colors mb-2" size={24} />
                                <p className="text-[10px] m-0 font-mono uppercase opacity-40">Drop Texture</p>
                            </div>
                            <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                        </label>
                        {image && (
                            <div className="mt-4 p-2 bg-[#141414] text-white text-[9px] font-mono uppercase rounded-sm truncate text-center">
                                {sourceFileName}.png
                            </div>
                        )}
                    </section>

                    <section className="bg-white border border-[#141414] p-6 rounded-sm shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
                        <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-6 flex items-center gap-2">
                            <Maximize size={14} /> 02_Projection_Settings
                        </h3>
                        <div className="space-y-6">
                            <div className="space-y-3">
                                <label className="text-[9px] font-mono uppercase opacity-50 block">Target Tile Size</label>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="flex flex-col gap-1">
                                        <label className="text-[8px] font-mono opacity-40 italic">Width</label>
                                        <input type="number" value={tileWidth} onChange={(e) => setTileWidth(parseInt(e.target.value) || 0)} className="p-2 border border-[#141414] rounded-sm text-xs font-mono" />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-[8px] font-mono opacity-40 italic">Height</label>
                                        <input type="number" value={tileHeight} onChange={(e) => setTileHeight(parseInt(e.target.value) || 0)} className="p-2 border border-[#141414] rounded-sm text-xs font-mono" />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4 pt-4 border-t border-[#141414]/10">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center text-[9px] font-mono uppercase opacity-50">
                                        <span>Texture Scale</span>
                                        <span className="text-[#141414]">{scale.toFixed(2)}x</span>
                                    </div>
                                    <input type="range" min="0.1" max="5.0" step="0.01" value={scale} onChange={(e) => setScale(parseFloat(e.target.value))} className="w-full h-6 accent-[#141414] md:h-1.5" />
                                </div>

                                <div className="space-y-2">
                                    <div className="flex justify-between items-center text-[9px] font-mono uppercase opacity-50">
                                        <span>Texture Rotation</span>
                                        <span className="text-[#141414]">{rotation}°</span>
                                    </div>
                                    <input type="range" min="-180" max="180" step="1" value={rotation} onChange={(e) => setRotation(parseInt(e.target.value))} className="w-full h-6 accent-[#141414] md:h-1.5" />
                                </div>

                                <div className="space-y-2">
                                    <div className="flex justify-between items-center text-[9px] font-mono uppercase opacity-50">
                                        <span>Opacity</span>
                                        <span className="text-[#141414]">{(opacity * 100).toFixed(0)}%</span>
                                    </div>
                                    <input type="range" min="0.1" max="1.0" step="0.01" value={opacity} onChange={(e) => setOpacity(parseFloat(e.target.value))} className="w-full h-6 accent-[#141414] md:h-1.5" />
                                </div>

                                <div className="flex items-center gap-3 pt-2">
                                    <button
                                        onClick={() => setClipToDiamond(!clipToDiamond)}
                                        className={`flex-1 py-2 px-3 border border-[#141414] rounded-sm text-[9px] font-mono uppercase transition-colors ${clipToDiamond ? 'bg-[#141414] text-white' : 'bg-white text-[#141414] hover:bg-[#F5F5F3]'}`}
                                    >
                                        {clipToDiamond ? 'Clip_ON' : 'Clip_OFF'}
                                    </button>
                                    <span className="text-[9px] font-mono uppercase opacity-40 italic">Mask to Diamond</span>
                                </div>
                            </div>
                        </div>
                    </section>

                    <div className="grid grid-cols-2 gap-4">
                        <button onClick={handleReset} className="py-4 bg-[#F5F5F3] border border-[#141414] text-[#141414] text-[10px] font-mono uppercase rounded-sm flex items-center justify-center gap-2 hover:bg-[#E4E3E0] transition-colors"><RotateCcw size={16} /> Reset</button>
                        <button onClick={handleExport} disabled={!image} className="py-4 bg-[#141414] text-white text-[10px] font-mono uppercase rounded-sm flex items-center justify-center gap-2 hover:bg-[#333] transition-colors disabled:opacity-50"><Download size={16} /> Bake_Tile</button>
                    </div>
                </div>

                {/* Center: Canvas View */}
                <div className="flex-1 flex flex-col gap-6">
                    <div className="bg-white border border-[#141414] rounded-sm overflow-hidden shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] flex-1 min-h-[500px] flex flex-col">
                        <div className="border-b border-[#141414] p-4 flex items-center justify-between bg-[#F5F5F3]">
                            <div className="flex items-center gap-3">
                                <Maximize size={16} />
                                <span className="text-[12px] font-black uppercase tracking-tight">Projection_Live_View</span>
                            </div>
                            <div className="text-[10px] font-mono uppercase opacity-40 px-3 py-1 bg-[#141414]/5 rounded-full flex items-center gap-2">
                                <Move size={10} /> Drag to adjust position
                            </div>
                        </div>
                        <div className="flex-1 flex items-center justify-center p-8 bg-[#E4E3E0]/30 overflow-hidden relative">
                            <canvas
                                ref={canvasRef}
                                width={1600}
                                height={1600}
                                onMouseDown={handleMouseDown}
                                style={{ touchAction: 'none' }}
                                className={`max-w-full max-h-full object-contain shadow-2xl bg-white border border-[#141414]/10 transition-transform ${isDragging ? 'cursor-grabbing scale-[0.99]' : 'cursor-crosshair'}`}
                            />
                        </div>
                    </div>

                    <div className="bg-[#141414] text-white/50 p-4 rounded-sm flex items-center gap-4 border-l-4 border-white">
                        <Info size={18} />
                        <p className="text-[10px] font-mono uppercase tracking-[0.15em] leading-relaxed">
                            Upload a top-down texture. The tool will project it as an isometric tile. Drag to reposition.
                        </p>
                    </div>

                    {/* Export Result Section */}
                    <AnimatePresence>
                        {resultUrl && (
                            <motion.section
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-white border border-[#141414] rounded-sm overflow-hidden shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]"
                            >
                                <div className="border-b border-[#141414] p-4 flex items-center justify-between bg-emerald-50">
                                    <div className="flex items-center gap-2 text-emerald-900">
                                        <Maximize size={16} />
                                        <span className="text-[12px] font-black uppercase">Final_Output_Preview</span>
                                    </div>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => {
                                                onSendToLibrary?.({ name: `${sourceFileName}_tile`, dataUrl: resultUrl });
                                            }}
                                            className="flex items-center gap-2 bg-white border border-[#141414] text-[#141414] px-5 py-2 rounded-sm text-[10px] font-mono uppercase hover:bg-emerald-100 transition-colors shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]"
                                        >
                                            <Layers size={14} />
                                            Send_To_Library
                                        </button>
                                        <button
                                            onClick={() => {
                                                const link = document.createElement('a');
                                                link.href = resultUrl;
                                                link.download = `${sourceFileName}_tile_${tileWidth}x${tileHeight}.png`;
                                                link.click();
                                            }}
                                            className="flex items-center gap-2 bg-[#141414] text-white px-5 py-2 rounded-sm text-[10px] font-mono uppercase hover:bg-[#333] transition-colors shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]"
                                        >
                                            <Download size={14} />
                                            Download_PNG
                                        </button>
                                    </div>
                                </div>
                                <div className="p-8 bg-[#141414]/5 flex justify-center items-center">
                                    <div className="relative p-8 bg-white border border-[#141414]/10 shadow-xl overflow-hidden transparent-checkerboard">
                                        <img
                                            src={resultUrl}
                                            alt="Baked Tile"
                                            className="max-w-none shadow-sm"
                                            style={{ width: tileWidth, height: tileHeight }}
                                        />
                                    </div>
                                </div>
                            </motion.section>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};

export { TileMaker };
