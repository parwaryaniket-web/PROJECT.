import type { User } from 'firebase/auth';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { auth, isVerifiedCreator } from '../firebase';
import { DEFAULT_KEEPSAKE } from '../data/defaultKeepsake';
import { KeepsakeData, KeepsakeQuestionAnswer } from '../types/keepsake';
import { MAX_CLOUD_MEDIA_BYTES } from '../utils/keepsakeHelpers';

const KEEPSAKE_ID = 'shared';
const MEDIA_BUCKET = 'keepsake-media';
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7;
const uploadedMediaCache = new Map<string, string>();
const STORAGE_REF_PREFIX = 'supabase-media://';

export interface VisitorLogItem {
  visitorUid: string;
  displayName: string;
  email: string;
  visitCount: number;
  firstSeenAtMs: number;
  lastSeenAtMs: number;
  questionAnswer: KeepsakeQuestionAnswer | null;
}

interface KeepsakeRecord {
  id: string;
  owner_uid: string;
  is_published: boolean;
  payload: Partial<KeepsakeData>;
}

interface VisitorRecord {
  visitor_uid: string;
  display_name: string;
  email: string;
  visit_count: number;
  first_seen_at: string;
  last_seen_at: string;
  question_answer: KeepsakeQuestionAnswer | null;
}

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_SUPABASE_URL &&
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  );
}

function getSupabaseClient(): SupabaseClient {
  if (client) return client;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the deployment environment.',
    );
  }

  client = createClient(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    accessToken: async () => auth.currentUser?.getIdToken() ?? null,
  });
  return client;
}

async function uploadMedia(
  value: string | undefined,
  ownerUid: string,
  onProgress: (status: string) => void,
  label: string,
): Promise<string> {
  if (!value) return '';
  if (value.startsWith('https://')) {
    try {
      const parsed = new URL(value);
      const signedPathPrefix = `/storage/v1/object/sign/${MEDIA_BUCKET}/`;
      if (parsed.pathname.startsWith(signedPathPrefix)) {
        return `${STORAGE_REF_PREFIX}${decodeURIComponent(
          parsed.pathname.slice(signedPathPrefix.length),
        )}`;
      }
    } catch {
      return value;
    }
    return value;
  }
  if (!value.startsWith('data:')) return value;
  const cachedRef = uploadedMediaCache.get(value);
  if (cachedRef) return cachedRef;

  const response = await fetch(value);
  if (!response.ok) {
    throw new Error(`Could not prepare ${label} for Supabase Storage.`);
  }
  const blob = await response.blob();
  if (blob.size > MAX_CLOUD_MEDIA_BYTES) {
    throw new Error(
      `${label} exceeds the 72 MB limit. Use a smaller file or a public HTTPS video URL.`,
    );
  }

  onProgress(`Uploading ${label} to Supabase Storage...`);
  const mimeType = blob.type || 'application/octet-stream';
  const extension =
    mimeType.split('/')[1]?.split(';')[0]?.replace(/[^a-z0-9]/gi, '') || 'bin';
  const path = `${ownerUid}/${crypto.randomUUID()}.${extension}`;
  const supabase = getSupabaseClient();
  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, blob, { contentType: mimeType, upsert: false });
  if (uploadError) {
    throw new Error(`Could not upload ${label}: ${uploadError.message}`);
  }

  const storageRef = `${STORAGE_REF_PREFIX}${path}`;
  uploadedMediaCache.set(value, storageRef);
  return storageRef;
}

async function prepareKeepsakeForCloud(
  data: KeepsakeData,
  ownerUid: string,
  onProgress: (status: string) => void,
): Promise<KeepsakeData> {
  const coverPhoto = await uploadMedia(data.coverPhoto, ownerUid, onProgress, 'cover photo');
  const stillLifeImage = await uploadMedia(
    data.stillLifeImage,
    ownerUid,
    onProgress,
    'letter photo',
  );
  const stillLifeVideo = await uploadMedia(
    data.stillLifeVideo,
    ownerUid,
    onProgress,
    'letter video',
  );
  const backgroundAudioUrl = await uploadMedia(
    data.backgroundAudioUrl,
    ownerUid,
    onProgress,
    'background audio',
  );

  const memories = [];
  for (let index = 0; index < data.memories.length; index += 1) {
    const memory = data.memories[index];
    memories.push({
      ...memory,
      image: await uploadMedia(
        memory.image,
        ownerUid,
        onProgress,
        `photo ${index + 1}`,
      ),
      videoDataUrl: await uploadMedia(
        memory.videoDataUrl,
        ownerUid,
        onProgress,
        `photo memory video ${index + 1}`,
      ),
    });
  }

  const videos = [];
  for (let index = 0; index < data.videos.length; index += 1) {
    const video = data.videos[index];
    videos.push({
      ...video,
      posterImage: await uploadMedia(
        video.posterImage,
        ownerUid,
        onProgress,
        `video cover ${index + 1}`,
      ),
      videoDataUrl: await uploadMedia(
        video.videoDataUrl,
        ownerUid,
        onProgress,
        `video ${index + 1}`,
      ),
    });
  }

  const phases = [];
  for (let index = 0; index < (data.phases || []).length; index += 1) {
    const phase = data.phases![index];
    phases.push({
      ...phase,
      photo: await uploadMedia(
        phase.photo,
        ownerUid,
        onProgress,
        `phase ${index + 1} photo`,
      ),
      videoDataUrl: await uploadMedia(
        phase.videoDataUrl,
        ownerUid,
        onProgress,
        `phase ${index + 1} video`,
      ),
      surprisePhoto: await uploadMedia(
        phase.surprisePhoto,
        ownerUid,
        onProgress,
        `phase ${index + 1} surprise photo`,
      ),
    });
  }

  return {
    ...data,
    coverPhoto,
    stillLifeImage,
    stillLifeVideo,
    backgroundAudioUrl,
    memories,
    videos,
    phases,
  };
}

async function resolveStoredMedia(value: string | undefined): Promise<string> {
  if (!value?.startsWith(STORAGE_REF_PREFIX)) return value || '';
  const path = value.slice(STORAGE_REF_PREFIX.length);
  const { data, error } = await getSupabaseClient()
    .storage.from(MEDIA_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  if (error) {
    throw new Error(`Could not load keepsake media: ${error.message}`);
  }
  return data.signedUrl;
}

async function hydrateKeepsake(
  payload: Partial<KeepsakeData>,
): Promise<KeepsakeData> {
  const fallback = {
    ...DEFAULT_KEEPSAKE,
    ...payload,
    letterParagraphs:
      Array.isArray(payload.letterParagraphs) && payload.letterParagraphs.length > 0
        ? payload.letterParagraphs
        : DEFAULT_KEEPSAKE.letterParagraphs,
    memories: Array.isArray(payload.memories)
      ? payload.memories
      : DEFAULT_KEEPSAKE.memories,
    videos: Array.isArray(payload.videos) ? payload.videos : DEFAULT_KEEPSAKE.videos,
    phases: Array.isArray(payload.phases) ? payload.phases : DEFAULT_KEEPSAKE.phases,
    openWhenNotes:
      Array.isArray(payload.openWhenNotes) && payload.openWhenNotes.length > 0
        ? payload.openWhenNotes
        : DEFAULT_KEEPSAKE.openWhenNotes,
  };

  const [coverPhoto, stillLifeImage, stillLifeVideo, backgroundAudioUrl] =
    await Promise.all([
      resolveStoredMedia(fallback.coverPhoto),
      resolveStoredMedia(fallback.stillLifeImage),
      resolveStoredMedia(fallback.stillLifeVideo),
      resolveStoredMedia(fallback.backgroundAudioUrl),
    ]);
  const memories = await Promise.all(
    fallback.memories.map(async (memory) => ({
      ...memory,
      image: await resolveStoredMedia(memory.image),
      videoDataUrl: await resolveStoredMedia(memory.videoDataUrl),
    })),
  );
  const videos = await Promise.all(
    fallback.videos.map(async (video) => ({
      ...video,
      posterImage: await resolveStoredMedia(video.posterImage),
      videoDataUrl: await resolveStoredMedia(video.videoDataUrl),
    })),
  );
  const phases = await Promise.all(
    (fallback.phases || []).map(async (phase) => ({
      ...phase,
      photo: await resolveStoredMedia(phase.photo),
      videoDataUrl: await resolveStoredMedia(phase.videoDataUrl),
      surprisePhoto: await resolveStoredMedia(phase.surprisePhoto),
    })),
  );

  return {
    ...fallback,
    coverPhoto,
    stillLifeImage,
    stillLifeVideo,
    backgroundAudioUrl,
    memories,
    videos,
    phases,
  };
}

export async function loadKeepsakeFromSupabase(): Promise<{
  exists: boolean;
  ownerUid?: string;
  isPublished?: boolean;
  data: KeepsakeData | null;
}> {
  const { data: record, error } = await getSupabaseClient()
    .from('keepsakes')
    .select('owner_uid, is_published, payload')
    .eq('id', KEEPSAKE_ID)
    .maybeSingle();
  if (error) throw new Error(`Could not load keepsake from Supabase: ${error.message}`);
  if (!record) return { exists: false, data: null };

  const saved = record as Pick<KeepsakeRecord, 'owner_uid' | 'is_published' | 'payload'>;
  return {
    exists: true,
    ownerUid: saved.owner_uid,
    isPublished: saved.is_published,
    data: await hydrateKeepsake(saved.payload),
  };
}

export async function saveKeepsakeToSupabase(
  data: KeepsakeData,
  ownerUid: string,
  onProgress?: (status: string) => void,
): Promise<KeepsakeData> {
  if (!auth.currentUser || auth.currentUser.uid !== ownerUid || !isVerifiedCreator(auth.currentUser)) {
    throw new Error('Sign in with the verified creator account before publishing.');
  }

  const progress = onProgress || (() => {});
  const prepared = await prepareKeepsakeForCloud(data, ownerUid, progress);
  progress('Saving keepsake details to Supabase...');

  const { error } = await getSupabaseClient().from('keepsakes').upsert(
    {
      id: KEEPSAKE_ID,
      owner_uid: ownerUid,
      is_published: true,
      payload: prepared,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );
  if (error) throw new Error(`Could not save keepsake to Supabase: ${error.message}`);
  return hydrateKeepsake(prepared);
}

export async function recordVisitorCheckIn(
  user: User,
): Promise<KeepsakeQuestionAnswer | null> {
  if (!user.emailVerified || !user.email || isVerifiedCreator(user)) return null;

  const supabase = getSupabaseClient();
  const { data: existing, error: readError } = await supabase
    .from('keepsake_visitors')
    .select('visit_count, first_seen_at, question_answer')
    .eq('visitor_uid', user.uid)
    .maybeSingle();
  if (readError) {
    throw new Error(`Could not check visitor record: ${readError.message}`);
  }

  const now = new Date().toISOString();
  const name = user.displayName?.trim() || user.email.split('@')[0] || 'Friend';
  const record: VisitorRecord = {
    visitor_uid: user.uid,
    display_name: name.slice(0, 120),
    email: user.email.slice(0, 160),
    visit_count: existing ? Math.min(existing.visit_count + 1, 10000) : 1,
    first_seen_at: existing?.first_seen_at || now,
    last_seen_at: now,
    question_answer:
      existing?.question_answer === 'yes' || existing?.question_answer === 'no'
        ? existing.question_answer
        : null,
  };
  const { error } = await supabase
    .from('keepsake_visitors')
    .upsert(record, { onConflict: 'visitor_uid' });
  if (error) throw new Error(`Could not save visitor check-in: ${error.message}`);
  return record.question_answer;
}

export async function submitVisitorQuestionAnswer(
  user: User,
  answer: KeepsakeQuestionAnswer,
): Promise<void> {
  if (!user.emailVerified || !user.email || isVerifiedCreator(user)) {
    throw new Error('Sign in as a verified visitor before sending an answer.');
  }

  const { data, error } = await getSupabaseClient()
    .from('keepsake_visitors')
    .update({ question_answer: answer })
    .eq('visitor_uid', user.uid)
    .select('visitor_uid')
    .maybeSingle();
  if (error) throw new Error(`Could not save your answer: ${error.message}`);
  if (!data) {
    throw new Error('Your visitor record is not ready yet. Refresh the page and try again.');
  }
}

export async function loadVisitorLogs(): Promise<VisitorLogItem[]> {
  const { data, error } = await getSupabaseClient()
    .from('keepsake_visitors')
    .select('visitor_uid, display_name, email, visit_count, first_seen_at, last_seen_at, question_answer')
    .order('last_seen_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(`Could not load visitor logs: ${error.message}`);

  return (data as VisitorRecord[]).map((visitor) => ({
    visitorUid: visitor.visitor_uid,
    displayName: visitor.display_name,
    email: visitor.email,
    visitCount: visitor.visit_count,
    firstSeenAtMs: Date.parse(visitor.first_seen_at),
    lastSeenAtMs: Date.parse(visitor.last_seen_at),
    questionAnswer:
      visitor.question_answer === 'yes' || visitor.question_answer === 'no'
        ? visitor.question_answer
        : null,
  }));
}

export async function deleteVisitorLog(visitorUid: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from('keepsake_visitors')
    .delete()
    .eq('visitor_uid', visitorUid);
  if (error) throw new Error(`Could not delete visitor log: ${error.message}`);
}
