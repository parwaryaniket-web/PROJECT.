import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CloudUpload,
  Eye,
  Heart,
  Lock,
  LogIn,
  LogOut,
  MailOpen,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { DEFAULT_KEEPSAKE } from '../data/defaultKeepsake';
import { VisitorLogItem } from '../services/keepsakeCloud';
import {
  KeepsakeData,
  KeepsakeQuestionAnswer,
  MemoryItem,
  StoryPhaseItem,
} from '../types/keepsake';
import { downloadStandaloneKeepsake } from '../utils/keepsakeHelpers';
import { resolvePlayableMediaSrc } from '../utils/videoPlayback';
import {
  PhaseStoryBlock,
  PhaseSurpriseCard,
  SurprisePhotoChoice,
} from './PhaseStoryBlock';
import { ResilientImage } from './ResilientImage';
import { VideoRevealSection } from './VideoRevealSection';

interface KeepsakeNextPageProps {
  data: KeepsakeData;
  isOwner: boolean;
  authReady: boolean;
  signedInEmail?: string | null;
  hasPublishedCloudCopy: boolean;
  hasUnsavedChanges: boolean;
  isSavingToCloud: boolean;
  cloudStatus?: string | null;
  visitorLogs?: VisitorLogItem[];
  closingQuestionAnswer: KeepsakeQuestionAnswer | null;
  onSubmitClosingQuestionAnswer: (
    answer: KeepsakeQuestionAnswer,
  ) => Promise<void>;
  onUpdateData: (next: KeepsakeData) => void;
  onBackToCover: () => void;
  onOpenPersonalize: (
    tab?: 'cover' | 'letter' | 'photos' | 'videos' | 'phases' | 'sound' | 'notes' | 'views',
  ) => void;
  onTriggerBurst: () => void;
  onRequestPrompt: (action: () => void) => void;
  onSignInCreator: () => Promise<void>;
  onSignOutCreator: () => Promise<void>;
  onSaveToCloud: () => Promise<void>;
}

export function KeepsakeNextPage({
  data,
  isOwner,
  authReady,
  signedInEmail = null,
  hasPublishedCloudCopy,
  hasUnsavedChanges,
  isSavingToCloud,
  cloudStatus = null,
  visitorLogs = [],
  closingQuestionAnswer,
  onSubmitClosingQuestionAnswer,
  onUpdateData,
  onBackToCover,
  onOpenPersonalize,
  onTriggerBurst,
  onRequestPrompt,
  onSignInCreator,
  onSignOutCreator,
  onSaveToCloud,
}: KeepsakeNextPageProps) {
  const [openedNotes, setOpenedNotes] = useState<Record<string, boolean>>({});
  const [selectedMemory, setSelectedMemory] = useState<MemoryItem | null>(null);
  const [smileCount, setSmileCount] = useState<number>(1);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isClosingQuestionOpen, setIsClosingQuestionOpen] = useState(false);
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);

  const phases = data.phases ?? DEFAULT_KEEPSAKE.phases ?? [];
  const phaseOne = phases[0];
  const phaseTwo = phases[1];
  const finalePhases = phases.slice(2);
  const finaleSurprisePhase =
    [...phases]
      .reverse()
      .find(
        (p) =>
          p.surpriseTitle?.trim() ||
          p.surpriseMessage?.trim() ||
          p.surprisePhoto,
      ) ?? null;

  const surprisePhotoChoices: SurprisePhotoChoice[] = [];
  if (data.coverPhoto) {
    surprisePhotoChoices.push({
      id: 'cover-photo',
      label: 'Cover Portrait',
      src: data.coverPhoto,
    });
  }
  phases.forEach((p) => {
    if (p.photo) {
      surprisePhotoChoices.push({
        id: `phase-${p.id}`,
        label: p.title || p.phaseNumber,
        src: p.photo,
      });
    }
  });
  data.memories.forEach((m) => {
    if (m.image) {
      surprisePhotoChoices.push({
        id: `mem-${m.id}`,
        label: m.title,
        src: m.image,
      });
    }
  });
  if (data.stillLifeImage) {
    surprisePhotoChoices.push({
      id: 'still-life',
      label: 'Letter Keepsake',
      src: data.stillLifeImage,
    });
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedMemory(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleNote = (id: string) => {
    setOpenedNotes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSmileBurst = () => {
    setSmileCount((count) => count + 1);
    onTriggerBurst();
  };

  const handleSubmitClosingAnswer = async (answer: KeepsakeQuestionAnswer) => {
    setIsSubmittingAnswer(true);
    setAnswerError(null);
    try {
      await onSubmitClosingQuestionAnswer(answer);
    } catch (error) {
      setAnswerError(
        error instanceof Error ? error.message : 'Could not save your answer. Please try again.',
      );
    } finally {
      setIsSubmittingAnswer(false);
    }
  };

  const handleUpdateSinglePhase = (updatedPhase: StoryPhaseItem) => {
    if (!isOwner) return;
    const nextPhases = phases.map((item) =>
      item.id === updatedPhase.id ? updatedPhase : item,
    );
    onUpdateData({ ...data, phases: nextPhases });
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="relative pb-28 sm:pb-24">
      {/* Mobile Chapter Quick-Jump Strip */}
      <div className="md:hidden max-w-6xl mx-auto px-4 pt-4">
        <div className="flex items-center gap-4 overflow-x-auto pb-1 text-xs font-medium text-[#57534E]">
          <button
            type="button"
            onClick={() => onRequestPrompt(() => scrollToSection('letter-top'))}
            className="min-h-[40px] flex items-center whitespace-nowrap shrink-0 text-[#9F1239] cursor-pointer"
          >
            The Letter
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onRequestPrompt(() => scrollToSection('story-phases'))}
            className="min-h-[40px] flex items-center whitespace-nowrap shrink-0 hover:text-[#1C1917] cursor-pointer"
          >
            Our Phases
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onRequestPrompt(() => scrollToSection('video-reveal'))}
            className="min-h-[40px] flex items-center whitespace-nowrap shrink-0 hover:text-[#1C1917] cursor-pointer"
          >
            Film Reveal
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onRequestPrompt(() => scrollToSection('memories'))}
            className="min-h-[40px] flex items-center whitespace-nowrap shrink-0 hover:text-[#1C1917] cursor-pointer"
          >
            Photos
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => scrollToSection('story-finale')}
            className="min-h-[40px] flex items-center whitespace-nowrap shrink-0 hover:text-[#1C1917]"
          >
            The Finale
          </button>
        </div>
      </div>

      {/* Act I: The Letter Opening Merging Directly Into Phase 01 (The Beginning) */}
      <motion.section
        id="letter-top"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-8 lg:pt-12"
      >
        <div className="bg-[#FFFDF9]/92 border border-[#E8D5C4] p-5 sm:p-10 lg:p-12 shadow-[0_24px_60px_-18px_rgba(120,65,45,0.1)]">
          <div className="mb-7 sm:mb-10 flex items-center justify-between gap-4 border-b border-[#E8D5C4]/80 pb-4 sm:pb-5">
            <button
              type="button"
              onClick={onBackToCover}
              className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Cover</span>
            </button>

            <div className="text-xs text-[#78716C] flex items-center gap-2">
              <span>Our Complete Story</span>
              <span aria-hidden="true">·</span>
              <span>{data.dateLabel}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-12 lg:gap-16 items-start">
            {/* Letter Opening Column */}
            <article className="lg:col-span-7 max-w-2xl">
              <p className="text-xs font-medium tracking-wider uppercase text-[#78716C] mb-2.5 sm:mb-3">
                A Note From {data.senderName}
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl font-medium text-[#1C1917] mb-6 sm:mb-8">
                {data.letterGreeting}
              </h2>

              <div className="space-y-5 sm:space-y-6 text-base sm:text-[17px] leading-[1.78] sm:leading-[1.82] text-[#292524]">
                {data.letterParagraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className={
                      index === 0
                        ? 'first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-[0.85] first-letter:text-[#9F1239]'
                        : ''
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </article>

            {/* Editorial Still Life & Pull Quote Margin Column */}
            <aside className="lg:col-span-5 space-y-8 sm:space-y-10">
              {(data.stillLifeVideo || data.stillLifeImage) && (
                <figure className="bg-white p-3.5 sm:p-4 border border-[#E8D5C4] shadow-sm">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F1E9]">
                    {data.stillLifeVideo ? (
                      <video
                        key={data.stillLifeVideo}
                        src={resolvePlayableMediaSrc(data.stillLifeVideo)}
                        autoPlay
                        muted
                        loop
                        playsInline
                        controls
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ResilientImage
                        src={data.stillLifeImage}
                        alt="Handwritten keepsake stationery and dried roses"
                        fallbackTitle="Written with Care"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <figcaption className="mt-3 text-xs font-serif italic text-[#78716C]">
                    Fig. 1 — Written with gratitude for {data.friendName}
                  </figcaption>
                </figure>
              )}

              <blockquote className="py-6 sm:py-7 border-y border-[#E8D5C4]">
                <p className="font-serif italic text-xl sm:text-[26px] leading-snug text-[#292524]">
                  “{data.letterPullQuote}”
                </p>
              </blockquote>
            </aside>
          </div>

          {/* Seamless Transition From Letter Into Phase 01: The Beginning */}
          {phaseOne && (
            <div
              id="story-phases"
              className="mt-12 sm:mt-14 pt-10 sm:pt-12 border-t border-[#E8D5C4]/90"
            >
              <div className="mb-7 sm:mb-9">
                <p className="text-xs font-medium tracking-wider uppercase text-[#78716C] mb-1.5">
                  Where Our Story Began
                </p>
                <p className="font-serif italic text-xl sm:text-2xl text-[#57534E]">
                  {data.phasesSubtitle ||
                    'How our conversations started unexpectedly during coaching days—add candid photos to bring each moment to life.'}
                </p>
              </div>

              <PhaseStoryBlock
                phase={phaseOne}
                embedded={true}
                reversed={false}
                canEdit={isOwner}
                showSurpriseAtEnd={false}
                onUpdatePhase={handleUpdateSinglePhase}
                onTriggerBurst={onTriggerBurst}
                onRequestPrompt={onRequestPrompt}
                onOpenPhasesEditor={() => onOpenPersonalize('phases')}
              />
            </div>
          )}
        </div>
      </motion.section>

      {/* Delicate Vertical Story Thread Connecting Letter/Phase 1 to Phase 2 */}
      {phaseTwo && (
        <>
          <div
            className="flex flex-col items-center py-2 sm:py-3"
            aria-hidden="true"
          >
            <span className="w-px h-10 sm:h-14 bg-gradient-to-b from-[#E8D5C4] via-[#9F1239]/40 to-[#E8D5C4]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFF9F3] border border-[#9F1239]/50" />
            <span className="w-px h-6 sm:h-8 bg-gradient-to-b from-[#E8D5C4] to-transparent" />
          </div>

          {/* Act II: Phase 02 (No Contact) Flowing Into Shared Memories */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-6xl mx-auto px-4 sm:px-6"
          >
            <div className="bg-[#FFFDF9]/92 border border-[#E8D5C4] p-5 sm:p-10 lg:p-12 shadow-[0_24px_60px_-18px_rgba(120,65,45,0.1)]">
              <PhaseStoryBlock
                phase={phaseTwo}
                embedded={true}
                reversed={true}
                canEdit={isOwner}
                showSurpriseAtEnd={false}
                onUpdatePhase={handleUpdateSinglePhase}
                onTriggerBurst={onTriggerBurst}
                onRequestPrompt={onRequestPrompt}
                onOpenPhasesEditor={() => onOpenPersonalize('phases')}
              />

              <div className="mt-8 pt-6 border-t border-[#E8D5C4]/75 text-center">
                <p className="font-serif italic text-lg sm:text-xl text-[#57534E]">
                  Even through the quiet gap, these were the memories that stayed close to my heart…
                </p>
              </div>
            </div>
          </motion.section>
        </>
      )}

      {/* Memories Held Through the Journey: Video Film Reveal */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <VideoRevealSection
          data={data}
          canEdit={isOwner}
          onPlayTriggered={onTriggerBurst}
          onRequestPrompt={onRequestPrompt}
        />
      </motion.div>

      {/* Memories Held Through the Journey: Photo Memories */}
      <motion.section
        id="memories"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[#FFF8F1]/85 border-y border-[#E8D5C4] py-12 sm:py-16 lg:py-24"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12">
            <div>
              <p className="text-xs font-medium tracking-wider uppercase text-[#78716C] mb-2">
                Memories Along the Way · Photo Gallery
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917]">
                Little reasons you mean so much
              </h2>
            </div>
            <p className="text-sm text-[#57534E] max-w-sm">
              Play a video or tap any photograph to revisit the memory.
            </p>
          </div>

          {data.memories.length === 0 ? (
            <div className="bg-white border border-dashed border-[#D6BFA9] p-10 text-center">
              <p className="font-serif italic text-2xl text-[#1C1917] mb-1.5">
                No memories in this gallery yet
              </p>
              <p className="text-sm text-[#57534E]">
                {isOwner
                  ? 'Open Creator Studio below to add favorite photos or video links.'
                  : 'Favorite moments will appear here once added by the creator.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
              {data.memories.map((memory) =>
                memory.videoDataUrl ? (
                  <article
                    key={memory.id}
                    className="bg-white p-3.5 sm:p-4 border border-[#E8D5C4]"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#1C1917] mb-4">
                      <video
                        src={resolvePlayableMediaSrc(memory.videoDataUrl)}
                        controls
                        playsInline
                        preload="metadata"
                        aria-label={memory.title}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <p className="text-xs text-[#78716C] mb-1.5">{memory.dateOrPlace}</p>
                    <h3 className="font-serif text-2xl font-medium text-[#1C1917] mb-2">
                      {memory.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#57534E]">{memory.caption}</p>
                  </article>
                ) : (
                  <button
                    key={memory.id}
                    type="button"
                    onClick={() => onRequestPrompt(() => setSelectedMemory(memory))}
                    className="group text-left bg-white p-3.5 sm:p-4 border border-[#E8D5C4] hover:border-[#D6BFA9] transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F1E9] mb-4">
                      <ResilientImage
                        src={memory.image}
                        alt={memory.title}
                        fallbackTitle={memory.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <p className="text-xs text-[#78716C] mb-1.5">{memory.dateOrPlace}</p>
                    <h3 className="font-serif text-2xl font-medium text-[#1C1917] group-hover:text-[#9F1239] transition-colors mb-2">
                      {memory.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#57534E]">{memory.caption}</p>
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      </motion.section>

      {/* Delicate Vertical Story Thread Leading to Phase 3 + Complete Story Finale */}
      <div
        className="flex flex-col items-center py-2 sm:py-3"
        aria-hidden="true"
      >
        <span className="w-px h-10 sm:h-14 bg-gradient-to-b from-[#E8D5C4] via-[#9F1239]/40 to-[#E8D5C4]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#FFF9F3] border border-[#9F1239]/50" />
        <span className="w-px h-6 sm:h-8 bg-gradient-to-b from-[#E8D5C4] to-transparent" />
      </div>

      {/* Act III: Phase 03 (Talking Again) -> Open Anytime Notes -> Letter Sign-Off -> Finale Surprise */}
      <motion.section
        id="story-finale"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.06 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-6xl mx-auto px-4 sm:px-6 pb-12 sm:pb-16 lg:pb-24"
      >
        <div className="bg-[#FFFDF9]/92 border border-[#E8D5C4] p-5 sm:p-10 lg:p-12 shadow-[0_24px_60px_-18px_rgba(120,65,45,0.1)] space-y-10 sm:space-y-12">
          {/* Phase 03 (plus any extra added phases) */}
          {finalePhases.map((phase, idx) => (
            <div
              key={phase.id}
              className={idx > 0 ? 'pt-10 border-t border-[#E8D5C4]/80' : ''}
            >
              <PhaseStoryBlock
                phase={phase}
                embedded={true}
                reversed={idx % 2 === 1}
                canEdit={isOwner}
                showSurpriseAtEnd={false}
                onUpdatePhase={handleUpdateSinglePhase}
                onTriggerBurst={onTriggerBurst}
                onRequestPrompt={onRequestPrompt}
                onOpenPhasesEditor={() => onOpenPersonalize('phases')}
              />
            </div>
          ))}

          {/* Interactive Unsealable Notes Merged Into the Finale */}
          <div
            id="little-notes"
            className={
              finalePhases.length > 0
                ? 'pt-10 border-t border-[#E8D5C4]/85'
                : ''
            }
          >
            <div className="max-w-2xl mb-6 sm:mb-8">
              <p className="text-xs font-medium tracking-wider uppercase text-[#78716C] mb-2">
                {data.openWhenNotesEyebrow ||
                  DEFAULT_KEEPSAKE.openWhenNotesEyebrow}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917] mb-2">
                {data.openWhenNotesTitle ||
                  DEFAULT_KEEPSAKE.openWhenNotesTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#57534E]">
                Tap any envelope card below whenever you need a small reminder of how much you matter.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {data.openWhenNotes.map((note) => {
                const isOpen = !!openedNotes[note.id];
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => toggleNote(note.id)}
                    aria-expanded={isOpen}
                    className={`text-left p-5 border transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[168px] sm:min-h-[195px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] ${
                      isOpen
                        ? 'bg-white border-[#9F1239]/40 shadow-sm'
                        : 'bg-[#FFF9F3]/85 border-[#E8D5C4] hover:bg-white hover:border-[#D6BFA9]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="font-serif text-xl font-medium text-[#1C1917]">
                          {note.prompt}
                        </span>
                        {isOpen ? (
                          <MailOpen
                            className="w-4 h-4 text-[#9F1239] shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Sparkles
                            className="w-4 h-4 text-[#78716C] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      {isOpen ? (
                        <p className="text-sm leading-relaxed text-[#44403C]">
                          {note.message}
                        </p>
                      ) : (
                        <p className="text-sm italic font-serif text-[#78716C]">
                          Sealed note — tap to open
                        </p>
                      )}
                    </div>

                    <span className="mt-5 text-xs font-medium text-[#9F1239]">
                      {isOpen ? 'Tap to fold back' : 'Unseal note'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Letter Closing & Signature Concluding the Complete Story */}
          <div className="pt-8 sm:pt-10 border-t border-[#E8D5C4]/90 flex flex-col sm:flex-row sm:items-end justify-between gap-5 sm:gap-6">
            <div>
              <p className="font-serif italic text-xl sm:text-2xl text-[#44403C]">
                {data.letterClosing}
              </p>
              <p className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917] mt-1">
                {data.senderName}
              </p>
            </div>

            <button
              type="button"
              onClick={handleSmileBurst}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#FFF3E6] hover:bg-[#FCE6D4] border border-[#E8D5C4] text-sm font-medium text-[#1C1917] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
            >
              <Heart className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
              <span>Keep This Smile</span>
              <span className="tabular-nums text-xs text-[#78716C]">
                ({smileCount})
              </span>
            </button>
          </div>

          {/* Ending Surprise at the End of the Complete Story */}
          {finaleSurprisePhase && (
            <PhaseSurpriseCard
              phase={finaleSurprisePhase}
              photoChoices={surprisePhotoChoices}
              canEdit={isOwner}
              onUpdatePhase={handleUpdateSinglePhase}
              onTriggerBurst={onTriggerBurst}
              onRequestPrompt={onRequestPrompt}
            />
          )}

        </div>
      </motion.section>

      {/* Editorial Keepsake Footer */}
      <footer className="border-t border-[#E8D5C4] bg-[#FFF9F3]/90 py-8 sm:py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-5 sm:gap-6">
          <p className="font-serif italic text-base sm:text-lg text-[#57534E] text-center sm:text-left">
            Made especially for {data.friendName} · {data.dateLabel}
          </p>
          <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onBackToCover}
              className="px-4 py-2.5 min-h-[44px] text-xs font-medium text-[#1C1917] bg-white border border-[#E8D5C4] rounded-lg hover:bg-[#FFF3E6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Return to Cover
            </button>
            <button
              type="button"
              disabled={isDownloading}
              onClick={async () => {
                setIsDownloading(true);
                try {
                  await downloadStandaloneKeepsake(data);
                } finally {
                  setIsDownloading(false);
                }
              }}
              className="px-4 py-2.5 min-h-[44px] text-xs font-medium text-white bg-[#9F1239] hover:bg-[#881337] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-70"
            >
              {isDownloading ? 'Preparing File...' : 'Download Keepsake'}
            </button>
          </div>
        </div>
      </footer>

      {/* Final Section at the Very End: Creator Studio (Owner-Only) or Quiet Read-Only Lock */}
      <section
        id="customize-keepsake"
        aria-label={isOwner ? 'Creator Studio and Cloud Lock' : 'Keepsake lock status'}
        className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-6"
      >
        {isOwner ? (
          <div className="bg-[#FFFDF9]/90 border border-[#E8D5C4] p-5 sm:p-7 rounded-xl space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider uppercase text-[#9F1239] mb-1">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Creator Studio · Owner Unlocked</span>
                </p>
                <h3 className="font-serif text-2xl font-medium text-[#1C1917]">
                  Personalize photos, videos, phases &amp; sound
                </h3>
                <p className="text-xs sm:text-sm text-[#57534E] mt-1">
                  {cloudStatus
                    ? cloudStatus
                    : hasUnsavedChanges
                      ? 'You have unpublished edits. Click Save & Publish to lock them permanently in the cloud.'
                      : hasPublishedCloudCopy
                        ? 'Your photos, videos, story & music are safely locked in the database for your friend.'
                        : 'Customize your photos, videos, letter & sound, then save & publish permanently.'}
                </p>
                {visitorLogs.length > 0 && (
                  <p className="text-xs text-[#78716C] mt-1.5 tabular-nums">
                    Latest opening: {visitorLogs[0].displayName} ({visitorLogs[0].email}) ·{' '}
                    {visitorLogs[0].visitCount}{' '}
                    {visitorLogs[0].visitCount === 1 ? 'visit' : 'visits'}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenPersonalize('phases')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-medium text-[#1C1917] bg-[#FFF3E6] hover:bg-[#FCE6D4] border border-[#E8D5C4] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
                  <span>Open Creator Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPersonalize('views')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-medium text-[#1C1917] bg-white hover:bg-[#FFF3E6] border border-[#E8D5C4] rounded-lg transition-colors cursor-pointer whitespace-nowrap tabular-nums"
                >
                  <Eye className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
                  <span>Seen By ({visitorLogs.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onSaveToCloud}
                  disabled={isSavingToCloud}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-medium text-white bg-[#9F1239] hover:bg-[#881337] rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-65"
                >
                  <CloudUpload className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isSavingToCloud
                      ? 'Saving...'
                      : hasUnsavedChanges || !hasPublishedCloudCopy
                        ? 'Save & Publish to Cloud'
                        : 'Saved in Cloud'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onSignOutCreator}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-white border border-[#E8D5C4] hover:bg-[#FFF9F3] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[#FFFDF9]/80 border border-[#E8D5C4]/80 px-5 py-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-[#57534E]">
              <Lock className="w-3.5 h-3.5 text-[#9F1239] shrink-0" aria-hidden="true" />
              <span>
                View-only keepsake · Locked by creator
                {signedInEmail ? ` (${signedInEmail})` : ''}
              </span>
            </div>

            {authReady && (
              <div className="flex items-center gap-2 shrink-0">
                {signedInEmail ? (
                  <>
                    <button
                      type="button"
                      onClick={onSignInCreator}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-white border border-[#E8D5C4] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <LogIn className="w-3.5 h-3.5 text-[#9F1239]" aria-hidden="true" />
                      <span>Switch Account</span>
                    </button>
                    <button
                      type="button"
                      onClick={onSignOutCreator}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-white border border-[#E8D5C4] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onSignInCreator}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-white border border-[#E8D5C4] hover:bg-[#FFF3E6] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#9F1239]" aria-hidden="true" />
                    <span>Creator Sign In</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      <section
        id="closing-question"
        aria-label={data.closingQuestionLabel || DEFAULT_KEEPSAKE.closingQuestionLabel}
        className="max-w-6xl mx-auto px-4 sm:px-6 py-8"
      >
        <div className="bg-[#FFFDF9]/92 border border-[#E8D5C4] p-5 sm:p-8 shadow-[0_24px_60px_-18px_rgba(120,65,45,0.1)]">
          <button
            type="button"
            aria-expanded={isClosingQuestionOpen}
            onClick={() => setIsClosingQuestionOpen((open) => !open)}
            className="w-full text-left p-5 sm:p-6 bg-[#FFF3E6] hover:bg-[#FCE6D4] border border-[#E8D5C4] rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
          >
            <span className="block text-xs font-medium tracking-wider uppercase text-[#9F1239] mb-1">
              {data.closingQuestionLabel || DEFAULT_KEEPSAKE.closingQuestionLabel}
            </span>
            <span className="font-serif text-xl sm:text-2xl font-medium text-[#1C1917]">
              {isClosingQuestionOpen
                ? 'Tap to hide the question'
                : 'Tap here when you’re ready'}
            </span>
          </button>

          {isClosingQuestionOpen && (
            <div className="mt-4 p-5 sm:p-7 bg-white border border-[#E8D5C4] rounded-xl text-center">
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1C1917]">
                {data.closingQuestion || DEFAULT_KEEPSAKE.closingQuestion}
              </h2>
              {closingQuestionAnswer ? (
                <p className="mt-4 text-sm text-[#57534E]" role="status">
                  Thank you for answering — you chose{' '}
                  <strong className="text-[#9F1239]">
                    {closingQuestionAnswer === 'yes' ? 'Yes' : 'No'}
                  </strong>
                  .
                </p>
              ) : (
                <>
                  <div className="mt-5 flex justify-center gap-3">
                    {(['yes', 'no'] as const).map((answer) => (
                      <button
                        key={answer}
                        type="button"
                        onClick={() => void handleSubmitClosingAnswer(answer)}
                        disabled={isSubmittingAnswer || isOwner}
                        className="min-w-24 min-h-11 px-6 py-2 rounded-lg bg-[#9F1239] hover:bg-[#881337] text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isSubmittingAnswer
                          ? 'Saving...'
                          : answer === 'yes'
                            ? 'Yes'
                            : 'No'}
                      </button>
                    ))}
                  </div>
                  {isOwner && (
                    <p className="mt-3 text-xs text-[#78716C]">
                      Preview only — a visitor can submit an answer from the shared link.
                    </p>
                  )}
                  {answerError && (
                    <p className="mt-3 text-sm text-[#9F1239]" role="alert">
                      {answerError}
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal for Memory Inspection */}
      {selectedMemory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedMemory.title}
          onClick={() => setSelectedMemory(null)}
          className="fixed inset-0 z-50 bg-[#1C1917]/75 flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full max-h-[90dvh] overflow-y-auto bg-[#FFFDF9] p-4 sm:p-8 border border-[#E8D5C4] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setSelectedMemory(null)}
              aria-label="Close memory preview"
              className="absolute top-3 right-3 sm:top-4 sm:right-4 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#F5EDE4] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F1E9] mb-4 sm:mb-5">
              <ResilientImage
                src={selectedMemory.image}
                alt={selectedMemory.title}
                fallbackTitle={selectedMemory.title}
                className="w-full h-full object-cover"
              />
            </div>

            <p className="text-xs text-[#78716C] mb-1">{selectedMemory.dateOrPlace}</p>
            <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#1C1917] mb-2 sm:mb-3">
              {selectedMemory.title}
            </h3>
            <p className="text-sm sm:text-base leading-relaxed text-[#44403C]">
              {selectedMemory.caption}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
