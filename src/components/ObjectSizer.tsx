import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Upload,
  RotateCcw,
  Download,
  Grid3X3,
  Maximize,
  Info,
  Play,
  Pause,
  Layers,
  CheckCircle2,
  Trash2,
  Eye,
  EyeOff,
  GripVertical,
  ChevronRight,
  MonitorPlay,
  Settings
} from 'lucide-react';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import type { FootprintType, CropSettings, ExtractedFrame, SpritesheetConfig } from '../types';
import { drawDiamond, getTileCenters, getFootprintBounds, getRotatedBounds } from '../lib/isoMath';
import { exportCanvasAsPng, exportSpritesheetFromFrames, getExportFileName } from '../lib/exportPng';
import { useFrameManagement } from '../hooks/useFrameManagement';
import { useVideoProcessor } from '../hooks/useVideoProcessor';

interface ObjectSizerProps {
  onSendToLibrary?: (item: { name: string; dataUrl: string }) => void;
}

const ObjectSizer: React.FC<ObjectSizerProps> = ({ onSendToLibrary }) => {
  // Common State
  const [tileWidth, setTileWidth] = useState(256);
  const [tileHeight, setTileHeight] = useState(128);
  const [footprint, setFootprint] = useState<FootprintType>({ rows: 1, cols: 1 });
  const [scale, setScale] = useState(1.0);
  const [opacity, setOpacity] = useState(1.0);
  const [rotation, setRotation] = useState(0);
  const [crop, setCrop] = useState<CropSettings>({ top: 0, right: 0, bottom: 0, left: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  // Image State
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  // Video & Spritesheet State
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [fps, setFps] = useState(10);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [previewFrameIndex, setPreviewFrameIndex] = useState(0);

  const [config, setConfig] = useState<SpritesheetConfig>({
    columns: 8,
    frameCount: 16,
    quality: 0.9,
    format: 'image/png',
    resize: { enabled: false, width: 256, height: 256 }
  });

  const [sourceFileName, setSourceFileName] = useState<string>('asset');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewIntervalRef = useRef<number | null>(null);

  const {
    extractedFrames,
    setExtractedFrames,
    selectedFrames,
    selectionMode,
    setSelectionMode,
    removeFrame,
    toggleFrameVisibility,
    toggleSelection,
    batchAction
  } = useFrameManagement();

  const { extractFrames } = useVideoProcessor(
    videoRef,
    videoFile,
    config,
    { width: 100, aspectRatio: '1:1', enabled: false },
    startTime,
    endTime,
    setExtractedFrames,
    setIsProcessing,
    setProgress,
    setError,
    resultUrl,
    setResultUrl
  );

  // Animation logic for preview
  useEffect(() => {
    const visibleFrames = extractedFrames.filter(f => !f.isHidden);
    if (isPlayingPreview && visibleFrames.length > 0) {
      previewIntervalRef.current = window.setInterval(() => {
        setPreviewFrameIndex(prev => (prev + 1) % visibleFrames.length);
      }, 1000 / fps);
    } else {
      if (previewIntervalRef.current) window.clearInterval(previewIntervalRef.current);
    }
    return () => {
      if (previewIntervalRef.current) window.clearInterval(previewIntervalRef.current);
    };
  }, [isPlayingPreview, extractedFrames, fps]);
  // Current display source
  const visibleFramesForPreview = useMemo(() => extractedFrames.filter(f => !f.isHidden), [extractedFrames]);
  const currentDisplayImage = visibleFramesForPreview.length > 0
    ? visibleFramesForPreview[previewFrameIndex % visibleFramesForPreview.length].canvas
    : image;

  // Asset Bounds
  const sourceWidth = currentDisplayImage ? Math.max(0, currentDisplayImage.width - (crop.left + crop.right)) : 0;
  const sourceHeight = currentDisplayImage ? Math.max(0, currentDisplayImage.height - (crop.top + crop.bottom)) : 0;
  const assetBounds = getRotatedBounds(sourceWidth * scale, sourceHeight * scale, rotation);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;

      // 1. Footprint
      const tileCenters = getTileCenters(footprint, tileWidth, tileHeight);
      tileCenters.forEach(center => {
        drawDiamond(ctx, cx + center.x, cy + center.y, tileWidth, tileHeight, 'rgba(20, 20, 20, 0.1)');
      });

      // 2. Center Cross
      ctx.strokeStyle = 'rgba(255, 0, 0, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy); ctx.lineTo(cx + 20, cy);
      ctx.moveTo(cx, cy - 20); ctx.lineTo(cx, cy + 20);
      ctx.stroke();

      // 3. Object
      if (currentDisplayImage) {
        ctx.save();
        ctx.translate(cx + offset.x, cy + offset.y);
        ctx.rotate((rotation * Math.PI) / 180);

        const fullW = (currentDisplayImage.width) * scale;
        const fullH = (currentDisplayImage.height) * scale;

        // A. Draw Full Original Image (Translucent)
        ctx.save();
        ctx.globalAlpha = opacity * 0.2;
        ctx.drawImage(currentDisplayImage, -fullW / 2, -fullH / 2, fullW, fullH);
        ctx.restore();

        // B. Calculate Cropped Area
        const sW = Math.max(0, currentDisplayImage.width - (crop.left + crop.right));
        const sH = Math.max(0, currentDisplayImage.height - (crop.top + crop.bottom));
        const dW = sW * scale;
        const dH = sH * scale;

        const dX = -fullW / 2 + crop.left * scale;
        const dY = -fullH / 2 + crop.top * scale;

        // C. Draw Actually Cropped Image
        if (sW > 0 && sH > 0) {
          ctx.save();
          ctx.globalAlpha = opacity;
          ctx.drawImage(currentDisplayImage, crop.left, crop.top, sW, sH, dX, dY, dW, dH);
          ctx.restore();

          // D. Guideline
          ctx.strokeStyle = '#FF0000';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 1;
          ctx.strokeRect(dX, dY, dW, dH);
          ctx.setLineDash([]);

          // E. Handles
          ctx.fillStyle = '#FF0000';
          const hs = 6;
          ctx.fillRect(dX - hs / 2, dY - hs / 2, hs, hs);
          ctx.fillRect(dX + dW - hs / 2, dY - hs / 2, hs, hs);
          ctx.fillRect(dX - hs / 2, dY + dH - hs / 2, hs, hs);
          ctx.fillRect(dX + dW - hs / 2, dY + dH - hs / 2, hs, hs);
        }
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [tileWidth, tileHeight, footprint, scale, opacity, rotation, crop, currentDisplayImage, offset]);

  // Drag Interactions
  const [isDragging, setIsDragging] = useState<{ edge: 'top' | 'right' | 'bottom' | 'left' | 'all' | 'object' | 'offset-x' | 'offset-y' | null }>({ edge: null });
  const dragStartRef = useRef<{ x: number, y: number, initialCrop: CropSettings, initialOffset: { x: number, y: number } } | null>(null);

  useEffect(() => {
    if (!isDragging.edge) return;

    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!dragStartRef.current) return;

      const { initialCrop, initialOffset, x: startX, y: startY } = dragStartRef.current;

      if (isDragging.edge === 'offset-x' || isDragging.edge === 'offset-y') {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (isDragging.edge === 'offset-x') {
          setOffset({ ...initialOffset, x: initialOffset.x + dx });
        } else {
          setOffset({ ...initialOffset, y: initialOffset.y + dy });
        }
        return;
      }

      if (!currentDisplayImage) return;

      // Canvas based dragging
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const scaleX = canvasRef.current.width / rect.width;
      const scaleY = canvasRef.current.height / rect.height;
      const currentMouseX = (e.clientX - rect.left) * scaleX;
      const currentMouseY = (e.clientY - rect.top) * scaleY;

      const cx = canvasRef.current.width / 2;
      const cy = canvasRef.current.height / 2;
      const rad = (-rotation * Math.PI) / 180;

      if (isDragging.edge === 'object') {
        const dx = currentMouseX - startX;
        const dy = currentMouseY - startY;
        setOffset({
          x: initialOffset.x + dx,
          y: initialOffset.y + dy
        });
      } else {
        const oX = cx + initialOffset.x;
        const oY = cy + initialOffset.y;
        const rx = currentMouseX - oX;
        const ry = currentMouseY - oY;
        const lx = rx * Math.cos(rad) - ry * Math.sin(rad);
        const ly = rx * Math.sin(rad) + ry * Math.cos(rad);

        const dx = (lx - startX) / scale;
        const dy = (ly - startY) / scale;
        const newCrop = { ...initialCrop };
        if (isDragging.edge === 'top') newCrop.top = Math.max(0, initialCrop.top + dy);
        else if (isDragging.edge === 'bottom') newCrop.bottom = Math.max(0, initialCrop.bottom - dy);
        else if (isDragging.edge === 'left') newCrop.left = Math.max(0, initialCrop.left + dx);
        else if (isDragging.edge === 'right') newCrop.right = Math.max(0, initialCrop.right - dx);
        else if (isDragging.edge === 'all') {
          newCrop.top = Math.max(0, initialCrop.top + dy);
          newCrop.bottom = Math.max(0, initialCrop.bottom - dy);
          newCrop.left = Math.max(0, initialCrop.left + dx);
          newCrop.right = Math.max(0, initialCrop.right - dx);
        }
        if (newCrop.top + newCrop.bottom >= currentDisplayImage.height) return;
        if (newCrop.left + newCrop.right >= currentDisplayImage.width) return;
        setCrop(newCrop);
      }
    };

    const handleGlobalMouseUp = () => {
      setIsDragging({ edge: null });
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isDragging, rotation, scale, currentDisplayImage]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!currentDisplayImage || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const cx = canvasRef.current.width / 2;
    const cy = canvasRef.current.height / 2;
    const oX = cx + offset.x;
    const oY = cy + offset.y;
    let rx = x - oX;
    let ry = y - oY;
    const rad = (-rotation * Math.PI) / 180;
    const lx = rx * Math.cos(rad) - ry * Math.sin(rad);
    const ly = rx * Math.sin(rad) + ry * Math.cos(rad);
    const fullW = currentDisplayImage.width * scale;
    const fullH = currentDisplayImage.height * scale;

    // lx/ly are source coordinates relative to object center
    const dX = -fullW / 2 + crop.left * scale;
    const dY = -fullH / 2 + crop.top * scale;
    const dW = (currentDisplayImage.width - crop.left - crop.right) * scale;
    const dH = (currentDisplayImage.height - crop.top - crop.bottom) * scale;
    const threshold = 15;

    let edge: 'top' | 'right' | 'bottom' | 'left' | 'all' | 'object' | null = null;
    if (Math.abs(ly - dY) < threshold) edge = 'top';
    else if (Math.abs(ly - (dY + dH)) < threshold) edge = 'bottom';
    else if (Math.abs(lx - dX) < threshold) edge = 'left';
    else if (Math.abs(lx - (dX + dW)) < threshold) edge = 'right';
    else if (lx > dX && lx < dX + dW && ly > dY && ly < dY + dH) edge = 'all';
    else edge = 'object';

    if (edge) {
      setIsDragging({ edge });
      if (edge === 'object') {
        dragStartRef.current = { x: x, y: y, initialCrop: { ...crop }, initialOffset: { ...offset } };
      } else {
        dragStartRef.current = { x: lx, y: ly, initialCrop: { ...crop }, initialOffset: { ...offset } };
      }
    }
  };

  const onVideoLoad = () => {
    if (videoRef.current) {
      const d = videoRef.current.duration;
      setDuration(d);
      setEndTime(d);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSourceFileName(file.name);
      if (file.type.startsWith('video/')) {
        if (videoUrl) URL.revokeObjectURL(videoUrl);
        setVideoFile(file);
        setVideoUrl(URL.createObjectURL(file));
        setImage(null);
        setExtractedFrames([]);
        setError(null);
        setResultUrl(null);
      } else {
        const reader = new FileReader();
        reader.onload = (event) => {
          const img = new Image();
          img.onload = () => {
            setImage(img);
            setVideoFile(null);
            setVideoUrl(null);
            setExtractedFrames([]);
            setError(null);
            setResultUrl(null);
          };
          img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleMouseUp = () => {
    setIsDragging({ edge: null });
    dragStartRef.current = null;
  };

  const handleReset = () => {
    setTileWidth(256);
    setTileHeight(128);
    setFootprint({ rows: 1, cols: 1 });
    setScale(1.0);
    setOpacity(1.0);
    setRotation(0);
    setCrop({ top: 0, right: 0, bottom: 0, left: 0 });
    setOffset({ x: 0, y: 0 });
    setExtractedFrames([]);
    setVideoFile(null);
    setVideoUrl(null);
    setImage(null);
    setConfig({
      columns: 8,
      frameCount: 16,
      quality: 0.9,
      format: 'image/png',
      resize: { enabled: false, width: 256, height: 256 }
    });
    setSourceFileName('asset');
    setError(null);
    setResultUrl(null);
  };

  const handleExport = () => {
    const visibleFrames = extractedFrames.filter(f => !f.isHidden);
    let dataUrl: string | null = null;
    if (visibleFrames.length > 0) {
      const canvases = visibleFrames.map(f => f.canvas);
      dataUrl = exportSpritesheetFromFrames(canvases, config.columns, scale, opacity, rotation, crop, footprint);
    } else if (image) {
      dataUrl = exportCanvasAsPng(tileWidth, tileHeight, footprint, scale, opacity, rotation, crop, image);
    }

    if (dataUrl) {
      setResultUrl(dataUrl);
    }
  };

  const downloadResult = () => {
    if (!resultUrl) return;

    // Calculate filename using the utility
    const visibleFrames = extractedFrames.filter(f => !f.isHidden);
    const isSpritesheet = visibleFrames.length > 0;
    const fCount = isSpritesheet ? visibleFrames.length : 1;

    // Bounds check for extension
    let w = 0, h = 0;
    if (isSpritesheet) {
      // Re-calculate bounds for filename info
      const sampleFrame = visibleFrames[0].canvas;
      const sW = sampleFrame.width - (crop.left + crop.right);
      const sH = sampleFrame.height - (crop.top + crop.bottom);
      const b = getRotatedBounds(sW * scale, sH * scale, rotation);
      w = b.width;
      h = b.height;
    } else if (image) {
      const sW = image.width - (crop.left + crop.right);
      const sH = image.height - (crop.top + crop.bottom);
      const b = getRotatedBounds(sW * scale, sH * scale, rotation);
      w = b.width;
      h = b.height;
    }

    const fileName = getExportFileName(sourceFileName, fCount, w, h, isSpritesheet);

    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="flex flex-col gap-4 min-h-[600px]">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left: Controls */}
        <div className="w-full lg:w-80 flex flex-col gap-6">
          <section className="bg-white border border-[#141414] p-4 rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
            <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-3 flex items-center gap-2">
              <Upload size={12} /> 01_Upload_Source
            </h3>
            <button onClick={() => fileInputRef.current?.click()} className="w-full py-2 bg-[#141414] text-white text-[10px] font-mono uppercase rounded-sm hover:bg-[#333] transition-colors">Select_Image/Video</button>
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={handleFileChange} />

            {videoFile && (
              <div className="mt-4 space-y-4">
                <div className="p-3 bg-[#F5F5F3] border border-dashed border-[#141414]/30 rounded-sm space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-[9px] font-mono uppercase opacity-50">Time_Range</label>
                    <span className="text-[9px] font-mono opacity-50 text-blue-600">{startTime.toFixed(1)}s - {endTime.toFixed(1)}s</span>
                  </div>
                  <div className="flex gap-2">
                    <input type="range" min="0" max={duration} step="0.1" value={startTime} onChange={(e) => setStartTime(Math.min(parseFloat(e.target.value), endTime - 0.1))} className="flex-1 accent-[#141414]" />
                    <input type="range" min="0" max={duration} step="0.1" value={endTime} onChange={(e) => setEndTime(Math.max(parseFloat(e.target.value), startTime + 0.1))} className="flex-1 accent-[#141414]" />
                  </div>
                </div>
                <div className="p-3 bg-[#F5F5F3] border border-dashed border-[#141414]/30 rounded-sm">
                  <div className="flex flex-col gap-2">
                    <label className="text-[9px] font-mono uppercase opacity-50 flex justify-between"><span>Frame_Density</span><span>{config.frameCount} Frames</span></label>
                    <input type="range" min="4" max="64" step="1" value={config.frameCount} onChange={(e) => setConfig({ ...config, frameCount: parseInt(e.target.value) })} className="w-full accent-[#141414]" />
                    <button onClick={extractFrames} disabled={isProcessing} className="w-full py-2 mt-2 bg-[#141414] text-white text-[10px] font-mono uppercase rounded-sm hover:bg-[#333] disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
                      {isProcessing ? (<><RotateCcw className="animate-spin" size={12} /> Extracting {progress}%</>) : (<><Layers size={12} /> Extract_Frames</>)}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {extractedFrames.length > 0 && (
            <section className="bg-white border border-[#141414] p-4 rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
              <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-3 flex items-center gap-2"><Grid3X3 size={12} /> 02_Spritesheet_Grid</h3>
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-mono uppercase opacity-50">Columns</label>
                <input type="number" min="1" max="16" value={config.columns} onChange={(e) => setConfig({ ...config, columns: Math.max(1, parseInt(e.target.value) || 1) })} className="p-1.5 border border-[#141414] rounded-sm text-xs bg-[#F9F9F7]" />
                <div className="text-[9px] font-mono opacity-50 italic mt-1"># Visible: {visibleFramesForPreview.length} / {extractedFrames.length}</div>
              </div>
            </section>
          )}

          <section className="bg-white border border-[#141414] p-4 rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
            <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-4 flex items-center gap-2"><Maximize size={12} /> 03_Isometric_Transform</h3>
            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-[9px] font-mono uppercase opacity-50">Footprint_Grid</label>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1"><label className="text-[8px] font-mono opacity-40">Rows</label><input type="number" min="1" value={footprint.rows} onChange={(e) => setFootprint({ ...footprint, rows: Math.max(1, parseInt(e.target.value) || 1) })} className="p-1.5 border border-[#141414] rounded-sm text-xs bg-[#F9F9F7]" /></div>
                  <div className="flex flex-col gap-1"><label className="text-[8px] font-mono opacity-40">Cols</label><input type="number" min="1" value={footprint.cols} onChange={(e) => setFootprint({ ...footprint, cols: Math.max(1, parseInt(e.target.value) || 1) })} className="p-1.5 border border-[#141414] rounded-sm text-xs bg-[#F9F9F7]" /></div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="space-y-2"><label className="text-[9px] font-mono uppercase opacity-50 flex justify-between"><span>Scale</span><span className="text-[#141414]">{scale.toFixed(2)}x</span></label><input type="range" min="0.2" max="2.5" step="0.01" value={scale} onChange={(e) => setScale(parseFloat(e.target.value))} className="w-full accent-[#141414] h-6 md:h-1.5" /></div>

                <div className="pt-2 border-t border-[#141414]/10">
                  <label className="text-[9px] font-mono uppercase opacity-50 mb-2 block text-blue-600">Output_Pixel_Size</label>
                  <div className="flex gap-2 items-center">
                    <div className="flex-1 flex flex-col gap-1">
                      <label className="text-[7px] font-mono uppercase opacity-40 text-center">Width</label>
                      <input
                        type="number"
                        value={Math.round(assetBounds.width)}
                        onChange={(e) => {
                          const val = Math.max(1, parseInt(e.target.value) || 1);
                          setScale(val / (assetBounds.width / scale));
                        }}
                        className="p-1 border border-[#141414] rounded-sm text-[10px] bg-[#F9F9F7] text-center"
                      />
                    </div>
                    <span className="text-[10px] opacity-30 mt-3 px-0.5">x</span>
                    <div className="flex-1 flex flex-col gap-1">
                      <label className="text-[7px] font-mono uppercase opacity-40 text-center">Height</label>
                      <input
                        type="number"
                        value={Math.round(assetBounds.height)}
                        onChange={(e) => {
                          const val = Math.max(1, parseInt(e.target.value) || 1);
                          setScale(val / (assetBounds.height / scale));
                        }}
                        className="p-1 border border-[#141414] rounded-sm text-[10px] bg-[#F9F9F7] text-center"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2"><label className="text-[9px] font-mono uppercase opacity-50 flex justify-between"><span>Rotation</span><span className="text-[#141414]">{rotation}°</span></label><input type="range" min="0" max="360" step="1" value={rotation} onChange={(e) => setRotation(parseInt(e.target.value))} className="w-full accent-[#141414] h-6 md:h-1.5" /></div>
                <div className="space-y-2"><label className="text-[9px] font-mono uppercase opacity-50 flex justify-between"><span>Opacity</span><span className="text-[#141414]">{(opacity * 100).toFixed(0)}%</span></label><input type="range" min="0.2" max="1.0" step="0.01" value={opacity} onChange={(e) => setOpacity(parseFloat(e.target.value))} className="w-full accent-[#141414] h-6 md:h-1.5" /></div>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#141414] p-4 rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
            <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-3 flex items-center gap-2">
              05_Position_Offset
            </h3>
            <p className="text-[9px] font-mono opacity-50 mb-3"># Tip: Drag empty area on canvas</p>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="flex flex-col gap-1">
                <label
                  onMouseDown={(e) => {
                    setIsDragging({ edge: 'offset-x' });
                    dragStartRef.current = { x: e.clientX, y: e.clientY, initialCrop: { ...crop }, initialOffset: { ...offset } };
                  }}
                  className="text-[8px] font-mono uppercase opacity-50 text-center cursor-ew-resize hover:opacity-100 transition-opacity select-none"
                >
                  Offset_X ↔
                </label>
                <input type="number" value={Math.round(offset.x)} onChange={(e) => setOffset({ ...offset, x: parseInt(e.target.value) || 0 })} className="p-1 border border-[#141414] rounded-sm text-[10px] bg-[#F9F9F7] text-center" />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  onMouseDown={(e) => {
                    setIsDragging({ edge: 'offset-y' });
                    dragStartRef.current = { x: e.clientX, y: e.clientY, initialCrop: { ...crop }, initialOffset: { ...offset } };
                  }}
                  className="text-[8px] font-mono uppercase opacity-50 text-center cursor-ns-resize hover:opacity-100 transition-opacity select-none"
                >
                  Offset_Y ↕
                </label>
                <input type="number" value={Math.round(offset.y)} onChange={(e) => setOffset({ ...offset, y: parseInt(e.target.value) || 0 })} className="p-1 border border-[#141414] rounded-sm text-[10px] bg-[#F9F9F7] text-center" />
              </div>
            </div>
            <button
              onClick={() => {
                // Bottom alignment logic:
                // Footprint center is at (0,0). Object is drawn with its center at (offset.x, offset.y).
                // To align bottom of cropped image to footprint center:
                // height of cropped part is sH = (currentDisplayImage.height - crop.top - crop.bottom) * scale
                // Half height is sH / 2.
                // Centered draw means its center is at translate point.
                // We want its bottom at translate point? No, translate point is (cx, cy).
                // If we want its bottom to be at (cx, cy), we need to shift it UP by sH / 2.
                if (currentDisplayImage) {
                  const sH = (currentDisplayImage.height - crop.top - crop.bottom) * scale;
                  setOffset({ x: 0, y: -sH / 2 });
                }
              }}
              className="w-full py-1.5 border border-[#141414] text-[9px] font-mono uppercase hover:bg-[#F5F5F3] transition-colors"
            >
              Align_Bottom_to_Tile
            </button>
          </section>

          <section className="bg-white border border-[#141414] p-4 rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
            <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-3 flex items-center gap-2">
              04_Crop_Object
            </h3>
            <p className="text-[9px] font-mono opacity-50 mb-3"># Tip: Drag red line on canvas</p>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[8px] font-mono uppercase opacity-50 text-center">Top</label>
                  <input type="number" value={Math.round(crop.top)} onChange={(e) => setCrop({ ...crop, top: Math.max(0, parseInt(e.target.value) || 0) })} className="p-1 border border-[#141414] rounded-sm text-[10px] bg-[#F9F9F7] text-center" />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[8px] font-mono uppercase opacity-50 text-center">Bottom</label>
                  <input type="number" value={Math.round(crop.bottom)} onChange={(e) => setCrop({ ...crop, bottom: Math.max(0, parseInt(e.target.value) || 0) })} className="p-1 border border-[#141414] rounded-sm text-[10px] bg-[#F9F9F7] text-center" />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[8px] font-mono uppercase opacity-50 text-center">Left</label>
                  <input type="number" value={Math.round(crop.left)} onChange={(e) => setCrop({ ...crop, left: Math.max(0, parseInt(e.target.value) || 0) })} className="p-1 border border-[#141414] rounded-sm text-[10px] bg-[#F9F9F7] text-center" />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[8px] font-mono uppercase opacity-50 text-center">Right</label>
                  <input type="number" value={Math.round(crop.right)} onChange={(e) => setCrop({ ...crop, right: Math.max(0, parseInt(e.target.value) || 0) })} className="p-1 border border-[#141414] rounded-sm text-[10px] bg-[#F9F9F7] text-center" />
                </div>
              </div>

              <div className="pt-2 border-t border-[#141414]/10">
                <label className="text-[9px] font-mono uppercase opacity-50 mb-2 block">Crop_Size (W x H)</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    placeholder="Width"
                    value={currentDisplayImage ? currentDisplayImage.width - crop.left - crop.right : 0}
                    onChange={(e) => {
                      if (!currentDisplayImage) return;
                      const val = Math.max(1, parseInt(e.target.value) || 1);
                      const maxW = currentDisplayImage.width - crop.left;
                      const targetW = Math.min(val, maxW);
                      setCrop({ ...crop, right: currentDisplayImage.width - crop.left - targetW });
                    }}
                    className="flex-1 p-1 border border-[#141414] rounded-sm text-[10px] bg-[#F9F9F7] text-center"
                  />
                  <span className="text-[10px] opacity-30">x</span>
                  <input
                    type="number"
                    placeholder="Height"
                    value={currentDisplayImage ? currentDisplayImage.height - crop.top - crop.bottom : 0}
                    onChange={(e) => {
                      if (!currentDisplayImage) return;
                      const val = Math.max(1, parseInt(e.target.value) || 1);
                      const maxH = currentDisplayImage.height - crop.top;
                      const targetH = Math.min(val, maxH);
                      setCrop({ ...crop, bottom: currentDisplayImage.height - crop.top - targetH });
                    }}
                    className="flex-1 p-1 border border-[#141414] rounded-sm text-[10px] bg-[#F9F9F7] text-center"
                  />
                </div>
                <div className="mt-3 space-y-2">
                  <label className="text-[8px] font-mono uppercase opacity-40 block">Aspect_Presets</label>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { label: '1:1', ratio: 1 / 1 },
                      { label: '4:3', ratio: 4 / 3 },
                      { label: '16:9', ratio: 16 / 9 },
                      { label: '1:2', ratio: 1 / 2 },
                      { label: '2:1', ratio: 2 / 1 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        onClick={() => {
                          if (!currentDisplayImage) return;
                          const imgWidth = currentDisplayImage.width;
                          const imgHeight = currentDisplayImage.height;

                          let targetW, targetH;
                          if (imgWidth / imgHeight > preset.ratio) {
                            // Image is wider than ratio
                            targetH = imgHeight;
                            targetW = imgHeight * preset.ratio;
                          } else {
                            // Image is taller than ratio
                            targetW = imgWidth;
                            targetH = imgWidth / preset.ratio;
                          }

                          const sideW = (imgWidth - targetW) / 2;
                          const sideH = (imgHeight - targetH) / 2;

                          setCrop({
                            top: Math.max(0, Math.floor(sideH)),
                            bottom: Math.max(0, Math.ceil(sideH)),
                            left: Math.max(0, Math.floor(sideW)),
                            right: Math.max(0, Math.ceil(sideW)),
                          });
                        }}
                        className="px-2 py-1 border border-[#141414]/20 text-[8px] font-mono uppercase hover:bg-[#141414] hover:text-white transition-colors rounded-sm"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (!currentDisplayImage) return;
                    // Try to center crop based on current width/height or default to full if too small
                    const cw = currentDisplayImage.width - crop.left - crop.right;
                    const ch = currentDisplayImage.height - crop.top - crop.bottom;
                    const sideW = (currentDisplayImage.width - cw) / 2;
                    const sideH = (currentDisplayImage.height - ch) / 2;
                    setCrop({
                      top: Math.max(0, Math.floor(sideH)),
                      bottom: Math.max(0, Math.ceil(sideH)),
                      left: Math.max(0, Math.floor(sideW)),
                      right: Math.max(0, Math.ceil(sideW)),
                    });
                  }}
                  className="w-full mt-3 py-1.5 border border-[#141414] text-[9px] font-mono uppercase hover:bg-[#F5F5F3] transition-colors"
                >
                  Center_Crop
                </button>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3 mt-4">
            <button onClick={handleReset} className="py-3 bg-[#F5F5F3] border border-[#141414] text-[#141414] text-[10px] font-mono uppercase rounded-sm flex items-center justify-center gap-2 hover:bg-[#E4E3E0] transition-colors"><RotateCcw size={14} /> Reset</button>
            <button onClick={handleExport} disabled={!currentDisplayImage} className="py-3 bg-[#141414] text-white text-[10px] font-mono uppercase rounded-sm flex items-center justify-center gap-2 hover:bg-[#333] transition-colors disabled:opacity-50"><Download size={14} /> {extractedFrames.length > 0 ? 'Compile_Sheet' : 'Export_PNG'}</button>
          </div>
        </div>

        {/* Center/Right: Preview Canvas */}
        <div className="flex-1 flex flex-col gap-4">
          <div className="bg-white border border-[#141414] rounded-sm overflow-hidden shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] flex-1 min-h-[300px] flex flex-col">
            <div className="border-b border-[#141414] p-3 flex items-center justify-between bg-[#F5F5F3]">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2"><Maximize size={14} /><span className="text-[11px] font-mono uppercase tracking-tight">Isometric_Scale_Preview</span></div>
                {extractedFrames.length > 0 && (
                  <div className="flex items-center gap-2 pl-4 border-l border-[#141414]/10">
                    <button onClick={() => setIsPlayingPreview(!isPlayingPreview)} className={`p-1.5 rounded-sm transition-colors ${isPlayingPreview ? 'bg-[#141414] text-white' : 'hover:bg-[#141414]/10'}`}>{isPlayingPreview ? <Pause size={12} /> : <Play size={12} />}</button>
                    <div className="flex items-center gap-2"><span className="text-[9px] font-mono opacity-50 uppercase">FPS</span><input type="number" min="1" max="60" value={fps} onChange={(e) => setFps(parseInt(e.target.value) || 1)} className="w-10 bg-transparent text-[10px] font-mono focus:outline-none" /></div>
                  </div>
                )}
              </div>
              <div className="text-[10px] font-mono uppercase opacity-50 flex gap-4"><span>Grid: {footprint.cols}x{footprint.rows}</span><span>Output: {Math.round(assetBounds.width)}x{Math.round(assetBounds.height)}</span></div>
            </div>
            <div className="flex-1 flex items-center justify-center p-4 bg-[#E4E3E0]/30 overflow-hidden relative">
              <canvas
                ref={canvasRef}
                width={1024}
                height={1024}
                onMouseDown={handleMouseDown}
                style={{ touchAction: 'none' }}
                className={`max-w-full max-h-full object-contain bg-white shadow-lg border border-[#141414]/10 ${isDragging.edge ? 'cursor-grabbing' : 'cursor-crosshair'}`}
              />
              {extractedFrames.length > 0 && (<div className="absolute bottom-4 left-4 bg-[#141414] text-white px-3 py-1.5 rounded-sm text-[10px] font-mono uppercase tracking-widest flex items-center gap-2"><MonitorPlay size={10} />Frame: {(previewFrameIndex % visibleFramesForPreview.length) + 1} / {visibleFramesForPreview.length}</div>)}
            </div>
          </div>
          <div className="bg-[#141414] text-[#E4E3E0] p-4 rounded-sm flex items-center gap-3">
            <Info size={14} className="opacity-50" />
            <p className="text-[10px] font-mono uppercase tracking-widest leading-relaxed">
              {videoFile ? "Adjust time range and extract frames. Drag object to move, guidelines to crop." : "Select an image or video to start. Drag object to move its tile position."}
            </p>
          </div>

          <AnimatePresence>
            {resultUrl && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-[#141414] rounded-sm overflow-hidden shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]"
              >
                <div className="border-b border-[#141414] p-3 flex items-center justify-between bg-[#F5F5F3]">
                  <div className="flex items-center gap-2">
                    <Maximize size={14} />
                    <span className="text-[11px] font-mono uppercase tracking-tight">Final_Spritesheet_Output</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const visibleFrames = extractedFrames.filter(f => !f.isHidden);
                        const isSpritesheet = visibleFrames.length > 0;
                        const fCount = isSpritesheet ? visibleFrames.length : 1;
                        // For width/height estimation (we use the actual image width/height for filename info)
                        // It's already calculated in downloadResult logic, let's just use assetBounds for name info here
                        const fileName = getExportFileName(sourceFileName, fCount, assetBounds.width, assetBounds.height, isSpritesheet);
                        onSendToLibrary?.({ name: fileName.replace('.png', ''), dataUrl: resultUrl });
                      }}
                      className="flex items-center gap-2 bg-[#F5F5F3] border border-[#141414] text-[#141414] px-3 py-1 rounded-sm text-[10px] font-mono uppercase hover:bg-[#E4E3E0] transition-colors"
                    >
                      <Layers size={12} />
                      Send_To_Library
                    </button>
                    <button
                      onClick={downloadResult}
                      className="flex items-center gap-2 bg-[#141414] text-white px-3 py-1 rounded-sm text-[10px] font-mono uppercase hover:bg-[#333] transition-colors"
                    >
                      <Download size={12} />
                      Download_Sheet
                    </button>
                  </div>
                </div>
                <div className="p-4 bg-[#141414]/5 overflow-auto max-h-[300px]">
                  <img
                    src={resultUrl}
                    alt="Generated Spritesheet"
                    className="max-w-full border border-[#141414]/10 shadow-lg"
                  />
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {extractedFrames.length > 0 && (
            <motion.section
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="w-full lg:w-80 flex flex-col shrink-0 self-stretch sticky top-8 bg-white border border-[#141414] rounded-sm overflow-hidden shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] max-h-[800px]"
            >
              <div className="border-b border-[#141414] p-3 flex flex-col gap-3 bg-[#F5F5F3]">
                <div className="flex items-center gap-2"><Layers size={14} /><span className="text-[11px] font-mono uppercase tracking-tight">04_Frame_Sequence_Editor</span></div>
                <div className="flex flex-col gap-2">
                  <button onClick={() => setSelectionMode(!selectionMode)} className={`p-1.5 rounded-sm flex items-center justify-center gap-2 text-[10px] font-mono uppercase w-full transition-colors ${selectionMode ? 'bg-[#141414] text-white' : 'hover:bg-[#141414]/10 border border-[#141414]'}`}><CheckCircle2 size={12} />{selectionMode ? 'Selection_Mode_On' : 'Select_Frames'}</button>
                  {selectionMode && (
                    <div className="grid grid-cols-2 gap-1 mt-1">
                      <button onClick={() => batchAction('selectAll')} className="p-1.5 hover:bg-[#141414]/10 rounded-sm text-[9px] font-mono border border-[#141414]/20 uppercase">All</button>
                      <button onClick={() => batchAction('selectNone')} className="p-1.5 hover:bg-[#141414]/10 rounded-sm text-[9px] font-mono border border-[#141414]/20 uppercase">None</button>
                      <div className="col-span-2 flex gap-1 mt-1">
                        <button onClick={() => batchAction('hide')} title="Hide Selected" className="flex-1 p-1.5 hover:bg-[#141414]/10 rounded-sm border border-[#141414]/20 flex justify-center"><EyeOff size={14} /></button>
                        <button onClick={() => batchAction('show')} title="Show Selected" className="flex-1 p-1.5 hover:bg-[#141414]/10 rounded-sm border border-[#141414]/20 flex justify-center"><Eye size={14} /></button>
                        <button onClick={() => batchAction('delete')} title="Delete Selected" className="flex-1 p-1.5 hover:bg-red-50 text-red-600 rounded-sm border border-red-200 flex justify-center"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
                <Reorder.Group axis="y" values={extractedFrames} onReorder={setExtractedFrames} className="grid grid-cols-2 gap-3 pb-2">
                  {extractedFrames.map((frame, index) => (
                    <Reorder.Item key={frame.id} value={frame} className={`relative aspect-square border-2 rounded-sm overflow-hidden cursor-grab active:cursor-grabbing group transition-all shrink-0 ${frame.isHidden ? 'opacity-30 grayscale' : 'shadow-sm'} ${selectedFrames.has(frame.id) ? 'border-blue-500 scale-95' : 'border-[#141414]'}`} onClick={() => selectionMode && toggleSelection(frame.id)}>
                      <div className="absolute top-1 left-1 bg-[#141414]/80 text-white text-[8px] font-mono px-1 rounded-sm z-20">#{index + 1}</div>
                      <img src={frame.dataUrl} alt="frame" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 z-10">
                        <div className="flex gap-2 pointer-events-auto">
                          <button type="button" onClick={(e) => { e.stopPropagation(); toggleFrameVisibility(frame.id); }} className="p-1.5 bg-white rounded-sm hover:bg-[#F5F5F3] text-[#141414] cursor-pointer shadow-md">{frame.isHidden ? <Eye size={12} /> : <EyeOff size={12} />}</button>
                          <button type="button" onClick={(e) => { e.stopPropagation(); removeFrame(frame.id); }} className="p-1.5 bg-red-500 text-white rounded-sm hover:bg-red-600 cursor-pointer shadow-md"><Trash2 size={12} /></button>
                        </div>
                        <div className="flex items-center gap-1"><GripVertical size={12} className="text-white/50" /><span className="text-[8px] text-white font-mono uppercase tracking-tighter opacity-70 text-center">Hold_To_Move</span></div>
                      </div>
                    </Reorder.Item>
                  ))}
                </Reorder.Group>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      <video ref={videoRef} src={videoUrl || undefined} className="hidden" onLoadedMetadata={onVideoLoad} />
    </div >
  );
};

export { ObjectSizer };
