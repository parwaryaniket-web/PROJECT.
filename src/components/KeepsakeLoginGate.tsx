import { Lock } from 'lucide-react';

interface KeepsakeLoginGateProps {
  authReady: boolean;
  isSigningIn: boolean;
  errorMessage?: string | null;
  onSignInWithGoogle: () => Promise<void>;
}

export function KeepsakeLoginGate({
  authReady,
  isSigningIn,
  errorMessage = null,
  onSignInWithGoogle,
}: KeepsakeLoginGateProps) {
  return (
    <div className="min-h-screen text-[#1C1917] flex flex-col items-center justify-center px-4 sm:px-6 py-10 relative z-10 pointer-events-none">
      <div className="pointer-events-auto relative z-10 w-full max-w-lg bg-[#FFFDF9] border border-[#E8D5C4] p-7 sm:p-11 shadow-[0_24px_60px_-18px_rgba(120,65,45,0.22)] text-center">
        {/* Unboxed Editorial Kicker */}
        <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] mb-5">
          Private Keepsake <span aria-hidden="true">·</span> Just For You
        </p>

        {/* Custom Wax-Sealed Envelope & Botanical Sprig SVG */}
        <div className="mx-auto mb-6 w-28 h-24 flex items-center justify-center">
          <svg
            viewBox="0 0 140 110"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {/* Left botanical sprig */}
            <path
              d="M28 76 C18 65, 16 50, 22 36"
              fill="none"
              stroke="#B48A78"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <ellipse
              cx="17"
              cy="56"
              rx="5"
              ry="2.6"
              transform="rotate(-35 17 56)"
              fill="#F3D9CE"
              stroke="#B48A78"
              strokeWidth="1"
            />
            <ellipse
              cx="23"
              cy="43"
              rx="4.5"
              ry="2.4"
              transform="rotate(-15 23 43)"
              fill="#F3D9CE"
              stroke="#B48A78"
              strokeWidth="1"
            />

            {/* Right botanical sprig */}
            <path
              d="M112 76 C122 65, 124 50, 118 36"
              fill="none"
              stroke="#B48A78"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <ellipse
              cx="123"
              cy="56"
              rx="5"
              ry="2.6"
              transform="rotate(35 123 56)"
              fill="#F3D9CE"
              stroke="#B48A78"
              strokeWidth="1"
            />
            <ellipse
              cx="117"
              cy="43"
              rx="4.5"
              ry="2.4"
              transform="rotate(15 117 43)"
              fill="#F3D9CE"
              stroke="#B48A78"
              strokeWidth="1"
            />

            {/* Stationery Envelope Body */}
            <rect
              x="28"
              y="28"
              width="84"
              height="56"
              rx="4"
              fill="#FFF8F1"
              stroke="#D6BFA9"
              strokeWidth="1.5"
            />
            {/* Envelope Bottom Fold Lines */}
            <path
              d="M29 83 L62 56 M111 83 L78 56"
              fill="none"
              stroke="#E8D5C4"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            {/* Envelope Top Flap */}
            <path
              d="M29 29 L70 61 L111 29"
              fill="#FDF2EA"
              stroke="#D6BFA9"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />

            {/* Crimson Wax Seal */}
            <circle cx="70" cy="59" r="13.5" fill="#9F1239" />
            <circle
              cx="70"
              cy="59"
              r="11"
              fill="none"
              stroke="#FDE8EA"
              strokeOpacity="0.4"
              strokeWidth="0.9"
            />
            {/* Tiny Heart inside Wax Seal */}
            <path
              d="M70 64.5 C70 64.5 64.2 60.8 64.2 57.1 C64.2 55.2 65.7 53.8 67.5 53.8 C68.7 53.8 69.6 54.5 70 55.3 C70.4 54.5 71.3 53.8 72.5 53.8 C74.3 53.8 75.8 55.2 75.8 57.1 C75.8 60.8 70 64.5 70 64.5 Z"
              fill="#FFFDF9"
            />
          </svg>
        </div>

        {/* Display Heading */}
        <h1 className="font-serif italic text-3xl sm:text-[42px] leading-[1.15] font-medium text-[#1C1917] mb-3">
          Someone made something special for you
        </h1>

        <p className="text-sm sm:text-[15px] leading-relaxed text-[#57534E] max-w-md mx-auto mb-7">
          {!authReady
            ? 'Checking your private invitation...'
            : 'A quiet little letter, memories, and a small surprise are waiting inside. Sign in once with Google to unseal it.'}
        </p>

        {authReady ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={onSignInWithGoogle}
              disabled={isSigningIn}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-3 min-h-[48px] rounded-lg bg-[#9F1239] hover:bg-[#881337] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
            >
              <span
                className="w-5 h-5 rounded-full bg-white text-[#9F1239] inline-flex items-center justify-center text-xs font-bold shrink-0"
                aria-hidden="true"
              >
                G
              </span>
              <span>
                {isSigningIn
                  ? 'Unsealing Keepsake...'
                  : 'Sign in with Google to Open'}
              </span>
            </button>

            {errorMessage && (
              <p
                role="alert"
                className="text-xs font-medium text-[#9F1239] bg-[#FFF5F5] border border-[#F5D0D0] px-3.5 py-2.5 rounded-lg"
              >
                {errorMessage}
              </p>
            )}

            <div className="pt-4 border-t border-[#E8D5C4]/80 flex items-center justify-center gap-2 text-xs text-[#78716C]">
              <Lock className="w-3.5 h-3.5 text-[#9F1239] shrink-0" aria-hidden="true" />
              <span>
                Private access only — your sign-in simply unlocks the envelope.
              </span>
            </div>
          </div>
        ) : (
          <div className="py-3 text-xs font-medium text-[#78716C]">
            Preparing your invitation...
          </div>
        )}
      </div>
    </div>
  );
}
