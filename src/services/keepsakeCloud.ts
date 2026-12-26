import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_KEEPSAKE } from '../data/defaultKeepsake';
import {
  db,
  handleFirestoreError,
  isVerifiedCreator,
  OperationType,
} from '../firebase';
import { KeepsakeData, SoundMoodPreference } from '../types/keepsake';

export const KEEPSAKE_DOC_ID = 'shared';
const KEEPSAKE_DOC_PATH = `keepsakes/${KEEPSAKE_DOC_ID}`;
const CHUNK_SIZE = 455_000;
const MAX_CHUNKS = 225;
const MAX_TOTAL_BYTES = 102_000_000;

const memoryMediaCache = new Map<string, string>();
const dataUrlToMediaRef = new Map<string, string>();

const IDB_NAME = 'keepsake_cloud_media_cache_v1';
const IDB_STORE = 'media';

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(IDB_STORE)) {
          database.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function getIdbMedia(mediaRef: string): Promise<string | null> {
  const database = await openCacheDb();
  if (!database) return null;
  return new Promise((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(mediaRef);
      req.onsuccess = () =>
        resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function putIdbMedia(mediaRef: string, dataUrl: string): Promise<void> {
  const database = await openCacheDb();
  if (!database) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(dataUrl, mediaRef);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function isMediaRef(val: string | undefined): boolean {
  return Boolean(val && val.startsWith('media://'));
}

function clampStr(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.length > maxLen ? value.slice(0, maxLen) : value;
}

function makeMediaId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `m_${Date.now().toString(36)}_${rand}`;
}

function parseMime(dataUrl: string): string {
  const match = /^data:([^;,]+)/i.exec(dataUrl);
  return match ? match[1].slice(0, 100) : 'application/octet-stream';
}

function validSoundMood(val: unknown): SoundMoodPreference {
  const allowed: SoundMoodPreference[] = [
    'tu-jaane-na',
    'waltz',
    'piano',
    'serenade',
    'custom',
    'none',
  ];
  return typeof val === 'string' && allowed.includes(val as SoundMoodPreference)
    ? (val as SoundMoodPreference)
    : 'tu-jaane-na';
}

function buildSanitizedFirestorePayload(
  source: KeepsakeData,
  ownerUid: string,
  isPublished: boolean,
  includeCreatedAt: boolean,
) {
  const safeParagraphs = (source.letterParagraphs || [])
    .slice(0, 12)
    .map((p) => clampStr(p, 2000));

  const safeMemories = (source.memories || []).slice(0, 24).map((m, idx) => ({
    id: clampStr(m.id || `mem-${idx + 1}`, 80),
    title: clampStr(m.title, 140),
    dateOrPlace: clampStr(m.dateOrPlace, 140),
    caption: clampStr(m.caption, 500),
    image: clampStr(m.image, 300),
  }));

  const safeVideos = (source.videos || []).slice(0, 16).map((v, idx) => ({
    id: clampStr(v.id || `vid-${idx + 1}`, 80),
    title: clampStr(v.title, 140),
    dateOrPlace: clampStr(v.dateOrPlace, 140),
    caption: clampStr(v.caption, 500),
    posterImage: clampStr(v.posterImage, 300),
    videoDataUrl: clampStr(v.videoDataUrl, 2048),
  }));

  const safePhases = (source.phases || []).slice(0, 12).map((p, idx) => ({
    id: clampStr(p.id || `phase-${idx + 1}`, 80),
    phaseNumber: clampStr(p.phaseNumber, 40),
    title: clampStr(p.title, 140),
    periodLabel: clampStr(p.periodLabel, 140),
    story: clampStr(p.story, 2500),
    photo: clampStr(p.photo, 300),
    videoDataUrl: clampStr(p.videoDataUrl || '', 2048),
    photoCaption: clampStr(p.photoCaption, 240),
    surpriseTitle: clampStr(p.surpriseTitle || '', 160),
    surpriseMessage: clampStr(p.surpriseMessage || '', 1200),
    surprisePhoto: clampStr(p.surprisePhoto || '', 300),
  }));

  const safeNotes = (source.openWhenNotes || []).slice(0, 12).map((n, idx) => ({
    id: clampStr(n.id || `note-${idx + 1}`, 80),
    prompt: clampStr(n.prompt, 160),
    message: clampStr(n.message, 800),
  }));

  const base: Record<string, unknown> = {
    ownerUid,
    isPublished,
    friendName: clampStr(source.friendName, 80),
    senderName: clampStr(source.senderName, 80),
    dateLabel: clampStr(source.dateLabel, 60),
    coverHeadline: clampStr(source.coverHeadline, 160),
    coverSubtitle: clampStr(source.coverSubtitle, 400),
    coverButtonLabel: clampStr(source.coverButtonLabel, 60),
    coverPhoto: clampStr(source.coverPhoto, 300),
    coverPhotoCaption: clampStr(source.coverPhotoCaption, 240),
    letterGreeting: clampStr(source.letterGreeting, 120),
    letterParagraphs: safeParagraphs,
    letterPullQuote: clampStr(source.letterPullQuote, 360),
    letterClosing: clampStr(source.letterClosing, 120),
    stillLifeImage: clampStr(source.stillLifeImage, 300),
    stillLifeVideo: clampStr(source.stillLifeVideo || '', 2048),
    backgroundAudioUrl: clampStr(source.backgroundAudioUrl || '', 300),
    backgroundAudioName: clampStr(source.backgroundAudioName || '', 160),
    defaultSoundMood: validSoundMood(source.defaultSoundMood),
    videoTitle: clampStr(source.videoTitle, 160),
    videoCaption: clampStr(source.videoCaption, 300),
    scrapbookButtonLabel: clampStr(source.scrapbookButtonLabel, 80),
    scrapbookQuote: clampStr(source.scrapbookQuote, 360),
    stickerQuestion: clampStr(source.stickerQuestion, 160),
    stickerSubtext: clampStr(source.stickerSubtext, 200),
    closingQuestionLabel: clampStr(source.closingQuestionLabel, 120),
    closingQuestion: clampStr(source.closingQuestion, 240),
    phasesTitle: clampStr(source.phasesTitle || 'Three Phases of Our Story', 160),
    phasesSubtitle: clampStr(source.phasesSubtitle || '', 400),
    openWhenNotesEyebrow: clampStr(
      source.openWhenNotesEyebrow ||
        DEFAULT_KEEPSAKE.openWhenNotesEyebrow ||
        'Open Anytime · Little Reminders',
      160,
    ),
    openWhenNotesTitle: clampStr(
      source.openWhenNotesTitle ||
        DEFAULT_KEEPSAKE.openWhenNotesTitle ||
        'Four small notes for different days',
      160,
    ),
    memories: safeMemories,
    videos: safeVideos,
    phases: safePhases,
    openWhenNotes: safeNotes,
    updatedAt: serverTimestamp(),
  };

  if (includeCreatedAt) {
    base.createdAt = serverTimestamp();
  }

  return base;
}

async function ensureParentKeepsakeExists(
  source: KeepsakeData,
  ownerUid: string,
): Promise<boolean> {
  const docRef = doc(db, 'keepsakes', KEEPSAKE_DOC_ID);
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) return true;
    const initialDoc = buildSanitizedFirestorePayload(
      {
        ...source,
        coverPhoto: isMediaRef(source.coverPhoto) || !source.coverPhoto.startsWith('data:') ? source.coverPhoto : '',
        stillLifeImage: !source.stillLifeImage.startsWith('data:') ? source.stillLifeImage : '',
        stillLifeVideo: '',
        backgroundAudioUrl: '',
        memories: source.memories.map((m) => ({
          ...m,
          image: !m.image.startsWith('data:') ? m.image : '',
        })),
        videos: (source.videos || []).map((v) => ({
          ...v,
          posterImage: !v.posterImage.startsWith('data:') ? v.posterImage : '',
          videoDataUrl: '',
        })),
        phases: (source.phases || []).map((p) => ({
          ...p,
          photo: !p.photo.startsWith('data:') ? p.photo : '',
          surprisePhoto: !(p.surprisePhoto || '').startsWith('data:') ? p.surprisePhoto : '',
        })),
      },
      ownerUid,
      true,
      true,
    );
    await setDoc(docRef, initialDoc);
    return false;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, KEEPSAKE_DOC_PATH);
  }
}

async function uploadDataUrlToCloud(
  dataUrl: string,
  mediaType: 'image' | 'video' | 'audio',
  ownerUid: string,
  onChunkProgress?: (completed: number, total: number) => void,
): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:')) {
    return dataUrl;
  }

  const existingRef = dataUrlToMediaRef.get(dataUrl);
  if (existingRef) {
    return existingRef;
  }

  if (dataUrl.length > MAX_TOTAL_BYTES) {
    throw new Error(
      'One selected video or audio file exceeds the ~75 MB cloud limit. Please use a shorter or 720p/1080p compressed clip.',
    );
  }

  const chunkCount = Math.ceil(dataUrl.length / CHUNK_SIZE);
  if (chunkCount > MAX_CHUNKS) {
    throw new Error(
      'One selected video or audio file exceeds the cloud chunk limit (~75 MB). Please use a smaller clip.',
    );
  }

  const mediaId = makeMediaId();
  const mediaRef = `media://${mediaId}`;
  const mediaDocPath = `${KEEPSAKE_DOC_PATH}/media/${mediaId}`;
  const metaDocRef = doc(db, 'keepsakes', KEEPSAKE_DOC_ID, 'media', mediaId);

  try {
    // Batch small assets (photos & short clips <= 6 chunks) atomically; write large media sequentially under 10MB batch cap
    if (chunkCount <= 6) {
      const batch = writeBatch(db);
      batch.set(metaDocRef, {
        ownerUid,
        mediaType,
        mimeType: parseMime(dataUrl),
        chunkCount,
        totalLength: dataUrl.length,
        createdAt: serverTimestamp(),
      });
      for (let idx = 0; idx < chunkCount; idx += 1) {
        const chunkRef = doc(
          db,
          'keepsakes',
          KEEPSAKE_DOC_ID,
          'media',
          mediaId,
          'chunks',
          String(idx),
        );
        batch.set(chunkRef, {
          ownerUid,
          index: idx,
          data: dataUrl.slice(idx * CHUNK_SIZE, (idx + 1) * CHUNK_SIZE),
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } else {
      await setDoc(metaDocRef, {
        ownerUid,
        mediaType,
        mimeType: parseMime(dataUrl),
        chunkCount,
        totalLength: dataUrl.length,
        createdAt: serverTimestamp(),
      });
      for (let i = 0; i < chunkCount; i += 5) {
        const sliceBatch = writeBatch(db);
        const batchEnd = Math.min(i + 5, chunkCount);
        for (let j = i; j < batchEnd; j++) {
          const chunkRef = doc(
            db,
            'keepsakes',
            KEEPSAKE_DOC_ID,
            'media',
            mediaId,
            'chunks',
            String(j),
          );
          sliceBatch.set(chunkRef, {
            ownerUid,
            index: j,
            data: dataUrl.slice(j * CHUNK_SIZE, (j + 1) * CHUNK_SIZE),
            createdAt: serverTimestamp(),
          });
        }
        await sliceBatch.commit();
        onChunkProgress?.(batchEnd, chunkCount);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, mediaDocPath);
  }

  memoryMediaCache.set(mediaRef, dataUrl);
  dataUrlToMediaRef.set(dataUrl, mediaRef);
  void putIdbMedia(mediaRef, dataUrl);
  return mediaRef;
}

export async function resolveMediaRefToDataUrl(refOrUrl: string | undefined): Promise<string> {
  if (!refOrUrl) return '';
  if (!isMediaRef(refOrUrl)) return refOrUrl;

  const fromMem = memoryMediaCache.get(refOrUrl);
  if (fromMem) return fromMem;

  const fromIdb = await getIdbMedia(refOrUrl);
  if (fromIdb) {
    memoryMediaCache.set(refOrUrl, fromIdb);
    dataUrlToMediaRef.set(fromIdb, refOrUrl);
    return fromIdb;
  }

  const mediaId = refOrUrl.slice('media://'.length);
  const chunksPath = `${KEEPSAKE_DOC_PATH}/media/${mediaId}/chunks`;
  try {
    const q = query(
      collection(db, 'keepsakes', KEEPSAKE_DOC_ID, 'media', mediaId, 'chunks'),
      orderBy('index', 'asc'),
      limit(MAX_CHUNKS),
    );
    const snap = await getDocs(q);
    if (snap.empty) return '';
    const pieces = [...snap.docs]
      .sort((a, b) => Number(a.data().index ?? 0) - Number(b.data().index ?? 0))
      .map((d) => {
        const val = d.data();
        return typeof val.data === 'string' ? val.data : '';
      });
    const fullDataUrl = pieces.join('');
    if (fullDataUrl) {
      memoryMediaCache.set(refOrUrl, fullDataUrl);
      dataUrlToMediaRef.set(fullDataUrl, refOrUrl);
      void putIdbMedia(refOrUrl, fullDataUrl);
    }
    return fullDataUrl;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, chunksPath);
  }
}

export async function saveKeepsakeToCloud(
  data: KeepsakeData,
  ownerUid: string,
  onProgress?: (status: string) => void,
): Promise<KeepsakeData> {
  onProgress?.('Preparing keepsake database record...');
  await ensureParentKeepsakeExists(data, ownerUid);

  const normalizeField = async (
    val: string | undefined,
    type: 'image' | 'video' | 'audio',
    label?: string,
  ): Promise<string> => {
    if (!val) return '';
    if (val.startsWith('blob:')) {
      throw new Error('One media file was not read cleanly. Please re-upload it before publishing.');
    }
    if (val.startsWith('data:')) {
      return uploadDataUrlToCloud(val, type, ownerUid, (done, total) => {
        if (label && total > 6) {
          onProgress?.(`Uploading ${label} (${done}/${total} parts)...`);
        }
      });
    }
    return val;
  };

  onProgress?.('Uploading photos, videos & music safely to cloud...');

  const [
    coverPhotoRef,
    stillLifeImageRef,
  ] = await Promise.all([
    normalizeField(data.coverPhoto, 'image'),
    normalizeField(data.stillLifeImage, 'image'),
  ]);

  const stillLifeVideoRef = await normalizeField(
    data.stillLifeVideo,
    'video',
    'letter video',
  );
  const bgAudioRef = await normalizeField(
    data.backgroundAudioUrl,
    'audio',
    'background song',
  );

  const memoriesWithRefs = await Promise.all(
    (data.memories || []).map(async (m) => ({
      ...m,
      image: await normalizeField(m.image, 'image'),
    })),
  );

  const videosWithRefs = [];
  const rawVideos = data.videos || [];
  for (let idx = 0; idx < rawVideos.length; idx++) {
    const v = rawVideos[idx];
    const posterImage = await normalizeField(v.posterImage, 'image');
    const videoDataUrl = await normalizeField(
      v.videoDataUrl,
      'video',
      `video clip ${idx + 1}`,
    );
    videosWithRefs.push({
      ...v,
      posterImage,
      videoDataUrl,
    });
  }

  const phasesWithRefs = await Promise.all(
    (data.phases || []).map(async (p, idx) => ({
      ...p,
      photo: await normalizeField(p.photo, 'image'),
      videoDataUrl: await normalizeField(
        p.videoDataUrl,
        'video',
        `phase video ${idx + 1}`,
      ),
      surprisePhoto: await normalizeField(p.surprisePhoto, 'image'),
    })),
  );

  const cloudData: KeepsakeData = {
    ...data,
    coverPhoto: coverPhotoRef,
    stillLifeImage: stillLifeImageRef,
    stillLifeVideo: stillLifeVideoRef,
    backgroundAudioUrl: bgAudioRef,
    memories: memoriesWithRefs,
    videos: videosWithRefs,
    phases: phasesWithRefs,
  };

  onProgress?.('Locking keepsake & publishing...');
  const docRef = doc(db, 'keepsakes', KEEPSAKE_DOC_ID);
  try {
    const payload = buildSanitizedFirestorePayload(cloudData, ownerUid, true, false);
    // Preserve existing ownerUid and createdAt per immutable field rules
    delete payload.ownerUid;
    await updateDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, KEEPSAKE_DOC_PATH);
  }

  return data;
}

export async function loadKeepsakeFromCloud(): Promise<{
  exists: boolean;
  ownerUid?: string;
  isPublished?: boolean;
  data: KeepsakeData | null;
}> {
  const docRef = doc(db, 'keepsakes', KEEPSAKE_DOC_ID);
  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, KEEPSAKE_DOC_PATH);
  }

  if (!snap.exists()) {
    return { exists: false, data: null };
  }

  const raw = snap.data();

  const [
    coverPhoto,
    stillLifeImage,
    stillLifeVideo,
    backgroundAudioUrl,
    memories,
    videos,
    phases,
  ] = await Promise.all([
    resolveMediaRefToDataUrl(raw.coverPhoto),
    resolveMediaRefToDataUrl(raw.stillLifeImage),
    resolveMediaRefToDataUrl(raw.stillLifeVideo),
    resolveMediaRefToDataUrl(raw.backgroundAudioUrl),
    Promise.all(
      (Array.isArray(raw.memories) ? raw.memories : DEFAULT_KEEPSAKE.memories).map(
        async (m: Record<string, unknown>, idx: number) => ({
          id: typeof m.id === 'string' ? m.id : `mem-${idx + 1}`,
          title: typeof m.title === 'string' ? m.title : '',
          dateOrPlace: typeof m.dateOrPlace === 'string' ? m.dateOrPlace : '',
          caption: typeof m.caption === 'string' ? m.caption : '',
          image: await resolveMediaRefToDataUrl(
            typeof m.image === 'string' ? m.image : '',
          ),
        }),
      ),
    ),
    Promise.all(
      (Array.isArray(raw.videos) ? raw.videos : DEFAULT_KEEPSAKE.videos).map(
        async (v: Record<string, unknown>, idx: number) => ({
          id: typeof v.id === 'string' ? v.id : `vid-${idx + 1}`,
          title: typeof v.title === 'string' ? v.title : '',
          dateOrPlace: typeof v.dateOrPlace === 'string' ? v.dateOrPlace : '',
          caption: typeof v.caption === 'string' ? v.caption : '',
          posterImage: await resolveMediaRefToDataUrl(
            typeof v.posterImage === 'string' ? v.posterImage : '',
          ),
          videoDataUrl: await resolveMediaRefToDataUrl(
            typeof v.videoDataUrl === 'string' ? v.videoDataUrl : '',
          ),
        }),
      ),
    ),
    Promise.all(
      (Array.isArray(raw.phases) ? raw.phases : DEFAULT_KEEPSAKE.phases || []).map(
        async (p: Record<string, unknown>, idx: number) => ({
          id: typeof p.id === 'string' ? p.id : `phase-${idx + 1}`,
          phaseNumber: typeof p.phaseNumber === 'string' ? p.phaseNumber : `Phase 0${idx + 1}`,
          title: typeof p.title === 'string' ? p.title : '',
          periodLabel: typeof p.periodLabel === 'string' ? p.periodLabel : '',
          story: typeof p.story === 'string' ? p.story : '',
          photo: await resolveMediaRefToDataUrl(
            typeof p.photo === 'string' ? p.photo : '',
          ),
          videoDataUrl: await resolveMediaRefToDataUrl(
            typeof p.videoDataUrl === 'string' ? p.videoDataUrl : '',
          ),
          photoCaption: typeof p.photoCaption === 'string' ? p.photoCaption : '',
          surpriseTitle: typeof p.surpriseTitle === 'string' ? p.surpriseTitle : '',
          surpriseMessage: typeof p.surpriseMessage === 'string' ? p.surpriseMessage : '',
          surprisePhoto: await resolveMediaRefToDataUrl(
            typeof p.surprisePhoto === 'string' ? p.surprisePhoto : '',
          ),
        }),
      ),
    ),
  ]);

  const hydrated: KeepsakeData = {
    ...DEFAULT_KEEPSAKE,
    friendName: typeof raw.friendName === 'string' ? raw.friendName : DEFAULT_KEEPSAKE.friendName,
    senderName: typeof raw.senderName === 'string' ? raw.senderName : DEFAULT_KEEPSAKE.senderName,
    dateLabel: typeof raw.dateLabel === 'string' ? raw.dateLabel : DEFAULT_KEEPSAKE.dateLabel,
    coverHeadline: typeof raw.coverHeadline === 'string' ? raw.coverHeadline : DEFAULT_KEEPSAKE.coverHeadline,
    coverSubtitle: typeof raw.coverSubtitle === 'string' ? raw.coverSubtitle : DEFAULT_KEEPSAKE.coverSubtitle,
    coverButtonLabel: typeof raw.coverButtonLabel === 'string' ? raw.coverButtonLabel : DEFAULT_KEEPSAKE.coverButtonLabel,
    coverPhoto,
    coverPhotoCaption: typeof raw.coverPhotoCaption === 'string' ? raw.coverPhotoCaption : DEFAULT_KEEPSAKE.coverPhotoCaption,
    letterGreeting: typeof raw.letterGreeting === 'string' ? raw.letterGreeting : DEFAULT_KEEPSAKE.letterGreeting,
    letterParagraphs: Array.isArray(raw.letterParagraphs)
      ? raw.letterParagraphs
      : DEFAULT_KEEPSAKE.letterParagraphs,
    letterPullQuote: typeof raw.letterPullQuote === 'string' ? raw.letterPullQuote : DEFAULT_KEEPSAKE.letterPullQuote,
    letterClosing: typeof raw.letterClosing === 'string' ? raw.letterClosing : DEFAULT_KEEPSAKE.letterClosing,
    stillLifeImage,
    stillLifeVideo,
    backgroundAudioUrl,
    backgroundAudioName: typeof raw.backgroundAudioName === 'string' ? raw.backgroundAudioName : '',
    defaultSoundMood: validSoundMood(raw.defaultSoundMood),
    videoTitle: typeof raw.videoTitle === 'string' ? raw.videoTitle : DEFAULT_KEEPSAKE.videoTitle,
    videoCaption: typeof raw.videoCaption === 'string' ? raw.videoCaption : DEFAULT_KEEPSAKE.videoCaption,
    videoDataUrl: '',
    scrapbookButtonLabel:
      typeof raw.scrapbookButtonLabel === 'string'
        ? raw.scrapbookButtonLabel
        : DEFAULT_KEEPSAKE.scrapbookButtonLabel,
    scrapbookQuote: typeof raw.scrapbookQuote === 'string' ? raw.scrapbookQuote : DEFAULT_KEEPSAKE.scrapbookQuote,
    stickerQuestion: typeof raw.stickerQuestion === 'string' ? raw.stickerQuestion : DEFAULT_KEEPSAKE.stickerQuestion,
    stickerSubtext: typeof raw.stickerSubtext === 'string' ? raw.stickerSubtext : DEFAULT_KEEPSAKE.stickerSubtext,
    closingQuestionLabel:
      typeof raw.closingQuestionLabel === 'string'
        ? raw.closingQuestionLabel
        : DEFAULT_KEEPSAKE.closingQuestionLabel,
    closingQuestion:
      typeof raw.closingQuestion === 'string'
        ? raw.closingQuestion
        : DEFAULT_KEEPSAKE.closingQuestion,
    phasesTitle: typeof raw.phasesTitle === 'string' ? raw.phasesTitle : DEFAULT_KEEPSAKE.phasesTitle,
    phasesSubtitle: typeof raw.phasesSubtitle === 'string' ? raw.phasesSubtitle : DEFAULT_KEEPSAKE.phasesSubtitle,
    openWhenNotesEyebrow:
      typeof raw.openWhenNotesEyebrow === 'string'
        ? raw.openWhenNotesEyebrow
        : DEFAULT_KEEPSAKE.openWhenNotesEyebrow,
    openWhenNotesTitle:
      typeof raw.openWhenNotesTitle === 'string'
        ? raw.openWhenNotesTitle
        : DEFAULT_KEEPSAKE.openWhenNotesTitle,
    memories,
    videos,
    phases,
    openWhenNotes: Array.isArray(raw.openWhenNotes)
      ? raw.openWhenNotes
      : DEFAULT_KEEPSAKE.openWhenNotes,
  };

  return {
    exists: true,
    ownerUid: typeof raw.ownerUid === 'string' ? raw.ownerUid : undefined,
    isPublished: raw.isPublished === true,
    data: hydrated,
  };
}

export interface VisitorLogItem {
  visitorUid: string;
  displayName: string;
  email: string;
  visitCount: number;
  firstSeenAtMs: number;
  lastSeenAtMs: number;
}

function timestampToMs(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export async function recordVisitorCheckIn(user: User): Promise<void> {
  if (!user.emailVerified || !user.email || isVerifiedCreator(user)) {
    return;
  }

  const visitorPath = `${KEEPSAKE_DOC_PATH}/visitors/${user.uid}`;
  const visitorRef = doc(db, 'keepsakes', KEEPSAKE_DOC_ID, 'visitors', user.uid);
  const safeName = clampStr(
    user.displayName?.trim() || user.email.split('@')[0] || 'Friend',
    120,
  );
  const safeEmail = clampStr(user.email, 160);

  let existingSnap;
  try {
    existingSnap = await getDoc(visitorRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, visitorPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(visitorRef, {
        visitorUid: user.uid,
        displayName: safeName,
        email: safeEmail,
        visitCount: 1,
        firstSeenAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, visitorPath);
    }
    return;
  }

  const rawData = existingSnap.data();
  const prevCount =
    typeof rawData?.visitCount === 'number' && rawData.visitCount >= 1
      ? Math.min(rawData.visitCount, 9999)
      : 1;

  try {
    await updateDoc(visitorRef, {
      displayName: safeName,
      email: safeEmail,
      visitCount: prevCount + 1,
      lastSeenAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, visitorPath);
  }
}

export async function loadVisitorLogs(): Promise<VisitorLogItem[]> {
  const visitorsPath = `${KEEPSAKE_DOC_PATH}/visitors`;
  try {
    const q = query(
      collection(db, 'keepsakes', KEEPSAKE_DOC_ID, 'visitors'),
      orderBy('lastSeenAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const raw = docSnap.data();
      return {
        visitorUid:
          typeof raw.visitorUid === 'string' ? raw.visitorUid : docSnap.id,
        displayName:
          typeof raw.displayName === 'string' ? raw.displayName : 'Friend',
        email: typeof raw.email === 'string' ? raw.email : '',
        visitCount:
          typeof raw.visitCount === 'number' ? raw.visitCount : 1,
        firstSeenAtMs: timestampToMs(raw.firstSeenAt),
        lastSeenAtMs: timestampToMs(raw.lastSeenAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, visitorsPath);
  }
}

export async function deleteVisitorLog(visitorUid: string): Promise<void> {
  const visitorPath = `${KEEPSAKE_DOC_PATH}/visitors/${visitorUid}`;
  try {
    await deleteDoc(doc(db, 'keepsakes', KEEPSAKE_DOC_ID, 'visitors', visitorUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, visitorPath);
  }
}
