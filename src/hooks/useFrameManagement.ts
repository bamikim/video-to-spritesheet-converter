import { useState, useCallback } from 'react';
import { ExtractedFrame } from '../types';

export const useFrameManagement = () => {
  const [extractedFrames, setExtractedFrames] = useState<ExtractedFrame[]>([]);
  const [selectedFrames, setSelectedFrames] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);

  const removeFrame = useCallback((id: string) => {
    setExtractedFrames(prev => prev.filter(f => f.id !== id));
  }, []);

  const toggleFrameVisibility = useCallback((id: string) => {
    setExtractedFrames(prev => prev.map(f => f.id === id ? { ...f, isHidden: !f.isHidden } : f));
  }, []);

  const toggleSelection = useCallback((id: string) => {
    setSelectedFrames(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const batchAction = useCallback((action: 'hide' | 'show' | 'delete' | 'selectAll' | 'selectNone') => {
    if (action === 'selectAll') {
      setSelectedFrames(new Set(extractedFrames.map(f => f.id)));
      return;
    }
    if (action === 'selectNone') {
      setSelectedFrames(new Set());
      return;
    }

    if (selectedFrames.size === 0) return;
    
    if (action === 'delete') {
      setExtractedFrames(prev => prev.filter(f => !selectedFrames.has(f.id)));
      setSelectedFrames(new Set());
    } else {
      setExtractedFrames(prev => prev.map(f => 
        selectedFrames.has(f.id) ? { ...f, isHidden: action === 'hide' } : f
      ));
    }
  }, [extractedFrames, selectedFrames]);

  return {
    extractedFrames,
    setExtractedFrames,
    selectedFrames,
    selectionMode,
    setSelectionMode,
    removeFrame,
    toggleFrameVisibility,
    toggleSelection,
    batchAction
  };
};
