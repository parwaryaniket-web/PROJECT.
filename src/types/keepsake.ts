export interface MemoryItem {
  id: string;
  title: string;
  dateOrPlace: string;
  caption: string;
  image: string;
  videoDataUrl?: string;
}

export interface VideoMemoryItem {
  id: string;
  title: string;
  dateOrPlace: string;
  caption: string;
  posterImage: string;
  videoDataUrl: string;
}

export type SoundMoodPreference =
  | 'tu-jaane-na'
  | 'waltz'
  | 'piano'
  | 'serenade'
  | 'custom'
  | 'none';

export interface OpenWhenNote {
  id: string;
  prompt: string;
  message: string;
}

export type KeepsakeQuestionAnswer = 'yes' | 'no';

export interface StoryPhaseItem {
  id: string;
  phaseNumber: string;
  title: string;
  periodLabel: string;
  story: string;
  photo: string;
  videoDataUrl?: string;
  photoCaption: string;
  surpriseTitle?: string;
  surpriseMessage?: string;
  surprisePhoto?: string;
}

export interface KeepsakeData {
  friendName: string;
  senderName: string;
  dateLabel: string;
  coverHeadline: string;
  coverSubtitle: string;
  coverButtonLabel: string;
  coverPhoto: string;
  coverPhotoCaption: string;
  letterGreeting: string;
  letterParagraphs: string[];
  letterPullQuote: string;
  letterClosing: string;
  stillLifeImage: string;
  stillLifeVideo?: string;
  backgroundAudioUrl?: string;
  backgroundAudioName?: string;
  defaultSoundMood?: SoundMoodPreference;
  videoTitle: string;
  videoCaption: string;
  videoDataUrl: string;
  scrapbookButtonLabel: string;
  scrapbookQuote: string;
  stickerQuestion: string;
  stickerSubtext: string;
  closingQuestionLabel: string;
  closingQuestion: string;
  memories: MemoryItem[];
  videos: VideoMemoryItem[];
  phasesTitle?: string;
  phasesSubtitle?: string;
  phases?: StoryPhaseItem[];
  openWhenNotesEyebrow?: string;
  openWhenNotesTitle?: string;
  openWhenNotes: OpenWhenNote[];
}

export type KeepsakePage = 'cover' | 'letter';
