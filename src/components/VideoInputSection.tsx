import React from 'react';
import { Upload, Video, Scissors, Layers, RefreshCw } from 'lucide-react';
import { SpritesheetConfig } from '../types';

interface VideoInputSectionProps {
  videoUrl: string | null;
  videoRef: React.RefObject<HTMLVideoElement>;
  onVideoLoad: () => void;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  crop: { width: number; aspectRatio: string; enabled: boolean };
  startTime: number;
  endTime: number;
  duration: number;
  setStartTime: (time: number) => void;
  setEndTime: (time: number) => void;
  extractFrames: () => Promise<void>;
  isProcessing: boolean;
}

export const VideoInputSection: React.FC<VideoInputSectionProps> = ({
  videoUrl,
  videoRef,
  onVideoLoad,
  handleFileChange,
  crop,
  startTime,
  endTime,
  duration,
  setStartTime,
  setEndTime,
  extractFrames,
  isProcessing
}) => {
  return (
    <section className="bg-white border border-[#141414] rounded-sm overflow-hidden shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
      <div className="border-b border-[#141414] p-3 flex items-center justify-between bg-[#F5F5F3]">
        <div className="flex items-center gap-2">
          <Video size={14} />
          <span className="text-[11px] font-mono uppercase tracking-tight">Source_Video_Input</span>
        </div>
      </div>
      
      <div className="p-6">
        {!videoUrl ? (
          <label className="group relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-[#141414]/20 hover:border-[#141414] transition-colors cursor-pointer rounded-sm bg-[#F9F9F7]">
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              <Upload className="w-10 h-10 mb-4 opacity-20 group-hover:opacity-100 transition-opacity" />
              <p className="mb-2 text-sm font-serif italic">Drag and drop video file</p>
              <p className="text-[10px] font-mono uppercase opacity-50 tracking-widest">MP4, WEBM, MOV supported</p>
            </div>
            <input type="file" className="hidden" accept="video/*" onChange={handleFileChange} />
          </label>
        ) : (
          <div className="space-y-6">
            <div className="relative max-w-xl mx-auto aspect-video bg-black rounded-sm overflow-hidden group">
              <video 
                ref={videoRef}
                src={videoUrl} 
                className="w-full h-full object-contain"
                onLoadedMetadata={onVideoLoad}
                controls
              />
              {crop.enabled && (
                <div 
                  className="absolute border-2 border-yellow-400 pointer-events-none"
                  style={{
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: `${crop.width}%`,
                    aspectRatio: crop.aspectRatio === 'custom' ? '1/1' : crop.aspectRatio.replace(':', '/')
                  }}
                />
              )}
            </div>

            <div className="space-y-6">
              <div className="bg-[#F5F5F3] p-4 rounded-sm border border-[#141414]/10 space-y-6">
                <div className="flex items-center gap-2 mb-2">
                  <Scissors size={14} />
                  <span className="text-[10px] font-mono uppercase tracking-widest">Time_Range_Selector</span>
                </div>
                
                <div className="relative h-12 flex flex-col justify-center">
                  <div className="absolute w-full h-1.5 bg-[#141414]/10 rounded-full"></div>
                  <div 
                    className="absolute h-1.5 bg-[#141414] rounded-full"
                    style={{
                      left: `${(startTime / duration) * 100}%`,
                      right: `${100 - (endTime / duration) * 100}%`
                    }}
                  ></div>
                  <input 
                    type="range" 
                    min="0" 
                    max={duration} 
                    step="0.01"
                    value={startTime}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setStartTime(Math.min(val, endTime - 0.1));
                    }}
                    className="absolute w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#141414] [&::-webkit-slider-thumb]:rounded-full"
                  />
                  <input 
                    type="range" 
                    min="0" 
                    max={duration} 
                    step="0.01"
                    value={endTime}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setEndTime(Math.max(val, startTime + 0.1));
                    }}
                    className="absolute w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#141414] [&::-webkit-slider-thumb]:rounded-full"
                  />
                  <div className="flex justify-between mt-8 text-[10px] font-mono opacity-50">
                    <span>START: {startTime.toFixed(2)}s</span>
                    <span>END: {endTime.toFixed(2)}s</span>
                  </div>
                </div>
                
                <button
                  onClick={extractFrames}
                  disabled={isProcessing}
                  className="w-full py-3 bg-[#141414] text-white rounded-sm text-xs font-mono uppercase tracking-widest hover:bg-[#333] transition-colors flex items-center justify-center gap-2"
                >
                  {isProcessing ? <RefreshCw className="animate-spin" size={14} /> : <Layers size={14} />}
                  Extract_Frames_From_Range
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
