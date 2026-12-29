import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Heart,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { KeepsakeData, VideoMemoryItem } from '../types/keepsake';
import { resolvePlayableMediaSrc } from '../utils/videoPlayback';
import { ResilientImage } from './ResilientImage';

interface VideoRevealSectionProps {
  data: KeepsakeData;
  canEdit?: boolean;
  onPlayTriggered?: () => void;
  onRequestPrompt?: (action: () => void) => void;
}

export function VideoRevealSection({
  data,
  canEdit = false,
  onPlayTriggered,
  onRequestPrompt,
}: VideoRevealSectionProps) {
  const [isCarouselOpen, setIsCarouselOpen] = useState(false);
  const [isOrbiting, setIsOrbiting] = useState(true);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [stageWidth, setStageWidth] = useState(760);

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const fullscreenContainerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartRotRef = useRef(0);
  const dragDistanceRef = useRef(0);

  const videos = data.videos || [];
  const selectedVideo: VideoMemoryItem | null =
    activeIndex !== null ? videos[activeIndex] ?? null : null;

  const getVideoUrl = (item: VideoMemoryItem | null, idx: number | null) => {
    const raw =
      item?.videoDataUrl || (idx === 0 && data.videoDataUrl ? data.videoDataUrl : '');
    return resolvePlayableMediaSrc(raw);
  };

  const resolvedVideoUrl = getVideoUrl(selectedVideo, activeIndex);

  // Measure carousel stage so 3D ring radius adapts smoothly to mobile & desktop widths
  useEffect(() => {
    if (!isCarouselOpen) return;
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      setStageWidth(el.clientWidth || window.innerWidth);
    };
    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isCarouselOpen]);

  // Continuous clockwise 3D rotation
  useEffect(() => {
    if (!isCarouselOpen || !isOrbiting || activeIndex !== null) return;

    const prefersReducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!isDraggingRef.current) {
        // Negative Y delta rotates front panels left-to-back (clockwise from top-down view)
        setRotationDeg((prev) => prev - dt * 16);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isCarouselOpen, isOrbiting, activeIndex]);

  const closeFullscreenModal = () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {});
    }
    setActiveIndex(null);
  };

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeFullscreenModal();
      } else if (event.key === 'ArrowRight') {
        setIsPlaying(true);
        setProgress(0);
        setActiveIndex((prev) =>
          prev === null || videos.length === 0 ? null : (prev + 1) % videos.length,
        );
      } else if (event.key === 'ArrowLeft') {
        setIsPlaying(true);
        setProgress(0);
        setActiveIndex((prev) =>
          prev === null || videos.length === 0
            ? null
            : (prev - 1 + videos.length) % videos.length,
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, videos.length]);

  // Ensure unmuted playback starts cleanly when opening a video card full screen
  useEffect(() => {
    if (!selectedVideo || !resolvedVideoUrl) return;
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = false;
    vid.volume = 1;
    void vid.play().catch(() => {
      // Fallback if mobile browser blocks unmuted autoplay: play muted with controls visible
      if (videoRef.current) {
        videoRef.current.muted = true;
        void videoRef.current.play().catch(() => {});
      }
    });
  }, [selectedVideo, resolvedVideoUrl, activeIndex]);

  // Fullscreen animated film reel fallback when a video item has no uploaded MP4
  useEffect(() => {
    if (!selectedVideo || resolvedVideoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    let loaded = false;
    img.onload = () => {
      loaded = true;
    };
    img.src = selectedVideo.posterImage;

    const duration = 9.0;
    let elapsed = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      if (isPlaying) {
        elapsed = (elapsed + dt) % duration;
        setProgress((elapsed / duration) * 100);
      }

      const t = elapsed / duration;
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = '#14110F';
      ctx.fillRect(0, 0, w, h);

      if (loaded && img.naturalWidth > 0) {
        const zoom = 1.03 + Math.sin(t * Math.PI) * 0.1;
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const canvasAspect = w / h;
        let drawW = w * zoom;
        let drawH = h * zoom;
        if (imgAspect > canvasAspect) {
          drawW = drawH * imgAspect;
        } else {
          drawH = drawW / imgAspect;
        }
        const panX = (w - drawW) * (0.44 + t * 0.12);
        const panY = (h - drawH) * 0.45;
        ctx.drawImage(img, panX, panY, drawW, drawH);
      }

      const scrim = ctx.createLinearGradient(0, h * 0.42, 0, h);
      scrim.addColorStop(0, 'rgba(20, 17, 15, 0.05)');
      scrim.addColorStop(1, 'rgba(20, 17, 15, 0.84)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(255, 228, 214, 0.9)';
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(selectedVideo.dateOrPlace.toUpperCase(), 64, h - 134);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'italic 500 54px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(selectedVideo.title, 64, h - 76);

      ctx.fillStyle = 'rgba(255, 248, 241, 0.88)';
      ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(selectedVideo.caption.slice(0, 88), 64, h - 38);

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [selectedVideo, resolvedVideoUrl, isPlaying]);

  const handleOpenCarousel = () => {
    if (onRequestPrompt) {
      onRequestPrompt(() => {
        setIsCarouselOpen(true);
        setIsOrbiting(true);
        onPlayTriggered?.();
      });
      return;
    }
    setIsCarouselOpen(true);
    setIsOrbiting(true);
    onPlayTriggered?.();
  };

  const handleCardTap = (idx: number) => {
    if (dragDistanceRef.current > 10) return;
    setActiveIndex(idx);
    setIsPlaying(true);
    setProgress(0);
    onPlayTriggered?.();
  };

  const handleToggleNativeFullscreen = () => {
    const el = fullscreenContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement && el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {});
    }
  };

  const handleTogglePlay = () => {
    if (resolvedVideoUrl && videoRef.current) {
      if (videoRef.current.paused) {
        void videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const isCompactViewport = stageWidth < 600;
  const cardWidth = isCompactViewport ? 128 : 184;
  const cardHeight = isCompactViewport ? 182 : 258;
  const safeVideoCount = Math.max(videos.length, 1);
  const itemCount = Math.max(safeVideoCount, 3);
  const angleStep = 360 / safeVideoCount;
  const computedRadius = Math.round(
    (cardWidth + (isCompactViewport ? 22 : 42)) /
      (2 * Math.tan(Math.PI / itemCount)),
  );
  const maxSafeRadius = isCompactViewport
    ? Math.max(125, Math.min(185, stageWidth * 0.36))
    : Math.max(195, Math.min(310, stageWidth * 0.32));
  const ringRadius = Math.min(Math.max(computedRadius, isCompactViewport ? 132 : 200), maxSafeRadius);

  return (
    <section
      id="video-reveal"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-24"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-7 sm:mb-10 bg-[#FFFDF9]/85 md:bg-transparent p-5 md:p-0 rounded-xl border border-[#E8D5C4] md:border-none">
        <div>
          <p className="text-xs font-medium tracking-wider uppercase text-[#78716C] mb-2">
            Chapter 02 · Video Film Reveal
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917]">
            {data.videoTitle}
          </h2>
        </div>
        <p className="text-sm text-[#57534E] max-w-md">{data.videoCaption}</p>
      </div>

      <AnimatePresence mode="wait">
        {videos.length === 0 ? (
          <motion.div
            key="empty-videos-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[#FFFDF9]/92 border border-dashed border-[#D6BFA9] p-8 sm:p-14 text-center flex flex-col items-center"
          >
            <Film className="w-8 h-8 text-[#9F1239]/70 mb-4" aria-hidden="true" />
            <h3 className="font-serif italic text-2xl sm:text-3xl font-medium text-[#1C1917] mb-2">
              No videos in this film reel yet
            </h3>
            <p className="text-sm text-[#57534E] max-w-md">
              {canEdit
                ? 'Open Creator Studio below and visit the Videos tab to add clips whenever you want.'
                : 'Shared video moments will appear here once added by the creator.'}
            </p>
          </motion.div>
        ) : !isCarouselOpen ? (
          /* Cute Button Invitation Card */
          <motion.div
            key="carousel-button-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[#FFFDF9]/92 border border-[#E8D5C4] p-8 sm:p-14 text-center shadow-[0_24px_60px_-18px_rgba(120,65,45,0.12)] flex flex-col items-center"
          >
            <div
              className="relative w-24 h-20 mb-5 flex items-center justify-center"
              aria-hidden="true"
            >
              <div className="w-16 h-14 bg-white border border-[#E8D5C4] shadow-sm -rotate-6 absolute left-1 top-2" />
              <div className="w-16 h-14 bg-white border border-[#E8D5C4] shadow-md rotate-6 absolute right-1 top-3 flex items-center justify-center">
                <Heart className="w-5 h-5 text-[#9F1239] fill-[#9F1239]/20" />
              </div>
            </div>

            <h3 className="font-serif italic text-3xl sm:text-4xl font-medium text-[#1C1917] mb-3 max-w-lg">
              All our sweet little memories, orbiting together
            </h3>
            <p className="text-sm sm:text-base text-[#57534E] max-w-md mb-8">
              Tap below to spin our 3D memory reel on mute, then tap any frame to play it full screen.
            </p>

            <button
              type="button"
              onClick={handleOpenCarousel}
              className="group inline-flex items-center justify-center gap-3 px-8 py-4 min-h-[52px] rounded-full bg-[#9F1239] hover:bg-[#881337] active:scale-[0.98] text-white text-sm sm:text-base font-medium shadow-[0_12px_28px_-8px_rgba(159,18,57,0.45)] transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              <Film
                className="w-4 h-4 transition-transform duration-200 group-hover:scale-110"
                aria-hidden="true"
              />
              <span>{data.scrapbookButtonLabel || 'Open Our Sweet Memoirs'}</span>
              <Heart
                className="w-4 h-4 fill-current transition-transform duration-200 group-hover:scale-110"
                aria-hidden="true"
              />
            </button>
          </motion.div>
        ) : (
          /* 3D Clockwise Rotating Muted Video & Memory Carousel */
          <motion.div
            key="clockwise-3d-carousel"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative rounded-2xl overflow-hidden bg-[#0B0A09] border border-[#292524] shadow-[0_32px_80px_-20px_rgba(12,10,9,0.7)] text-white"
          >
            {/* Atmospheric Dark Studio Glow */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(255, 224, 200, 0.16) 0%, rgba(159, 18, 57, 0.08) 34%, rgba(11, 10, 9, 0) 72%)',
              }}
              aria-hidden="true"
            />

            {/* Top Carousel Controls */}
            <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 pt-4 sm:pt-5">
              <div className="flex items-center gap-2 text-xs text-stone-300">
                <VolumeX className="w-3.5 h-3.5 text-[#FDA4AF]" aria-hidden="true" />
                <span>Playing silently · Drag to spin · Tap any card for full screen</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsOrbiting((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer"
                >
                  {isOrbiting ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pause Spin</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Spin Clockwise</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCarouselOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-stone-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            {/* 3D Perspective Orbiting Stage */}
            <div
              ref={stageRef}
              onPointerDown={(e) => {
                isDraggingRef.current = true;
                dragStartXRef.current = e.clientX;
                dragStartRotRef.current = rotationDeg;
                dragDistanceRef.current = 0;
              }}
              onPointerMove={(e) => {
                if (!isDraggingRef.current) return;
                const deltaX = e.clientX - dragStartXRef.current;
                dragDistanceRef.current = Math.max(
                  dragDistanceRef.current,
                  Math.abs(deltaX),
                );
                setRotationDeg(dragStartRotRef.current + deltaX * 0.4);
              }}
              onPointerUp={() => {
                isDraggingRef.current = false;
              }}
              onPointerCancel={() => {
                isDraggingRef.current = false;
              }}
              onPointerLeave={() => {
                isDraggingRef.current = false;
              }}
              style={{ perspective: isCompactViewport ? '880px' : '1250px' }}
              className="relative h-[380px] sm:h-[490px] w-full flex items-center justify-center overflow-hidden select-none touch-pan-y cursor-grab active:cursor-grabbing"
            >
              {/* 3D Ring */}
              <div
                style={{
                  transformStyle: 'preserve-3d',
                  transform: `translateY(-18px) rotateX(${isCompactViewport ? -8 : -10}deg) rotateY(${rotationDeg}deg)`,
                  width: `${cardWidth}px`,
                  height: `${cardHeight}px`,
                }}
                className="relative"
              >
                {/* Subtle Center Floor Emblem */}
                <div
                  style={{
                    transform: `translateY(${cardHeight * 0.65}px) rotateX(90deg)`,
                  }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
                  aria-hidden="true"
                >
                  <p className="font-serif italic text-xs sm:text-sm text-white/45 text-center leading-tight">
                    Our Videos
                    <br />
                    In Motion
                  </p>
                </div>

                {videos.map((videoItem, idx) => {
                  const cardAngle = idx * angleStep;
                  const videoUrl = getVideoUrl(videoItem, idx);

                  return (
                    <div
                      key={videoItem.id}
                      style={{
                        transform: `rotateY(${cardAngle}deg) translateZ(${ringRadius}px)`,
                        transformStyle: 'preserve-3d',
                        width: `${cardWidth}px`,
                        height: `${cardHeight}px`,
                      }}
                      className="absolute inset-0"
                    >
                      {/* Main Glowing Video Panel */}
                      <button
                        type="button"
                        onClick={() => handleCardTap(idx)}
                        aria-label={`Play ${videoItem.title} full screen`}
                        className="group relative w-full h-full overflow-hidden bg-[#181513] border border-white/65 shadow-[0_0_24px_rgba(255,255,255,0.24)] cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FDA4AF]"
                      >
                        {videoUrl ? (
                          <video
                            src={videoUrl}
                            muted
                            loop
                            playsInline
                            poster={videoItem.posterImage}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ResilientImage
                            src={videoItem.posterImage}
                            alt={videoItem.title}
                            fallbackTitle={videoItem.title}
                            className="w-full h-full object-cover animate-ken-burns"
                          />
                        )}

                        <div
                          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent pointer-events-none"
                          aria-hidden="true"
                        />

                        {/* Muted Play Indicator & Title */}
                        <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 text-white/90 flex items-center justify-center">
                          <Play className="w-3 h-3 fill-current ml-0.5" aria-hidden="true" />
                        </div>

                        <div className="absolute bottom-2.5 left-2.5 right-2.5">
                          <p className="text-[10px] uppercase tracking-wider text-[#FDE8D7]/80 truncate">
                            {videoItem.dateOrPlace}
                          </p>
                          <p className="font-serif italic text-sm sm:text-base text-white truncate">
                            {videoItem.title}
                          </p>
                        </div>
                      </button>

                      {/* Glossy Floor Reflection Underneath Card */}
                      <div
                        className="absolute left-0 right-0 top-[calc(100%+8px)] h-16 sm:h-24 overflow-hidden pointer-events-none select-none opacity-35"
                        aria-hidden="true"
                      >
                        <div className="w-full h-full scale-y-[-1]">
                          {videoUrl ? (
                            <video
                              src={videoUrl}
                              muted
                              loop
                              playsInline
                              poster={videoItem.posterImage}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <img
                              src={videoItem.posterImage}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0A09]/35 via-[#0B0A09]/80 to-[#0B0A09]" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Quote Ribbon */}
            <div className="relative z-20 border-t border-white/10 px-5 py-4 text-center bg-[#0B0A09]/80">
              <p className="font-serif italic text-base sm:text-lg text-[#FDE8D7]">
                {data.scrapbookQuote}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Video Reveal Modal (Plays With Audio on Tap) */}
      {selectedVideo && (
        <div
          ref={fullscreenContainerRef}
          role="dialog"
          aria-modal="true"
          aria-label={selectedVideo.title}
          className="fixed inset-0 z-50 bg-[#0B0A09] text-white flex flex-col justify-between p-4 sm:p-8"
        >
          {/* Top Fullscreen Bar */}
          <div className="flex items-center justify-between gap-4 z-10">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-[#FDE8D7]/80 truncate">
                {selectedVideo.dateOrPlace}
              </p>
              <h3 className="font-serif italic text-xl sm:text-3xl font-medium text-white truncate">
                {selectedVideo.title}
              </h3>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {resolvedVideoUrl && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 text-xs text-[#FDE8D7]">
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Playing with sound</span>
                </span>
              )}
              <button
                type="button"
                onClick={handleToggleNativeFullscreen}
                aria-label="Toggle browser fullscreen"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={closeFullscreenModal}
                aria-label="Close fullscreen video"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Center Fullscreen Video Stage */}
          <div className="relative flex-1 my-4 flex items-center justify-center overflow-hidden">
            {resolvedVideoUrl ? (
              <video
                ref={videoRef}
                key={resolvedVideoUrl}
                src={resolvedVideoUrl}
                autoPlay
                playsInline
                loop
                controls
                onTimeUpdate={() => {
                  if (videoRef.current && videoRef.current.duration) {
                    setProgress(
                      (videoRef.current.currentTime / videoRef.current.duration) * 100,
                    );
                  }
                }}
                className="max-h-full max-w-full w-full h-full object-contain rounded-lg"
              />
            ) : (
              <canvas
                ref={canvasRef}
                width={1280}
                height={720}
                className="max-h-full max-w-full w-auto h-auto aspect-video object-contain rounded-lg shadow-2xl"
              />
            )}

            {/* Previous / Next Video Buttons */}
            {videos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(true);
                    setProgress(0);
                    setActiveIndex((prev) =>
                      prev === null
                        ? 0
                        : (prev - 1 + videos.length) % videos.length,
                    );
                  }}
                  aria-label="Previous video"
                  className="absolute left-2 sm:left-4 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/55 hover:bg-black/80 text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(true);
                    setProgress(0);
                    setActiveIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % videos.length,
                    );
                  }}
                  aria-label="Next video"
                  className="absolute right-2 sm:right-4 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/55 hover:bg-black/80 text-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {/* Bottom Fullscreen Controls */}
          <div className="flex items-center justify-between gap-4 z-10 pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-center gap-3 flex-1">
              {!resolvedVideoUrl && (
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg bg-white/12 hover:bg-white/20 text-xs font-medium text-white cursor-pointer whitespace-nowrap"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>Play</span>
                    </>
                  )}
                </button>
              )}

              <div className="flex-1 h-1.5 bg-white/15 rounded-full overflow-hidden max-w-md">
                <div
                  style={{ width: `${Math.min(100, progress)}%` }}
                  className="h-full bg-[#FB7185] transition-all duration-150"
                />
              </div>
            </div>

            <span className="text-xs text-white/75 tabular-nums whitespace-nowrap">
              {activeIndex !== null ? `${activeIndex + 1} / ${videos.length}` : ''}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
