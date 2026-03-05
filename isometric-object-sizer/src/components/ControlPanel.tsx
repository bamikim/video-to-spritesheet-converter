import React from 'react';
import { Upload, RotateCcw, Download, Grid3X3, Maximize } from 'lucide-react';
import type { AppState, FootprintType } from '../types';

interface ControlPanelProps {
    state: AppState;
    setState: React.Dispatch<React.SetStateAction<AppState>>;
    onReset: () => void;
    onExport: () => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ state, setState, onReset, onExport }) => {
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    setState(prev => ({ ...prev, image: img }));
                };
                img.src = event.target?.result as string;
            };
            reader.readAsDataURL(file);
        }
    };

    const footprints: FootprintType[] = ['1x1', '2x1', '1x2', '2x2'];

    return (
        <div className="w-full lg:w-80 flex flex-col gap-6 overflow-y-auto p-1 pr-3">
            {/* 1. Upload */}
            <section className="bg-white border border-[#141414] p-4 rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
                <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-3 flex items-center gap-2">
                    <Upload size={12} /> 01_Upload_Object
                </h3>
                <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-2 bg-[#141414] text-white text-[10px] font-mono uppercase rounded-sm hover:bg-[#333] transition-colors"
                >
                    Select_Image
                </button>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
            </section>

            {/* 2. Footprint Presets */}
            <section className="bg-white border border-[#141414] p-4 rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
                <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-3 flex items-center gap-2">
                    <Grid3X3 size={12} /> 02_Footprint_Presets
                </h3>
                <div className="grid grid-cols-2 gap-2">
                    {footprints.map(fp => (
                        <button
                            key={fp}
                            onClick={() => setState(prev => ({ ...prev, footprint: fp }))}
                            className={`py-2 text-[10px] font-mono border border-[#141414] rounded-sm transition-all ${state.footprint === fp ? 'bg-[#141414] text-white' : 'bg-white hover:bg-[#F5F5F3]'
                                }`}
                        >
                            {fp}
                        </button>
                    ))}
                </div>
            </section>

            {/* 3. Base Tile Size */}
            <section className="bg-white border border-[#141414] p-4 rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
                <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-3 flex items-center gap-2">
                    03_Base_Tile_Size
                </h3>
                <div className="space-y-3">
                    <div className="flex flex-col gap-1">
                        <label className="text-[9px] font-mono uppercase opacity-50">Width (px)</label>
                        <input
                            type="number"
                            value={state.tileWidth}
                            onChange={(e) => setState(prev => ({ ...prev, tileWidth: parseInt(e.target.value) || 0 }))}
                            className="p-2 border border-[#141414] rounded-sm text-xs bg-[#F9F9F7]"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <label className="text-[9px] font-mono uppercase opacity-50">Height (px)</label>
                        <input
                            type="number"
                            value={state.tileHeight}
                            onChange={(e) => setState(prev => ({ ...prev, tileHeight: parseInt(e.target.value) || 0 }))}
                            className="p-2 border border-[#141414] rounded-sm text-xs bg-[#F9F9F7]"
                        />
                    </div>
                </div>
            </section>

            {/* 4. Scale */}
            <section className="bg-white border border-[#141414] p-4 rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
                <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-3 flex items-center gap-2">
                    <Maximize size={12} /> 04_Scale_Control
                </h3>
                <div className="space-y-3">
                    <div className="flex justify-between items-end">
                        <span className="text-xs font-mono">{state.scale.toFixed(2)}x</span>
                    </div>
                    <input
                        type="range"
                        min="0.2"
                        max="2.5"
                        step="0.01"
                        value={state.scale}
                        onChange={(e) => setState(prev => ({ ...prev, scale: parseFloat(e.target.value) }))}
                        className="w-full accent-[#141414]"
                    />
                    <input
                        type="number"
                        step="0.01"
                        value={state.scale}
                        onChange={(e) => setState(prev => ({ ...prev, scale: parseFloat(e.target.value) || 0 }))}
                        className="w-full p-2 border border-[#141414] rounded-sm text-xs bg-[#F9F9F7]"
                    />
                </div>
            </section>

            {/* 5. Opacity */}
            <section className="bg-white border border-[#141414] p-4 rounded-sm shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
                <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-50 mb-3 flex items-center gap-2">
                    05_Opacity
                </h3>
                <input
                    type="range"
                    min="0.2"
                    max="1.0"
                    step="0.01"
                    value={state.opacity}
                    onChange={(e) => setState(prev => ({ ...prev, opacity: parseFloat(e.target.value) }))}
                    className="w-full accent-[#141414]"
                />
            </section>

            {/* 6. Actions */}
            <div className="grid grid-cols-2 gap-3 mt-auto pb-4">
                <button
                    onClick={onReset}
                    className="py-3 bg-[#F5F5F3] border border-[#141414] text-[#141414] text-[10px] font-mono uppercase rounded-sm flex items-center justify-center gap-2 hover:bg-[#E4E3E0] transition-colors"
                >
                    <RotateCcw size={14} /> Reset
                </button>
                <button
                    onClick={onExport}
                    className="py-3 bg-[#141414] text-white text-[10px] font-mono uppercase rounded-sm flex items-center justify-center gap-2 hover:bg-[#333] transition-colors shadow-[2px_2px_0px_0px_rgba(20,20,20,0.3)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                >
                    <Download size={14} /> Export
                </button>
            </div>
        </div>
    );
};

export default ControlPanel;
