import React, { useState, useEffect } from 'react';
import {
    Settings,
    X,
    Eraser,
    Zap,
    Loader2,
    Shrink,
    CheckCircle2
} from 'lucide-react';
import { motion } from 'motion/react';
import imageCompression from 'browser-image-compression';
import { removeBackground } from '@imgly/background-removal';
import { LibraryItem } from '../types';

interface LibraryEditModalProps {
    item: LibraryItem;
    onClose: () => void;
    onSave: (item: LibraryItem) => void;
    onSaveAsCopy: (item: LibraryItem) => void;
}

export const LibraryEditModal: React.FC<LibraryEditModalProps> = ({ item, onClose, onSave, onSaveAsCopy }) => {
    const [currentDataUrl, setCurrentDataUrl] = useState(item.dataUrl);
    const [isProcessing, setIsProcessing] = useState(false);
    const [processStatus, setProcessStatus] = useState<string>('');
    const [compressionQuality, setCompressionQuality] = useState(0.8);
    const [originalSize, setOriginalSize] = useState<number>(0);
    const [currentSize, setCurrentSize] = useState<number>(0);

    useEffect(() => {
        // Initial size calculation
        const fetchSize = async () => {
            try {
                const res = await fetch(item.dataUrl);
                const blob = await res.blob();
                setOriginalSize(blob.size);
                setCurrentSize(blob.size);
            } catch (e) {
                console.error("Failed to fetch size:", e);
            }
        };
        fetchSize();
    }, [item.dataUrl]);

    const handleRemoveBackground = async () => {
        try {
            setIsProcessing(true);
            setProcessStatus('AI 모델 로딩 및 배경 제거 중...');

            const blob = await (await fetch(currentDataUrl)).blob();
            const resultBlob = await removeBackground(blob, {
                progress: (_status, progress) => {
                    setProcessStatus(`Background_Removal: ${Math.round(progress * 100)}%`);
                }
            });

            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                setCurrentDataUrl(result);
                setCurrentSize(resultBlob.size);
                setIsProcessing(false);
            };
            reader.readAsDataURL(resultBlob);
        } catch (err) {
            console.error(err);
            alert('배경 제거 중 오류가 발생했습니다. (WASM 지원 여부 및 가용 메모리를 확인해주세요)');
            setIsProcessing(false);
        }
    };

    const handleCompress = async () => {
        try {
            setIsProcessing(true);
            setProcessStatus('이미지 압축 중...');

            const blob = await (await fetch(currentDataUrl)).blob();
            const options = {
                maxSizeMB: 1,
                maxWidthOrHeight: 4096,
                useWebWorker: true,
                initialQuality: compressionQuality
            };

            const compressedFile = await imageCompression(blob as File, options);
            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                setCurrentDataUrl(result);
                setCurrentSize(compressedFile.size);
                setIsProcessing(false);
            };
            reader.readAsDataURL(compressedFile);
        } catch (err) {
            console.error(err);
            alert('압축 중 오류가 발생했습니다.');
            setIsProcessing(false);
        }
    };

    const formatSize = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#141414]/80 backdrop-blur-md"
        >
            <motion.div
                initial={{ scale: 0.95, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-white border border-[#141414] rounded-sm shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]"
            >
                {/* Header */}
                <div className="border-b border-[#141414] p-4 flex items-center justify-between bg-[#F5F5F3]">
                    <div className="flex items-center gap-2">
                        <Settings size={16} />
                        <h2 className="text-sm font-mono uppercase tracking-widest font-bold">Library_Item_Editor</h2>
                    </div>
                    <button onClick={onClose} className="p-1 hover:bg-[#141414]/10 rounded-sm transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* content */}
                <div className="flex-1 overflow-auto grid grid-cols-1 lg:grid-cols-12">
                    {/* Preview Area */}
                    <div className="lg:col-span-8 p-6 bg-[#141414]/5 flex flex-col gap-4">
                        <div className="flex-1 flex items-center justify-center min-h-[300px] border border-[#141414]/10 bg-white shadow-inner relative overflow-hidden group">
                            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/checkerboard.png')] opacity-20 pointer-events-none"></div>
                            <img src={currentDataUrl} alt="Preview" className="max-w-full max-h-[500px] object-contain relative z-10" />

                            {isProcessing && (
                                <div className="absolute inset-0 z-20 bg-white/60 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                                    <Loader2 className="animate-spin text-[#141414]" size={32} />
                                    <p className="text-[10px] font-mono font-bold uppercase tracking-widest">{processStatus}</p>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-between items-center text-[10px] font-mono uppercase opacity-60">
                            <div className="flex gap-4">
                                <span>Original: {formatSize(originalSize)}</span>
                                <span className={currentSize < originalSize ? 'text-green-600 font-bold' : ''}>Current: {formatSize(currentSize)}</span>
                            </div>
                            {currentSize < originalSize && (
                                <span className="text-green-600 font-bold">Reduced: {Math.round((1 - currentSize / originalSize) * 100)}%</span>
                            )}
                        </div>
                    </div>

                    {/* Tools Sidebar */}
                    <div className="lg:col-span-4 border-l border-[#141414] p-6 space-y-8 bg-[#F5F5F3]">
                        {/* Background Removal */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 opacity-50">
                                <Eraser size={14} />
                                <span className="text-[10px] font-mono uppercase tracking-widest">AI_Background_Removal</span>
                            </div>
                            <button
                                onClick={handleRemoveBackground}
                                disabled={isProcessing}
                                className="w-full py-3 bg-[#141414] text-white text-[10px] font-mono uppercase rounded-sm hover:bg-[#333] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-[2px_2px_0px_0px_rgba(20,20,20,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                            >
                                <Zap size={14} />
                                Remove_Background
                            </button>
                            <p className="text-[9px] font-serif italic opacity-50 leading-relaxed">AI models are loaded on first use (~40MB). Adobe Express like quality.</p>
                        </div>

                        {/* Compression */}
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 opacity-50">
                                <Shrink size={14} />
                                <span className="text-[10px] font-mono uppercase tracking-widest">Image_Compression</span>
                            </div>
                            <div className="space-y-2">
                                <div className="flex justify-between text-[10px] font-mono">
                                    <span>Quality</span>
                                    <span>{Math.round(compressionQuality * 100)}%</span>
                                </div>
                                <input
                                    type="range"
                                    min="0.1"
                                    max="1"
                                    step="0.1"
                                    value={compressionQuality}
                                    onChange={(e) => setCompressionQuality(parseFloat(e.target.value))}
                                    className="w-full accent-[#141414]"
                                />
                            </div>
                            <button
                                onClick={handleCompress}
                                disabled={isProcessing}
                                className="w-full py-3 border border-[#141414] text-[#141414] text-[10px] font-mono uppercase rounded-sm hover:bg-[#141414]/5 transition-colors disabled:opacity-50"
                            >
                                Apply_Compression
                            </button>
                        </div>

                        {/* divider */}
                        <div className="h-px bg-[#141414]/10"></div>

                        {/* Final Actions */}
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={() => onSaveAsCopy({ ...item, id: Date.now().toString(), dataUrl: currentDataUrl, name: `${item.name}_edited` })}
                                disabled={isProcessing}
                                className="py-3 border border-[#141414] text-[#141414] text-[10px] font-mono uppercase rounded-sm hover:bg-[#141414]/5 transition-colors"
                            >
                                Save_As_Copy
                            </button>
                            <button
                                onClick={() => onSave({ ...item, dataUrl: currentDataUrl })}
                                disabled={isProcessing}
                                className="py-3 bg-green-600 text-white text-[10px] font-mono uppercase rounded-sm hover:bg-green-700 transition-colors shadow-[2px_2px_0px_0px_rgba(20,20,20,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                            >
                                Apply_Changes
                            </button>
                        </div>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
};
