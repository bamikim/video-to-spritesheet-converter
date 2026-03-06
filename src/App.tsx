/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Upload,
  Settings,
  Download,
  Play,
  Pause,
  RefreshCw,
  Image as ImageIcon,
  MonitorPlay,
  Scissors,
  Eraser,
  Zap,
  Loader2,
  X,
  Layers,
  Info,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Eye,
  EyeOff,
  GripVertical,
  Shrink,
  Video,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import { LibraryEditModal } from './components/LibraryEditModal';

import { SpritesheetConfig, ExtractedFrame, LibraryItem } from './types';
import { useFrameManagement } from './hooks/useFrameManagement';
import { useVideoProcessor } from './hooks/useVideoProcessor';
import { VideoInputSection } from './components/VideoInputSection';
import { ExportSettings } from './components/ExportSettings';
import { ObjectSizer } from './components/ObjectSizer';
import { TileMaker } from './components/TileMaker';

export default function App() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'editor' | 'library' | 'sizer' | 'tilemaker'>('editor');
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [editingItem, setEditingItem] = useState<LibraryItem | null>(null);

  // Trimming state
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [crop, setCrop] = useState({ width: 100, aspectRatio: '1:1', enabled: false });

  // Add mobile touch-action styles to body when needed
  useEffect(() => {
    if (activeTab === 'sizer') {
      document.body.style.overscrollBehavior = 'none';
      document.body.style.touchAction = 'manipulation';
    } else {
      document.body.style.overscrollBehavior = '';
      document.body.style.touchAction = '';
    }
    return () => {
      document.body.style.overscrollBehavior = '';
      document.body.style.touchAction = '';
    };
  }, [activeTab]);

  const [config, setConfig] = useState<SpritesheetConfig>({
    columns: 8,
    frameCount: 16,
    quality: 0.9,
    format: 'image/png',
    resize: { enabled: false, width: 256, height: 256 }
  });
  const [fps, setFps] = useState(10);

  const videoRef = useRef<HTMLVideoElement>(null);
  const previewIntervalRef = useRef<number | null>(null);

  const [previewFrameIndex, setPreviewFrameIndex] = useState(0);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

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

  const { extractFrames, generateSpritesheet } = useVideoProcessor(
    videoRef,
    videoFile,
    config,
    crop,
    startTime,
    endTime,
    setExtractedFrames,
    setIsProcessing,
    setProgress,
    setError,
    resultUrl,
    setResultUrl
  );

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      if (previewIntervalRef.current) window.clearInterval(previewIntervalRef.current);
    };
  }, [videoUrl, resultUrl]);

  // Animation Preview Logic
  useEffect(() => {
    const visibleFrames = extractedFrames.filter(f => !f.isHidden);
    if (isPlayingPreview && visibleFrames.length > 0) {
      previewIntervalRef.current = window.setInterval(() => {
        setPreviewFrameIndex(prev => (prev + 1) % visibleFrames.length);
      }, 1000 / fps); // Dynamic FPS
    } else {
      if (previewIntervalRef.current) window.clearInterval(previewIntervalRef.current);
    }
    return () => {
      if (previewIntervalRef.current) window.clearInterval(previewIntervalRef.current);
    };
  }, [isPlayingPreview, extractedFrames, fps]);

  const handleSendToLibrary = (item: { name: string; dataUrl: string }) => {
    setLibraryItems(prev => [...prev, {
      id: Date.now().toString(),
      name: item.name,
      dataUrl: item.dataUrl,
      createdAt: Date.now()
    }]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('video/')) {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      setVideoFile(file);
      setVideoUrl(URL.createObjectURL(file));
      setResultUrl(null);
      setExtractedFrames([]);
      setError(null);
    } else {
      setError('Please upload a valid video file.');
    }
  };

  const onVideoLoad = () => {
    if (videoRef.current) {
      const d = videoRef.current.duration;
      setDuration(d);
      setEndTime(d);
    }
  };

  const downloadResult = () => {
    if (!resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    a.download = `spritesheet-${Date.now()}.${config.format.split('/')[1]}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const visibleFramesForPreview = useMemo(() => extractedFrames.filter(f => !f.isHidden), [extractedFrames]);

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 flex justify-between items-center bg-white/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#141414] flex items-center justify-center rounded-sm">
            <RefreshCw className="text-[#E4E3E0] w-6 h-6" />
          </div>
          <div>
            <h1 className="font-serif italic text-xl leading-none">SpriteCraft Pro</h1>
            <p className="text-[10px] uppercase tracking-widest opacity-50 mt-1 font-mono">Advanced Frame Sequencer v2.0</p>
          </div>
        </div>
        <div className="hidden md:flex gap-8 font-mono text-[11px] uppercase tracking-wider opacity-60">
          <button onClick={() => setActiveTab('editor')} className={activeTab === 'editor' ? 'underline' : ''}>Editor</button>
          <button onClick={() => setActiveTab('sizer')} className={activeTab === 'sizer' ? 'underline' : ''}>Object_Sizer</button>
          <button onClick={() => setActiveTab('tilemaker')} className={activeTab === 'tilemaker' ? 'underline' : ''}>Tile_Maker</button>
          <button onClick={() => setActiveTab('library')} className={`relative ${activeTab === 'library' ? 'underline' : ''}`}>
            Library ({libraryItems.length})
          </button>
        </div>
        <div className="md:hidden flex gap-4 font-mono text-[10px] uppercase tracking-tighter">
          <button onClick={() => setActiveTab('editor')} className={activeTab === 'editor' ? 'font-bold underline' : ''}>Editor</button>
          <button onClick={() => setActiveTab('sizer')} className={activeTab === 'sizer' ? 'font-bold underline' : ''}>Sizer</button>
          <button onClick={() => setActiveTab('tilemaker')} className={activeTab === 'tilemaker' ? 'font-bold underline' : ''}>Tile</button>
          <button onClick={() => setActiveTab('library')} className={activeTab === 'library' ? 'font-bold underline' : ''}>Lib({libraryItems.length})</button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        {activeTab === 'editor' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Video & Frame Management */}
            <div className="lg:col-span-8 space-y-8">
              <VideoInputSection
                videoUrl={videoUrl}
                videoRef={videoRef}
                onVideoLoad={onVideoLoad}
                handleFileChange={handleFileChange}
                crop={crop}
                startTime={startTime}
                endTime={endTime}
                duration={duration}
                setStartTime={setStartTime}
                setEndTime={setEndTime}
                extractFrames={extractFrames}
                isProcessing={isProcessing}
              />

              <ExportSettings
                config={config}
                setConfig={setConfig}
                crop={crop}
                setCrop={setCrop}
                extractedFrames={extractedFrames}
                isProcessing={isProcessing}
                progress={progress}
                generateSpritesheet={generateSpritesheet}
              />

              {/* Result Preview */}
              <AnimatePresence>
                {resultUrl && (
                  <motion.section
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white border border-[#141414] rounded-sm overflow-hidden shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]"
                  >
                    <div className="border-b border-[#141414] p-3 flex items-center justify-between bg-[#F5F5F3]">
                      <div className="flex items-center gap-2">
                        <ImageIcon size={14} />
                        <span className="text-[11px] font-mono uppercase tracking-tight">Final_Spritesheet_Output</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            handleSendToLibrary({ name: `Spritesheet ${libraryItems.length + 1}`, dataUrl: resultUrl });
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
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>
            </div>

            {/* Right Column: Preview */}
            <div className="lg:col-span-4 space-y-8">

              {/* Animation Preview */}
              <section className="bg-white border border-[#141414] rounded-sm shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] overflow-hidden">
                <div className="border-b border-[#141414] p-3 flex items-center justify-between bg-[#F5F5F3]">
                  <div className="flex items-center gap-2">
                    <MonitorPlay size={14} />
                    <span className="text-[11px] font-mono uppercase tracking-tight">Animation_Preview</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={fps}
                      onChange={(e) => setFps(parseInt(e.target.value))}
                      className="w-12 p-1 border border-[#141414] rounded-sm text-[10px] font-mono"
                    />
                    <span className="text-[10px] font-mono uppercase opacity-50">FPS</span>
                    <button
                      onClick={() => setIsPlayingPreview(!isPlayingPreview)}
                      disabled={visibleFramesForPreview.length === 0}
                      className={`p-1 rounded-sm transition-colors ${isPlayingPreview ? 'bg-[#141414] text-white' : 'hover:bg-[#141414]/10'}`}
                    >
                      {isPlayingPreview ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                  </div>
                </div>
                <div className="aspect-square bg-[#141414] flex items-center justify-center p-4">
                  {visibleFramesForPreview.length > 0 ? (
                    <img
                      src={visibleFramesForPreview[previewFrameIndex % visibleFramesForPreview.length].dataUrl}
                      alt="Preview"
                      className="max-w-full max-h-full object-contain pixelated"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  ) : (
                    <div className="text-center space-y-2 opacity-30">
                      <ImageIcon size={32} className="mx-auto" />
                      <p className="text-[10px] font-mono uppercase">No_Frames_Extracted</p>
                    </div>
                  )}
                </div>
                <div className="p-3 border-t border-[#141414] bg-[#F5F5F3] flex justify-between items-center">
                  <span className="text-[10px] font-mono uppercase opacity-50">Frame: {previewFrameIndex + 1}/{visibleFramesForPreview.length}</span>
                </div>
              </section>

              {/* Frame Sequence Editor */}
              <AnimatePresence>
                {extractedFrames.length > 0 && (
                  <motion.section
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white border border-[#141414] rounded-sm overflow-hidden shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]"
                  >
                    <div className="border-b border-[#141414] p-3 flex items-center justify-between bg-[#F5F5F3]">
                      <div className="flex items-center gap-2">
                        <Layers size={14} />
                        <span className="text-[11px] font-mono uppercase tracking-tight">Frame_Sequence_Editor</span>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => setSelectionMode(!selectionMode)} className={`p-1 rounded-sm ${selectionMode ? 'bg-[#141414] text-white' : 'hover:bg-[#141414]/10'}`}>
                          <CheckCircle2 size={14} />
                        </button>
                        {selectionMode && (
                          <>
                            <button onClick={() => batchAction('selectAll')} className="p-1 hover:bg-[#141414]/10 rounded-sm text-[10px] font-mono">ALL</button>
                            <button onClick={() => batchAction('selectNone')} className="p-1 hover:bg-[#141414]/10 rounded-sm text-[10px] font-mono">NONE</button>
                            <button onClick={() => batchAction('hide')} className="p-1 hover:bg-[#141414]/10 rounded-sm"><EyeOff size={14} /></button>
                            <button onClick={() => batchAction('show')} className="p-1 hover:bg-[#141414]/10 rounded-sm"><Eye size={14} /></button>
                            <button onClick={() => batchAction('delete')} className="p-1 hover:bg-red-100 text-red-600 rounded-sm"><Trash2 size={14} /></button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="p-6">
                      <Reorder.Group
                        axis="x"
                        values={extractedFrames}
                        onReorder={setExtractedFrames}
                        className="flex flex-wrap gap-4"
                      >
                        {extractedFrames.map((frame) => (
                          <Reorder.Item
                            key={frame.id}
                            value={frame}
                            className={`relative w-24 h-24 border-2 rounded-sm overflow-hidden cursor-grab active:cursor-grabbing group ${frame.isHidden ? 'opacity-30 grayscale' : ''
                              } ${selectedFrames.has(frame.id) ? 'border-blue-500' : 'border-[#141414]'}`}
                            onClick={() => selectionMode && toggleSelection(frame.id)}
                          >
                            <img src={frame.dataUrl} alt="frame" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 z-10">
                              <div className="flex gap-2 pointer-events-auto">
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); toggleFrameVisibility(frame.id); }}
                                  className="p-1.5 bg-white rounded-sm hover:bg-[#E4E3E0] text-[#141414] cursor-pointer"
                                >
                                  {frame.isHidden ? <Eye size={12} /> : <EyeOff size={12} />}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); removeFrame(frame.id); }}
                                  className="p-1.5 bg-red-500 text-white rounded-sm hover:bg-red-600 cursor-pointer"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                              <GripVertical size={14} className="text-white/50" />
                            </div>
                          </Reorder.Item>
                        ))}
                      </Reorder.Group>
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>

              {/* Quick Tips */}
              <section className="bg-[#141414] text-[#E4E3E0] p-6 rounded-sm shadow-[4px_4px_0px_0px_rgba(20,20,20,0.3)]">
                <div className="flex items-center gap-2 mb-4">
                  <Info size={14} className="opacity-50" />
                  <span className="text-[10px] font-mono uppercase tracking-widest opacity-50">Pro_Workflow</span>
                </div>
                <ul className="space-y-3">
                  {[
                    "Use the range slider to isolate specific actions.",
                    "Extract frames first, then curate your sequence.",
                    "Drag frames to fix timing or loop points.",
                    "Hide frames to test different sequence lengths."
                  ].map((text, i) => (
                    <li key={i} className="flex gap-3 items-start">
                      <ChevronRight size={12} className="mt-1 shrink-0 opacity-30" />
                      <p className="text-[11px] font-serif italic leading-relaxed opacity-80">{text}</p>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        )}

        {activeTab === 'sizer' && (
          <ObjectSizer onSendToLibrary={handleSendToLibrary} />
        )}

        {activeTab === 'tilemaker' && (
          <TileMaker onSendToLibrary={handleSendToLibrary} />
        )}

        {activeTab === 'library' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-serif italic">Library</h2>
              <button
                onClick={() => {
                  libraryItems.forEach((item, index) => {
                    const a = document.createElement('a');
                    a.href = item.dataUrl;
                    a.download = `${item.name}.png`;
                    a.click();
                  });
                }}
                disabled={libraryItems.length === 0}
                className="px-4 py-2 bg-[#141414] text-white text-[10px] font-mono uppercase rounded-sm disabled:opacity-50"
              >
                Download_All
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {libraryItems.map(item => (
                <div key={item.id} className="bg-white border border-[#141414] p-4 rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
                  <img src={item.dataUrl} alt={item.name} className="w-full aspect-square object-cover mb-4 border border-[#141414]/10" />
                  <h3 className="text-sm font-mono uppercase">{item.name}</h3>
                  <div className="flex gap-2 mt-4">
                    <button onClick={() => {
                      const a = document.createElement('a');
                      a.href = item.dataUrl;
                      a.download = `${item.name}.png`;
                      a.click();
                    }} className="flex-1 py-2 bg-[#141414] text-white text-[10px] font-mono uppercase rounded-sm">Download</button>
                    <button
                      onClick={() => setEditingItem(item)}
                      className="px-2 py-2 bg-[#F5F5F3] border border-[#141414] rounded-sm hover:bg-[#E4E3E0] transition-colors"
                      title="Edit"
                    >
                      <Settings size={14} />
                    </button>
                    <button className="px-2 py-2 bg-[#F5F5F3] border border-[#141414] rounded-sm" title="Merge"><Layers size={14} /></button>
                    <button onClick={() => setLibraryItems(libraryItems.filter(i => i.id !== item.id))} className="px-2 py-2 bg-red-100 text-red-600 rounded-sm"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
              {libraryItems.length === 0 && <p className="text-center font-mono opacity-50 col-span-full">No items in library.</p>}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-[#141414] p-8 text-center">
        <p className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-30">
          SpriteCraft Pro &bull; Advanced Game Asset Pipeline
        </p>
      </footer>

      <AnimatePresence>
        {editingItem && (
          <LibraryEditModal
            item={editingItem}
            onClose={() => setEditingItem(null)}
            onSave={(updatedItem) => {
              setLibraryItems(prev => prev.map(i => i.id === updatedItem.id ? updatedItem : i));
              setEditingItem(null);
            }}
            onSaveAsCopy={(newItem) => {
              setLibraryItems(prev => [...prev, newItem]);
              setEditingItem(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
