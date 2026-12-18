import { ChangeEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Check,
  Film,
  Gift,
  Heart,
  Image as ImageIcon,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { StoryPhaseItem } from '../types/keepsake';
import {
  compressImageFile,
  readVideoFileForKeepsake,
} from '../utils/keepsakeHelpers';
import { resolvePlayableMediaSrc } from '../utils/videoPlayback';
import { AnimatedAsciiPortrait } from './AnimatedAsciiPortrait';
import { ResilientImage } from './ResilientImage';
import { VideoUrlInput } from './VideoUrlInput';

interface PhaseStoryBlockProps {
  phase: StoryPhaseItem;
  reversed?: boolean;
  embedded?: boolean;
  canEdit?: boolean;
  onUpdatePhase: (updated: StoryPhaseItem) => void;
  onTriggerBurst: () => void;
  onRequestPrompt: (action: () => void) => void;
  onOpenPhasesEditor?: () => void;
  showSurpriseAtEnd?: boolean;
}

export function PhaseStoryBlock({
  phase,
  reversed = false,
  embedded = false,
  canEdit = false,
  onUpdatePhase,
  onTriggerBurst,
  onRequestPrompt,
  onOpenPhasesEditor,
  showSurpriseAtEnd = true,
}: PhaseStoryBlockProps) {
  const [isSurpriseOpen, setIsSurpriseOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    src: string;
    title: string;
    period: string;
    caption: string;
  } | null>(null);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!lightboxPhoto) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxPhoto]);

  const handlePhotoUpload = async (
    field: 'photo' | 'surprisePhoto',
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadFeedback(null);
    try {
      const compressed = await compressImageFile(file);
      onUpdatePhase({ ...phase, [field]: compressed });
      setUploadFeedback(
        field === 'surprisePhoto'
          ? 'Surprise photo updated.'
          : 'Memory photo updated.',
      );
    } catch {
      setUploadFeedback('Could not read that image. Please try JPG or PNG.');
    } finally {
      event.target.value = '';
    }
  };

  const handleDeletePhoto = (field: 'photo' | 'surprisePhoto') => {
    onUpdatePhase({ ...phase, [field]: '' });
    setUploadFeedback(
      field === 'surprisePhoto'
        ? 'Surprise photo removed.'
        : 'Memory photo removed.',
    );
  };

  const handleVideoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadFeedback(null);
    if (!file.type.startsWith('video/') && !/\.(mp4|mov|webm)$/i.test(file.name)) {
      setUploadFeedback('Please choose an MP4, MOV, or WebM video file.');
      event.target.value = '';
      return;
    }
    try {
      const dataUrl = await readVideoFileForKeepsake(file, setUploadFeedback);
      onUpdatePhase({ ...phase, videoDataUrl: dataUrl });
      setUploadFeedback('Phase video updated.');
    } catch (err) {
      setUploadFeedback(
        err instanceof Error ? err.message : 'Could not read that video.',
      );
    } finally {
      event.target.value = '';
    }
  };

  const hasSurprise =
    showSurpriseAtEnd &&
    Boolean(
      phase.surpriseTitle?.trim() ||
        phase.surpriseMessage?.trim() ||
        phase.surprisePhoto,
    );

  const handleToggleSurprise = () => {
    if (isSurpriseOpen) {
      setIsSurpriseOpen(false);
      return;
    }
    onRequestPrompt(() => {
      setIsSurpriseOpen(true);
      onTriggerBurst();
    });
  };

  return (
    <div id={phase.id} className="relative">
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-12 items-center ${
          embedded
            ? ''
            : 'bg-[#FFFDF9]/92 border border-[#E8D5C4] p-5 sm:p-8 lg:p-10 shadow-[0_24px_60px_-18px_rgba(120,65,45,0.1)]'
        }`}
      >
        {/* Realistic Printed Photograph Column */}
        <div
          className={
            reversed
              ? 'lg:col-span-5 lg:order-2'
              : 'lg:col-span-5 lg:order-1'
          }
        >
          <figure
            className={`bg-white p-3.5 sm:p-4 border border-[#E8D5C4] shadow-[0_20px_48px_-18px_rgba(120,65,45,0.16)] transition-transform duration-300 ${
              reversed
                ? 'lg:rotate-[0.8deg] hover:rotate-0'
                : 'lg:-rotate-[0.8deg] hover:rotate-0'
            }`}
          >
            {phase.videoDataUrl ? (
              <div className="relative block w-full aspect-[4/3] overflow-hidden bg-[#181513]">
                <video
                  key={phase.videoDataUrl}
                  src={resolvePlayableMediaSrc(phase.videoDataUrl)}
                  muted
                  loop
                  autoPlay
                  playsInline
                  controls
                  className="w-full h-full object-cover"
                />
              </div>
            ) : phase.photo ? (
              <button
                type="button"
                onClick={() =>
                  setLightboxPhoto({
                    src: phase.photo,
                    title: `${phase.phaseNumber} — ${phase.title}`,
                    period: phase.periodLabel,
                    caption: phase.photoCaption,
                  })
                }
                className="group relative block w-full aspect-[4/3] overflow-hidden bg-[#F5F1E9] cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
              >
                <ResilientImage
                  src={phase.photo}
                  alt={`${phase.title} memory photograph`}
                  fallbackTitle={phase.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                  aria-hidden="true"
                />
              </button>
            ) : canEdit ? (
              <label className="w-full aspect-[4/3] bg-[#FBF7F2] border border-dashed border-[#D6BFA9] flex flex-col items-center justify-center p-5 text-center cursor-pointer hover:bg-[#FFF3E6]/60 transition-colors">
                <Camera
                  className="w-6 h-6 text-[#9F1239]/75 mb-2"
                  aria-hidden="true"
                />
                <span className="font-serif italic text-lg text-[#1C1917] mb-1">
                  Add a real photo for {phase.title}
                </span>
                <span className="text-xs text-[#78716C]">
                  Tap to upload from your phone or computer
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoUpload('photo', e)}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="w-full aspect-[4/3] bg-[#FBF7F2] border border-[#E8D5C4] flex flex-col items-center justify-center p-5 text-center">
                <span className="font-serif italic text-lg text-[#78716C]">
                  {phase.title}
                </span>
              </div>
            )}

            <figcaption className="mt-3 pt-2.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
              <p className="font-serif italic text-sm sm:text-base text-[#44403C] flex-1 min-w-[160px]">
                {phase.photoCaption || phase.periodLabel}
              </p>

              {canEdit && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#FFF3E6] hover:bg-[#FCE6D4] border border-[#E8D5C4] text-xs font-medium text-[#1C1917] cursor-pointer transition-colors whitespace-nowrap">
                    <Upload
                      className="w-3.5 h-3.5 text-[#9F1239]"
                      aria-hidden="true"
                    />
                    <span>{phase.photo ? 'Change Photo' : 'Add Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoUpload('photo', e)}
                      className="hidden"
                    />
                  </label>
                  {phase.photo && (
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto('photo')}
                      aria-label={`Delete photo for ${phase.title}`}
                      className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] px-2 py-1.5 rounded-lg bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] text-xs font-medium text-[#9F1239] cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#FFF3E6] hover:bg-[#FCE6D4] border border-[#E8D5C4] text-xs font-medium text-[#1C1917] cursor-pointer transition-colors whitespace-nowrap">
                    <Film className="w-3.5 h-3.5 text-[#9F1239]" aria-hidden="true" />
                    <span>{phase.videoDataUrl ? 'Replace Video' : 'Add Video'}</span>
                    <input
                      type="file"
                      accept="video/*,.mp4,.mov,.webm"
                      onChange={handleVideoUpload}
                      className="hidden"
                    />
                  </label>
                  {phase.videoDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdatePhase({ ...phase, videoDataUrl: '' });
                        setUploadFeedback('Phase video removed.');
                      }}
                      aria-label={`Delete video for ${phase.title}`}
                      className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] px-2 py-1.5 rounded-lg bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] text-xs font-medium text-[#9F1239] cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </figcaption>
            {canEdit && (
              <div className="mt-3">
                <VideoUrlInput
                  value={phase.videoDataUrl || ''}
                  onApply={(url) => onUpdatePhase({ ...phase, videoDataUrl: url })}
                />
              </div>
            )}
            {uploadFeedback && (
              <p className="mt-2 text-xs text-[#9F1239]">{uploadFeedback}</p>
            )}
          </figure>
        </div>

        {/* Narrative Story Column */}
        <div
          className={
            reversed
              ? 'lg:col-span-7 lg:order-1'
              : 'lg:col-span-7 lg:order-2'
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wider uppercase text-[#9F1239]">
              <span>{phase.phaseNumber}</span>
              {phase.periodLabel && (
                <>
                  <span aria-hidden="true" className="text-[#D6BFA9]">
                    ·
                  </span>
                  <span className="text-[#78716C] normal-case tracking-normal">
                    {phase.periodLabel}
                  </span>
                </>
              )}
            </div>

            {canEdit && onOpenPhasesEditor && (
              <button
                type="button"
                onClick={onOpenPhasesEditor}
                className="text-xs font-medium text-[#78716C] hover:text-[#9F1239] underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Edit story
              </button>
            )}
          </div>

          <h3 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917] mb-3.5">
            {phase.title}
          </h3>

          <div
            className="w-12 h-px bg-[#9F1239]/50 mb-4"
            aria-hidden="true"
          />

          <p className="text-base sm:text-[17px] leading-[1.82] text-[#292524]">
            {phase.story}
          </p>

          {/* Ending Surprise Block (when enabled for the finale) */}
          {hasSurprise && (
            <div className="mt-7 pt-6 border-t border-[#E8D5C4]">
              {!isSurpriseOpen ? (
                <div className="p-5 bg-[#FFF5F2] border border-[#F5D0D0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium tracking-wider uppercase text-[#9F1239] mb-1">
                      The Finale Surprise
                    </p>
                    <p className="font-serif italic text-xl text-[#1C1917]">
                      {phase.surpriseTitle ||
                        'There is one last surprise waiting for you'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSurprise}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#9F1239] hover:bg-[#881337] text-white text-xs sm:text-sm font-medium shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Gift className="w-4 h-4" aria-hidden="true" />
                    <span>Open Surprise</span>
                  </button>
                </div>
              ) : (
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="p-5 sm:p-6 bg-white border border-[#9F1239]/35 shadow-sm space-y-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#9F1239]">
                        <Sparkles className="w-4 h-4" aria-hidden="true" />
                        <span>Your Surprise</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleToggleSurprise}
                        className="text-xs font-medium text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                      >
                        Fold back
                      </button>
                    </div>

                    <h4 className="font-serif italic text-2xl sm:text-3xl font-medium text-[#1C1917]">
                      {phase.surpriseTitle || 'Just For You'}
                    </h4>

                    <p className="text-sm sm:text-base leading-relaxed text-[#44403C]">
                      {phase.surpriseMessage}
                    </p>

                    {phase.surprisePhoto && (
                      <div className="p-2.5 bg-[#FFF9F3] border border-[#E8D5C4]">
                        <div className="aspect-[16/10] w-full overflow-hidden bg-[#F5F1E9]">
                          <ResilientImage
                            src={phase.surprisePhoto}
                            alt="Surprise keepsake memory"
                            fallbackTitle="Surprise"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-serif italic text-[#9F1239]">
                        <Heart
                          className="w-3.5 h-3.5 fill-current"
                          aria-hidden="true"
                        />
                        <span>No misunderstandings, only us</span>
                      </span>

                      {canEdit && (
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#FFF3E6] hover:bg-[#FCE6D4] border border-[#E8D5C4] text-xs font-medium text-[#1C1917] cursor-pointer whitespace-nowrap">
                            <Upload
                              className="w-3 h-3 text-[#9F1239]"
                              aria-hidden="true"
                            />
                            <span>
                              {phase.surprisePhoto
                                ? 'Change Surprise Photo'
                                : 'Add Surprise Photo'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                handlePhotoUpload('surprisePhoto', e)
                              }
                              className="hidden"
                            />
                          </label>
                          {phase.surprisePhoto && (
                            <button
                              type="button"
                              onClick={() => handleDeletePhoto('surprisePhoto')}
                              aria-label="Delete surprise photo"
                              className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] text-xs text-[#9F1239] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Modal for Phase Photo Inspection */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.title}
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 bg-[#1C1917]/75 flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full max-h-[90dvh] overflow-y-auto bg-[#FFFDF9] p-4 sm:p-8 border border-[#E8D5C4] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              aria-label="Close phase photo preview"
              className="absolute top-3 right-3 sm:top-4 sm:right-4 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#F5EDE4] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F1E9] mb-4 sm:mb-5">
              <ResilientImage
                src={lightboxPhoto.src}
                alt={lightboxPhoto.title}
                fallbackTitle={lightboxPhoto.title}
                className="w-full h-full object-cover"
              />
            </div>

            {lightboxPhoto.period && (
              <p className="text-xs text-[#78716C] mb-1">
                {lightboxPhoto.period}
              </p>
            )}
            <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#1C1917] mb-2">
              {lightboxPhoto.title}
            </h3>
            <p className="font-serif italic text-base sm:text-lg text-[#44403C]">
              {lightboxPhoto.caption}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export interface SurprisePhotoChoice {
  id: string;
  label: string;
  src: string;
}

interface PhaseSurpriseCardProps {
  phase: StoryPhaseItem;
  photoChoices?: SurprisePhotoChoice[];
  canEdit?: boolean;
  onUpdatePhase: (updated: StoryPhaseItem) => void;
  onTriggerBurst: () => void;
  onRequestPrompt: (action: () => void) => void;
}

export function PhaseSurpriseCard({
  phase,
  photoChoices = [],
  canEdit = false,
  onUpdatePhase,
  onTriggerBurst,
  onRequestPrompt,
}: PhaseSurpriseCardProps) {
  const [isSurpriseOpen, setIsSurpriseOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'ascii' | 'original'>('ascii');

  // Build deduplicated list of available photos (preset keepsake photos + surprisePhoto)
  const mergedChoices: SurprisePhotoChoice[] = [];
  const seenUrls = new Set<string>();
  const addChoice = (id: string, label: string, src?: string) => {
    const clean = (src || '').trim();
    if (!clean || seenUrls.has(clean)) return;
    seenUrls.add(clean);
    mergedChoices.push({ id, label, src: clean });
  };

  addChoice('surprise-main', 'Special Portrait', phase.surprisePhoto);
  photoChoices.forEach((c) => addChoice(c.id, c.label, c.src));

  const [selectedSrc, setSelectedSrc] = useState<string>(
    () => phase.surprisePhoto || mergedChoices[0]?.src || '',
  );

  // Sync if phase.surprisePhoto changes or initial selection became empty
  useEffect(() => {
    if (
      (!selectedSrc || !seenUrls.has(selectedSrc)) &&
      mergedChoices.length > 0
    ) {
      setSelectedSrc(phase.surprisePhoto || mergedChoices[0].src);
    }
  }, [phase.surprisePhoto, mergedChoices.length]);

  const activeChoice =
    mergedChoices.find((c) => c.src === selectedSrc) || mergedChoices[0];
  const activeSrc = activeChoice?.src || '';

  const hasSurprise = Boolean(
    phase.surpriseTitle?.trim() ||
      phase.surpriseMessage?.trim() ||
      phase.surprisePhoto ||
      mergedChoices.length > 0,
  );

  if (!hasSurprise) return null;

  const handleToggle = () => {
    if (isSurpriseOpen) {
      setIsSurpriseOpen(false);
      return;
    }
    onRequestPrompt(() => {
      setIsSurpriseOpen(true);
      onTriggerBurst();
    });
  };

  const handleSurprisePhotoUpload = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    try {
      const compressed = await compressImageFile(file);
      onUpdatePhase({ ...phase, surprisePhoto: compressed });
      setSelectedSrc(compressed);
      setViewMode('ascii');
      setFeedback('Photo uploaded and transformed into your Living ASCII Portrait.');
    } catch {
      setFeedback('Could not read that image. Please try JPG or PNG.');
    } finally {
      event.target.value = '';
    }
  };

  return (
    <div id="story-surprise" className="pt-6 sm:pt-8 border-t border-[#E8D5C4]">
      {!isSurpriseOpen ? (
        <div className="p-5 sm:p-7 bg-[#FFF5F2] border border-[#F5D0D0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-[#9F1239] mb-1">
              At the End of Our Story · A Surprise
            </p>
            <p className="font-serif italic text-xl sm:text-2xl text-[#1C1917]">
              {phase.surpriseTitle ||
                'There is one last surprise waiting for you'}
            </p>
            <p className="text-xs text-[#57534E] mt-1">
              Pick one of our photos inside to watch it come alive as an animated character portrait.
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggle}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] rounded-lg bg-[#9F1239] hover:bg-[#881337] text-white text-xs sm:text-sm font-medium shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Gift className="w-4 h-4" aria-hidden="true" />
            <span>Open Surprise</span>
          </button>
        </div>
      ) : (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="p-5 sm:p-8 bg-white border border-[#9F1239]/35 shadow-sm space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#9F1239]">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Your Surprise</span>
              </div>
              <button
                type="button"
                onClick={handleToggle}
                className="text-xs font-medium text-[#78716C] hover:text-[#1C1917] cursor-pointer"
              >
                Fold back
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="font-serif italic text-2xl sm:text-3xl font-medium text-[#1C1917]">
                {phase.surpriseTitle || 'Just For You'}
              </h4>
              <p className="text-sm sm:text-base leading-relaxed text-[#44403C]">
                {phase.surpriseMessage}
              </p>
            </div>

            {/* Pre-loaded Photo Selector + Living ASCII Portrait Stage */}
            <div className="pt-4 border-t border-[#E8D5C4]/80 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-[#9F1239]">
                    Choose a Photo to Bring to Life
                  </p>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    Select any photo below (or upload your own) to transform it into a living animated portrait.
                  </p>
                </div>

                {activeSrc && (
                  <div className="inline-flex rounded-lg border border-[#E8D5C4] bg-[#FFF8F1] p-0.5 self-start shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewMode('ascii')}
                      className={`px-3 py-1.5 min-h-[32px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        viewMode === 'ascii'
                          ? 'bg-[#9F1239] text-white shadow-xs'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      Living ASCII Art
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('original')}
                      className={`px-3 py-1.5 min-h-[32px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        viewMode === 'original'
                          ? 'bg-[#9F1239] text-white shadow-xs'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      Original Photo
                    </button>
                  </div>
                )}
              </div>

              {/* Thumbnail Strip of Pre-loaded Photos */}
              {mergedChoices.length > 0 && (
                <div
                  role="listbox"
                  aria-label="Choose a photo for the animated portrait"
                  className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5"
                >
                  {mergedChoices.map((choice) => {
                    const isSelected = choice.src === activeSrc;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setSelectedSrc(choice.src);
                          setViewMode('ascii');
                          onTriggerBurst();
                        }}
                        className={`group relative text-left p-1.5 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] ${
                          isSelected
                            ? 'bg-[#FFF5F2] border-[#9F1239] shadow-sm ring-1 ring-[#9F1239]/30'
                            : 'bg-[#FFFDF9] border-[#E8D5C4] hover:border-[#D6BFA9]'
                        }`}
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F1E9] mb-1.5">
                          <ResilientImage
                            src={choice.src}
                            alt={choice.label}
                            fallbackTitle={choice.label}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                          />
                          {isSelected && (
                            <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#9F1239] text-white flex items-center justify-center shadow">
                              <Check className="w-3 h-3" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-[11px] font-medium truncate ${
                            isSelected ? 'text-[#9F1239]' : 'text-[#44403C]'
                          }`}
                        >
                          {choice.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Active Portrait Viewer (Animated ASCII Canvas or Original) */}
              {activeSrc ? (
                viewMode === 'ascii' ? (
                  <AnimatedAsciiPortrait
                    src={activeSrc}
                    label={activeChoice?.label}
                  />
                ) : (
                  <div className="p-3 bg-[#FFF9F3] border border-[#E8D5C4] max-w-xl">
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#F5F1E9]">
                      <ResilientImage
                        src={activeSrc}
                        alt={activeChoice?.label || 'Surprise keepsake memory'}
                        fallbackTitle="Surprise"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )
              ) : (
                <div className="p-8 bg-[#FBF7F2] border border-dashed border-[#D6BFA9] text-center">
                  <ImageIcon
                    className="w-7 h-7 text-[#9F1239]/70 mx-auto mb-2"
                    aria-hidden="true"
                  />
                  <p className="font-serif italic text-lg text-[#1C1917] mb-1">
                    Upload a photo to see it turn into an animated ASCII portrait
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-serif italic text-[#9F1239]">
                <Heart
                  className="w-3.5 h-3.5 fill-current"
                  aria-hidden="true"
                />
                <span>No misunderstandings, only us</span>
              </span>

              {canEdit && (
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#FFF3E6] hover:bg-[#FCE6D4] border border-[#E8D5C4] text-xs font-medium text-[#1C1917] cursor-pointer whitespace-nowrap">
                    <Upload
                      className="w-3 h-3 text-[#9F1239]"
                      aria-hidden="true"
                    />
                    <span>
                      {phase.surprisePhoto
                        ? 'Upload New Photo'
                        : 'Add Surprise Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSurprisePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {phase.surprisePhoto && (
                    <button
                      type="button"
                      onClick={() => {
                        const removed = phase.surprisePhoto;
                        onUpdatePhase({ ...phase, surprisePhoto: '' });
                        if (selectedSrc === removed) {
                          const nextChoice = photoChoices.find((c) => c.src && c.src !== removed);
                          setSelectedSrc(nextChoice?.src || '');
                        }
                        setFeedback('Surprise photo removed.');
                      }}
                      aria-label="Delete surprise photo"
                      className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] text-xs text-[#9F1239] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>
            {feedback && (
              <p className="text-xs text-[#9F1239]">{feedback}</p>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
