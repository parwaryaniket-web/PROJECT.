import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { KeepsakeData } from '../types/keepsake';
import { GlowingEnvelope } from './GlowingEnvelope';
import { ResilientImage } from './ResilientImage';

export type CoverTransitionStage =
  | 'idle'
  | 'gate_opening'
  | 'envelope_waiting'
  | 'envelope_opening';

interface CoverTemplateProps {
  data: KeepsakeData;
  coverStage?: CoverTransitionStage;
  onOpenNextPage: () => void;
  onTapEnvelope: () => void;
}

export function CoverTemplate({
  data,
  coverStage = 'idle',
  onOpenNextPage,
  onTapEnvelope,
}: CoverTemplateProps) {
  const isGateParted = coverStage !== 'idle';
  const isEnvelopeVisible = coverStage !== 'idle';
  const isWaitingEnvelopeTap = coverStage === 'envelope_waiting';
  const isEnvelopeOpening = coverStage === 'envelope_opening';

  const gateTransition = {
    duration: 1.9,
    ease: [0.22, 1, 0.36, 1] as const,
  };

  return (
    <section
      aria-label="Keepsake Cover"
      style={{ perspective: '1500px' }}
      className="relative overflow-hidden max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-28 sm:pt-8 lg:pt-12 lg:pb-24 min-h-[calc(100dvh-65px)] flex items-center"
    >
      {/* Center 3D Glowing Sealed Envelope Inside the Gate */}
      <motion.div
        aria-hidden={!isEnvelopeVisible}
        initial={false}
        animate={
          isEnvelopeVisible
            ? {
                opacity: 1,
                scale: 1,
                y: 0,
              }
            : {
                opacity: 0,
                scale: 0.45,
                y: 34,
              }
        }
        transition={{
          duration: 1.5,
          delay: coverStage === 'gate_opening' ? 0.22 : 0,
          ease: [0.16, 1, 0.3, 1],
        }}
        className={`absolute inset-0 z-20 flex items-center justify-center px-4 sm:px-6 ${
          isEnvelopeVisible ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <GlowingEnvelope
          friendName={data.friendName}
          senderName={data.senderName}
          letterGreeting={data.letterGreeting}
          isWaitingTap={isWaitingEnvelopeTap}
          isOpening={isEnvelopeOpening}
          onTapEnvelope={onTapEnvelope}
        />
      </motion.div>

      <div
        style={{ transformStyle: 'preserve-3d' }}
        className={`relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-14 items-center ${
          isGateParted ? 'pointer-events-none' : ''
        }`}
      >
        {/* Right Gate Door (Top on mobile, Right on desktop): Portrait Frame */}
        <motion.div
          style={{ transformOrigin: 'right center' }}
          animate={
            isGateParted
              ? {
                  x: '82%',
                  rotateY: -44,
                  rotateZ: 6,
                  scale: 0.9,
                  opacity: 0,
                }
              : {
                  x: '0%',
                  rotateY: 0,
                  rotateZ: 0,
                  scale: 1,
                  opacity: 1,
                }
          }
          transition={gateTransition}
          className="order-1 lg:order-2 lg:col-span-6 flex justify-center"
        >
          <figure className="relative w-full max-w-[290px] sm:max-w-[360px] lg:max-w-[390px] bg-white p-3.5 sm:p-5 border border-[#E8D5C4] shadow-[0_24px_60px_-15px_rgba(120,65,45,0.16)]">
            {/* Subtle Botanical Wax Seal Crest */}
            <div
              className="absolute -top-3 -right-2 sm:-top-4 sm:-right-4 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#9F1239] text-[#FBF9F5] flex items-center justify-center shadow-md pointer-events-none select-none"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 36 36"
                className="w-6 h-6 sm:w-7 sm:h-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
              >
                <circle cx="18" cy="18" r="14" strokeOpacity="0.45" />
                <path
                  d="M18 25c-4.2-2.9-7-6.1-7-9.6A3.9 3.9 0 0 1 18 13a3.9 3.9 0 0 1 7 2.4c0 3.5-2.8 6.7-7 9.6Z"
                  fill="currentColor"
                  fillOpacity="0.2"
                />
              </svg>
            </div>

            <div className="relative aspect-[4/4.3] sm:aspect-[3/4] w-full overflow-hidden bg-[#F5F1E9]">
              <ResilientImage
                src={data.coverPhoto}
                alt={`Portrait of ${data.friendName || 'a cherished friend'}`}
                fallbackTitle={`For ${data.friendName || 'You'}`}
                className="w-full h-full object-cover"
              />
            </div>

            <figcaption className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-stone-100 text-center sm:text-left">
              <span className="font-serif italic text-sm sm:text-lg text-[#44403C] block truncate">
                {data.coverPhotoCaption}
              </span>
            </figcaption>
          </figure>
        </motion.div>

        {/* Left Gate Door (Bottom on mobile, Left on desktop): This Is For You & Open Your Letter */}
        <motion.div
          style={{ transformOrigin: 'left center' }}
          animate={
            isGateParted
              ? {
                  x: '-82%',
                  rotateY: 44,
                  rotateZ: -6,
                  scale: 0.9,
                  opacity: 0,
                }
              : {
                  x: '0%',
                  rotateY: 0,
                  rotateZ: 0,
                  scale: 1,
                  opacity: 1,
                }
          }
          transition={gateTransition}
          className="order-2 lg:order-1 lg:col-span-6 flex flex-col items-start bg-[#FFFDF9]/88 p-5 sm:p-10 rounded-2xl border border-[#E8D5C4]/90 shadow-[0_24px_60px_-18px_rgba(120,65,45,0.12)]"
        >
          <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-[#78716C] mb-3 sm:mb-5">
            <span>For {data.friendName || 'You'}</span>
            <span aria-hidden="true">·</span>
            <span>{data.dateLabel}</span>
          </div>

          <h1 className="font-serif italic font-medium text-[clamp(2.5rem,7vw,4.5rem)] leading-[1.03] tracking-tight text-[#1C1917] max-w-xl mb-4 sm:mb-5">
            {data.coverHeadline || 'This is for you'}
          </h1>

          <div className="w-14 sm:w-16 h-px bg-[#9F1239]/55 mb-4 sm:mb-5" aria-hidden="true" />

          <p className="text-sm sm:text-lg leading-relaxed text-[#57534E] max-w-lg mb-6 sm:mb-8">
            {data.coverSubtitle}
          </p>

          <button
            type="button"
            disabled={isGateParted}
            onClick={onOpenNextPage}
            className="w-full sm:w-auto group inline-flex items-center justify-center gap-3 px-7 py-3.5 min-h-[48px] rounded-lg bg-[#9F1239] hover:bg-[#881337] active:scale-[0.99] text-white text-sm sm:text-base font-medium shadow-sm transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] disabled:pointer-events-none"
          >
            <span>{data.coverButtonLabel || 'Open Your Letter'}</span>
            <ArrowRight
              className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </button>

          <p className="mt-6 sm:mt-8 font-serif italic text-sm sm:text-base text-[#78716C]">
            Prepared with care by {data.senderName || 'a grateful friend'}
          </p>
        </motion.div>
      </div>
    </section>
  );
}
