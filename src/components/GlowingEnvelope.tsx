import { motion } from 'motion/react';
import { Heart, Sparkles } from 'lucide-react';

interface GlowingEnvelopeProps {
  friendName: string;
  senderName: string;
  letterGreeting: string;
  isWaitingTap: boolean;
  isOpening: boolean;
  onTapEnvelope: () => void;
}

export function GlowingEnvelope({
  friendName,
  senderName,
  letterGreeting,
  isWaitingTap,
  isOpening,
  onTapEnvelope,
}: GlowingEnvelopeProps) {
  return (
    <div className="relative flex flex-col items-center justify-center px-4">
      {/* Warm golden-peach ambient halo behind the envelope */}
      <motion.div
        aria-hidden="true"
        animate={
          isOpening
            ? { scale: 1.32, opacity: 0.95 }
            : { scale: [1, 1.07, 1], opacity: [0.7, 0.9, 0.7] }
        }
        transition={
          isOpening
            ? { duration: 1.1, ease: [0.16, 1, 0.3, 1] }
            : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
        }
        className="absolute w-80 h-72 sm:w-[440px] sm:h-[340px] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(253, 224, 155, 0.72) 0%, rgba(251, 182, 168, 0.36) 46%, rgba(255, 248, 241, 0) 76%)',
        }}
      />

      {/* Interactive 3D Envelope Stage */}
      <motion.button
        type="button"
        disabled={!isWaitingTap || isOpening}
        onClick={onTapEnvelope}
        aria-label="Tap to unseal and open your letter"
        animate={
          isWaitingTap && !isOpening
            ? { y: [0, -7, 0], rotateZ: [-1, 1, -1] }
            : { y: 0, rotateZ: 0 }
        }
        whileHover={isWaitingTap && !isOpening ? { scale: 1.04 } : undefined}
        whileTap={isWaitingTap && !isOpening ? { scale: 0.97 } : undefined}
        transition={
          isWaitingTap && !isOpening
            ? { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.4 }
        }
        style={{ perspective: '1200px' }}
        className="relative w-[285px] sm:w-[370px] aspect-[1.42/1] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#9F1239] cursor-pointer disabled:cursor-default group"
      >
        {/* Envelope Base Shadow */}
        <div
          aria-hidden="true"
          className="absolute -bottom-5 left-6 right-6 h-8 rounded-full bg-[#9A5B42]/28 blur-lg pointer-events-none"
        />

        {/* Back Envelope Pocket & Warm Inner Light */}
        <div
          className="absolute inset-0 rounded-[22px] sm:rounded-[28px] overflow-hidden shadow-[0_24px_55px_-14px_rgba(120,65,45,0.34)]"
          style={{
            background:
              'linear-gradient(160deg, #FBF2EC 0%, #EED6CB 58%, #E4C4B7 100%)',
          }}
        >
          <div
            className="absolute inset-0 opacity-85"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(255, 232, 166, 0.85) 0%, rgba(255, 232, 166, 0) 65%)',
            }}
          />
        </div>

        {/* Rising Letter Sheet Sliding Out When Unsealed */}
        <motion.div
          aria-hidden={!isOpening}
          initial={false}
          animate={
            isOpening
              ? {
                  y: '-48%',
                  scale: 1.04,
                  opacity: 1,
                }
              : {
                  y: '8%',
                  scale: 0.9,
                  opacity: 0,
                }
          }
          transition={{
            duration: 1.05,
            delay: isOpening ? 0.28 : 0,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="absolute inset-x-4 sm:inset-x-6 top-3 bottom-4 z-20 rounded-xl bg-[#FFFDF9] border border-[#E8D5C4] shadow-[0_18px_40px_-10px_rgba(120,65,45,0.28)] px-4 py-4 sm:px-6 sm:py-5 flex flex-col items-center justify-center text-center pointer-events-none"
        >
          <p className="text-[10px] sm:text-[11px] uppercase tracking-widest text-[#9F1239] mb-1">
            A Note From {senderName}
          </p>
          <p className="font-serif italic text-xl sm:text-3xl font-medium text-[#1C1917] leading-tight">
            {letterGreeting}
          </p>
        </motion.div>

        {/* Left, Right & Bottom Pillowy Flaps + Inner Golden Seam Glow */}
        <svg
          viewBox="0 0 360 250"
          className="absolute inset-0 w-full h-full z-30 pointer-events-none rounded-[22px] sm:rounded-[28px] overflow-hidden"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="envLeftFlap" x1="0%" y1="0%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#FAF0EA" />
              <stop offset="100%" stopColor="#EBD3C8" />
            </linearGradient>
            <linearGradient id="envRightFlap" x1="100%" y1="0%" x2="0%" y2="50%">
              <stop offset="0%" stopColor="#FAF0EA" />
              <stop offset="100%" stopColor="#EAD0C4" />
            </linearGradient>
            <linearGradient id="envBottomFlap" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#F5E4DC" />
              <stop offset="100%" stopColor="#E4C6B9" />
            </linearGradient>
            <linearGradient id="seamGlow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#FDBA74" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          {/* Left side flap */}
          <path d="M0,0 L165,126 L0,250 Z" fill="url(#envLeftFlap)" />
          {/* Right side flap */}
          <path d="M360,0 L195,126 L360,250 Z" fill="url(#envRightFlap)" />
          {/* Bottom flap */}
          <path
            d="M0,250 L158,120 Q180,104 202,120 L360,250 Z"
            fill="url(#envBottomFlap)"
          />
          {/* Subtle glowing golden seam highlights */}
          <path
            d="M4,248 L158,121 Q180,105 202,121 L356,248"
            fill="none"
            stroke="url(#seamGlow)"
            strokeWidth="2.5"
            strokeOpacity="0.55"
          />
        </svg>

        {/* 3D Animated Top Envelope Flap */}
        <motion.div
          initial={false}
          animate={
            isOpening
              ? { rotateX: 172, zIndex: 15 }
              : { rotateX: 0, zIndex: 40 }
          }
          transition={{
            duration: 0.72,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{
            transformOrigin: 'top center',
            transformStyle: 'preserve-3d',
          }}
          className="absolute inset-x-0 top-0 h-[62%] pointer-events-none"
        >
          <svg
            viewBox="0 0 360 155"
            className="w-full h-full drop-shadow-[0_10px_18px_rgba(120,65,45,0.2)]"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="envTopFlap" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#FDF6F2" />
                <stop offset="72%" stopColor="#F4DFD5" />
                <stop offset="100%" stopColor="#EAD0C4" />
              </linearGradient>
            </defs>
            <path
              d="M0,18 Q0,0 18,0 L342,0 Q360,0 360,18 L206,136 Q180,155 154,136 Z"
              fill="url(#envTopFlap)"
            />
            <path
              d="M8,10 L156,134 Q180,152 204,134 L352,10"
              fill="none"
              stroke="#FDE68A"
              strokeWidth="2.4"
              strokeOpacity="0.7"
            />
          </svg>
        </motion.div>

        {/* Luminous Golden Heart Wax Seal in Center */}
        <motion.div
          initial={false}
          animate={
            isOpening
              ? { scale: [1, 1.32, 0.4], opacity: [1, 1, 0], y: -26 }
              : { scale: [1, 1.06, 1], opacity: 1, y: 0 }
          }
          transition={
            isOpening
              ? { duration: 0.55, ease: [0.16, 1, 0.3, 1] }
              : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
          }
          className="absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none"
          aria-hidden="true"
        >
          {/* Warm heart glow aura */}
          <div
            className="absolute -inset-6 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(251, 191, 36, 0.8) 0%, rgba(251, 146, 60, 0.32) 48%, rgba(251, 146, 60, 0) 74%)',
            }}
          />
          <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#FCD34D] via-[#F59E0B] to-[#D97706] p-1.5 shadow-[0_6px_24px_rgba(245,158,11,0.65)] flex items-center justify-center ring-2 ring-[#FEF3C7]/80">
            <div className="w-full h-full rounded-full bg-gradient-to-br from-[#FFFBEB] to-[#FDE68A] flex items-center justify-center shadow-inner">
              <Heart className="w-6 h-6 sm:w-7 sm:h-7 text-[#F59E0B] fill-[#FDE047] drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
            </div>
          </div>
        </motion.div>

        {/* Cute Sparkle Burst Hearts When Unsealing */}
        {isOpening && (
          <div className="absolute inset-0 z-50 pointer-events-none" aria-hidden="true">
            {[
              { x: -64, y: -74, delay: 0.05 },
              { x: 68, y: -70, delay: 0.1 },
              { x: -34, y: -102, delay: 0.14 },
              { x: 36, y: -96, delay: 0.18 },
            ].map((spark, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                animate={{
                  opacity: [0, 1, 0],
                  x: spark.x,
                  y: spark.y,
                  scale: [0.4, 1.15, 0.8],
                }}
                transition={{
                  duration: 0.95,
                  delay: spark.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[#E11D48]"
              >
                <Heart className="w-4 h-4 fill-current" />
              </motion.div>
            ))}
          </div>
        )}
      </motion.button>

      {/* Clean Prompt Under Envelope */}
      <motion.div
        initial={false}
        animate={{ opacity: isOpening ? 0 : 1, y: isOpening ? 8 : 0 }}
        transition={{ duration: 0.35 }}
        className="mt-7 sm:mt-8 text-center"
      >
        <p className="font-serif italic text-xl sm:text-2xl text-[#1C1917]">
          {isWaitingTap ? `Tap the letter to open, ${friendName || 'Clara'}` : 'For you...'}
        </p>
        {isWaitingTap && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#9F1239]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tap the glowing heart seal</span>
          </p>
        )}
      </motion.div>
    </div>
  );
}
