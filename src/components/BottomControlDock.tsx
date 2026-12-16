import { ChangeEvent, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  Music,
  Pause,
  Play,
  Sparkles,
  Trash2,
  Upload,
  VolumeX,
} from 'lucide-react';
import { MusicMood } from '../utils/romanticAudio';

interface BottomControlDockProps {
  isMusicPlaying: boolean;
  musicMood: MusicMood;
  hasCustomSong?: boolean;
  customSongName?: string;
  isCreator?: boolean;
  onToggleMusic: () => void;
  onChangeMood: (mood: MusicMood) => void;
  onSelectCustomAudio: (file: File) => void;
  onRemoveCustomAudio: () => void;
  onDisableSound: () => void;
  onSendHeartsBurst: () => void;
  onReplayOpening: () => void;
}

const BUILTIN_MOODS: MusicMood[] = ['tu-jaane-na', 'waltz', 'piano', 'serenade'];

const MOOD_LABELS: Record<MusicMood, string> = {
  'tu-jaane-na': 'Tu Jaane Na',
  waltz: 'Music Box',
  piano: 'Warm Piano',
  serenade: 'Soft Harp',
  custom: 'My Song',
  none: 'No Sound',
};

export function BottomControlDock({
  isMusicPlaying,
  musicMood,
  hasCustomSong = false,
  customSongName = '',
  isCreator = false,
  onToggleMusic,
  onChangeMood,
  onSelectCustomAudio,
  onRemoveCustomAudio,
  onDisableSound,
  onSendHeartsBurst,
  onReplayOpening,
}: BottomControlDockProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const availableMoods: MusicMood[] = hasCustomSong
    ? [...BUILTIN_MOODS, 'custom']
    : BUILTIN_MOODS;

  const cycleMood = () => {
    const idx = availableMoods.indexOf(musicMood);
    const next = availableMoods[(idx + 1) % availableMoods.length] || 'tu-jaane-na';
    onChangeMood(next);
  };

  const handleAudioPick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onSelectCustomAudio(file);
    }
    event.target.value = '';
  };

  const getMoodLabel = (mood: MusicMood) => {
    if (mood === 'custom') {
      const cleanName = customSongName.replace(/\.[^.]+$/, '').trim();
      if (!cleanName) return 'My Song';
      return cleanName.length > 14 ? `${cleanName.slice(0, 14)}…` : cleanName;
    }
    return MOOD_LABELS[mood];
  };

  return (
    <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 w-auto max-w-[94vw] pointer-events-auto flex flex-col items-center">
      <button
        type="button"
        onClick={() => setIsCollapsed((prev) => !prev)}
        className="mb-1 inline-flex items-center gap-1.5 px-3 py-1 min-h-[28px] rounded-t-lg bg-[#FFF9F3]/95 border border-b-0 border-[#E8D5C4] text-[11px] font-medium text-[#57534E] hover:text-[#1C1917] shadow-xs cursor-pointer whitespace-nowrap"
      >
        {isCollapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hide</span>
          </>
        )}
      </button>

      {!isCollapsed && (
        <div className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#FFF9F3]/95 border border-[#E8D5C4] shadow-[0_14px_34px_-10px_rgba(28,25,23,0.16)] flex flex-nowrap items-center justify-start sm:justify-center gap-2 sm:gap-2.5 overflow-x-auto max-w-[94vw]">
          {/* Romantic Music Toggle (only shown to viewers if creator enabled sound) */}
          {(isCreator || musicMood !== 'none') && (
            <button
              type="button"
              onClick={onToggleMusic}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isMusicPlaying
                  ? 'bg-[#9F1239] text-white hover:bg-[#881337]'
                  : 'bg-[#F5EDE4] text-[#1C1917] hover:bg-[#EADFD2]'
              }`}
            >
              {isMusicPlaying ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isMusicPlaying ? 'Sound On' : 'Sound'}</span>
            </button>
          )}

          {/* Creator-Only Song Switcher & Background Sound Upload / Delete Controls */}
          {isCreator && (
            <>
              {/* Compact Music Style Toggle on Mobile */}
              <button
                type="button"
                onClick={cycleMood}
                className="sm:hidden inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-lg bg-[#F5EDE4] text-[#1C1917] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Music className="w-3.5 h-3.5 text-[#9F1239]" aria-hidden="true" />
                <span>{getMoodLabel(musicMood)}</span>
              </button>

              {/* Segmented Sound Switcher on Desktop */}
              <div className="hidden sm:flex items-center gap-1 p-0.5 bg-[#F5EDE4] rounded-lg shrink-0">
                {availableMoods.map((mood) => (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => onChangeMood(mood)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      musicMood === mood
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {(mood === 'tu-jaane-na' || mood === 'custom') && (
                      <Music className="w-3 h-3 text-[#9F1239]" aria-hidden="true" />
                    )}
                    <span>{getMoodLabel(mood)}</span>
                  </button>
                ))}
              </div>

              <label
                title="Upload or change background song (MP3, M4A, WAV)"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] rounded-lg bg-white hover:bg-[#FFF3E6] border border-[#E8D5C4] text-xs font-medium text-[#1C1917] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5 text-[#9F1239]" aria-hidden="true" />
                <span>Change Sound</span>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleAudioPick}
                  className="hidden"
                />
              </label>

              {hasCustomSong && (
                <button
                  type="button"
                  onClick={onRemoveCustomAudio}
                  title="Delete uploaded song"
                  aria-label="Delete uploaded song"
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-lg bg-white hover:bg-[#FFEFEF] border border-[#E8D5C4] hover:border-[#F5D0D0] text-xs font-medium text-[#9F1239] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden md:inline">Delete Song</span>
                </button>
              )}

              <button
                type="button"
                onClick={onDisableSound}
                title="Remove background sound"
                aria-label="No Sound"
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  musicMood === 'none'
                    ? 'bg-[#9F1239] text-white border-[#9F1239]'
                    : 'bg-white hover:bg-[#FFEFEF] border-[#E8D5C4] text-[#57534E] hover:text-[#9F1239]'
                }`}
              >
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden md:inline">No Sound</span>
              </button>
            </>
          )}

          <div className="hidden sm:block w-px h-5 bg-[#E8D5C4] shrink-0" aria-hidden="true" />

          {/* Interactive 3D Hearts Burst */}
          <button
            type="button"
            onClick={onSendHeartsBurst}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-[#FFF0EC] hover:bg-[#FFE2DA] border border-[#F8C6BA] text-xs font-medium text-[#9F1239] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span className="sm:hidden">Hearts</span>
            <span className="hidden sm:inline">Send 3D Hearts</span>
          </button>

          {/* Replay Opening */}
          <button
            type="button"
            onClick={onReplayOpening}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium text-[#57534E] hover:text-[#1C1917] hover:bg-[#F5EDE4] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
            <span className="sm:hidden">Replay</span>
            <span className="hidden sm:inline">Replay Opening</span>
          </button>
        </div>
      )}
    </div>
  );
}
