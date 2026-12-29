import { ChangeEvent, useEffect, useState } from 'react';
import {
  BookOpen,
  CloudUpload,
  Download,
  Eye,
  Film,
  Gift,
  Image as ImageIcon,
  Music,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  VolumeX,
  X,
} from 'lucide-react';
import { VisitorLogItem } from '../services/supabaseKeepsake';
import { KeepsakeData, SoundMoodPreference } from '../types/keepsake';
import {
  compressImageFile,
  downloadStandaloneKeepsake,
  readMediaFileAsDataUrl,
  readVideoFileForKeepsake,
} from '../utils/keepsakeHelpers';
import { resolvePlayableMediaSrc } from '../utils/videoPlayback';
import { ResilientImage } from './ResilientImage';
import { AudioUrlInput } from './AudioUrlInput';
import { VideoUrlInput } from './VideoUrlInput';

export type EditorTab =
  | 'cover'
  | 'letter'
  | 'photos'
  | 'videos'
  | 'phases'
  | 'sound'
  | 'notes'
  | 'views';

interface PersonalizeDrawerProps {
  isOpen: boolean;
  initialTab?: EditorTab;
  data: KeepsakeData;
  defaultData: KeepsakeData;
  onChange: (next: KeepsakeData) => void;
  onReset: () => void;
  onClose: () => void;
  onSaveToCloud?: () => Promise<void>;
  isSavingToCloud?: boolean;
  cloudStatus?: string | null;
  hasUnsavedChanges?: boolean;
  hasPublishedCloudCopy?: boolean;
  visitorLogs?: VisitorLogItem[];
  isLoadingVisitors?: boolean;
  onRefreshVisitors?: () => Promise<void>;
  onDeleteVisitor?: (visitorUid: string) => Promise<void>;
}

export function PersonalizeDrawer({
  isOpen,
  initialTab = 'cover',
  data,
  defaultData,
  onChange,
  onReset,
  onClose,
  onSaveToCloud,
  isSavingToCloud = false,
  cloudStatus = null,
  hasUnsavedChanges = false,
  hasPublishedCloudCopy = false,
  visitorLogs = [],
  isLoadingVisitors = false,
  onRefreshVisitors,
  onDeleteVisitor,
}: PersonalizeDrawerProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>(initialTab);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
      setUploadStatus(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCoverUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadStatus(null);
    try {
      const compressed = await compressImageFile(file);
      onChange({ ...data, coverPhoto: compressed });
      setUploadStatus('Cover portrait updated.');
    } catch {
      setUploadStatus('Could not read that image. Please try JPG or PNG.');
    } finally {
      event.target.value = '';
    }
  };

  const handleStillLifeUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadStatus(null);
    try {
      const compressed = await compressImageFile(file);
      onChange({ ...data, stillLifeImage: compressed });
      setUploadStatus('Letter photo updated.');
    } catch {
      setUploadStatus('Could not read that image. Please try JPG or PNG.');
    } finally {
      event.target.value = '';
    }
  };

  const isSupportedVideoFile = (file: File) =>
    file.type.startsWith('video/') ||
    /\.(mp4|mov|webm|m4v|3gp|mkv|avi)$/i.test(file.name);

  const handleStillLifeVideoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadStatus(null);
    if (!isSupportedVideoFile(file)) {
      setUploadStatus('Please choose an MP4, MOV, or WebM video file.');
      event.target.value = '';
      return;
    }
    try {
      const dataUrl = await readVideoFileForKeepsake(file, (msg) =>
        setUploadStatus(msg),
      );
      onChange({ ...data, stillLifeVideo: dataUrl });
      setUploadStatus('Letter video updated. Click Save & Publish to keep it permanently.');
    } catch (err) {
      setUploadStatus(
        err instanceof Error ? err.message : 'Could not read that video file.',
      );
    } finally {
      event.target.value = '';
    }
  };

  const handleBackgroundAudioUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadStatus(null);
    const isAudio =
      file.type.startsWith('audio/') ||
      /\.(mp3|m4a|wav|ogg|aac)$/i.test(file.name);
    if (!isAudio) {
      setUploadStatus('Please choose an MP3, M4A, or WAV audio file.');
      event.target.value = '';
      return;
    }
    try {
      const dataUrl = await readMediaFileAsDataUrl(file);
      onChange({
        ...data,
        backgroundAudioUrl: dataUrl,
        backgroundAudioName: file.name,
        defaultSoundMood: 'custom',
      });
      setUploadStatus(`Background song updated to "${file.name}". Click Save & Publish to keep it permanently.`);
    } catch (err) {
      setUploadStatus(
        err instanceof Error ? err.message : 'Could not read that audio file.',
      );
    } finally {
      event.target.value = '';
    }
  };

  const handleMemoryImageUpload = async (
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      const updated = data.memories.map((item, idx) =>
        idx === index ? { ...item, image: compressed } : item,
      );
      onChange({ ...data, memories: updated });
      setUploadStatus(`Photo ${index + 1} updated.`);
    } catch {
      setUploadStatus('Could not read memory photo.');
    } finally {
      event.target.value = '';
    }
  };

  const handleVideoFileUpload = async (
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadStatus(null);
    if (!isSupportedVideoFile(file)) {
      setUploadStatus('Please choose an MP4, WebM, or MOV video file.');
      event.target.value = '';
      return;
    }
    try {
      const dataUrl = await readVideoFileForKeepsake(file, (msg) =>
        setUploadStatus(msg),
      );
      const updated = data.videos.map((item, i) =>
        i === index ? { ...item, videoDataUrl: dataUrl } : item,
      );
      onChange({ ...data, videos: updated });
      setUploadStatus(`Video ${index + 1} ready! Click Save & Publish to keep it permanently.`);
    } catch (err) {
      setUploadStatus(
        err instanceof Error ? err.message : 'Could not read that video file.',
      );
    } finally {
      event.target.value = '';
    }
  };

  const handleVideoPosterUpload = async (
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      const updated = data.videos.map((item, idx) =>
        idx === index ? { ...item, posterImage: compressed } : item,
      );
      onChange({ ...data, videos: updated });
      setUploadStatus(`Video ${index + 1} cover thumbnail updated.`);
    } catch {
      setUploadStatus('Could not read video cover thumbnail.');
    } finally {
      event.target.value = '';
    }
  };

  const handlePhasePhotoUpload = async (
    index: number,
    field: 'photo' | 'surprisePhoto',
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      const phases = data.phases ?? defaultData.phases ?? [];
      const updated = phases.map((item, idx) =>
        idx === index ? { ...item, [field]: compressed } : item,
      );
      onChange({ ...data, phases: updated });
      setUploadStatus(
        field === 'surprisePhoto'
          ? `Phase ${index + 1} surprise photo updated.`
          : `Phase ${index + 1} photo updated.`,
      );
    } catch {
      setUploadStatus('Could not read selected phase photo.');
    } finally {
      event.target.value = '';
    }
  };

  const handlePhaseVideoUpload = async (
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/') && !/\.(mp4|mov|webm)$/i.test(file.name)) {
      setUploadStatus('Please choose an MP4, MOV, or WebM video file.');
      event.target.value = '';
      return;
    }
    try {
      const dataUrl = await readVideoFileForKeepsake(file, (msg) =>
        setUploadStatus(msg),
      );
      const phases = data.phases ?? defaultData.phases ?? [];
      const updated = phases.map((item, idx) =>
        idx === index ? { ...item, videoDataUrl: dataUrl } : item,
      );
      onChange({ ...data, phases: updated });
      setUploadStatus(`Phase ${index + 1} video updated. Click Save & Publish to keep it permanently.`);
    } catch (err) {
      setUploadStatus(
        err instanceof Error
          ? err.message
          : 'Could not read the selected phase video.',
      );
    } finally {
      event.target.value = '';
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await downloadStandaloneKeepsake(data);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personalize keepsake"
      className="fixed inset-0 z-50 flex items-end sm:items-stretch justify-end bg-[#1C1917]/65"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl h-[92dvh] sm:h-full rounded-t-2xl sm:rounded-none bg-[#FBF9F5] border-t sm:border-t-0 sm:border-l border-stone-200 shadow-2xl flex flex-col"
      >
        {/* Mobile sheet drag indicator */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-stone-300" />
        </div>

        {/* Drawer Header */}
        <div className="px-5 sm:px-6 py-3.5 sm:py-5 border-b border-stone-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#1C1917]">
              Personalize Keepsake
            </h2>
            <p className="text-xs text-[#78716C]">
              {hasUnsavedChanges
                ? 'You have unpublished changes. Save & Publish to lock them permanently.'
                : hasPublishedCloudCopy
                  ? 'All saved photos, videos, text & music are locked in the cloud.'
                  : 'Save & Publish to store your keepsake permanently in the cloud.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close personalization drawer"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#EBE6DF] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="px-5 sm:px-6 pt-3 sm:pt-4 pb-3 border-b border-stone-200">
          <div className="flex items-center gap-1 p-1 bg-[#F5F1E9] rounded-lg overflow-x-auto">
            {(
              [
                { id: 'cover', label: 'Cover' },
                { id: 'letter', label: 'Letter' },
                { id: 'photos', label: 'Photos' },
                { id: 'videos', label: 'Videos' },
                { id: 'phases', label: 'Phases' },
                { id: 'sound', label: 'Sound' },
                { id: 'notes', label: 'Notes' },
                {
                  id: 'views',
                  label:
                    visitorLogs.length > 0
                      ? `Views (${visitorLogs.length})`
                      : 'Views',
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setUploadStatus(null);
                  if (tab.id === 'views' && onRefreshVisitors) {
                    void onRefreshVisitors();
                  }
                }}
                className={`flex-1 px-3 py-2 min-h-[40px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Form Area */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 sm:py-6 space-y-5 sm:space-y-6">
          {activeTab === 'cover' && (
            <>
              <div className="p-4 bg-white border border-stone-200 flex items-center gap-4">
                <div className="w-20 aspect-[3/4] bg-[#F5F1E9] overflow-hidden shrink-0">
                  <ResilientImage
                    src={data.coverPhoto}
                    alt="Current cover portrait"
                    fallbackTitle="Portrait"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-base sm:text-sm font-medium text-[#1C1917] mb-1">
                    Her Cover Picture
                  </p>
                  <p className="text-xs text-[#78716C] mb-3">
                    Upload a favorite photo of her from your phone or computer.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#9F1239] hover:bg-[#881337] rounded-lg cursor-pointer transition-colors whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        className="hidden"
                      />
                    </label>
                    {data.coverPhoto && (
                      <button
                        type="button"
                        onClick={() => {
                          onChange({ ...data, coverPhoto: '' });
                          setUploadStatus('Cover photo deleted.');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#9F1239] bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete Photo</span>
                      </button>
                    )}
                    {data.coverPhoto !== defaultData.coverPhoto && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange({ ...data, coverPhoto: defaultData.coverPhoto })
                        }
                        className="text-xs text-[#57534E] hover:text-[#1C1917] underline underline-offset-4 cursor-pointer"
                      >
                        Use Sample Photo
                      </button>
                    )}
                  </div>
                  {uploadStatus && (
                    <p className="mt-2 text-xs text-[#9F1239]">{uploadStatus}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                    Her Name
                  </span>
                  <input
                    type="text"
                    value={data.friendName}
                    onChange={(e) =>
                      onChange({ ...data, friendName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                    Your Name
                  </span>
                  <input
                    type="text"
                    value={data.senderName}
                    onChange={(e) =>
                      onChange({ ...data, senderName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Sweet Lettering Headline
                </span>
                <input
                  type="text"
                  value={data.coverHeadline}
                  onChange={(e) =>
                    onChange({ ...data, coverHeadline: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Cover Message
                </span>
                <textarea
                  rows={3}
                  value={data.coverSubtitle}
                  onChange={(e) =>
                    onChange({ ...data, coverSubtitle: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                    Photo Frame Caption
                  </span>
                  <input
                    type="text"
                    value={data.coverPhotoCaption}
                    onChange={(e) =>
                      onChange({ ...data, coverPhotoCaption: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                    Next Page Button Text
                  </span>
                  <input
                    type="text"
                    value={data.coverButtonLabel}
                    onChange={(e) =>
                      onChange({ ...data, coverButtonLabel: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Date / Occasion
                </span>
                <input
                  type="text"
                  value={data.dateLabel}
                  onChange={(e) =>
                    onChange({ ...data, dateLabel: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </label>

              <div className="p-4 bg-[#FFEFEF]/70 border border-[#F5D0D0] rounded-lg space-y-3">
                <span className="block text-xs font-medium text-[#9F1239]">
                  Playful Sticker Pop-up (Yes / No)
                </span>
                <label className="block">
                  <span className="block text-xs text-[#57534E] mb-1">
                    Sticker Question
                  </span>
                  <input
                    type="text"
                    value={data.stickerQuestion}
                    onChange={(e) =>
                      onChange({ ...data, stickerQuestion: e.target.value })
                    }
                    placeholder="Do you love me? 🤗"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs text-[#57534E] mb-1">
                    Cute Signature Line
                  </span>
                  <input
                    type="text"
                    value={data.stickerSubtext}
                    onChange={(e) =>
                      onChange({ ...data, stickerSubtext: e.target.value })
                    }
                    placeholder="Always yours, with all my heart"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                  />
                </label>
              </div>
            </>
          )}

          {activeTab === 'letter' && (
            <>
              <div className="p-4 bg-white border border-stone-200 flex items-center gap-4">
                <div className="w-24 aspect-[4/3] bg-[#F5F1E9] overflow-hidden shrink-0">
                  {data.stillLifeVideo ? (
                    <video
                      src={resolvePlayableMediaSrc(data.stillLifeVideo)}
                      muted
                      loop
                      playsInline
                      controls
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ResilientImage
                      src={data.stillLifeImage}
                      alt="Current letter media"
                      fallbackTitle="Letter Media"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-base sm:text-sm font-medium text-[#1C1917] mb-1">
                    Letter Video or Photo
                  </p>
                  <p className="text-xs text-[#78716C] mb-3">
                    Add a video clip (or photo) to play right beside your letter.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#9F1239] hover:bg-[#881337] rounded-lg cursor-pointer transition-colors whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{data.stillLifeVideo ? 'Replace Video' : 'Add Video'}</span>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleStillLifeVideoUpload}
                        className="hidden"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1C1917] bg-[#FBF9F5] border border-stone-300 hover:bg-[#EBE6DF] rounded-lg cursor-pointer transition-colors whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleStillLifeUpload}
                        className="hidden"
                      />
                    </label>
                    {data.stillLifeVideo && (
                      <button
                        type="button"
                        onClick={() => {
                          onChange({ ...data, stillLifeVideo: '' });
                          setUploadStatus('Letter video deleted.');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#9F1239] bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete Video</span>
                      </button>
                    )}
                    {!data.stillLifeVideo && data.stillLifeImage && (
                      <button
                        type="button"
                        onClick={() => {
                          onChange({ ...data, stillLifeImage: '' });
                          setUploadStatus('Letter photo deleted.');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#9F1239] bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete Photo</span>
                      </button>
                    )}
                    {!data.stillLifeVideo && data.stillLifeImage !== defaultData.stillLifeImage && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange({ ...data, stillLifeImage: defaultData.stillLifeImage })
                        }
                        className="text-xs text-[#57534E] hover:text-[#1C1917] underline underline-offset-4 cursor-pointer"
                      >
                        Use Sample Photo
                      </button>
                    )}
                  </div>
                  <div className="mt-3">
                    <VideoUrlInput
                      value={data.stillLifeVideo || ''}
                      onApply={(url) => onChange({ ...data, stillLifeVideo: url })}
                    />
                  </div>
                  {uploadStatus && (
                    <p className="mt-2 text-xs text-[#9F1239]">{uploadStatus}</p>
                  )}
                </div>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Letter Greeting
                </span>
                <input
                  type="text"
                  value={data.letterGreeting}
                  onChange={(e) =>
                    onChange({ ...data, letterGreeting: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Letter Body (separate paragraphs with a blank line)
                </span>
                <textarea
                  rows={9}
                  value={data.letterParagraphs.join('\n\n')}
                  onChange={(e) => {
                    const paragraphs = e.target.value
                      .split(/\n\s*\n/)
                      .map((p) => p.trim())
                      .filter(Boolean);
                    onChange({
                      ...data,
                      letterParagraphs: paragraphs.length > 0 ? paragraphs : [''],
                    });
                  }}
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm leading-relaxed bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Highlighted Pull Quote
                </span>
                <textarea
                  rows={2}
                  value={data.letterPullQuote}
                  onChange={(e) =>
                    onChange({ ...data, letterPullQuote: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Sign-off Line
                </span>
                <input
                  type="text"
                  value={data.letterClosing}
                  onChange={(e) =>
                    onChange({ ...data, letterClosing: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </label>
            </>
          )}

          {activeTab === 'photos' && (
            <div className="space-y-6">
              <div className="p-4 bg-white border border-stone-200 space-y-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
                  <span className="text-xs font-medium text-[#1C1917]">
                    Photo Memories Section (Chapter 03)
                  </span>
                </div>
                <p className="text-xs text-[#78716C]">
                  Add photos and paste public Supabase video links here. They appear in the Photo Gallery.
                </p>
                {uploadStatus && (
                  <p className="text-xs text-[#9F1239]">{uploadStatus}</p>
                )}
              </div>

              {data.memories.length === 0 && (
                <div className="p-6 bg-white border border-dashed border-stone-300 text-center space-y-1.5">
                  <p className="text-sm font-medium text-[#1C1917]">No memories added</p>
                  <p className="text-xs text-[#78716C]">
                    Add a photo memory, then optionally attach a public Supabase video link.
                  </p>
                </div>
              )}

              {data.memories.map((memory, idx) => (
                <div
                  key={memory.id}
                  className="p-4 bg-white border border-stone-200 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#78716C]">
                      Memory {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#9F1239] hover:bg-[#881337] text-xs font-medium text-white cursor-pointer whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleMemoryImageUpload(idx, e)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = data.memories.filter((_, i) => i !== idx);
                          onChange({ ...data, memories: updated });
                          setUploadStatus('Memory deleted.');
                        }}
                        aria-label={`Delete memory ${idx + 1}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] text-xs font-medium text-[#9F1239] cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-20 aspect-[4/3] bg-[#F5F1E9] overflow-hidden shrink-0 border border-stone-200">
                      <ResilientImage
                        src={memory.image}
                        alt={memory.title}
                        fallbackTitle="Photo"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 space-y-2">
                      <input
                        type="text"
                        value={memory.title}
                        onChange={(e) => {
                          const updated = data.memories.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item,
                          );
                          onChange({ ...data, memories: updated });
                        }}
                        placeholder="Memory title"
                        className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                      />
                      <input
                        type="text"
                        value={memory.dateOrPlace}
                        onChange={(e) => {
                          const updated = data.memories.map((item, i) =>
                            i === idx ? { ...item, dateOrPlace: e.target.value } : item,
                          );
                          onChange({ ...data, memories: updated });
                        }}
                        placeholder="Place or season"
                        className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <VideoUrlInput
                      value={memory.videoDataUrl || ''}
                      onApply={(url) => {
                        const updated = data.memories.map((item, i) =>
                          i === idx ? { ...item, videoDataUrl: url } : item,
                        );
                        onChange({ ...data, memories: updated });
                      }}
                    />
                    {memory.videoDataUrl && (
                      <div className="space-y-2">
                        <video
                          src={resolvePlayableMediaSrc(memory.videoDataUrl)}
                          controls
                          playsInline
                          preload="metadata"
                          aria-label={`Preview video for memory ${idx + 1}`}
                          className="w-full max-h-48 bg-stone-950"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = data.memories.map((item, i) =>
                              i === idx ? { ...item, videoDataUrl: '' } : item,
                            );
                            onChange({ ...data, memories: updated });
                            setUploadStatus('Video link removed.');
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#9F1239] bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] rounded-lg"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove video link</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <textarea
                    rows={2}
                    value={memory.caption}
                    onChange={(e) => {
                      const updated = data.memories.map((item, i) =>
                        i === idx ? { ...item, caption: e.target.value } : item,
                      );
                      onChange({ ...data, memories: updated });
                    }}
                    placeholder="Memory story or caption"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={() => {
                  const fallbackImg =
                    defaultData.memories[data.memories.length % defaultData.memories.length]
                      ?.image || defaultData.coverPhoto;
                  onChange({
                    ...data,
                    memories: [
                      ...data.memories,
                      {
                        id: `mem-${Date.now()}`,
                        title: `Sweet Photo ${data.memories.length + 1}`,
                        dateOrPlace: 'Special Day',
                        caption: 'Another cherished photograph saved in our gallery.',
                        image: fallbackImg,
                      },
                    ],
                  });
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[46px] text-xs font-medium text-[#9F1239] bg-white hover:bg-[#FFF5F5] border border-dashed border-[#D6BFA9] rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add Another Photo or Video Memory</span>
              </button>
            </div>
          )}

          {activeTab === 'videos' && (
            <div className="space-y-6">
              <div className="p-4 bg-white border border-stone-200 space-y-3">
                <div className="flex items-center gap-2">
                  <Film className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
                  <span className="text-xs font-medium text-[#1C1917]">
                    Video Film Reveal Section (Chapter 02)
                  </span>
                </div>
                <p className="text-xs text-[#78716C]">
                  Upload and manage 10s, 30s, or longer video clips (MP4, MOV, WebM up to 70 MB, with automatic optimization for larger 4K videos). They spin silently in the 3D carousel and play full screen with sound when tapped.
                </p>
                {uploadStatus && (
                  <p className="text-xs text-[#9F1239]">{uploadStatus}</p>
                )}
                <input
                  type="text"
                  value={data.scrapbookButtonLabel}
                  onChange={(e) =>
                    onChange({ ...data, scrapbookButtonLabel: e.target.value })
                  }
                  placeholder="Reveal button text"
                  className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
                <textarea
                  rows={2}
                  value={data.scrapbookQuote}
                  onChange={(e) =>
                    onChange({ ...data, scrapbookQuote: e.target.value })
                  }
                  placeholder="Carousel caption quote"
                  className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
                <input
                  type="text"
                  value={data.videoTitle}
                  onChange={(e) =>
                    onChange({ ...data, videoTitle: e.target.value })
                  }
                  placeholder="Section heading"
                  className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
                <textarea
                  rows={2}
                  value={data.videoCaption}
                  onChange={(e) =>
                    onChange({ ...data, videoCaption: e.target.value })
                  }
                  placeholder="Section description"
                  className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </div>

              {(data.videos || []).length === 0 && (
                <div className="p-6 bg-white border border-dashed border-stone-300 text-center space-y-1.5">
                  <p className="text-sm font-medium text-[#1C1917]">No videos added</p>
                  <p className="text-xs text-[#78716C]">
                    Tap &ldquo;Add Another Video&rdquo; below whenever you want to add clips to your 3D film reel.
                  </p>
                </div>
              )}

              {(data.videos || []).map((videoItem, idx) => (
                <div
                  key={videoItem.id}
                  className="p-4 bg-white border border-stone-200 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#78716C]">
                      Video {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#9F1239] hover:bg-[#881337] text-xs font-medium text-white cursor-pointer whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{videoItem.videoDataUrl ? 'Replace Video' : 'Add Video'}</span>
                        <input
                          type="file"
                          accept="video/*"
                          onChange={(e) => handleVideoFileUpload(idx, e)}
                          className="hidden"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FBF9F5] border border-stone-300 hover:bg-[#EBE6DF] text-xs font-medium text-[#1C1917] cursor-pointer whitespace-nowrap">
                        <Upload className="w-3 h-3" aria-hidden="true" />
                        <span>Cover</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleVideoPosterUpload(idx, e)}
                          className="hidden"
                        />
                      </label>
                      {videoItem.videoDataUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = data.videos.map((item, i) =>
                              i === idx ? { ...item, videoDataUrl: '' } : item,
                            );
                            onChange({
                              ...data,
                              videoDataUrl: idx === 0 ? '' : data.videoDataUrl,
                              videos: updated,
                            });
                            setUploadStatus('Video clip removed.');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FBF9F5] border border-stone-300 hover:bg-[#FFF5F5] text-xs text-[#57534E] hover:text-[#9F1239] cursor-pointer whitespace-nowrap"
                        >
                          <span>Clear Clip</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const updated = data.videos.filter((_, i) => i !== idx);
                          onChange({
                            ...data,
                            videoDataUrl: idx === 0 ? '' : data.videoDataUrl,
                            videos: updated,
                          });
                          setUploadStatus('Video deleted.');
                        }}
                        aria-label={`Delete video ${idx + 1}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] text-xs font-medium text-[#9F1239] cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-20 aspect-[4/3] bg-[#181513] overflow-hidden shrink-0 border border-stone-200">
                      {videoItem.videoDataUrl ? (
                        <video
                          src={resolvePlayableMediaSrc(videoItem.videoDataUrl)}
                          muted
                          loop
                          playsInline
                          controls
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ResilientImage
                          src={videoItem.posterImage}
                          alt={videoItem.title}
                          fallbackTitle="Video"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <input
                        type="text"
                        value={videoItem.title}
                        onChange={(e) => {
                          const updated = data.videos.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item,
                          );
                          onChange({ ...data, videos: updated });
                        }}
                        placeholder="Video title"
                        className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                      />
                      <input
                        type="text"
                        value={videoItem.dateOrPlace}
                        onChange={(e) => {
                          const updated = data.videos.map((item, i) =>
                            i === idx ? { ...item, dateOrPlace: e.target.value } : item,
                          );
                          onChange({ ...data, videos: updated });
                        }}
                        placeholder="Clip label or date"
                        className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                      />
                    </div>
                  </div>

                  <VideoUrlInput
                    value={videoItem.videoDataUrl}
                    onApply={(url) => {
                      const updated = data.videos.map((item, i) =>
                        i === idx ? { ...item, videoDataUrl: url } : item,
                      );
                      onChange({
                        ...data,
                        videoDataUrl: idx === 0 ? '' : data.videoDataUrl,
                        videos: updated,
                      });
                    }}
                  />

                  <textarea
                    rows={2}
                    value={videoItem.caption}
                    onChange={(e) => {
                      const updated = data.videos.map((item, i) =>
                        i === idx ? { ...item, caption: e.target.value } : item,
                      );
                      onChange({ ...data, videos: updated });
                    }}
                    placeholder="Video memory description"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={() => {
                  const fallbackPoster =
                    defaultData.videos[data.videos.length % defaultData.videos.length]
                      ?.posterImage || defaultData.coverPhoto;
                  onChange({
                    ...data,
                    videos: [
                      ...(data.videos || []),
                      {
                        id: `vid-${Date.now()}`,
                        title: `Video Moment ${(data.videos?.length || 0) + 1}`,
                        dateOrPlace: `Film Clip ${String((data.videos?.length || 0) + 1).padStart(2, '0')}`,
                        caption: 'Another special clip orbiting in our 3D film reel.',
                        posterImage: fallbackPoster,
                        videoDataUrl: '',
                      },
                    ],
                  });
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[46px] text-xs font-medium text-[#9F1239] bg-white hover:bg-[#FFF5F5] border border-dashed border-[#D6BFA9] rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add Another Video</span>
              </button>
            </div>
          )}

          {activeTab === 'phases' && (() => {
            const currentPhases = data.phases ?? defaultData.phases ?? [];
            return (
              <div className="space-y-6">
                <div className="p-4 bg-white border border-stone-200 space-y-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
                    <span className="text-xs font-medium text-[#1C1917]">
                      Story Phases Section (Chapter 04)
                    </span>
                  </div>
                  <p className="text-xs text-[#78716C]">
                    Edit your phases (The Beginning, No Contact, Talking Again), add real photos for a natural keepsake feel, and customize the surprise at the end.
                  </p>
                  {uploadStatus && (
                    <p className="text-xs text-[#9F1239]">{uploadStatus}</p>
                  )}
                  <input
                    type="text"
                    value={data.phasesTitle ?? defaultData.phasesTitle ?? ''}
                    onChange={(e) =>
                      onChange({ ...data, phasesTitle: e.target.value })
                    }
                    placeholder="Section heading"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                  />
                  <textarea
                    rows={2}
                    value={data.phasesSubtitle ?? defaultData.phasesSubtitle ?? ''}
                    onChange={(e) =>
                      onChange({ ...data, phasesSubtitle: e.target.value })
                    }
                    placeholder="Section description"
                    className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                  />
                </div>

                {currentPhases.length === 0 && (
                  <div className="p-6 bg-white border border-dashed border-stone-300 text-center space-y-1.5">
                    <p className="text-sm font-medium text-[#1C1917]">No phases added</p>
                    <p className="text-xs text-[#78716C]">
                      Tap &ldquo;Add Another Phase&rdquo; below to create a story phase.
                    </p>
                  </div>
                )}

                {currentPhases.map((phase, idx) => (
                  <div
                    key={phase.id}
                    className="p-4 bg-white border border-stone-200 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#9F1239]">
                        {phase.phaseNumber || `Phase ${String(idx + 1).padStart(2, '0')}`}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#9F1239] hover:bg-[#881337] text-xs font-medium text-white cursor-pointer whitespace-nowrap">
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{phase.photo ? 'Change Photo' : 'Add Photo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePhasePhotoUpload(idx, 'photo', e)}
                            className="hidden"
                          />
                        </label>
                        {phase.photo && (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = currentPhases.map((item, i) =>
                                i === idx ? { ...item, photo: '' } : item,
                              );
                              onChange({ ...data, phases: updated });
                              setUploadStatus(`Phase ${idx + 1} photo deleted.`);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] text-xs font-medium text-[#9F1239] cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete Photo</span>
                          </button>
                        )}
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFF3E6] hover:bg-[#FCE6D4] border border-[#E8D5C4] text-xs font-medium text-[#1C1917] cursor-pointer whitespace-nowrap">
                          <Upload className="w-3.5 h-3.5 text-[#9F1239]" aria-hidden="true" />
                          <span>{phase.videoDataUrl ? 'Replace Video' : 'Add Video'}</span>
                          <input
                            type="file"
                            accept="video/*,.mp4,.mov,.webm"
                            onChange={(e) => handlePhaseVideoUpload(idx, e)}
                            className="hidden"
                          />
                        </label>
                        <div className="w-full">
                          <VideoUrlInput
                            value={phase.videoDataUrl || ''}
                            onApply={(url) => {
                              const updated = currentPhases.map((item, i) =>
                                i === idx ? { ...item, videoDataUrl: url } : item,
                              );
                              onChange({ ...data, phases: updated });
                            }}
                          />
                        </div>
                        {phase.videoDataUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = currentPhases.map((item, i) =>
                                i === idx ? { ...item, videoDataUrl: '' } : item,
                              );
                              onChange({ ...data, phases: updated });
                              setUploadStatus(`Phase ${idx + 1} video deleted.`);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] text-xs font-medium text-[#9F1239] cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete Video</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const updated = currentPhases.filter((_, i) => i !== idx);
                            onChange({ ...data, phases: updated });
                            setUploadStatus('Phase deleted.');
                          }}
                          aria-label={`Delete phase ${idx + 1}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] text-xs font-medium text-[#9F1239] cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-20 aspect-[4/3] bg-[#F5F1E9] overflow-hidden shrink-0 border border-stone-200">
                        {phase.videoDataUrl ? (
                          <video
                            src={resolvePlayableMediaSrc(phase.videoDataUrl)}
                            muted
                            loop
                            playsInline
                            controls
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ResilientImage
                            src={phase.photo}
                            alt={phase.title}
                            fallbackTitle="Photo"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={phase.phaseNumber}
                            onChange={(e) => {
                              const updated = currentPhases.map((item, i) =>
                                i === idx ? { ...item, phaseNumber: e.target.value } : item,
                              );
                              onChange({ ...data, phases: updated });
                            }}
                            placeholder="Phase 01"
                            className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                          />
                          <input
                            type="text"
                            value={phase.periodLabel}
                            onChange={(e) => {
                              const updated = currentPhases.map((item, i) =>
                                i === idx ? { ...item, periodLabel: e.target.value } : item,
                              );
                              onChange({ ...data, phases: updated });
                            }}
                            placeholder="Coaching Days"
                            className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                          />
                        </div>
                        <input
                          type="text"
                          value={phase.title}
                          onChange={(e) => {
                            const updated = currentPhases.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item,
                            );
                            onChange({ ...data, phases: updated });
                          }}
                          placeholder="Phase title"
                          className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                        />
                      </div>
                    </div>

                    <textarea
                      rows={4}
                      value={phase.story}
                      onChange={(e) => {
                        const updated = currentPhases.map((item, i) =>
                          i === idx ? { ...item, story: e.target.value } : item,
                        );
                        onChange({ ...data, phases: updated });
                      }}
                      placeholder="Write what happened and how you felt during this phase"
                      className="w-full px-3 py-2 text-base sm:text-sm leading-relaxed bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                    />

                    <input
                      type="text"
                      value={phase.photoCaption}
                      onChange={(e) => {
                        const updated = currentPhases.map((item, i) =>
                          i === idx ? { ...item, photoCaption: e.target.value } : item,
                        );
                        onChange({ ...data, phases: updated });
                      }}
                      placeholder="Photo caption underneath frame"
                      className="w-full px-3 py-2 text-xs bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                    />

                    {/* Ending Surprise Editor */}
                    <div className="p-3.5 bg-[#FFF5F2] border border-[#F5D0D0] rounded-lg space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9F1239]">
                          <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Ending Surprise (Optional)</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#E8D5C4] text-[11px] font-medium text-[#1C1917] cursor-pointer whitespace-nowrap">
                            <Upload className="w-3 h-3 text-[#9F1239]" aria-hidden="true" />
                            <span>{phase.surprisePhoto ? 'Change Photo' : 'Surprise Photo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                handlePhasePhotoUpload(idx, 'surprisePhoto', e)
                              }
                              className="hidden"
                            />
                          </label>
                          {phase.surprisePhoto && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = currentPhases.map((item, i) =>
                                  i === idx ? { ...item, surprisePhoto: '' } : item,
                                );
                                onChange({ ...data, phases: updated });
                              }}
                              className="text-[11px] text-[#9F1239] underline underline-offset-2 cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        type="text"
                        value={phase.surpriseTitle || ''}
                        onChange={(e) => {
                          const updated = currentPhases.map((item, i) =>
                            i === idx ? { ...item, surpriseTitle: e.target.value } : item,
                          );
                          onChange({ ...data, phases: updated });
                        }}
                        placeholder="Surprise heading (leave empty to hide surprise on this phase)"
                        className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                      />
                      <textarea
                        rows={2}
                        value={phase.surpriseMessage || ''}
                        onChange={(e) => {
                          const updated = currentPhases.map((item, i) =>
                            i === idx ? { ...item, surpriseMessage: e.target.value } : item,
                          );
                          onChange({ ...data, phases: updated });
                        }}
                        placeholder="Surprise message revealed when she taps Open Surprise"
                        className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    const nextNum = currentPhases.length + 1;
                    onChange({
                      ...data,
                      phases: [
                        ...currentPhases,
                        {
                          id: `phase-${Date.now()}`,
                          phaseNumber: `Phase ${String(nextNum).padStart(2, '0')}`,
                          title: `New Chapter ${nextNum}`,
                          periodLabel: 'Our Memory',
                          story: 'Write the story of this moment together.',
                          photo: '',
                          photoCaption: 'A cherished moment along the way.',
                        },
                      ],
                    });
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[46px] text-xs font-medium text-[#9F1239] bg-white hover:bg-[#FFF5F5] border border-dashed border-[#D6BFA9] rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Another Phase</span>
                </button>
              </div>
            );
          })()}

          {activeTab === 'sound' && (
            <div className="space-y-5">
              <div className="p-4 bg-white border border-stone-200 rounded-lg space-y-3">
                <div className="flex items-center gap-2">
                  <Music className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
                  <span className="text-xs font-medium text-[#1C1917]">
                    Choose Built-in Background Sound
                  </span>
                </div>
                <p className="text-xs text-[#78716C]">
                  Select any built-in melody below, or switch songs anytime directly from the bottom control dock.
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'tu-jaane-na', label: 'Tu Jaane Na' },
                      { id: 'waltz', label: 'Music Box' },
                      { id: 'piano', label: 'Warm Piano' },
                      { id: 'serenade', label: 'Soft Harp' },
                    ] as Array<{ id: SoundMoodPreference; label: string }>
                  ).map((option) => {
                    const isSelected =
                      (data.defaultSoundMood || 'tu-jaane-na') === option.id &&
                      !data.backgroundAudioUrl;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          onChange({
                            ...data,
                            defaultSoundMood: option.id,
                            backgroundAudioUrl: '',
                            backgroundAudioName: '',
                          });
                          setUploadStatus(`Background sound set to "${option.label}".`);
                        }}
                        className={`px-3.5 py-2.5 min-h-[44px] rounded-lg border text-xs font-medium transition-colors cursor-pointer text-left flex items-center gap-2 ${
                          isSelected
                            ? 'bg-[#9F1239] text-white border-[#9F1239]'
                            : 'bg-[#FBF9F5] text-[#1C1917] border-stone-300 hover:bg-[#FFF3E6]'
                        }`}
                      >
                        <Music className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      onChange({
                        ...data,
                        defaultSoundMood: 'none',
                        backgroundAudioUrl: '',
                        backgroundAudioName: '',
                      });
                      setUploadStatus('Background sound removed (No Sound).');
                    }}
                    className={`col-span-2 px-3.5 py-2.5 min-h-[44px] rounded-lg border text-xs font-medium transition-colors cursor-pointer text-left flex items-center gap-2 ${
                      data.defaultSoundMood === 'none' && !data.backgroundAudioUrl
                        ? 'bg-[#9F1239] text-white border-[#9F1239]'
                        : 'bg-[#FFF5F5] text-[#9F1239] border-[#F5D0D0] hover:bg-[#FFE4E6]'
                    }`}
                  >
                    <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Delete / Turn Off Default Music (No Sound)</span>
                  </button>
                </div>
              </div>

              <div className="p-4 bg-white border border-stone-200 rounded-lg space-y-3">
                <div className="flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
                  <span className="text-xs font-medium text-[#1C1917]">
                    Upload Your Own Song (MP3 / M4A / WAV)
                  </span>
                </div>
                <p className="text-xs text-[#78716C]">
                  Upload any song or voice note from your device. It will play automatically in the background and embed inside your downloaded keepsake file.
                </p>
                {data.backgroundAudioUrl && (
                  <p className="text-xs font-medium text-[#1C1917]">
                    Active track: {data.backgroundAudioName || 'Custom Uploaded Song'}
                  </p>
                )}
                <AudioUrlInput
                  value={data.backgroundAudioUrl || ''}
                  onApply={(url) => {
                    onChange({
                      ...data,
                      backgroundAudioUrl: url,
                      backgroundAudioName: 'Supabase Audio',
                      defaultSoundMood: 'custom',
                    });
                    setUploadStatus('Supabase audio link added. Click Save & Publish to keep it permanently.');
                  }}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-white bg-[#9F1239] hover:bg-[#881337] rounded-lg cursor-pointer transition-colors whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{data.backgroundAudioUrl ? 'Change Audio File' : 'Upload Audio File'}</span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleBackgroundAudioUpload}
                      className="hidden"
                    />
                  </label>
                  {data.backgroundAudioUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        onChange({
                          ...data,
                          backgroundAudioUrl: '',
                          backgroundAudioName: '',
                          defaultSoundMood: 'tu-jaane-na',
                        });
                        setUploadStatus('Uploaded song deleted.');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] text-xs font-medium text-[#9F1239] cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete Song</span>
                    </button>
                  )}
                </div>
                {uploadStatus && (
                  <p className="text-xs text-[#9F1239]">{uploadStatus}</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="space-y-5">
              <label className="block p-4 bg-white border border-stone-200">
                <span className="block text-xs font-medium text-[#78716C] mb-1">
                  Notes Section Label
                </span>
                <input
                  type="text"
                  value={
                    data.openWhenNotesEyebrow ??
                    defaultData.openWhenNotesEyebrow ??
                    ''
                  }
                  onChange={(e) =>
                    onChange({ ...data, openWhenNotesEyebrow: e.target.value })
                  }
                  placeholder="Section label"
                  className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </label>
              <label className="block p-4 bg-white border border-stone-200">
                <span className="block text-xs font-medium text-[#78716C] mb-1">
                  Notes Section Heading
                </span>
                <input
                  type="text"
                  value={
                    data.openWhenNotesTitle ??
                    defaultData.openWhenNotesTitle ??
                    ''
                  }
                  onChange={(e) =>
                    onChange({ ...data, openWhenNotesTitle: e.target.value })
                  }
                  placeholder="Section heading"
                  className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </label>
              <label className="block p-4 bg-white border border-stone-200">
                <span className="block text-xs font-medium text-[#78716C] mb-1">
                  End-of-Keepsake Question Label
                </span>
                <input
                  type="text"
                  value={data.closingQuestionLabel}
                  onChange={(e) =>
                    onChange({ ...data, closingQuestionLabel: e.target.value })
                  }
                  placeholder="One last question"
                  className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </label>
              <label className="block p-4 bg-white border border-stone-200">
                <span className="block text-xs font-medium text-[#78716C] mb-1">
                  End-of-Keepsake Question
                </span>
                <input
                  type="text"
                  value={data.closingQuestion}
                  onChange={(e) =>
                    onChange({ ...data, closingQuestion: e.target.value })
                  }
                  placeholder="Will you keep making beautiful memories with me?"
                  className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                />
              </label>
              {data.openWhenNotes.map((note, idx) => (
                <div
                  key={note.id}
                  className="p-4 bg-white border border-stone-200 space-y-3"
                >
                  <label className="block">
                    <span className="block text-xs font-medium text-[#78716C] mb-1">
                      Note Prompt
                    </span>
                    <input
                      type="text"
                      value={note.prompt}
                      onChange={(e) => {
                        const updated = data.openWhenNotes.map((item, i) =>
                          i === idx ? { ...item, prompt: e.target.value } : item,
                        );
                        onChange({ ...data, openWhenNotes: updated });
                      }}
                      className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-xs font-medium text-[#78716C] mb-1">
                      Hidden Message
                    </span>
                    <textarea
                      rows={2}
                      value={note.message}
                      onChange={(e) => {
                        const updated = data.openWhenNotes.map((item, i) =>
                          i === idx ? { ...item, message: e.target.value } : item,
                        );
                        onChange({ ...data, openWhenNotes: updated });
                      }}
                      className="w-full px-3 py-2 text-base sm:text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
                    />
                  </label>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'views' && (
            <div className="space-y-4">
              <div className="p-4 bg-white border border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
                    <span className="text-xs font-medium text-[#1C1917]">
                      Who Signed In &amp; Opened This Keepsake
                    </span>
                  </div>
                  <p className="text-xs text-[#78716C] mt-1">
                    Anyone opening your shared link must sign in with Google first. Their name, email, and visit times appear here for you only.
                  </p>
                </div>

                {onRefreshVisitors && (
                  <button
                    type="button"
                    onClick={() => void onRefreshVisitors()}
                    disabled={isLoadingVisitors}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-[#FBF9F5] border border-stone-300 hover:bg-[#EBE6DF] text-xs font-medium text-[#1C1917] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-[#9F1239] ${
                        isLoadingVisitors ? 'animate-spin' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span>{isLoadingVisitors ? 'Refreshing...' : 'Refresh'}</span>
                  </button>
                )}
              </div>

              {visitorLogs.length === 0 ? (
                <div className="p-7 bg-white border border-dashed border-stone-300 text-center space-y-1.5">
                  <p className="font-serif italic text-xl text-[#1C1917]">
                    No visitor sign-ins yet
                  </p>
                  <p className="text-xs text-[#78716C] max-w-sm mx-auto">
                    Once your friend opens the link and signs in with Google, you will see her name, email, and exact timestamp right here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {visitorLogs.map((visitor) => {
                    const fmt = new Intl.DateTimeFormat(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    });
                    return (
                      <div
                        key={visitor.visitorUid}
                        className="p-4 bg-white border border-stone-200 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-medium text-[#1C1917] truncate">
                            {visitor.displayName}
                          </p>
                          <p className="text-xs text-[#57534E] truncate">
                            {visitor.email}
                          </p>
                          <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#78716C] tabular-nums">
                            <span>
                              Opened {visitor.visitCount}{' '}
                              {visitor.visitCount === 1 ? 'time' : 'times'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>First: {fmt.format(visitor.firstSeenAtMs)}</span>
                            <span aria-hidden="true">·</span>
                            <span>Latest: {fmt.format(visitor.lastSeenAtMs)}</span>
                          </div>
                          <p className="text-xs text-[#57534E]">
                            Her answer:{' '}
                            {visitor.questionAnswer
                              ? visitor.questionAnswer === 'yes'
                                ? 'Yes'
                                : 'No'
                              : 'Not answered yet'}
                          </p>
                        </div>

                        {onDeleteVisitor && (
                          <button
                            type="button"
                            onClick={() => void onDeleteVisitor(visitor.visitorUid)}
                            aria-label={`Remove check-in for ${visitor.displayName}`}
                            title="Remove check-in entry"
                            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-[#FFF5F5] hover:bg-[#FFE4E6] border border-[#F5D0D0] text-[#9F1239] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="px-5 sm:px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:py-4 border-t border-stone-200 bg-[#F5F1E9]/60 space-y-2.5">
          {cloudStatus && (
            <p className="text-xs font-medium text-[#9F1239]">{cloudStatus}</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-xs font-medium text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[44px] text-xs font-medium text-[#1C1917] bg-white border border-stone-300 rounded-lg hover:bg-[#EBE6DF] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#9F1239]" aria-hidden="true" />
                <span>{isExporting ? 'Preparing...' : 'Download File'}</span>
              </button>
              {onSaveToCloud && (
                <button
                  type="button"
                  onClick={onSaveToCloud}
                  disabled={isSavingToCloud}
                  className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 min-h-[44px] text-xs font-medium text-white bg-[#9F1239] hover:bg-[#881337] rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-65"
                >
                  <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {isSavingToCloud
                      ? 'Saving...'
                      : hasUnsavedChanges || !hasPublishedCloudCopy
                        ? 'Save & Publish'
                        : 'Published'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 min-h-[44px] text-xs font-medium text-[#1C1917] bg-[#EBE6DF] hover:bg-[#DFD8CE] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
