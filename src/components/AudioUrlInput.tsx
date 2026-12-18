import { useEffect, useState } from 'react';

interface AudioUrlInputProps {
  value: string;
  onApply: (url: string) => void;
}

function getRemoteUrl(value: string): string {
  return value.startsWith('https://') ? value : '';
}

export function AudioUrlInput({ value, onApply }: AudioUrlInputProps) {
  const [draft, setDraft] = useState(() => getRemoteUrl(value));
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    setDraft(getRemoteUrl(value));
  }, [value]);

  const applyUrl = () => {
    const trimmedUrl = draft.trim();
    if (trimmedUrl.length > 2048) {
      setFeedback('Audio URL must be 2048 characters or fewer.');
      return;
    }

    try {
      const parsedUrl = new URL(trimmedUrl);
      if (parsedUrl.protocol !== 'https:') {
        setFeedback('Please enter a secure HTTPS audio URL.');
        return;
      }

      onApply(parsedUrl.href);
      setFeedback('Audio link applied. Save & Publish to make it live.');
    } catch {
      setFeedback('Please enter a valid HTTPS audio URL.');
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-col sm:flex-row sm:items-end gap-2">
        <label className="block flex-1 min-w-0">
          <span className="block text-xs text-[#57534E] mb-1">
            Or paste a public Supabase audio URL
          </span>
          <input
            type="url"
            value={draft}
            maxLength={2048}
            onChange={(event) => {
              setDraft(event.target.value);
              setFeedback('');
            }}
            placeholder="https://…supabase.co/storage/v1/object/public/…/song.mp3"
            className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-2 focus:outline-[#9F1239]"
          />
        </label>
        <button
          type="button"
          onClick={applyUrl}
          className="px-3 py-2 text-xs font-medium text-white bg-[#9F1239] hover:bg-[#881337] rounded-lg transition-colors whitespace-nowrap"
        >
          Use URL
        </button>
      </div>
      <p className="text-[11px] text-[#78716C]" aria-live="polite">
        {feedback || 'Use a direct HTTPS audio link that viewers can access.'}
      </p>
    </div>
  );
}
