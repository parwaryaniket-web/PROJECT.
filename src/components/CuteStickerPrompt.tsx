import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

interface CuteStickerPromptProps {
  isOpen: boolean;
  question: string;
  subtext: string;
  onYes: () => void;
  onClose: () => void;
}

const PLAYFUL_HINTS = [
  'Hehe, nice try!',
  'Too slow! Try Yes 💕',
  'Oops, slipped away again!',
  'Only Yes works here 😉',
];

export function CuteStickerPrompt({
  isOpen,
  question,
  subtext,
  onYes,
  onClose,
}: CuteStickerPromptProps) {
  const [dodgeCount, setDodgeCount] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setDodgeCount(0);
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleDodge = () => {
    setDodgeCount((count) => count + 1);
  };

  // Keep both buttons cleanly inside the card even on 375px viewports
  const isOddDodge = dodgeCount % 2 === 1;
  const yesPosition =
    dodgeCount === 0
      ? { x: -50, y: 0 }
      : { x: 0, y: 24 };

  const noPosition =
    dodgeCount === 0
      ? { x: 50, y: 0 }
      : {
          x: isOddDodge ? -86 : 86,
          y: dodgeCount % 4 <= 1 ? -28 : -10,
        };

  const hintMessage =
    dodgeCount > 0 ? PLAYFUL_HINTS[(dodgeCount - 1) % PLAYFUL_HINTS.length] : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="cute-sticker-prompt"
          role="dialog"
          aria-modal="true"
          aria-label={question || 'Do you love me?'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#1C1917]/65 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-[#FFE7E7] border border-[#F8CACA] rounded-2xl px-5 pt-8 pb-7 sm:px-9 sm:pt-10 sm:pb-9 shadow-[0_28px_65px_-16px_rgba(28,25,23,0.45)] text-center overflow-hidden"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close prompt"
              className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#78716C] hover:text-[#1C1917] hover:bg-white/60 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            {/* Cute Kawaii Cat Sticker */}
            <motion.div
              animate={{
                y: [0, -5, 0],
                rotate: dodgeCount > 0 ? [0, -3, 3, 0] : [0, 1.5, 0],
              }}
              transition={{
                duration: dodgeCount > 0 ? 0.45 : 2.8,
                repeat: dodgeCount > 0 ? 0 : Infinity,
                ease: 'easeInOut',
              }}
              className="mx-auto w-36 h-36 sm:w-40 sm:h-40 rounded-2xl bg-white shadow-sm border border-[#FAD6D6] flex items-center justify-center mb-5 select-none pointer-events-none relative"
              aria-hidden="true"
            >
              <svg viewBox="0 0 180 180" className="w-32 h-32 sm:w-36 sm:h-36">
                {/* Soft peach plush cushion */}
                <path
                  d="M72 142 C72 114, 108 104, 136 108 C158 111, 166 128, 162 146 C158 162, 134 166, 104 164 C84 163, 72 156, 72 142 Z"
                  fill="#FAD0C9"
                  stroke="#57534E"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
                {/* Tail */}
                <path
                  d="M42 134 C28 144, 34 162, 50 156 C56 153, 56 144, 52 140"
                  fill="#D6D3D1"
                  stroke="#57534E"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Chubby Kitty Body & Head */}
                <g transform="rotate(-14 88 88)">
                  {/* Body */}
                  <path
                    d="M36 92 C28 118, 36 146, 68 150 C96 154, 118 140, 122 118 C124 104, 118 92, 110 86"
                    fill="#FFFFFF"
                    stroke="#57534E"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Left & Right Ears + Head */}
                  <path
                    d="M34 62 L38 30 C40 24, 46 24, 52 30 L64 42 C76 38, 92 38, 104 42 L116 30 C122 24, 128 24, 130 30 L134 62 C140 76, 136 98, 116 110 C96 120, 68 120, 48 108 C30 96, 28 76, 34 62 Z"
                    fill="#FFFFFF"
                    stroke="#57534E"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                  {/* Forehead Stripes */}
                  <path
                    d="M74 42 L74 52 M84 40 L84 52 M94 42 L94 52"
                    stroke="#A8A29E"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  {/* Big Sparkling Kawaii Eyes */}
                  <circle cx="62" cy="76" r="10.5" fill="#292524" />
                  <circle cx="59" cy="72" r="3.6" fill="#FFFFFF" />
                  <circle cx="65" cy="79" r="1.8" fill="#FFFFFF" />

                  <circle cx="106" cy="76" r="10.5" fill="#292524" />
                  <circle cx="103" cy="72" r="3.6" fill="#FFFFFF" />
                  <circle cx="109" cy="79" r="1.8" fill="#FFFFFF" />

                  {/* Rosy Cheeks */}
                  <ellipse cx="47" cy="90" rx="10" ry="7" fill="#FBCFE8" fillOpacity="0.9" />
                  <ellipse cx="120" cy="90" rx="10" ry="7" fill="#FBCFE8" fillOpacity="0.9" />

                  {/* Cute Happy Mouth & Tiny Pink Tongue */}
                  <path
                    d="M77 83 Q80.5 87 84 83 Q87.5 87 91 83"
                    fill="none"
                    stroke="#292524"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M80 85 C80 94, 88 94, 88 85 Z"
                    fill="#FB7185"
                    stroke="#292524"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />

                  {/* Cute Little Paws Resting on Cushion */}
                  <ellipse
                    cx="78"
                    cy="118"
                    rx="11"
                    ry="8"
                    fill="#FFFFFF"
                    stroke="#57534E"
                    strokeWidth="3.5"
                  />
                  <ellipse
                    cx="112"
                    cy="114"
                    rx="11"
                    ry="8"
                    fill="#FFFFFF"
                    stroke="#57534E"
                    strokeWidth="3.5"
                  />
                </g>

                {/* Extra Sparkling Hearts when dodging */}
                {dodgeCount > 0 && (
                  <g fill="#E11D48">
                    <path d="M26 42 c-3-3-7 0-5 4 1.5 3 5 5 5 5 s3.5-2 5-5 c2-4-2-7-5-4z" />
                    <path d="M152 38 c-3-3-7 0-5 4 1.5 3 5 5 5 5 s3.5-2 5-5 c2-4-2-7-5-4z" />
                  </g>
                )}
              </svg>
            </motion.div>

            {/* Question & Sweet Signature Subtext */}
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1C1917] mb-1.5">
              {question || 'Do you love me? 🤗'}
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E] mb-2">
              {hintMessage || subtext || 'Always yours, with all my heart'}
            </p>

            {/* Playful Yes / Evasive No Button Arena */}
            <div className="relative w-full max-w-[290px] h-[112px] mx-auto flex items-center justify-center mt-2">
              <motion.button
                type="button"
                onClick={onYes}
                animate={yesPosition}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.96 }}
                className="absolute min-w-[84px] min-h-[44px] px-6 py-2.5 rounded-lg bg-white hover:bg-[#FFF5F5] text-[#1C1917] hover:text-[#9F1239] text-sm font-semibold shadow-[0_6px_18px_-4px_rgba(120,65,45,0.22)] border border-[#F5D0D0] cursor-pointer whitespace-nowrap z-10"
              >
                Yes
              </motion.button>

              <motion.button
                type="button"
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') {
                    handleDodge();
                  }
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleDodge();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  handleDodge();
                }}
                animate={noPosition}
                transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                className="absolute min-w-[84px] min-h-[44px] px-6 py-2.5 rounded-lg bg-white text-[#1C1917] text-sm font-medium shadow-[0_6px_18px_-4px_rgba(120,65,45,0.18)] border border-[#F5D0D0] cursor-pointer whitespace-nowrap select-none touch-none"
              >
                No
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
