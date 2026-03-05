import { useState } from 'react';
import { LayoutGrid, Info } from 'lucide-react';
import type { AppState } from './types';
import ControlPanel from './components/ControlPanel';
import PreviewCanvas from './components/PreviewCanvas';
import { exportCanvasAsPng } from './lib/exportPng';

const initialState: AppState = {
  tileWidth: 256,
  tileHeight: 128,
  footprint: '1x1',
  scale: 1.0,
  opacity: 1.0,
  image: null,
};

function App() {
  const [state, setState] = useState<AppState>(initialState);

  const handleReset = () => {
    setState(initialState);
  };

  const handleExport = () => {
    exportCanvasAsPng(state);
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0] flex flex-col">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 flex justify-between items-center bg-white/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#141414] flex items-center justify-center rounded-sm">
            <LayoutGrid className="text-[#E4E3E0] w-6 h-6" />
          </div>
          <div>
            <h1 className="font-serif italic text-xl leading-none">Isometric Sizer</h1>
            <p className="text-[10px] uppercase tracking-widest opacity-50 mt-1 font-mono">Object Size Preview Tool v1.0</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-[#141414]/5 rounded-full border border-[#141414]/10">
          <Info size={12} className="opacity-50" />
          <span className="text-[9px] font-mono uppercase tracking-tight opacity-60">Scale_Preview_Only</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col lg:flex-row max-w-[1600px] mx-auto w-full p-6 gap-8 overflow-hidden">
        {/* Left: Controls */}
        <ControlPanel
          state={state}
          setState={setState}
          onReset={handleReset}
          onExport={handleExport}
        />

        {/* Right: Preview Area */}
        <div className="flex-1 flex flex-col gap-4">
          <div className="flex justify-between items-center bg-white/30 px-4 py-2 rounded-sm border border-[#141414]/5">
            <div className="flex items-center gap-4 text-[10px] font-mono uppercase tracking-tight opacity-50">
              <span>Tile: {state.tileWidth}x{state.tileHeight}</span>
              <span>Footprint: {state.footprint}</span>
            </div>
            <div className="text-[10px] font-mono uppercase tracking-tight opacity-50">
              Canvas: 1024x1024
            </div>
          </div>
          <PreviewCanvas state={state} />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#141414] p-6 text-center bg-white/20">
        <p className="text-[9px] font-mono uppercase tracking-[0.2em] opacity-30">
          Isometric Object Sizer &bull; Scale & Footprint Validation Tool
        </p>
      </footer>
    </div>
  );
}

export default App;
