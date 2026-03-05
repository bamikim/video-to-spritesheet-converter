import React, { useCallback } from 'react';
import { SpritesheetConfig, ExtractedFrame } from '../types';

export const useVideoProcessor = (
  videoRef: React.RefObject<HTMLVideoElement>,
  videoFile: File | null,
  config: SpritesheetConfig,
  crop: { width: number; aspectRatio: string; enabled: boolean },
  startTime: number,
  endTime: number,
  setExtractedFrames: (frames: ExtractedFrame[]) => void,
  setIsProcessing: (isProcessing: boolean) => void,
  setProgress: (progress: number) => void,
  setError: (error: string | null) => void,
  resultUrl: string | null,
  setResultUrl: (url: string | null) => void
) => {

  const extractFrames = useCallback(async () => {
    if (!videoRef.current || !videoFile) return;

    setIsProcessing(true);
    setProgress(0);
    setError(null);

    const video = videoRef.current;
    const { frameCount } = config;
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;

    try {
      const frames: ExtractedFrame[] = [];
      const range = endTime - startTime;

      for (let i = 0; i < frameCount; i++) {
        const time = startTime + (i / (frameCount - 1)) * range;
        video.currentTime = Math.min(time, endTime);

        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            
            const frameCanvas = document.createElement('canvas');
            
            let sWidth = videoWidth;
            let sHeight = videoHeight;
            let sx = 0;
            let sy = 0;
            
            if (crop.enabled) {
              const ratioParts = (crop.aspectRatio === 'custom' ? '1:1' : crop.aspectRatio).split(':').map(Number);
              const ratio = ratioParts[1] / ratioParts[0];
              
              sWidth = videoWidth * (crop.width / 100);
              sHeight = sWidth * ratio;
              
              if (sHeight > videoHeight) {
                sHeight = videoHeight;
                sWidth = sHeight / ratio;
              }
              
              sx = (videoWidth - sWidth) / 2;
              sy = (videoHeight - sHeight) / 2;
            }

            frameCanvas.width = sWidth;
            frameCanvas.height = sHeight;
            const fCtx = frameCanvas.getContext('2d');
            fCtx?.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight);
            
            frames.push({
              id: `frame-${Date.now()}-${i}`,
              canvas: frameCanvas,
              dataUrl: frameCanvas.toDataURL('image/webp', 0.5),
              isHidden: false
            });
            
            setProgress(Math.round(((i + 1) / frameCount) * 100));
            resolve();
          };
          video.addEventListener('seeked', onSeeked);
        });
      }

      setExtractedFrames(frames);
    } catch (err) {
      console.error(err);
      setError('An error occurred during frame extraction.');
    } finally {
      setIsProcessing(false);
    }
  }, [videoRef, videoFile, config, crop, startTime, endTime, setExtractedFrames, setIsProcessing, setProgress, setError]);

  const generateSpritesheet = useCallback(async (extractedFrames: ExtractedFrame[]) => {
    const visibleFrames = extractedFrames.filter(f => !f.isHidden);
    if (visibleFrames.length === 0) {
      setError('No visible frames to generate spritesheet.');
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    try {
      const { columns, resize } = config;
      const rows = Math.ceil(visibleFrames.length / columns);
      const frameWidth = resize.enabled ? resize.width : visibleFrames[0].canvas.width;
      const frameHeight = resize.enabled ? resize.height : visibleFrames[0].canvas.height;

      const canvas = document.createElement('canvas');
      canvas.width = frameWidth * columns;
      canvas.height = frameHeight * rows;
      const ctx = canvas.getContext('2d');

      if (!ctx) throw new Error('Canvas context failed');

      visibleFrames.forEach((frame, index) => {
        const x = (index % columns) * frameWidth;
        const y = Math.floor(index / columns) * frameHeight;
        ctx.drawImage(frame.canvas, x, y, frameWidth, frameHeight);
        setProgress(Math.round(((index + 1) / visibleFrames.length) * 100));
      });

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), config.format, config.quality);
      });

      if (blob) {
        if (resultUrl) URL.revokeObjectURL(resultUrl);
        setResultUrl(URL.createObjectURL(blob));
      }
    } catch (err) {
      console.error(err);
      setError('Failed to generate spritesheet.');
    } finally {
      setIsProcessing(false);
    }
  }, [config, resultUrl, setResultUrl, setIsProcessing, setProgress, setError]);

  return { extractFrames, generateSpritesheet };
};
