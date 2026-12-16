import { KeepsakePage } from '../types/keepsake';

interface TopBarProps {
  friendName: string;
  activePage: KeepsakePage;
  onNavigate: (page: KeepsakePage, sectionId?: string) => void;
}

export function TopBar({
  friendName,
  activePage,
  onNavigate,
}: TopBarProps) {
  const displayFriend = friendName.trim() || 'You';

  return (
    <header className="w-full border-b border-[#E8D5C4]/80 bg-[#FFF9F3]/90 relative z-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => onNavigate('cover')}
          className="font-serif text-xl sm:text-2xl font-medium italic tracking-tight text-[#1C1917] hover:text-[#9F1239] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9F1239]"
        >
          For {displayFriend}
        </button>

        <nav
          aria-label="Keepsake sections"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
        >
          <button
            type="button"
            onClick={() => onNavigate('cover')}
            className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors border-b ${
              activePage === 'cover'
                ? 'text-[#1C1917] border-[#9F1239]'
                : 'border-transparent hover:text-[#1C1917] hover:border-[#D6BFA9]'
            }`}
          >
            Cover
          </button>
          <button
            type="button"
            onClick={() => onNavigate('letter', 'letter-top')}
            className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors border-b ${
              activePage === 'letter'
                ? 'text-[#1C1917] border-[#9F1239]'
                : 'border-transparent hover:text-[#1C1917] hover:border-[#D6BFA9]'
            }`}
          >
            The Letter
          </button>
          <button
            type="button"
            onClick={() => onNavigate('letter', 'video-reveal')}
            className="whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors border-b border-transparent hover:text-[#1C1917] hover:border-[#D6BFA9]"
          >
            Film Reveal
          </button>
          <button
            type="button"
            onClick={() => onNavigate('letter', 'memories')}
            className="whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors border-b border-transparent hover:text-[#1C1917] hover:border-[#D6BFA9]"
          >
            Photos
          </button>
          <button
            type="button"
            onClick={() => onNavigate('letter', 'story-phases')}
            className="whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors border-b border-transparent hover:text-[#1C1917] hover:border-[#D6BFA9]"
          >
            Our Phases
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          {activePage === 'cover' ? (
            <button
              type="button"
              onClick={() => onNavigate('letter', 'letter-top')}
              className="px-4 py-2 min-h-[44px] text-xs font-medium text-[#9F1239] bg-white border border-[#E8D5C4] rounded-lg hover:bg-[#FFF3E6] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
            >
              Read Letter
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('cover')}
              className="px-4 py-2 min-h-[44px] text-xs font-medium text-[#1C1917] bg-white border border-[#E8D5C4] rounded-lg hover:bg-[#FFF3E6] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
            >
              View Cover
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
