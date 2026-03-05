import React from 'react';
import { Settings, RefreshCw, Image as ImageIcon } from 'lucide-react';
import { SpritesheetConfig } from '../types';

interface ExportSettingsProps {
  config: SpritesheetConfig;
  setConfig: (config: SpritesheetConfig) => void;
  crop: { width: number; aspectRatio: string; enabled: boolean };
  setCrop: (crop: { width: number; aspectRatio: string; enabled: boolean }) => void;
  extractedFrames: any[];
  isProcessing: boolean;
  progress: number;
  generateSpritesheet: (frames: any[]) => Promise<void>;
}

export const ExportSettings: React.FC<ExportSettingsProps> = ({
  config,
  setConfig,
  crop,
  setCrop,
  extractedFrames,
  isProcessing,
  progress,
  generateSpritesheet
}) => {
  return (
    <div className="bg-white border border-[#141414] rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
      <div className="border-b border-[#141414] p-3 flex items-center gap-2 bg-[#F5F5F3]">
        <Settings size={14} />
        <span className="text-[11px] font-mono uppercase tracking-tight">Export_Settings</span>
      </div>
      
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between items-end">
              <label className="text-[10px] font-mono uppercase opacity-50">Grid_Columns</label>
              <span className="text-sm font-mono">{config.columns}</span>
            </div>
            <input 
              type="range" 
              min="1" 
              max="20" 
              value={config.columns}
              onChange={(e) => setConfig({...config, columns: parseInt(e.target.value)})}
              className="w-full accent-[#141414]"
            />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-end">
              <label className="text-[10px] font-mono uppercase opacity-50">Extraction_Density</label>
              <span className="text-sm font-mono">{config.frameCount} frames</span>
            </div>
            <input 
              type="range" 
              min="2" 
              max="100" 
              value={config.frameCount}
              onChange={(e) => setConfig({...config, frameCount: parseInt(e.target.value)})}
              className="w-full accent-[#141414]"
            />
          </div>
          {/* Crop Settings */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input type="checkbox" checked={crop.enabled} onChange={(e) => setCrop({...crop, enabled: e.target.checked})} />
              <label className="text-[10px] font-mono uppercase opacity-50">Enable_Crop</label>
            </div>
            {crop.enabled && (
              <div className="grid grid-cols-1 gap-2">
                <div className="space-y-1">
                  <label className="text-[9px] font-mono uppercase opacity-50">Width (%)</label>
                  <input type="number" value={crop.width} className="w-full p-2 border border-[#141414] rounded-sm text-xs" onChange={(e) => setCrop({...crop, width: parseInt(e.target.value)})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-mono uppercase opacity-50">Aspect Ratio</label>
                  <select 
                    value={crop.aspectRatio} 
                    className="w-full p-2 border border-[#141414] rounded-sm text-xs" 
                    onChange={(e) => setCrop({...crop, aspectRatio: e.target.value})}
                  >
                    <option value="1:1">1:1 (Square)</option>
                    <option value="4:3">4:3 (Standard)</option>
                    <option value="16:9">16:9 (Widescreen)</option>
                    <option value="9:16">9:16 (Vertical)</option>
                    <option value="1:2">1:2 (Tall)</option>
                    <option value="2:1">2:1 (Wide)</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                {crop.aspectRatio === 'custom' && (
                  <div className="space-y-1">
                    <label className="text-[9px] font-mono uppercase opacity-50">Custom Ratio (e.g. 3:5)</label>
                    <input 
                      type="text" 
                      placeholder="3:5"
                      className="w-full p-2 border border-[#141414] rounded-sm text-xs" 
                      onChange={(e) => setCrop({...crop, aspectRatio: e.target.value})} 
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-[10px] font-mono uppercase opacity-50">Output_Format</label>
            <div className="grid grid-cols-2 gap-2">
              {(['image/png', 'image/jpeg'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setConfig({...config, format: fmt})}
                  className={`py-2 text-[11px] font-mono uppercase border border-[#141414] rounded-sm transition-all ${
                    config.format === fmt 
                      ? 'bg-[#141414] text-white' 
                      : 'bg-white hover:bg-[#F5F5F3]'
                  }`}
                >
                  {fmt.split('/')[1]}
                </button>
              ))}
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input type="checkbox" checked={config.resize.enabled} onChange={(e) => setConfig({...config, resize: {...config.resize, enabled: e.target.checked}})} />
              <label className="text-[10px] font-mono uppercase opacity-50">Enable_Resize</label>
            </div>
            {config.resize.enabled && (
              <div className="grid grid-cols-2 gap-2">
                <select 
                  className="w-full p-2 border border-[#141414] rounded-sm text-xs"
                  onChange={(e) => {
                    if (e.target.value !== 'custom') {
                      const [w, h] = e.target.value.split('x').map(Number);
                      setConfig({...config, resize: {...config.resize, width: w, height: h}});
                    }
                  }}
                >
                  <option value="128x128">128x128</option>
                  <option value="256x256">256x256</option>
                  <option value="512x512">512x512</option>
                  <option value="custom">Custom</option>
                </select>
                <div className="flex gap-1">
                  <input type="number" value={config.resize.width} className="w-full p-2 border border-[#141414] rounded-sm text-xs" onChange={(e) => setConfig({...config, resize: {...config.resize, width: parseInt(e.target.value)}})} />
                  <input type="number" value={config.resize.height} className="w-full p-2 border border-[#141414] rounded-sm text-xs" onChange={(e) => setConfig({...config, resize: {...config.resize, height: parseInt(e.target.value)}})} />
                </div>
              </div>
            )}
          </div>

          <button
            disabled={extractedFrames.length === 0 || isProcessing}
            onClick={() => generateSpritesheet(extractedFrames)}
            className={`w-full py-4 flex items-center justify-center gap-3 border border-[#141414] rounded-sm transition-all shadow-[2px_2px_0px_0px_rgba(20,20,20,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none ${
              extractedFrames.length === 0 || isProcessing
                ? 'opacity-50 cursor-not-allowed bg-[#F5F5F3]'
                : 'bg-[#141414] text-white hover:bg-[#333]'
            }`}
          >
            {isProcessing ? (
              <RefreshCw className="animate-spin" size={18} />
            ) : (
              <ImageIcon size={18} />
            )}
            <span className="text-sm font-mono uppercase tracking-widest">
              {isProcessing ? `Processing ${progress}%` : 'Compile_Spritesheet'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
