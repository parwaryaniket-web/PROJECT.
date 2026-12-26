import { KeepsakeData } from '../types/keepsake';

export const STORAGE_KEY = 'keepsake_friend_gift_v1';

export function loadSavedKeepsake(fallback: KeepsakeData): KeepsakeData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<KeepsakeData>;
    return {
      ...fallback,
      ...parsed,
      letterParagraphs:
        Array.isArray(parsed.letterParagraphs) && parsed.letterParagraphs.length > 0
          ? parsed.letterParagraphs
          : fallback.letterParagraphs,
      memories: Array.isArray(parsed.memories)
        ? parsed.memories
        : fallback.memories,
      videos: Array.isArray(parsed.videos) ? parsed.videos : fallback.videos,
      phases: Array.isArray(parsed.phases) ? parsed.phases : fallback.phases,
      openWhenNotes:
        Array.isArray(parsed.openWhenNotes) && parsed.openWhenNotes.length > 0
          ? parsed.openWhenNotes
          : fallback.openWhenNotes,
    };
  } catch {
    return fallback;
  }
}

function omitLargeInlineMedia(val: string | undefined): string {
  if (!val) return '';
  if (val.startsWith('blob:')) return '';
  // Skip writing multi-MB inline data URIs into 5MB localStorage; cloud/IndexedDB holds full media.
  if (val.startsWith('data:') && val.length > 1_000_000) return '';
  return val;
}

export function saveKeepsake(data: KeepsakeData): void {
  try {
    const isBlobAudio = data.backgroundAudioUrl?.startsWith('blob:');
    const safeBgAudio = omitLargeInlineMedia(data.backgroundAudioUrl);
    const safeToSave: KeepsakeData = {
      ...data,
      stillLifeVideo: omitLargeInlineMedia(data.stillLifeVideo),
      videoDataUrl: omitLargeInlineMedia(data.videoDataUrl),
      backgroundAudioUrl: safeBgAudio,
      backgroundAudioName: isBlobAudio ? '' : data.backgroundAudioName,
      defaultSoundMood:
        isBlobAudio && data.defaultSoundMood === 'custom'
          ? 'tu-jaane-na'
          : data.defaultSoundMood,
      memories: data.memories.map((m) => ({
        ...m,
        videoDataUrl: omitLargeInlineMedia(m.videoDataUrl),
      })),
      videos: (data.videos || []).map((v) => ({
        ...v,
        videoDataUrl: omitLargeInlineMedia(v.videoDataUrl),
      })),
      phases: (data.phases || []).map((phase) => ({
        ...phase,
        videoDataUrl: omitLargeInlineMedia(phase.videoDataUrl),
      })),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeToSave));
  } catch {
    // Ignore quota errors cleanly if browser storage is full
  }
}

export async function compressImageFile(file: File, maxDimension = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode selected image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const MAX_CLOUD_MEDIA_BYTES = 72_000_000;

export async function readMediaFileAsDataUrl(
  file: File,
  maxBytes = MAX_CLOUD_MEDIA_BYTES,
  onProgress?: (percent: number) => void,
): Promise<string> {
  if (file.size > maxBytes) {
    throw new Error(
      `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Please use a clip under ${Math.round(maxBytes / (1024 * 1024))} MB so it saves permanently in the cloud.`,
    );
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        onProgress?.(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
      }
    };
    reader.onload = () => resolve((reader.result as string) || '');
    reader.readAsDataURL(file);
  });
}

async function compressOversizedVideoBlob(
  file: File,
  onProgress?: (status: string) => void,
): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error(
      `This video is ${(file.size / (1024 * 1024)).toFixed(1)} MB and your browser does not support automatic compression. Please use a clip under 70 MB.`,
    );
  }

  const candidateMimeTypes = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ];
  const supportedMime = candidateMimeTypes.find((m) =>
    MediaRecorder.isTypeSupported(m),
  );
  if (!supportedMime) {
    throw new Error(
      `Video is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Please use a 720p/1080p clip under 70 MB.`,
    );
  }

  const objectUrl = URL.createObjectURL(file);
  const videoEl = document.createElement('video');
  videoEl.preload = 'auto';
  videoEl.playsInline = true;
  videoEl.crossOrigin = 'anonymous';
  videoEl.src = objectUrl;

  let audioCtx: AudioContext | null = null;
  let rafId = 0;

  try {
    await new Promise<void>((resolve, reject) => {
      videoEl.onloadedmetadata = () => resolve();
      videoEl.onerror = () =>
        reject(new Error('Could not decode that video file for optimization.'));
    });

    const maxDim = 960;
    const scale = Math.min(
      1,
      maxDim / Math.max(videoEl.videoWidth || 1280, videoEl.videoHeight || 720),
    );
    const width = Math.max(2, Math.round((videoEl.videoWidth || 1280) * scale) & ~1);
    const height = Math.max(2, Math.round((videoEl.videoHeight || 720) * scale) & ~1);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not prepare video optimizer canvas.');
    }

    const canvasStream = canvas.captureStream(30);
    const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

    // Route video audio silently through AudioContext so compressed output preserves sound without speaker echo
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      try {
        audioCtx = new AudioCtx();
        const source = audioCtx.createMediaElementSource(videoEl);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        dest.stream.getAudioTracks().forEach((t) => combinedTracks.push(t));
      } catch {
        videoEl.muted = true;
      }
    } else {
      videoEl.muted = true;
    }

    const combinedStream = new MediaStream(combinedTracks);
    const durationSec = Math.max(1, videoEl.duration || 30);
    // Target ~45 MB max or crisp ~2.2 Mbps so 30s-60s clips fit comfortably under 70 MB
    const targetBps = Math.min(
      2_600_000,
      Math.max(850_000, Math.floor((42_000_000 * 8) / durationSec)),
    );

    const recorder = new MediaRecorder(combinedStream, {
      mimeType: supportedMime,
      videoBitsPerSecond: targetBps,
      audioBitsPerSecond: 128_000,
    });

    const recordedChunks: BlobPart[] = [];
    recorder.ondataavailable = (evt) => {
      if (evt.data && evt.data.size > 0) {
        recordedChunks.push(evt.data);
      }
    };

    const donePromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        resolve(new Blob(recordedChunks, { type: supportedMime.split(';')[0] }));
      };
      recorder.onerror = () =>
        reject(new Error('Could not optimize the selected video clip.'));
    });

    const drawFrame = () => {
      if (!videoEl.paused && !videoEl.ended) {
        ctx.drawImage(videoEl, 0, 0, width, height);
        const pct = Math.min(
          99,
          Math.round((videoEl.currentTime / durationSec) * 100),
        );
        onProgress?.(`Optimizing large video for cloud (${pct}%)...`);
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    recorder.start(500);
    if (audioCtx && audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
    await videoEl.play();
    drawFrame();

    await new Promise<void>((resolve) => {
      videoEl.onended = () => resolve();
    });

    cancelAnimationFrame(rafId);
    ctx.drawImage(videoEl, 0, 0, width, height);
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }

    return await donePromise;
  } finally {
    cancelAnimationFrame(rafId);
    videoEl.pause();
    URL.revokeObjectURL(objectUrl);
    if (audioCtx) {
      void audioCtx.close().catch(() => {});
    }
  }
}

export async function readVideoFileForKeepsake(
  file: File,
  onProgress?: (status: string) => void,
): Promise<string> {
  if (file.size <= MAX_CLOUD_MEDIA_BYTES) {
    onProgress?.(
      `Reading video (${(file.size / (1024 * 1024)).toFixed(1)} MB)...`,
    );
    return readMediaFileAsDataUrl(file, MAX_CLOUD_MEDIA_BYTES, (pct) => {
      if (file.size > 8_000_000) {
        onProgress?.(`Reading video (${pct}%)...`);
      }
    });
  }

  // Only attempt client-side compression for clips over 70 MB (e.g. 4K 30s phone videos)
  if (file.size > 240_000_000) {
    throw new Error(
      `Video is ${(file.size / (1024 * 1024)).toFixed(0)} MB. Please choose or trim a clip under 220 MB.`,
    );
  }

  onProgress?.(
    `Video is ${(file.size / (1024 * 1024)).toFixed(1)} MB — optimizing to fit cloud storage...`,
  );
  const compressedBlob = await compressOversizedVideoBlob(file, onProgress);
  if (compressedBlob.size > MAX_CLOUD_MEDIA_BYTES) {
    throw new Error(
      `Even after optimization this video is ${(compressedBlob.size / (1024 * 1024)).toFixed(1)} MB (limit 70 MB). Please use a slightly shorter or 720p clip.`,
    );
  }

  const compressedFile = new File([compressedBlob], file.name, {
    type: compressedBlob.type || 'video/webm',
  });
  return readMediaFileAsDataUrl(compressedFile, MAX_CLOUD_MEDIA_BYTES);
}

async function resolveMediaAsDataUrl(src: string | undefined): Promise<string> {
  if (!src) return '';
  if (src.startsWith('data:')) return src;
  try {
    const response = await fetch(src);
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string) || '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch {
    return src.startsWith('blob:') ? '' : src;
  }
}

export async function downloadStandaloneKeepsake(data: KeepsakeData): Promise<void> {
  const { buildStandaloneKeepsakeHtml } = await import('./standaloneExportTemplate');

  const [coverPhotoSrc, stillLifeSrc, stillLifeVideoSrc, legacyVideoSrc, backgroundAudioSrc] = await Promise.all([
    resolveMediaAsDataUrl(data.coverPhoto),
    resolveMediaAsDataUrl(data.stillLifeImage),
    resolveMediaAsDataUrl(data.stillLifeVideo),
    resolveMediaAsDataUrl(data.videoDataUrl),
    resolveMediaAsDataUrl(data.backgroundAudioUrl),
  ]);

  const resolvedMemories = await Promise.all(
    data.memories.map(async (memory) => {
      const [imageSrc, videoSrc] = await Promise.all([
        resolveMediaAsDataUrl(memory.image),
        resolveMediaAsDataUrl(memory.videoDataUrl),
      ]);
      return {
        id: memory.id,
        title: memory.title,
        dateOrPlace: memory.dateOrPlace,
        caption: memory.caption,
        image: imageSrc,
        videoDataUrl: videoSrc,
      };
    }),
  );

  const resolvedVideos = await Promise.all(
    (data.videos || []).map(async (videoItem, idx) => {
      const [posterSrc, videoSrc] = await Promise.all([
        resolveMediaAsDataUrl(videoItem.posterImage),
        resolveMediaAsDataUrl(videoItem.videoDataUrl),
      ]);
      return {
        id: videoItem.id,
        title: videoItem.title,
        dateOrPlace: videoItem.dateOrPlace,
        caption: videoItem.caption,
        posterImage: posterSrc,
        videoDataUrl: videoSrc || (idx === 0 ? legacyVideoSrc : ''),
      };
    }),
  );

  const resolvedPhases = await Promise.all(
    (data.phases || []).map(async (phase) => {
      const [photoSrc, surprisePhotoSrc] = await Promise.all([
        resolveMediaAsDataUrl(phase.photo),
        resolveMediaAsDataUrl(phase.surprisePhoto),
      ]);
      return {
        ...phase,
        photo: photoSrc,
        surprisePhoto: surprisePhotoSrc,
      };
    }),
  );

  const html = buildStandaloneKeepsakeHtml({
    friendName: data.friendName,
    senderName: data.senderName,
    dateLabel: data.dateLabel,
    coverHeadline: data.coverHeadline,
    coverSubtitle: data.coverSubtitle,
    coverButtonLabel: data.coverButtonLabel,
    coverPhoto: coverPhotoSrc,
    coverPhotoCaption: data.coverPhotoCaption,
    letterGreeting: data.letterGreeting,
    letterParagraphs: data.letterParagraphs,
    letterPullQuote: data.letterPullQuote,
    letterClosing: data.letterClosing,
    stillLifeImage: stillLifeSrc,
    stillLifeVideo: stillLifeVideoSrc,
    videoTitle: data.videoTitle,
    videoCaption: data.videoCaption,
    scrapbookButtonLabel: data.scrapbookButtonLabel,
    scrapbookQuote: data.scrapbookQuote,
    stickerQuestion: data.stickerQuestion,
    stickerSubtext: data.stickerSubtext,
    backgroundAudioUrl: backgroundAudioSrc,
    backgroundAudioName: data.backgroundAudioName || '',
    defaultSoundMood: data.defaultSoundMood || 'tu-jaane-na',
    memories: resolvedMemories,
    videos: resolvedVideos,
    phasesTitle: data.phasesTitle || 'Three Phases of Our Story',
    phasesSubtitle: data.phasesSubtitle || '',
    openWhenNotesEyebrow:
      data.openWhenNotesEyebrow || 'Open Anytime · Little Reminders',
    openWhenNotesTitle:
      data.openWhenNotesTitle || 'Four small notes for different days',
    phases: resolvedPhases,
    openWhenNotes: data.openWhenNotes,
  });

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = data.friendName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'friend';
  link.href = url;
  link.download = `this-is-for-you-${safeName}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
