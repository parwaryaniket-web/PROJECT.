import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import { CloudUpload, Gift, Sparkles } from 'lucide-react';
import { BottomControlDock } from './components/BottomControlDock';
import { CoverTemplate, CoverTransitionStage } from './components/CoverTemplate';
import { CuteStickerPrompt } from './components/CuteStickerPrompt';
import { KeepsakeLoginGate } from './components/KeepsakeLoginGate';
import { KeepsakeNextPage } from './components/KeepsakeNextPage';
import { EditorTab, PersonalizeDrawer } from './components/PersonalizeDrawer';
import { OpeningState, ThreeBackground } from './components/ThreeBackground';
import { TopBar } from './components/TopBar';
import { DEFAULT_KEEPSAKE } from './data/defaultKeepsake';
import { auth, googleProvider, isVerifiedCreator } from './firebase';
import { loadKeepsakeFromCloud } from './services/keepsakeCloud';
import {
  deleteVisitorLog,
  isSupabaseConfigured,
  loadKeepsakeFromSupabase,
  loadVisitorLogs,
  recordVisitorCheckIn,
  saveKeepsakeToSupabase,
  submitVisitorQuestionAnswer,
} from './services/supabaseKeepsake';
import type { VisitorLogItem } from './services/supabaseKeepsake';
import {
  KeepsakeData,
  KeepsakePage,
  KeepsakeQuestionAnswer,
} from './types/keepsake';
import {
  loadSavedKeepsake,
  readMediaFileAsDataUrl,
  saveKeepsake,
} from './utils/keepsakeHelpers';
import { MusicMood, romanticAudio } from './utils/romanticAudio';

export default function App() {
  const [keepsake, setKeepsake] = useState<KeepsakeData>(() =>
    loadSavedKeepsake(DEFAULT_KEEPSAKE),
  );
  const [activePage, setActivePage] = useState<KeepsakePage>('cover');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<EditorTab>('cover');

  // Cute Sticker Yes/No Prompt & Cover Gate -> Sealed Envelope States
  const [isStickerPromptOpen, setIsStickerPromptOpen] = useState(false);
  const [coverStage, setCoverStage] = useState<CoverTransitionStage>('idle');
  const pendingActionRef = useRef<(() => void) | null>(null);
  const pendingSectionIdRef = useRef<string | undefined>(undefined);
  const gateTimerRef = useRef<number | null>(null);

  // 3D Scene & Tap-to-Open Gift Box States
  const [openingState, setOpeningState] = useState<OpeningState>('waiting_tap');
  const [burstKey, setBurstKey] = useState(0);
  const transitionTimerRef = useRef<number | null>(null);

  // Auth & Cloud Persistence States
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [hasPublishedCloudCopy, setHasPublishedCloudCopy] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSavingToCloud, setIsSavingToCloud] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<string | null>(null);
  const [visitorLogs, setVisitorLogs] = useState<VisitorLogItem[]>([]);
  const [isLoadingVisitors, setIsLoadingVisitors] = useState(false);
  const [closingQuestionAnswer, setClosingQuestionAnswer] =
    useState<KeepsakeQuestionAnswer | null>(null);
  const hasUnsavedChangesRef = useRef(false);
  const recordedVisitUidRef = useRef<string | null>(null);

  const isOwner = authReady && isVerifiedCreator(currentUser);
  const isAuthenticatedVerified = Boolean(
    authReady && currentUser && currentUser.emailVerified,
  );

  // Romantic Background Music States
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [musicMood, setMusicMood] = useState<MusicMood>(() =>
    keepsake.backgroundAudioUrl
      ? 'custom'
      : keepsake.defaultSoundMood && keepsake.defaultSoundMood !== 'custom'
        ? keepsake.defaultSoundMood
        : 'tu-jaane-na',
  );
  const playingVideosRef = useRef(new Set<HTMLVideoElement>());
  const resumeMusicAfterVideoRef = useRef(false);

  useEffect(() => {
    hasUnsavedChangesRef.current = hasUnsavedChanges;
  }, [hasUnsavedChanges]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (authReady && !isOwner && isDrawerOpen) {
      setIsDrawerOpen(false);
    }
  }, [authReady, isOwner, isDrawerOpen]);

  const refreshVisitorLogs = useCallback(async () => {
    if (!isOwner) return;
    setIsLoadingVisitors(true);
    try {
      const logs = await loadVisitorLogs();
      setVisitorLogs(logs);
    } catch {
      // Keep existing logs list if refresh fails transiently
    } finally {
      setIsLoadingVisitors(false);
    }
  }, [isOwner]);

  useEffect(() => {
    if (!isAuthenticatedVerified || !currentUser) return;
    let active = true;
    void (async () => {
      try {
        let res: Awaited<ReturnType<typeof loadKeepsakeFromSupabase>>;
        if (isSupabaseConfigured()) {
          try {
            res = await loadKeepsakeFromSupabase();
          } catch (error) {
            setCloudStatus(
              error instanceof Error
                ? `Supabase setup issue: ${error.message}`
                : 'Could not connect to Supabase.',
            );
            res = await loadKeepsakeFromCloud();
          }
          if (!res.exists) {
            const legacyRes = await loadKeepsakeFromCloud();
            if (legacyRes.exists) res = legacyRes;
          }
        } else {
          res = await loadKeepsakeFromCloud();
        }
        if (!active) return;
        if (res.exists && res.data) {
          setHasPublishedCloudCopy(true);
          if (!isOwner || !hasUnsavedChangesRef.current) {
            setKeepsake(res.data);
            setHasUnsavedChanges(false);
          }
          if (
            res.isPublished &&
            !isOwner &&
            recordedVisitUidRef.current !== currentUser.uid
          ) {
            recordedVisitUidRef.current = currentUser.uid;
            void recordVisitorCheckIn(currentUser)
              .then(setClosingQuestionAnswer)
              .catch(() => {
                recordedVisitUidRef.current = null;
              });
          }
        }
        if (isOwner) {
          void refreshVisitorLogs();
        }
      } catch {
        if (active && isOwner) {
          setCloudStatus(
            'Could not load cloud data. Check the Supabase setup and sign-in, then refresh.',
          );
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthenticatedVerified, currentUser, isOwner, refreshVisitorLogs]);

  useEffect(() => {
    if (isOwner) {
      saveKeepsake(keepsake);
    }
  }, [keepsake, isOwner]);

  useEffect(() => {
    romanticAudio.setCustomAudioUrl(keepsake.backgroundAudioUrl || '');
    if (keepsake.backgroundAudioUrl) {
      setMusicMood('custom');
      romanticAudio.setMood('custom');
    } else if (musicMood === 'custom') {
      const fallbackMood =
        keepsake.defaultSoundMood && keepsake.defaultSoundMood !== 'custom'
          ? keepsake.defaultSoundMood
          : 'tu-jaane-na';
      setMusicMood(fallbackMood);
      romanticAudio.setMood(fallbackMood);
    }
  }, [keepsake.backgroundAudioUrl]);

  useEffect(() => {
    if (
      keepsake.defaultSoundMood &&
      keepsake.defaultSoundMood !== 'custom' &&
      !keepsake.backgroundAudioUrl
    ) {
      setMusicMood(keepsake.defaultSoundMood);
      romanticAudio.setMood(keepsake.defaultSoundMood);
      if (keepsake.defaultSoundMood === 'none') {
        setIsMusicPlaying(false);
      }
    }
  }, [keepsake.defaultSoundMood, keepsake.backgroundAudioUrl]);

  useEffect(() => {
    const trackedVideos = playingVideosRef.current;

    const resumeMusicIfVideoPlaybackEnded = () => {
      if (trackedVideos.size > 0 || !resumeMusicAfterVideoRef.current) return;
      resumeMusicAfterVideoRef.current = false;
      setIsMusicPlaying(romanticAudio.resume());
    };

    const untrackVideo = (video: HTMLVideoElement) => {
      if (!trackedVideos.delete(video)) return;
      video.removeEventListener('pause', handleVideoStopped);
      video.removeEventListener('ended', handleVideoStopped);
      resumeMusicIfVideoPlaybackEnded();
    };

    const handleVideoStopped = (event: Event) => {
      if (event.currentTarget instanceof HTMLVideoElement) {
        untrackVideo(event.currentTarget);
      }
    };

    const trackVideo = (video: HTMLVideoElement) => {
      if (!video.controls || video.muted || trackedVideos.has(video)) return;

      const isFirstVideo = trackedVideos.size === 0;
      trackedVideos.add(video);
      video.addEventListener('pause', handleVideoStopped);
      video.addEventListener('ended', handleVideoStopped);

      if (isFirstVideo) {
        resumeMusicAfterVideoRef.current = romanticAudio.getIsPlaying();
        if (resumeMusicAfterVideoRef.current) {
          romanticAudio.pause();
          setIsMusicPlaying(false);
        }
      }
    };

    const handleVideoPlay = (event: Event) => {
      if (event.target instanceof HTMLVideoElement) {
        trackVideo(event.target);
      }
    };

    const handleVideoVolumeChange = (event: Event) => {
      if (!(event.target instanceof HTMLVideoElement)) return;
      const video = event.target;
      if (video.paused || video.muted) {
        untrackVideo(video);
      } else {
        trackVideo(video);
      }
    };

    document.addEventListener('play', handleVideoPlay, true);
    document.addEventListener('volumechange', handleVideoVolumeChange, true);
    const observer = new MutationObserver(() => {
      trackedVideos.forEach((video) => {
        if (!video.isConnected || video.paused || video.muted) {
          untrackVideo(video);
        }
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      document.removeEventListener('play', handleVideoPlay, true);
      document.removeEventListener('volumechange', handleVideoVolumeChange, true);
      trackedVideos.forEach((video) => {
        video.removeEventListener('pause', handleVideoStopped);
        video.removeEventListener('ended', handleVideoStopped);
      });
      trackedVideos.clear();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      if (gateTimerRef.current !== null) {
        window.clearTimeout(gateTimerRef.current);
      }
    };
  }, []);

  const handleTapGiftBoxToOpen = () => {
    if (openingState !== 'waiting_tap') return;

    if (!isMusicPlaying) {
      const started = romanticAudio.start();
      if (started) setIsMusicPlaying(true);
    }
    romanticAudio.playHeartChime();

    setOpeningState('box_opening');
    setActivePage('cover');

    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = window.setTimeout(() => {
      setOpeningState('settled');
    }, 1500);
  };

  const handleSkipOpening = () => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    setActivePage('cover');
    setOpeningState('settled');
  };

  const clearGateTimer = () => {
    if (gateTimerRef.current !== null) {
      window.clearTimeout(gateTimerRef.current);
      gateTimerRef.current = null;
    }
  };

  const navigateImmediately = (page: KeepsakePage, sectionId?: string) => {
    clearGateTimer();
    setCoverStage('idle');
    setActivePage(page);
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 150);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openLetterWithGate = (sectionId?: string) => {
    if (activePage !== 'cover') {
      navigateImmediately('letter', sectionId);
      return;
    }
    clearGateTimer();
    pendingSectionIdRef.current = sectionId;
    setCoverStage('gate_opening');
    const reducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    gateTimerRef.current = window.setTimeout(
      () => {
        setCoverStage('envelope_waiting');
      },
      reducedMotion ? 140 : 1850,
    );
  };

  const handleTapEnvelope = () => {
    if (coverStage !== 'envelope_waiting') return;
    clearGateTimer();

    if (!isMusicPlaying) {
      const started = romanticAudio.start();
      if (started) setIsMusicPlaying(true);
    }
    romanticAudio.playHeartChime();
    setBurstKey((k) => k + 1);
    setCoverStage('envelope_opening');

    const reducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const targetSection = pendingSectionIdRef.current;

    gateTimerRef.current = window.setTimeout(
      () => {
        setCoverStage('idle');
        navigateImmediately('letter', targetSection);
      },
      reducedMotion ? 160 : 1450,
    );
  };

  const requestWithStickerPrompt = (action: () => void) => {
    if (coverStage !== 'idle') return;
    pendingActionRef.current = action;
    setIsStickerPromptOpen(true);
  };

  const handleConfirmStickerPrompt = () => {
    setIsStickerPromptOpen(false);
    if (!isMusicPlaying) {
      const started = romanticAudio.start();
      if (started) setIsMusicPlaying(true);
    }
    romanticAudio.playHeartChime();
    setBurstKey((k) => k + 1);

    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    action?.();
  };

  const handleCloseStickerPrompt = () => {
    setIsStickerPromptOpen(false);
    pendingActionRef.current = null;
  };

  const handleNavigate = (page: KeepsakePage, sectionId?: string) => {
    if (page === 'letter') {
      requestWithStickerPrompt(() => openLetterWithGate(sectionId));
      return;
    }
    navigateImmediately(page, sectionId);
  };

  const handleOpenNextPage = () => {
    requestWithStickerPrompt(() => openLetterWithGate('letter-top'));
  };

  const applyOwnerKeepsakeUpdate = useCallback(
    (updater: KeepsakeData | ((prev: KeepsakeData) => KeepsakeData)) => {
      if (!isOwner) return;
      setKeepsake(updater);
      setHasUnsavedChanges(true);
      setCloudStatus(null);
    },
    [isOwner],
  );

  const handleToggleMusic = () => {
    if (playingVideosRef.current.size > 0) return;
    if (musicMood === 'none') {
      const nextMood: MusicMood = keepsake.backgroundAudioUrl ? 'custom' : 'tu-jaane-na';
      setMusicMood(nextMood);
      romanticAudio.setMood(nextMood);
      if (isOwner) {
        applyOwnerKeepsakeUpdate((prev) => ({
          ...prev,
          defaultSoundMood: nextMood,
        }));
      }
      const started = romanticAudio.start();
      setIsMusicPlaying(started);
      return;
    }
    const playing = romanticAudio.toggle();
    setIsMusicPlaying(playing);
  };

  const handleChangeMood = (mood: MusicMood) => {
    setMusicMood(mood);
    romanticAudio.setMood(mood);
    if (mood === 'none') {
      romanticAudio.stop();
      setIsMusicPlaying(false);
      if (isOwner) {
        applyOwnerKeepsakeUpdate((prev) => ({ ...prev, defaultSoundMood: 'none' }));
      }
      return;
    }
    if (mood !== 'custom' && isOwner) {
      applyOwnerKeepsakeUpdate((prev) => ({ ...prev, defaultSoundMood: mood }));
    }
    if (!isMusicPlaying && playingVideosRef.current.size === 0) {
      const started = romanticAudio.start();
      if (started) setIsMusicPlaying(true);
    }
  };

  const handleSelectCustomAudio = async (file: File) => {
    if (!isOwner) return;
    const isAudio =
      file.type.startsWith('audio/') ||
      /\.(mp3|m4a|wav|ogg|aac)$/i.test(file.name);
    if (!isAudio) return;
    try {
      const dataUrl = await readMediaFileAsDataUrl(file);
      romanticAudio.setCustomAudioUrl(dataUrl);
      romanticAudio.setMood('custom');
      setMusicMood('custom');
      applyOwnerKeepsakeUpdate((prev) => ({
        ...prev,
        backgroundAudioUrl: dataUrl,
        backgroundAudioName: file.name,
        defaultSoundMood: 'custom',
      }));
      const started =
        playingVideosRef.current.size === 0 && romanticAudio.start();
      if (started) setIsMusicPlaying(true);
    } catch (err) {
      setCloudStatus(
        err instanceof Error ? err.message : 'Could not read selected audio file.',
      );
    }
  };

  const handleRemoveCustomAudio = () => {
    if (!isOwner) return;
    romanticAudio.setCustomAudioUrl('');
    romanticAudio.setMood('tu-jaane-na');
    setMusicMood('tu-jaane-na');
    applyOwnerKeepsakeUpdate((prev) => ({
      ...prev,
      backgroundAudioUrl: '',
      backgroundAudioName: '',
      defaultSoundMood: 'tu-jaane-na',
    }));
  };

  const handleDisableSound = () => {
    if (!isOwner) return;
    romanticAudio.setCustomAudioUrl('');
    romanticAudio.setMood('none');
    romanticAudio.stop();
    setMusicMood('none');
    setIsMusicPlaying(false);
    applyOwnerKeepsakeUpdate((prev) => ({
      ...prev,
      backgroundAudioUrl: '',
      backgroundAudioName: '',
      defaultSoundMood: 'none',
    }));
  };

  const handleLoginGateSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        setAuthError(
          'Please sign in with a verified Google account to open this keepsake.',
        );
      }
    } catch {
      setAuthError(
        'Sign-in was cancelled or blocked. Please allow pop-ups and try again.',
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignInCreator = async () => {
    setCloudStatus(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isVerifiedCreator(cred.user)) {
        setCloudStatus('Signed in, but only the creator account can unlock edits.');
      }
    } catch {
      setCloudStatus('Sign-in was cancelled or blocked. Please try again.');
    }
  };

  const handleSignOutCreator = async () => {
    setIsDrawerOpen(false);
    setCloudStatus(null);
    setAuthError(null);
    setHasUnsavedChanges(false);
    hasUnsavedChangesRef.current = false;
    recordedVisitUidRef.current = null;
    setVisitorLogs([]);
    setClosingQuestionAnswer(null);
    romanticAudio.stop();
    setIsMusicPlaying(false);
    setCoverStage('idle');
    setActivePage('cover');
    setOpeningState('waiting_tap');
    await signOut(auth);
  };

  const handleDeleteVisitor = async (visitorUid: string) => {
    if (!isOwner) return;
    try {
      await deleteVisitorLog(visitorUid);
      setVisitorLogs((prev) => prev.filter((item) => item.visitorUid !== visitorUid));
    } catch {
      setCloudStatus('Could not remove that visitor entry.');
    }
  };

  const handleSubmitClosingQuestionAnswer = async (
    answer: KeepsakeQuestionAnswer,
  ) => {
    if (!currentUser || isOwner) {
      throw new Error('Sign in as a visitor to send an answer.');
    }
    await submitVisitorQuestionAnswer(currentUser, answer);
    setClosingQuestionAnswer(answer);
  };

  const handleSaveToCloud = async () => {
    if (!isOwner || !currentUser || isSavingToCloud) return;
    setIsSavingToCloud(true);
    setCloudStatus('Saving keepsake to database...');
    try {
      const savedKeepsake = await saveKeepsakeToSupabase(
        keepsake,
        currentUser.uid,
        (msg) => {
          setCloudStatus(msg);
        },
      );
      setKeepsake(savedKeepsake);
      setHasPublishedCloudCopy(true);
      setHasUnsavedChanges(false);
      setCloudStatus('Saved & locked in cloud! Ready to share with your friend.');
    } catch (err) {
      setCloudStatus(
        err instanceof Error
          ? err.message
          : 'Could not save keepsake to cloud. Please try again.',
      );
    } finally {
      setIsSavingToCloud(false);
    }
  };

  const handleSendHeartsBurst = () => {
    setBurstKey((k) => k + 1);
    romanticAudio.playHeartChime();
  };

  const handleReplayOpening = () => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    clearGateTimer();
    setCoverStage('idle');
    setActivePage('cover');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setOpeningState('waiting_tap');
  };

  const handleInteractive3DClick = () => {
    romanticAudio.playHeartChime();
  };

  const isOpeningStage = openingState !== 'settled';

  return (
    <div className="min-h-screen relative text-[#1C1917] flex flex-col">
      {/* Interactive 3D Floating Hearts, Flowers, Particles & Gift Box Background */}
      <ThreeBackground
        activePage={isAuthenticatedVerified ? activePage : 'cover'}
        burstKey={burstKey}
        openingState={isAuthenticatedVerified ? openingState : 'settled'}
        onOpeningBoxTap={isAuthenticatedVerified ? handleTapGiftBoxToOpen : () => {}}
        onInteractiveClick={handleInteractive3DClick}
      />

      {!isAuthenticatedVerified ? (
        <KeepsakeLoginGate
          authReady={authReady}
          isSigningIn={isSigningIn}
          errorMessage={authError}
          onSignInWithGoogle={handleLoginGateSignIn}
        />
      ) : (
        <>

      {/* Tap-to-Open Gift Box Stage (Opening & Replay Opening) */}
      <AnimatePresence>
        {isOpeningStage && (
          <motion.div
            key="cinematic-opening"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-40 pointer-events-none flex flex-col items-center justify-between pt-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:py-12 px-4 sm:px-6"
          >
            <div className="text-center pointer-events-auto max-w-lg">
              <p className="text-xs font-medium tracking-widest uppercase text-[#9F1239] mb-1.5 sm:mb-2">
                For {keepsake.friendName || 'You'} · {keepsake.dateLabel}
              </p>
              <h2 className="font-serif italic text-3xl sm:text-5xl font-medium text-[#1C1917]">
                {openingState === 'waiting_tap'
                  ? 'Tap the gift box to open'
                  : 'With love, just for you'}
              </h2>
            </div>

            <div className="w-full max-w-sm sm:max-w-none flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 pointer-events-auto">
              {openingState === 'waiting_tap' && (
                <>
                  <button
                    type="button"
                    onClick={handleTapGiftBoxToOpen}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-lg bg-[#9F1239] hover:bg-[#881337] text-white text-sm font-medium shadow-md cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Gift className="w-4 h-4" aria-hidden="true" />
                    <span>Open Gift Box</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSkipOpening}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 min-h-[44px] rounded-lg bg-[#FFF9F3]/95 border border-[#E8D5C4] text-[#57534E] hover:text-[#1C1917] text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                    <span>Go to Cover</span>
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Layer */}
      <div
        className={`relative z-10 flex-1 flex flex-col transition-opacity duration-500 ${
          isOpeningStage ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <TopBar
          friendName={keepsake.friendName}
          activePage={activePage}
          onNavigate={handleNavigate}
        />

        {/* Creator-only Unsaved Cloud Changes Reminder */}
        {isOwner && hasUnsavedChanges && (
          <div className="bg-[#FFF5F5]/95 border-b border-[#F5D0D0] px-4 py-2">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#9F1239] font-medium">
                You have unsaved edits that are not published to your friend’s link yet.
              </span>
              <button
                type="button"
                onClick={handleSaveToCloud}
                disabled={isSavingToCloud}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#9F1239] hover:bg-[#881337] text-white font-medium cursor-pointer whitespace-nowrap disabled:opacity-65"
              >
                <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSavingToCloud ? 'Saving...' : 'Save & Publish Now'}</span>
              </button>
            </div>
          </div>
        )}

        <main className="flex-1">
          <AnimatePresence mode="wait">
            {activePage === 'cover' ? (
              <motion.div
                key="cover"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              >
                <CoverTemplate
                  data={keepsake}
                  coverStage={coverStage}
                  onOpenNextPage={handleOpenNextPage}
                  onTapEnvelope={handleTapEnvelope}
                />
              </motion.div>
            ) : (
              <motion.div
                key="letter"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                <KeepsakeNextPage
                  data={keepsake}
                  isOwner={isOwner}
                  authReady={authReady}
                  signedInEmail={currentUser?.email ?? null}
                  hasPublishedCloudCopy={hasPublishedCloudCopy}
                  hasUnsavedChanges={hasUnsavedChanges}
                  isSavingToCloud={isSavingToCloud}
                  cloudStatus={cloudStatus}
                  visitorLogs={visitorLogs}
                  closingQuestionAnswer={closingQuestionAnswer}
                  onSubmitClosingQuestionAnswer={handleSubmitClosingQuestionAnswer}
                  onUpdateData={applyOwnerKeepsakeUpdate}
                  onBackToCover={() => navigateImmediately('cover')}
                  onOpenPersonalize={(tab) => {
                    if (!isOwner) return;
                    setDrawerTab(tab || 'cover');
                    setIsDrawerOpen(true);
                  }}
                  onTriggerBurst={handleSendHeartsBurst}
                  onRequestPrompt={requestWithStickerPrompt}
                  onSignInCreator={handleSignInCreator}
                  onSignOutCreator={handleSignOutCreator}
                  onSaveToCloud={handleSaveToCloud}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Collapsible Bottom Control Dock (Music, Sound Changer, 3D Hearts Burst, Replay Opening) */}
      {!isOpeningStage && (
        <BottomControlDock
          isMusicPlaying={isMusicPlaying}
          musicMood={musicMood}
          hasCustomSong={Boolean(keepsake.backgroundAudioUrl)}
          customSongName={keepsake.backgroundAudioName}
          isCreator={isOwner}
          onToggleMusic={handleToggleMusic}
          onChangeMood={handleChangeMood}
          onSelectCustomAudio={handleSelectCustomAudio}
          onRemoveCustomAudio={handleRemoveCustomAudio}
          onDisableSound={handleDisableSound}
          onSendHeartsBurst={handleSendHeartsBurst}
          onReplayOpening={handleReplayOpening}
        />
      )}

      <CuteStickerPrompt
        isOpen={isStickerPromptOpen}
        question={keepsake.stickerQuestion}
        subtext={keepsake.stickerSubtext}
        onYes={handleConfirmStickerPrompt}
        onClose={handleCloseStickerPrompt}
      />

      {isOwner && (
        <PersonalizeDrawer
          isOpen={isDrawerOpen}
          initialTab={drawerTab}
          data={keepsake}
          defaultData={DEFAULT_KEEPSAKE}
          onChange={applyOwnerKeepsakeUpdate}
          onReset={() => applyOwnerKeepsakeUpdate(DEFAULT_KEEPSAKE)}
          onClose={() => setIsDrawerOpen(false)}
          onSaveToCloud={handleSaveToCloud}
          isSavingToCloud={isSavingToCloud}
          cloudStatus={cloudStatus}
          hasUnsavedChanges={hasUnsavedChanges}
          hasPublishedCloudCopy={hasPublishedCloudCopy}
          visitorLogs={visitorLogs}
          isLoadingVisitors={isLoadingVisitors}
          onRefreshVisitors={refreshVisitorLogs}
          onDeleteVisitor={handleDeleteVisitor}
        />
      )}
        </>
      )}
    </div>
  );
}
