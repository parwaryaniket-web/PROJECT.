import { KeepsakeData } from '../types/keepsake';

export interface ResolvedExportPayload {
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
  stillLifeVideo: string;
  videoTitle: string;
  videoCaption: string;
  scrapbookButtonLabel: string;
  scrapbookQuote: string;
  stickerQuestion: string;
  stickerSubtext: string;
  backgroundAudioUrl: string;
  backgroundAudioName: string;
  defaultSoundMood: string;
  memories: Array<{
    id: string;
    title: string;
    dateOrPlace: string;
    caption: string;
    image: string;
    videoDataUrl: string;
  }>;
  videos: Array<{
    id: string;
    title: string;
    dateOrPlace: string;
    caption: string;
    posterImage: string;
    videoDataUrl: string;
  }>;
  phasesTitle?: string;
  phasesSubtitle?: string;
  openWhenNotesEyebrow?: string;
  openWhenNotesTitle?: string;
  phases?: Array<{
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
  }>;
  openWhenNotes: KeepsakeData['openWhenNotes'];
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildStandaloneKeepsakeHtml(payload: ResolvedExportPayload): string {
  const safeJson = JSON.stringify(payload)
    .replaceAll('</', '<\\/')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${escapeHtml(payload.coverHeadline || 'This is for you')} — For ${escapeHtml(payload.friendName || 'You')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,600&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
    background: #FBF9F5;
    color: #1C1917;
    line-height: 1.65;
    overflow-x: hidden;
    scroll-behavior: smooth;
  }
  .serif { font-family: 'Cormorant Garamond', Georgia, serif; }
  button { font-family: inherit; }
  .hidden { display: none !important; }

  /* Fullscreen Animated Hearts, Flowers & Particles Canvas */
  #bg-canvas {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
    background: linear-gradient(155deg, #FFF8F1 0%, #FCEAD9 52%, #F9D9C2 100%);
  }

  /* Opening Gift Box Stage */
  #opening-stage {
    position: fixed;
    inset: 0;
    z-index: 40;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 36px 20px max(24px, env(safe-area-inset-bottom));
    transition: opacity 0.6s ease;
  }
  #opening-stage.fade-out { opacity: 0; pointer-events: none; }
  .opening-head { text-align: center; max-width: 520px; }
  .opening-kicker { font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #9F1239; font-weight: 600; margin-bottom: 8px; }
  .opening-title { font-family: 'Cormorant Garamond', Georgia, serif; font-style: italic; font-size: clamp(2rem, 5vw, 3.2rem); font-weight: 500; margin: 0; color: #1C1917; }

  /* 3D CSS Gift Box */
  .gift-stage { perspective: 1100px; display: flex; align-items: center; justify-content: center; }
  .gift-box-btn {
    position: relative;
    width: 170px;
    height: 160px;
    border: 0;
    background: transparent;
    cursor: pointer;
    transform-style: preserve-3d;
    animation: floatBox 3.2s ease-in-out infinite;
    padding: 0;
  }
  @keyframes floatBox { 0%,100% { transform: translateY(0) rotateY(-8deg); } 50% { transform: translateY(-10px) rotateY(8deg); } }
  .gift-body {
    position: absolute;
    bottom: 0;
    left: 15px;
    right: 15px;
    height: 108px;
    border-radius: 16px;
    background: linear-gradient(145deg, #FFE2CA 0%, #F9C39F 55%, #F0AA82 100%);
    box-shadow: 0 28px 50px -12px rgba(154, 91, 66, 0.45);
    overflow: hidden;
  }
  .gift-body::after {
    content: "";
    position: absolute;
    top: 0; bottom: 0; left: 50%; transform: translateX(-50%);
    width: 26px;
    background: linear-gradient(180deg, #E11D48, #BE123C);
  }
  .gift-lid {
    position: absolute;
    top: 26px;
    left: 6px;
    right: 6px;
    height: 36px;
    border-radius: 12px;
    background: linear-gradient(145deg, #FFECD9 0%, #FBBF9A 100%);
    box-shadow: 0 10px 22px -6px rgba(120, 65, 45, 0.35);
    transform-origin: center bottom;
    transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.8s ease;
  }
  .gift-lid::after {
    content: "";
    position: absolute;
    top: 0; bottom: 0; left: 50%; transform: translateX(-50%);
    width: 28px;
    background: linear-gradient(180deg, #F43F5E, #BE123C);
  }
  .gift-bow {
    position: absolute;
    top: -22px;
    left: 50%;
    transform: translateX(-50%);
    width: 72px;
    height: 34px;
    display: flex;
    justify-content: center;
    gap: 2px;
  }
  .gift-bow span {
    width: 30px;
    height: 24px;
    border: 6px solid #E11D48;
    border-radius: 50% 50% 0 50%;
    background: rgba(251, 113, 133, 0.35);
    transform: rotate(-16deg);
  }
  .gift-bow span:last-child { border-radius: 50% 50% 50% 0; transform: rotate(16deg); }
  .gift-box-btn.is-open { animation: none; }
  .gift-box-btn.is-open .gift-lid { transform: translateY(-64px) rotateX(62deg) rotateZ(-14deg); opacity: 0.25; }

  .opening-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }

  /* Main Layer & Header */
  #main-shell { position: relative; z-index: 10; min-height: 100vh; display: flex; flex-direction: column; transition: opacity 0.5s ease; }
  #main-shell.dimmed { opacity: 0; pointer-events: none; }

  header.topbar {
    position: relative;
    z-index: 20;
    border-bottom: 1px solid rgba(232, 213, 196, 0.85);
    background: rgba(255, 249, 243, 0.92);
  }
  .topbar-inner {
    max-width: 1152px;
    margin: 0 auto;
    padding: 10px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }
  .brand-btn {
    background: transparent; border: 0; cursor: pointer; padding: 6px 0;
    font-family: 'Cormorant Garamond', Georgia, serif; font-style: italic;
    font-size: 24px; font-weight: 500; color: #1C1917;
  }
  .brand-btn:hover { color: #9F1239; }
  .nav-links { display: none; gap: 28px; }
  @media (min-width: 768px) { .nav-links { display: flex; } }
  .nav-link {
    background: transparent; border: 0; border-bottom: 1px solid transparent;
    padding: 4px 0; font-size: 14px; font-weight: 500; color: #57534E; cursor: pointer;
  }
  .nav-link.active { color: #1C1917; border-bottom-color: #9F1239; }
  .nav-link:hover { color: #1C1917; }

  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    padding: 12px 22px; min-height: 44px; border-radius: 8px; border: 0;
    font-size: 14px; font-weight: 500; cursor: pointer; transition: transform 0.18s ease, background 0.18s ease;
    text-decoration: none;
  }
  .btn:active { transform: scale(0.98); }
  .btn-primary { background: #9F1239; color: #fff; box-shadow: 0 8px 22px -8px rgba(159, 18, 57, 0.45); }
  .btn-primary:hover { background: #881337; }
  .btn-outline { background: #fff; color: #1C1917; border: 1px solid #E8D5C4; }
  .btn-outline:hover { background: #FFF3E6; }
  .btn-soft { background: #FFF3E6; color: #1C1917; border: 1px solid #E8D5C4; }
  .btn-soft:hover { background: #FCE6D4; }

  /* Cover Page + Gate + Glowing Sealed Envelope */
  #page-cover {
    position: relative;
    overflow: hidden;
    max-width: 1152px;
    width: 100%;
    margin: 0 auto;
    padding: 28px 20px 104px;
    min-height: calc(100vh - 66px);
    display: flex;
    align-items: center;
    perspective: 1500px;
  }
  .cover-grid {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr;
    gap: 28px;
    align-items: center;
    transform-style: preserve-3d;
  }
  @media (min-width: 1024px) {
    .cover-grid { grid-template-columns: 1fr 1fr; gap: 56px; }
  }
  .gate-left {
    order: 2;
    background: rgba(255, 253, 249, 0.9);
    border: 1px solid #E8D5C4;
    border-radius: 16px;
    padding: 28px 24px;
    box-shadow: 0 24px 60px -18px rgba(120, 65, 45, 0.12);
    transform-origin: left center;
    transition: transform 1.85s cubic-bezier(0.22, 1, 0.36, 1), opacity 1.7s ease;
  }
  @media (min-width: 1024px) { .gate-left { order: 1; padding: 40px; } }
  .gate-right {
    order: 1;
    display: flex;
    justify-content: center;
    transform-origin: right center;
    transition: transform 1.85s cubic-bezier(0.22, 1, 0.36, 1), opacity 1.7s ease;
  }
  @media (min-width: 1024px) { .gate-right { order: 2; } }

  #page-cover.gate-open .gate-left {
    transform: translateX(-82%) rotateY(44deg) rotateZ(-6deg) scale(0.9);
    opacity: 0;
    pointer-events: none;
  }
  #page-cover.gate-open .gate-right {
    transform: translateX(82%) rotateY(-44deg) rotateZ(6deg) scale(0.9);
    opacity: 0;
    pointer-events: none;
  }

  .cover-kicker { font-size: 12px; color: #78716C; font-weight: 500; margin-bottom: 14px; }
  .cover-headline {
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-style: italic;
    font-weight: 500;
    font-size: clamp(2.5rem, 6vw, 4.5rem);
    line-height: 1.03;
    margin: 0 0 18px;
    color: #1C1917;
  }
  .cover-rule { width: 58px; height: 1px; background: rgba(159, 18, 57, 0.55); margin-bottom: 18px; }
  .cover-sub { font-size: 16px; color: #57534E; max-width: 480px; margin: 0 0 28px; }

  .portrait-frame {
    position: relative;
    width: 100%;
    max-width: 380px;
    background: #fff;
    padding: 16px;
    border: 1px solid #E8D5C4;
    box-shadow: 0 24px 60px -15px rgba(120, 65, 45, 0.16);
  }
  .wax-badge {
    position: absolute;
    top: -14px;
    right: -12px;
    width: 46px;
    height: 46px;
    border-radius: 999px;
    background: #9F1239;
    color: #FBF9F5;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 6px 14px rgba(159, 18, 57, 0.35);
    font-size: 18px;
  }
  .portrait-frame img { width: 100%; aspect-ratio: 3/4; object-fit: cover; display: block; background: #F5F1E9; }
  .portrait-cap { margin-top: 12px; padding-top: 10px; border-top: 1px solid #F5F5F4; font-family: 'Cormorant Garamond', Georgia, serif; font-style: italic; font-size: 17px; color: #44403C; }

  /* Center 3D Glowing Sealed Envelope */
  #envelope-overlay {
    position: absolute;
    inset: 0;
    z-index: 25;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 16px;
    opacity: 0;
    transform: scale(0.45) translateY(30px);
    pointer-events: none;
    transition: opacity 1.3s ease, transform 1.4s cubic-bezier(0.16, 1, 0.3, 1);
  }
  #page-cover.gate-open #envelope-overlay {
    opacity: 1;
    transform: scale(1) translateY(0);
    pointer-events: auto;
  }
  .env-halo {
    position: absolute;
    width: 380px;
    height: 300px;
    border-radius: 999px;
    background: radial-gradient(circle, rgba(253, 224, 155, 0.72) 0%, rgba(251, 182, 168, 0.36) 46%, rgba(255, 248, 241, 0) 76%);
    pointer-events: none;
  }
  .env-btn {
    position: relative;
    width: min(350px, 84vw);
    aspect-ratio: 1.42 / 1;
    border: 0;
    background: transparent;
    padding: 0;
    cursor: pointer;
    perspective: 1200px;
    animation: envHover 3.4s ease-in-out infinite;
  }
  @keyframes envHover { 0%,100% { transform: translateY(0) rotate(-1deg); } 50% { transform: translateY(-7px) rotate(1deg); } }
  .env-pocket {
    position: absolute;
    inset: 0;
    border-radius: 24px;
    background: linear-gradient(160deg, #FBF2EC 0%, #EED6CB 58%, #E4C4B7 100%);
    box-shadow: 0 24px 55px -14px rgba(120, 65, 45, 0.35);
    overflow: hidden;
  }
  .env-letter-sheet {
    position: absolute;
    left: 20px; right: 20px; top: 14px; bottom: 16px;
    z-index: 20;
    border-radius: 12px;
    background: #FFFDF9;
    border: 1px solid #E8D5C4;
    box-shadow: 0 18px 40px -10px rgba(120, 65, 45, 0.28);
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 16px;
    text-align: center;
    opacity: 0;
    transform: translateY(10%) scale(0.9);
    transition: transform 1s cubic-bezier(0.16, 1, 0.3, 1) 0.22s, opacity 0.6s ease 0.22s;
  }
  .env-btn.unsealing { animation: none; }
  .env-btn.unsealing .env-letter-sheet { opacity: 1; transform: translateY(-48%) scale(1.04); }
  .env-flaps { position: absolute; inset: 0; z-index: 30; pointer-events: none; border-radius: 24px; overflow: hidden; }
  .env-top-flap {
    position: absolute;
    left: 0; right: 0; top: 0; height: 62%;
    z-index: 40;
    transform-origin: top center;
    transition: transform 0.72s cubic-bezier(0.22, 1, 0.36, 1), z-index 0.1s linear 0.25s;
    pointer-events: none;
  }
  .env-btn.unsealing .env-top-flap { transform: rotateX(172deg); z-index: 15; }
  .env-seal {
    position: absolute;
    left: 50%; top: 53%;
    transform: translate(-50%, -50%);
    z-index: 50;
    width: 60px; height: 60px;
    border-radius: 999px;
    background: linear-gradient(135deg, #FCD34D, #F59E0B, #D97706);
    padding: 6px;
    box-shadow: 0 0 28px rgba(245, 158, 11, 0.75);
    display: flex; align-items: center; justify-content: center;
    transition: transform 0.55s ease, opacity 0.55s ease;
    pointer-events: none;
  }
  .env-seal-inner {
    width: 100%; height: 100%; border-radius: 999px;
    background: linear-gradient(135deg, #FFFBEB, #FDE68A);
    display: flex; align-items: center; justify-content: center;
    font-size: 24px; color: #F59E0B;
  }
  .env-btn.unsealing .env-seal { transform: translate(-50%, -95%) scale(1.3); opacity: 0; }
  .env-label { margin-top: 26px; text-align: center; transition: opacity 0.3s ease; }
  .env-btn.unsealing + .env-label { opacity: 0; }

  /* Letter Page Sections */
  #page-letter { max-width: 1152px; width: 100%; margin: 0 auto; padding: 28px 20px 120px; }
  .paper-card {
    background: rgba(255, 253, 249, 0.92);
    border: 1px solid #E8D5C4;
    padding: 24px;
    box-shadow: 0 24px 60px -18px rgba(120, 65, 45, 0.1);
  }
  @media (min-width: 768px) { .paper-card { padding: 44px; } }
  .letter-grid { display: grid; grid-template-columns: 1fr; gap: 36px; margin-top: 24px; }
  @media (min-width: 1024px) { .letter-grid { grid-template-columns: 1.25fr 0.75fr; gap: 56px; } }
  .letter-body p { font-size: 16.5px; color: #292524; line-height: 1.85; margin: 0 0 20px; }
  .letter-body p:first-of-type::first-letter {
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-size: 52px; font-weight: 600; float: left; margin-right: 12px; line-height: 0.85; color: #9F1239;
  }
  .media-box { background: #fff; padding: 14px; border: 1px solid #E8D5C4; box-shadow: 0 8px 24px -10px rgba(28, 25, 23, 0.08); }
  .media-box img, .media-box video { width: 100%; aspect-ratio: 4/3; object-fit: cover; display: block; background: #F5F1E9; }

  /* Film Reveal: Cute Button -> 3D Clockwise Rotating Muted Carousel */
  .section-block { margin-top: 64px; }
  .carousel-invite {
    background: rgba(255, 253, 249, 0.93);
    border: 1px solid #E8D5C4;
    padding: 48px 24px;
    text-align: center;
    box-shadow: 0 24px 60px -18px rgba(120, 65, 45, 0.12);
  }
  .carousel-stage-wrap {
    position: relative;
    border-radius: 18px;
    overflow: hidden;
    background: #0B0A09;
    border: 1px solid #292524;
    color: #fff;
    box-shadow: 0 32px 80px -20px rgba(12, 10, 9, 0.7);
  }
  .carousel-stage-glow {
    position: absolute; inset: 0; pointer-events: none;
    background: radial-gradient(circle at 50% 48%, rgba(255, 224, 200, 0.16) 0%, rgba(159, 18, 57, 0.08) 34%, rgba(11, 10, 9, 0) 72%);
  }
  .carousel-controls {
    position: relative; z-index: 20; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 20px 0;
  }
  .carousel-viewport {
    position: relative; height: 420px; width: 100%; display: flex; align-items: center; justify-content: center;
    overflow: hidden; perspective: 1200px; user-select: none; cursor: grab; touch-action: pan-y;
  }
  .carousel-viewport:active { cursor: grabbing; }
  .carousel-ring { position: relative; transform-style: preserve-3d; }
  .carousel-slot { position: absolute; inset: 0; transform-style: preserve-3d; }
  .carousel-card {
    position: relative; width: 100%; height: 100%; overflow: hidden;
    background: #181513; border: 1px solid rgba(255, 255, 255, 0.65);
    box-shadow: 0 0 24px rgba(255, 255, 255, 0.24);
    padding: 0; cursor: pointer; text-align: left;
  }
  .carousel-card img, .carousel-card video { width: 100%; height: 100%; object-fit: cover; display: block; }
  .carousel-card img.kenburns { animation: kb 11s ease-in-out infinite; }
  @keyframes kb { 0%,100% { transform: scale(1); } 50% { transform: scale(1.1) translate(-2%, -2%); } }
  .carousel-card-meta {
    position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: flex-end;
    padding: 10px; background: linear-gradient(to top, rgba(0,0,0,0.78), rgba(0,0,0,0.08) 55%, transparent);
    color: #fff;
  }
  .carousel-reflection {
    position: absolute; left: 0; right: 0; top: calc(100% + 8px); height: 76px;
    overflow: hidden; pointer-events: none; opacity: 0.32;
  }
  .carousel-reflection-inner { width: 100%; height: 100%; transform: scaleY(-1); }
  .carousel-reflection-inner img, .carousel-reflection-inner video { width: 100%; height: 100%; object-fit: cover; }
  .carousel-reflection-fade {
    position: absolute; inset: 0;
    background: linear-gradient(to bottom, rgba(11,10,9,0.35), rgba(11,10,9,0.85) 60%, #0B0A09);
  }

  /* Memories & Notes */
  .memories-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px; margin-top: 24px; }
  .memory-card {
    background: #fff; border: 1px solid #E8D5C4; padding: 14px; text-align: left; cursor: pointer; transition: border-color 0.2s ease;
  }
  .memory-card:hover { border-color: #9F1239; }
  .memory-card img, .memory-card video { width: 100%; aspect-ratio: 4/3; display: block; margin-bottom: 12px; }
  .memory-card img { object-fit: cover; }
  .memory-card video { object-fit: contain; background: #1C1917; }

  .notes-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 18px; margin-top: 24px; }
  .note-card {
    background: rgba(255, 253, 249, 0.94); border: 1px solid #E8D5C4; padding: 20px; text-align: left;
    min-height: 170px; display: flex; flex-direction: column; justify-content: space-between; cursor: pointer;
  }

  /* Story Phases (Merged Narrative Flow) */
  .embedded-divider { margin-top: 42px; padding-top: 34px; border-top: 1px solid #E8D5C4; }
  .story-thread { display: flex; flex-direction: column; align-items: center; padding: 10px 0; }
  .story-thread-line { width: 1px; height: 42px; background: linear-gradient(to bottom, #E8D5C4, rgba(159, 18, 57, 0.45), #E8D5C4); }
  .story-thread-dot { width: 10px; height: 10px; border-radius: 999px; background: #FFF9F3; border: 1px solid rgba(159, 18, 57, 0.55); }
  .story-thread-tail { width: 1px; height: 22px; background: linear-gradient(to bottom, #E8D5C4, transparent); }
  .phase-row { display: grid; grid-template-columns: 1fr; gap: 24px; align-items: center; }
  @media (min-width: 960px) {
    .phase-row { grid-template-columns: 1fr 1fr; gap: 42px; }
    .phase-row.rev .phase-photo-col { order: 2; }
    .phase-row.rev .phase-story-col { order: 1; }
  }
  .phase-photo-card {
    background: #fff; border: 1px solid #E8D5C4; padding: 14px;
    box-shadow: 0 22px 50px -18px rgba(120, 65, 45, 0.16);
    transform: rotate(-1.2deg);
    transition: transform 0.35s ease;
  }
  .phase-row.rev .phase-photo-card { transform: rotate(1.2deg); }
  .phase-photo-card:hover { transform: rotate(0deg); }
  .phase-photo-card img { width: 100%; aspect-ratio: 4/3; object-fit: cover; display: block; cursor: pointer; }
  .phase-story-embedded { padding: 4px 0; }
  .phase-surprise-box {
    margin-top: 28px; padding: 22px 24px; background: #FFF5F2; border: 1px solid #F5D0D0;
  }
  .phase-surprise-open {
    margin-top: 28px; padding: 24px; background: #fff; border: 1px solid rgba(159, 18, 57, 0.35);
    box-shadow: 0 20px 50px -18px rgba(159, 18, 57, 0.14);
  }
  .ascii-choice-grid {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px; margin: 14px 0 18px;
  }
  .ascii-choice-btn {
    text-align: left; padding: 6px; border: 1px solid #E8D5C4; background: #FFFDF9; cursor: pointer;
    transition: border-color 0.2s ease, background 0.2s ease;
  }
  .ascii-choice-btn:hover { border-color: #D6BFA9; }
  .ascii-choice-btn.active { border-color: #9F1239; background: #FFF5F2; box-shadow: 0 0 0 1px rgba(159, 18, 57, 0.25); }
  .ascii-choice-btn img { width: 100%; aspect-ratio: 4/3; object-fit: cover; display: block; margin-bottom: 6px; }
  .ascii-stage-box { border: 1px solid #E8D5C4; background: #050505; overflow: hidden; }
  .ascii-stage-box.fullscreen { position: fixed; inset: 0; z-index: 80; display: flex; flex-direction: column; padding: 14px; background: #050506; }
  .ascii-toolbar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
    padding: 10px 14px; background: #FFF8F1; border-bottom: 1px solid #E8D5C4; color: #1C1917;
  }
  .ascii-stage-box.fullscreen .ascii-toolbar { background: #0C0A09; border-color: rgba(255,255,255,0.12); color: #fff; }
  .ascii-tool-btn {
    border: 1px solid #E8D5C4; background: #fff; color: #1C1917; border-radius: 8px;
    padding: 6px 10px; min-height: 32px; font-size: 12px; font-weight: 500; cursor: pointer; white-space: nowrap;
  }
  .ascii-stage-box.fullscreen .ascii-tool-btn { background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.18); color: #fff; }
  .ascii-canvas-wrap { position: relative; width: 100%; height: 420px; background: #050505; overflow: hidden; touch-action: none; user-select: none; }
  .ascii-stage-box.fullscreen .ascii-canvas-wrap { flex: 1; height: auto; }
  .ascii-status-toast {
    position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%);
    background: rgba(28, 25, 23, 0.9); color: #fff; padding: 6px 12px; border-radius: 8px;
    font-size: 12px; pointer-events: none; max-width: 90%; text-align: center;
  }

  /* Cute Sticker Yes/No Prompt Modal */
  .modal-backdrop {
    position: fixed; inset: 0; z-index: 60; background: rgba(28, 25, 23, 0.68);
    display: flex; align-items: center; justify-content: center; padding: 16px;
  }
  .sticker-card {
    position: relative; width: 100%; max-width: 420px;
    background: #FFE7E7; border: 1px solid #F8CACA; border-radius: 20px;
    padding: 36px 24px 28px; text-align: center; box-shadow: 0 28px 65px -16px rgba(28, 25, 23, 0.45);
    overflow: hidden;
  }
  .sticker-art {
    width: 144px; height: 144px; margin: 0 auto 18px; border-radius: 18px;
    background: #fff; border: 1px solid #FAD6D6; display: flex; align-items: center; justify-content: center;
  }
  .arena {
    position: relative; width: 100%; max-width: 290px; height: 112px; margin: 8px auto 0;
    display: flex; align-items: center; justify-content: center;
  }
  .arena-btn {
    position: absolute; min-width: 84px; min-height: 44px; padding: 10px 22px; border-radius: 10px;
    background: #fff; border: 1px solid #F5D0D0; font-size: 14px; font-weight: 600; cursor: pointer;
    box-shadow: 0 6px 18px -4px rgba(120, 65, 45, 0.2); transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* Fullscreen Video / Memory Modals */
  #fullscreen-modal {
    position: fixed; inset: 0; z-index: 70; background: #0B0A09; color: #fff;
    display: flex; flex-direction: column; justify-content: space-between; padding: 20px;
  }
  #fullscreen-stage {
    position: relative; flex: 1; margin: 16px 0; display: flex; align-items: center; justify-content: center; overflow: hidden;
  }
  #fullscreen-stage video, #fullscreen-stage canvas { max-width: 100%; max-height: 100%; border-radius: 10px; }

  /* Bottom Control Dock */
  #bottom-dock {
    position: fixed; bottom: max(12px, env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%);
    z-index: 35; background: rgba(255, 250, 244, 0.96); border: 1px solid #E8D5C4; border-radius: 999px;
    padding: 6px 10px; display: flex; align-items: center; gap: 6px;
    box-shadow: 0 14px 36px -10px rgba(28, 25, 23, 0.22); max-width: calc(100vw - 20px); overflow-x: auto;
  }
  .dock-btn {
    border: 0; border-radius: 999px; padding: 8px 13px; min-height: 36px; font-size: 12px; font-weight: 500;
    cursor: pointer; white-space: nowrap; background: transparent; color: #44403C;
  }
  .dock-btn.active { background: #9F1239; color: #fff; }
  .dock-btn.soft { background: #FFF3E6; color: #9F1239; border: 1px solid #E8D5C4; }
</style>
</head>
<body>
  <canvas id="bg-canvas"></canvas>

  <!-- Opening Gift Box Stage -->
  <div id="opening-stage">
    <div class="opening-head">
      <div class="opening-kicker" id="opening-kicker"></div>
      <h2 class="opening-title" id="opening-title">Tap the gift box to open</h2>
    </div>

    <div class="gift-stage">
      <button type="button" id="gift-box-btn" class="gift-box-btn" aria-label="Open Gift Box">
        <div class="gift-lid"><div class="gift-bow"><span></span><span></span></div></div>
        <div class="gift-body"></div>
      </button>
    </div>

    <div class="opening-actions">
      <button type="button" class="btn btn-primary" id="open-box-cta">Open Gift Box</button>
      <button type="button" class="btn btn-outline" id="skip-box-cta">Go to Cover</button>
    </div>
  </div>

  <!-- Main Shell -->
  <div id="main-shell" class="dimmed">
    <header class="topbar">
      <div class="topbar-inner">
        <button type="button" class="brand-btn" id="brand-home-btn"></button>
        <nav class="nav-links">
          <button type="button" class="nav-link active" id="nav-cover">Cover</button>
          <button type="button" class="nav-link" id="nav-letter">The Letter</button>
          <button type="button" class="nav-link" id="nav-film">Film Reveal</button>
          <button type="button" class="nav-link" id="nav-memories">Photos</button>
          <button type="button" class="nav-link" id="nav-phases">Our Phases</button>
        </nav>
        <button type="button" class="btn btn-outline" id="top-cta-btn">Read Letter</button>
      </div>
    </header>

    <!-- Cover Page -->
    <main id="page-cover">
      <div id="envelope-overlay">
        <div class="env-halo"></div>
        <button type="button" id="env-btn" class="env-btn" aria-label="Tap to open letter">
          <div class="env-pocket"></div>
          <div class="env-letter-sheet">
            <div style="font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:#9F1239;margin-bottom:4px;" id="env-sender"></div>
            <div class="serif" style="font-style:italic;font-size:26px;color:#1C1917;" id="env-greeting"></div>
          </div>
          <svg class="env-flaps" viewBox="0 0 360 250" preserveAspectRatio="none">
            <path d="M0,0 L165,126 L0,250 Z" fill="#F2DDD4" />
            <path d="M360,0 L195,126 L360,250 Z" fill="#EED5CA" />
            <path d="M0,250 L158,120 Q180,104 202,120 L360,250 Z" fill="#ECD1C5" />
            <path d="M4,248 L158,121 Q180,105 202,121 L356,248" fill="none" stroke="#FDE68A" stroke-width="2.5" stroke-opacity="0.7" />
          </svg>
          <div class="env-top-flap">
            <svg viewBox="0 0 360 155" style="width:100%;height:100%;" preserveAspectRatio="none">
              <path d="M0,18 Q0,0 18,0 L342,0 Q360,0 360,18 L206,136 Q180,155 154,136 Z" fill="#F7E7DF" />
              <path d="M8,10 L156,134 Q180,152 204,134 L352,10" fill="none" stroke="#FDE68A" stroke-width="2.5" stroke-opacity="0.75" />
            </svg>
          </div>
          <div class="env-seal"><div class="env-seal-inner">♥</div></div>
        </button>
        <div class="env-label">
          <div class="serif" style="font-style:italic;font-size:22px;color:#1C1917;" id="env-prompt-name"></div>
          <div style="font-size:12px;font-weight:500;color:#9F1239;margin-top:4px;">Tap the glowing heart seal</div>
        </div>
      </div>

      <div class="cover-grid">
        <div class="gate-left">
          <div class="cover-kicker" id="cover-kicker"></div>
          <h1 class="cover-headline" id="cover-headline"></h1>
          <div class="cover-rule"></div>
          <p class="cover-sub" id="cover-sub"></p>
          <button type="button" class="btn btn-primary" id="open-letter-btn"></button>
          <p class="serif" style="font-style:italic;font-size:16px;color:#78716C;margin:26px 0 0;" id="cover-sender"></p>
        </div>

        <div class="gate-right">
          <figure class="portrait-frame">
            <div class="wax-badge">♥</div>
            <img id="cover-photo-img" alt="Portrait" />
            <figcaption class="portrait-cap" id="cover-photo-cap"></figcaption>
          </figure>
        </div>
      </div>
    </main>

    <!-- Merged Story Flow: Letter -> Phase 01 -> Phase 02 -> Film & Photos -> Phase 03 -> Notes -> Sign-off -> Surprise -->
    <section id="page-letter" class="hidden">
      <!-- Act I: The Letter Opening + Phase 01 (The Beginning) -->
      <div class="paper-card" id="letter-top">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #E8D5C4;padding-bottom:14px;">
          <button type="button" class="btn btn-outline" id="back-to-cover-btn">← Back to Cover</button>
          <span style="font-size:12px;color:#78716C;" id="chapter-1-meta"></span>
        </div>

        <div class="letter-grid">
          <article class="letter-body">
            <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.1em;color:#78716C;margin-bottom:8px;" id="letter-from"></div>
            <h2 class="serif" style="font-size:clamp(2rem,4vw,3rem);font-weight:500;margin:0 0 22px;" id="letter-greeting"></h2>
            <div id="letter-paragraphs"></div>
          </article>

          <aside>
            <div class="media-box" id="letter-media-box"></div>
            <blockquote class="serif" style="margin:28px 0 0;padding:22px 0;border-top:1px solid #E8D5C4;border-bottom:1px solid #E8D5C4;font-size:24px;font-style:italic;color:#292524;" id="letter-quote"></blockquote>
          </aside>
        </div>

        <!-- Phase 01 merged inside the Letter parchment -->
        <div id="story-phases" class="embedded-divider hidden">
          <div style="margin-bottom:26px;">
            <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.1em;color:#78716C;margin-bottom:6px;">Where Our Story Began</div>
            <p class="serif" style="font-style:italic;font-size:22px;color:#57534E;margin:0;" id="phases-subtitle"></p>
          </div>
          <div id="phase-1-slot"></div>
        </div>
      </div>

      <!-- Delicate Story Thread -> Phase 02: No Contact -->
      <div class="story-thread hidden" id="thread-1-2" aria-hidden="true">
        <span class="story-thread-line"></span>
        <span class="story-thread-dot"></span>
        <span class="story-thread-tail"></span>
      </div>

      <div class="paper-card hidden" id="phase-2-card">
        <div id="phase-2-slot"></div>
        <div style="margin-top:30px;padding-top:22px;border-top:1px solid rgba(232,213,196,0.75);text-align:center;">
          <p class="serif" style="font-style:italic;font-size:20px;color:#57534E;margin:0;">Even through the quiet gap, these were the memories that stayed close to my heart…</p>
        </div>
      </div>

      <!-- Memories Along the Way: 3D Clockwise Film Reveal -->
      <div class="section-block" id="video-reveal">
        <div style="margin-bottom:24px;">
          <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.1em;color:#78716C;margin-bottom:6px;">Memories Along the Way · Cinema Keepsake</div>
          <h2 class="serif" style="font-size:34px;font-weight:500;margin:0 0 6px;" id="video-title"></h2>
          <p style="margin:0;font-size:14px;color:#57534E;" id="video-caption"></p>
        </div>

        <div class="carousel-invite" id="carousel-invite">
          <h3 class="serif" style="font-style:italic;font-size:32px;font-weight:500;margin:0 0 10px;">All our sweet little memories, orbiting together</h3>
          <p style="margin:0 auto 24px;max-width:440px;font-size:14px;color:#57534E;">Tap below to spin our 3D memory reel on mute, then tap any frame to play it full screen.</p>
          <button type="button" class="btn btn-primary" style="border-radius:999px;padding:14px 30px;" id="reveal-carousel-btn"></button>
        </div>

        <div class="carousel-stage-wrap hidden" id="carousel-stage-wrap">
          <div class="carousel-stage-glow"></div>
          <div class="carousel-controls">
            <span style="font-size:12px;color:#D6D3D1;">Muted 3D Reel · Drag to spin · Tap any card for full screen</span>
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn" style="background:rgba(255,255,255,0.12);color:#fff;min-height:36px;padding:6px 12px;font-size:12px;" id="toggle-spin-btn">Pause Spin</button>
              <button type="button" class="btn" style="background:rgba(255,255,255,0.12);color:#fff;min-height:36px;padding:6px 12px;font-size:12px;" id="close-carousel-btn">Close</button>
            </div>
          </div>
          <div class="carousel-viewport" id="carousel-viewport">
            <div class="carousel-ring" id="carousel-ring"></div>
          </div>
          <div style="border-top:1px solid rgba(255,255,255,0.1);padding:14px 20px;text-align:center;">
            <p class="serif" style="margin:0;font-style:italic;font-size:18px;color:#FDE8D7;" id="carousel-quote"></p>
          </div>
        </div>
      </div>

      <!-- Memories Along the Way: Photo Memories Grid -->
      <div class="section-block" id="memories">
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.1em;color:#78716C;margin-bottom:6px;">Memories Along the Way · Photo Gallery</div>
        <h2 class="serif" style="font-size:34px;font-weight:500;margin:0;">Little reasons you mean so much</h2>
        <div class="memories-grid" id="memories-grid"></div>
      </div>

      <!-- Delicate Story Thread -> Complete Story Finale -->
      <div class="story-thread" aria-hidden="true">
        <span class="story-thread-line"></span>
        <span class="story-thread-dot"></span>
        <span class="story-thread-tail"></span>
      </div>

      <!-- Act III: Phase 03 (Talking Again) -> Open Anytime Notes -> Letter Sign-Off -> Finale Surprise -->
      <div class="paper-card" id="story-finale">
        <div id="finale-phases-slot"></div>

        <div id="little-notes">
          <div id="notes-eyebrow" style="font-size:12px;text-transform:uppercase;letter-spacing:0.1em;color:#78716C;margin-bottom:6px;">Open Anytime · Little Reminders</div>
          <h2 id="notes-title" class="serif" style="font-size:34px;font-weight:500;margin:0 0 6px;">Four small notes for different days</h2>
          <p style="margin:0;font-size:14px;color:#57534E;">Tap any envelope card below whenever you need a small reminder of how much you matter.</p>
          <div class="notes-grid" id="notes-grid"></div>
        </div>

        <div style="margin-top:36px;padding-top:28px;border-top:1px solid #E8D5C4;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;">
          <div>
            <div class="serif" style="font-style:italic;font-size:22px;color:#44403C;" id="letter-closing"></div>
            <div class="serif" style="font-size:30px;font-weight:500;" id="letter-sender"></div>
          </div>
          <button type="button" class="btn btn-soft" id="smile-btn">♥ Keep This Smile (<span id="smile-count">1</span>)</button>
        </div>

        <div id="finale-surprise-slot"></div>
      </div>
    </section>
  </div>

  <!-- Bottom Control Dock -->
  <div id="bottom-dock" class="hidden">
    <button type="button" class="dock-btn" id="dock-music-btn">Sound Off</button>
    <button type="button" class="dock-btn active" id="dock-mood-tjn">Tu Jaane Na</button>
    <button type="button" class="dock-btn" id="dock-mood-waltz">Music Box</button>
    <button type="button" class="dock-btn" id="dock-mood-piano">Warm Piano</button>
    <button type="button" class="dock-btn" id="dock-mood-serenade">Soft Harp</button>
    <button type="button" class="dock-btn hidden" id="dock-mood-custom">♪ My Song</button>
    <label class="dock-btn" style="background:#fff;border:1px solid #E8D5C4;display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
      <span>Change Sound</span>
      <input type="file" accept="audio/*" id="dock-sound-upload" style="display:none;" />
    </label>
    <button type="button" class="dock-btn soft hidden" id="dock-delete-custom">Delete Song</button>
    <button type="button" class="dock-btn" id="dock-mood-none">No Sound</button>
    <button type="button" class="dock-btn soft" id="dock-hearts-btn">♥ Hearts</button>
    <button type="button" class="dock-btn" id="dock-replay-btn">Replay Box</button>
  </div>

  <!-- Cute Sticker Yes/No Prompt -->
  <div id="sticker-modal" class="modal-backdrop hidden">
    <div class="sticker-card">
      <button type="button" id="sticker-close-btn" aria-label="Close" style="position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:999px;border:0;background:transparent;font-size:18px;cursor:pointer;color:#78716C;">✕</button>
      <div class="sticker-art">
        <svg viewBox="0 0 180 180" style="width:128px;height:128px;">
          <path d="M72 142 C72 114, 108 104, 136 108 C158 111, 166 128, 162 146 C158 162, 134 166, 104 164 C84 163, 72 156, 72 142 Z" fill="#FAD0C9" stroke="#57534E" stroke-width="3.5" stroke-linejoin="round" />
          <path d="M42 134 C28 144, 34 162, 50 156 C56 153, 56 144, 52 140" fill="#D6D3D1" stroke="#57534E" stroke-width="3.5" stroke-linecap="round" />
          <g transform="rotate(-14 88 88)">
            <path d="M36 92 C28 118, 36 146, 68 150 C96 154, 118 140, 122 118 C124 104, 118 92, 110 86" fill="#fff" stroke="#57534E" stroke-width="4" stroke-linecap="round" />
            <path d="M34 62 L38 30 C40 24, 46 24, 52 30 L64 42 C76 38, 92 38, 104 42 L116 30 C122 24, 128 24, 130 30 L134 62 C140 76, 136 98, 116 110 C96 120, 68 120, 48 108 C30 96, 28 76, 34 62 Z" fill="#fff" stroke="#57534E" stroke-width="4" stroke-linejoin="round" />
            <path d="M74 42 L74 52 M84 40 L84 52 M94 42 L94 52" stroke="#A8A29E" stroke-width="4" stroke-linecap="round" />
            <circle cx="62" cy="76" r="10.5" fill="#292524" /><circle cx="59" cy="72" r="3.6" fill="#fff" />
            <circle cx="106" cy="76" r="10.5" fill="#292524" /><circle cx="103" cy="72" r="3.6" fill="#fff" />
            <ellipse cx="47" cy="90" rx="10" ry="7" fill="#FBCFE8" />
            <ellipse cx="120" cy="90" rx="10" ry="7" fill="#FBCFE8" />
            <path d="M77 83 Q80.5 87 84 83 Q87.5 87 91 83" fill="none" stroke="#292524" stroke-width="2.8" stroke-linecap="round" />
            <path d="M80 85 C80 94, 88 94, 88 85 Z" fill="#FB7185" stroke="#292524" stroke-width="2.2" />
            <ellipse cx="78" cy="118" rx="11" ry="8" fill="#fff" stroke="#57534E" stroke-width="3.5" />
            <ellipse cx="112" cy="114" rx="11" ry="8" fill="#fff" stroke="#57534E" stroke-width="3.5" />
          </g>
        </svg>
      </div>
      <h2 style="margin:0 0 6px;font-size:26px;" id="sticker-question"></h2>
      <p style="margin:0 0 8px;font-size:13px;color:#57534E;" id="sticker-subtext"></p>
      <div class="arena">
        <button type="button" id="sticker-yes-btn" class="arena-btn" style="color:#9F1239;">Yes</button>
        <button type="button" id="sticker-no-btn" class="arena-btn">No</button>
      </div>
    </div>
  </div>

  <!-- Fullscreen Video / Memory Modal -->
  <div id="fullscreen-modal" class="hidden">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#FDE8D7;" id="fs-meta"></div>
        <h3 class="serif" style="margin:0;font-style:italic;font-size:28px;font-weight:500;" id="fs-title"></h3>
      </div>
      <div style="display:flex;gap:8px;">
        <button type="button" id="fs-native-btn" class="btn" style="background:rgba(255,255,255,0.12);color:#fff;min-height:40px;padding:8px 12px;">⛶</button>
        <button type="button" id="fs-close-btn" class="btn" style="background:rgba(255,255,255,0.12);color:#fff;min-height:40px;padding:8px 14px;">✕</button>
      </div>
    </div>
    <div id="fullscreen-stage"></div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
      <div style="display:flex;gap:8px;">
        <button type="button" id="fs-prev-btn" class="btn" style="background:rgba(255,255,255,0.12);color:#fff;min-height:40px;padding:8px 14px;">← Prev</button>
        <button type="button" id="fs-next-btn" class="btn" style="background:rgba(255,255,255,0.12);color:#fff;min-height:40px;padding:8px 14px;">Next →</button>
      </div>
      <span style="font-size:12px;color:#D6D3D1;" id="fs-counter"></span>
    </div>
  </div>

  <script>
    const DATA = ${safeJson};

    // ---- 1. Romantic Web Audio Synth & Custom Background Song ----
    const AudioEngine = (() => {
      let ctx = null, playing = false, timer = null, step = 0, nextAt = 0, remainingDelay = 0;
      let customEl = DATA.backgroundAudioUrl ? new Audio(DATA.backgroundAudioUrl) : null;
      if (customEl) { customEl.loop = true; customEl.volume = 0.55; }
      let mood = (customEl ? 'custom' : (DATA.defaultSoundMood && DATA.defaultSoundMood !== 'custom' ? DATA.defaultSoundMood : 'tu-jaane-na'));

      const waltz = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46, 523.25, 659.25, 783.99, 1046.5];
      const piano = [261.63, 329.63, 392.0, 493.88, 220, 261.63, 329.63, 392.0, 293.66, 349.23, 440, 523.25];
      const harpBars = [
        [146.83, 220.0, 293.66, 369.99, 440.0, 587.33],
        [110.0, 220.0, 277.18, 329.63, 440.0, 554.37],
        [123.47, 246.94, 293.66, 369.99, 493.88, 587.33],
        [98.0, 196.0, 246.94, 293.66, 392.0, 493.88]
      ];
      const tjnBars = [
        { bass: 110.0, arp: [220.0, 277.18, 329.63, 440.0], melody: [{ f: 554.37, b: 0, d: 0.65 }, { f: 493.88, b: 0.5, d: 0.55 }, { f: 440.0, b: 1.0, d: 0.6 }, { f: 493.88, b: 1.75, d: 0.6 }, { f: 554.37, b: 2.4, d: 0.75 }, { f: 493.88, b: 3.1, d: 0.7 }] },
        { bass: 82.41, arp: [164.81, 246.94, 329.63, 493.88], melody: [{ f: 493.88, b: 0, d: 0.65 }, { f: 440.0, b: 0.55, d: 0.6 }, { f: 369.99, b: 1.15, d: 0.6 }, { f: 440.0, b: 1.8, d: 0.6 }, { f: 493.88, b: 2.5, d: 0.8 }, { f: 440.0, b: 3.2, d: 0.8 }] },
        { bass: 92.5, arp: [185.0, 220.0, 277.18, 369.99], melody: [{ f: 554.37, b: 0, d: 0.65 }, { f: 493.88, b: 0.5, d: 0.55 }, { f: 440.0, b: 1.0, d: 0.65 }, { f: 493.88, b: 1.7, d: 0.6 }, { f: 554.37, b: 2.35, d: 0.7 }, { f: 493.88, b: 3.1, d: 0.75 }] },
        { bass: 146.83, arp: [220.0, 293.66, 369.99, 440.0], melody: [{ f: 440.0, b: 0, d: 0.6 }, { f: 369.99, b: 0.6, d: 0.6 }, { f: 329.63, b: 1.2, d: 0.7 }, { f: 369.99, b: 2.0, d: 0.65 }, { f: 440.0, b: 2.65, d: 0.75 }, { f: 493.88, b: 3.3, d: 0.75 }] },
        { bass: 110.0, arp: [220.0, 277.18, 329.63, 440.0], melody: [{ f: 554.37, b: 0, d: 0.7 }, { f: 659.25, b: 0.65, d: 0.65 }, { f: 587.33, b: 1.3, d: 0.65 }, { f: 554.37, b: 1.95, d: 0.65 }, { f: 493.88, b: 2.6, d: 1.25 }] },
        { bass: 82.41, arp: [164.81, 246.94, 329.63, 493.88], melody: [{ f: 493.88, b: 0, d: 0.7 }, { f: 587.33, b: 0.65, d: 0.65 }, { f: 554.37, b: 1.3, d: 0.65 }, { f: 493.88, b: 1.95, d: 0.65 }, { f: 440.0, b: 2.6, d: 1.3 }] },
        { bass: 92.5, arp: [185.0, 220.0, 277.18, 369.99], melody: [{ f: 369.99, b: 0, d: 0.55 }, { f: 440.0, b: 0.5, d: 0.55 }, { f: 493.88, b: 1.05, d: 0.6 }, { f: 554.37, b: 1.65, d: 0.7 }, { f: 493.88, b: 2.35, d: 0.65 }, { f: 440.0, b: 3.0, d: 0.9 }] },
        { bass: 146.83, arp: [220.0, 293.66, 369.99, 440.0], melody: [{ f: 369.99, b: 0, d: 0.55 }, { f: 440.0, b: 0.55, d: 0.55 }, { f: 493.88, b: 1.1, d: 0.65 }, { f: 554.37, b: 1.75, d: 0.7 }, { f: 493.88, b: 2.45, d: 0.65 }, { f: 440.0, b: 3.1, d: 1.0 }] }
      ];

      function ensure() {
        if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C(); }
        if (ctx && ctx.state === 'suspended') ctx.resume();
        return ctx;
      }
      function clearT(preserveRemaining) {
        if (timer) {
          remainingDelay = preserveRemaining ? Math.max(0, nextAt - Date.now()) : 0;
          clearTimeout(timer);
          timer = null;
          nextAt = 0;
        } else if (!preserveRemaining) {
          remainingDelay = 0;
        }
      }
      function scheduleNextAfter(delay) {
        nextAt = Date.now() + delay;
        timer = setTimeout(() => {
          timer = null;
          nextAt = 0;
          remainingDelay = 0;
          scheduleNext();
        }, delay);
      }
      function noteAt(freq, startT, dur, vol, type) {
        const c = ensure(); if (!c) return;
        const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
        o.type = type || (mood === 'piano' ? 'triangle' : 'sine');
        o.frequency.setValueAtTime(freq, startT);
        f.type = 'lowpass';
        f.frequency.setValueAtTime(mood === 'piano' ? 1500 : 2200, startT);
        g.gain.setValueAtTime(0.0001, startT);
        g.gain.exponentialRampToValueAtTime(vol, startT + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, startT + dur);
        o.connect(f); f.connect(g); g.connect(c.destination);
        o.start(startT); o.stop(startT + dur + 0.05);
      }
      function scheduleNext() {
        if (!playing || mood === 'none' || (mood === 'custom' && customEl)) return;
        const c = ensure(); if (!c) return;
        if (mood === 'tu-jaane-na') {
          const bar = tjnBars[step % tjnBars.length], now = c.currentTime + 0.05, beat = 0.64;
          noteAt(bar.bass, now, beat * 3.8, 0.075, 'triangle');
          bar.arp.forEach((freq, i) => noteAt(freq, now + i * beat, beat * 1.5, 0.032, 'sine'));
          bar.melody.forEach((n) => noteAt(n.f, now + n.b * beat, n.d * 1.3, 0.065, 'sine'));
          step++;
          scheduleNextAfter(beat * 4 * 1000);
          return;
        }
        if (mood === 'serenade') {
          const notes = harpBars[step % harpBars.length], now = c.currentTime + 0.05, s = 0.32;
          noteAt(notes[0], now, 2.4, 0.07, 'triangle');
          notes.slice(1).forEach((freq, i) => noteAt(freq, now + i * s, 1.4, 0.05, 'sine'));
          step++;
          scheduleNextAfter((notes.length - 1) * s * 1000 + 280);
          return;
        }
        const scale = mood === 'waltz' ? waltz : piano;
        noteAt(scale[step % scale.length], c.currentTime + 0.02, mood === 'waltz' ? 0.55 : 0.85, 0.06, mood === 'waltz' ? 'sine' : 'triangle');
        step++;
        scheduleNextAfter(mood === 'waltz' ? 420 : 620);
      }
      return {
        hasCustom() { return Boolean(customEl); },
        isPlaying() { return playing; },
        getMood() { return mood; },
        setCustomUrl(url) {
          if (customEl) { customEl.pause(); customEl.src = ''; }
          customEl = new Audio(url);
          customEl.loop = true;
          customEl.volume = 0.55;
          mood = 'custom';
          clearT();
          playing = true;
          customEl.play().catch(() => {});
        },
        removeCustom() {
          if (customEl) { customEl.pause(); customEl.src = ''; customEl = null; }
          if (mood === 'custom') mood = 'tu-jaane-na';
          if (playing && ensure()) { clearT(); scheduleNext(); }
        },
        disableAll() {
          if (customEl) { customEl.pause(); customEl.src = ''; customEl = null; }
          mood = 'none';
          this.stop();
        },
        start() {
          if (mood === 'none') return false;
          return this.resume();
        },
        pause() {
          if (!playing) return false;
          playing = false;
          clearT(true);
          if (mood === 'custom' && customEl) customEl.pause();
          else if (ctx && ctx.state === 'running') ctx.suspend();
          return true;
        },
        resume() {
          if (mood === 'none') return false;
          if (playing) return true;
          playing = true;
          if (mood === 'custom' && customEl) { customEl.play().catch(() => {}); return true; }
          const c = ensure();
          if (!c) { playing = false; return false; }
          const continuePlayback = () => {
            if (!playing) return;
            const delay = remainingDelay;
            remainingDelay = 0;
            if (delay > 0) scheduleNextAfter(delay);
            else scheduleNext();
          };
          if (c.state === 'suspended') {
            c.resume().then(continuePlayback).catch(() => { playing = false; });
          } else {
            continuePlayback();
          }
          return true;
        },
        stop() {
          playing = false;
          clearT();
          if (customEl) customEl.pause();
          if (ctx && ctx.state === 'running') ctx.suspend();
        },
        toggle() {
          if (playing) { this.stop(); return false; }
          if (mood === 'none') mood = customEl ? 'custom' : 'tu-jaane-na';
          return this.start();
        },
        setMood(m) {
          if (m === 'none') { mood = 'none'; this.stop(); return; }
          mood = (m === 'custom' && !customEl) ? 'tu-jaane-na' : m;
          clearT();
          if (!playing) return;
          if (mood === 'custom' && customEl) { customEl.play().catch(() => {}); }
          else { if (customEl) customEl.pause(); if (ensure()) scheduleNext(); }
        },
        chime() { const c = ensure(); if (!c) return; noteAt(783.99, c.currentTime + 0.01, 0.35, 0.06, 'sine'); noteAt(1046.5, c.currentTime + 0.1, 0.45, 0.05, 'sine'); }
      };
    })();

    // ---- 2. Floating 3D-Shaded Hearts, Flowers & Particles Canvas ----
    const bgCanvas = document.getElementById('bg-canvas');
    const bgCtx = bgCanvas.getContext('2d');
    let hearts = [], particles = [], flowers = [];
    function resizeBg() {
      bgCanvas.width = window.innerWidth;
      bgCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeBg);
    resizeBg();

    function spawnItems() {
      hearts = Array.from({ length: 16 }, () => ({
        x: Math.random() * bgCanvas.width,
        y: Math.random() * bgCanvas.height,
        s: 12 + Math.random() * 18,
        vy: -(0.35 + Math.random() * 0.55),
        vx: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        c: Math.random() > 0.45 ? '#F43F5E' : '#FB7185'
      }));
      flowers = Array.from({ length: 7 }, () => ({
        x: Math.random() * bgCanvas.width,
        y: Math.random() * bgCanvas.height,
        r: 10 + Math.random() * 10,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.015,
        vy: -(0.2 + Math.random() * 0.3)
      }));
      particles = Array.from({ length: 48 }, () => ({
        x: Math.random() * bgCanvas.width,
        y: Math.random() * bgCanvas.height,
        r: 1.5 + Math.random() * 2.5,
        vy: -(0.2 + Math.random() * 0.45),
        a: 0.35 + Math.random() * 0.55
      }));
    }
    spawnItems();

    function burstHearts(cx, cy) {
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI * 2 * i) / 10;
        hearts.push({
          x: cx, y: cy, s: 14 + Math.random() * 12,
          vy: Math.sin(ang) * 2.2 - 1.5,
          vx: Math.cos(ang) * 2.2,
          phase: Math.random() * 3,
          c: '#E11D48', temp: true
        });
      }
      if (hearts.length > 44) hearts.splice(16, hearts.length - 44);
    }

    function drawHeart(ctx, x, y, s, rot, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s * 0.9, -s * 0.25, -s * 0.55, -s * 0.95, 0, -s * 0.42);
      ctx.bezierCurveTo(s * 0.55, -s * 0.95, s * 0.9, -s * 0.25, 0, s * 0.35);
      const grad = ctx.createRadialGradient(-s * 0.22, -s * 0.35, s * 0.1, 0, 0, s);
      grad.addColorStop(0, '#FFE4E6');
      grad.addColorStop(0.4, color);
      grad.addColorStop(1, '#BE123C');
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.78;
      ctx.fill();
      ctx.restore();
    }

    function renderBg(ts) {
      bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
      particles.forEach((p) => {
        p.y += p.vy;
        if (p.y < -10) { p.y = bgCanvas.height + 10; p.x = Math.random() * bgCanvas.width; }
        bgCtx.fillStyle = 'rgba(255, 252, 240,' + p.a + ')';
        bgCtx.beginPath(); bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2); bgCtx.fill();
      });
      flowers.forEach((f) => {
        f.y += f.vy; f.rot += f.vr;
        if (f.y < -30) { f.y = bgCanvas.height + 30; f.x = Math.random() * bgCanvas.width; }
        bgCtx.save(); bgCtx.translate(f.x, f.y); bgCtx.rotate(f.rot); bgCtx.globalAlpha = 0.72;
        for (let i = 0; i < 5; i++) {
          bgCtx.rotate((Math.PI * 2) / 5);
          bgCtx.fillStyle = '#FFFDF9';
          bgCtx.beginPath(); bgCtx.ellipse(0, -f.r * 0.65, f.r * 0.35, f.r * 0.55, 0, 0, Math.PI * 2); bgCtx.fill();
        }
        bgCtx.fillStyle = '#FBBF24';
        bgCtx.beginPath(); bgCtx.arc(0, 0, f.r * 0.28, 0, Math.PI * 2); bgCtx.fill();
        bgCtx.restore();
      });
      hearts.forEach((h) => {
        h.y += h.vy; h.x += h.vx + Math.sin(ts * 0.0015 + h.phase) * 0.25;
        if (!h.temp && h.y < -30) { h.y = bgCanvas.height + 30; h.x = Math.random() * bgCanvas.width; }
        drawHeart(bgCtx, h.x, h.y, h.s, Math.sin(ts * 0.0012 + h.phase) * 0.22, h.c);
      });
      requestAnimationFrame(renderBg);
    }
    requestAnimationFrame(renderBg);

    document.addEventListener('click', (e) => {
      if (e.target === bgCanvas) {
        burstHearts(e.clientX, e.clientY);
        AudioEngine.chime();
      }
    });

    // ---- 3. Populate Content ----
    document.getElementById('opening-kicker').textContent = 'For ' + (DATA.friendName || 'You') + ' · ' + DATA.dateLabel;
    document.getElementById('brand-home-btn').textContent = 'For ' + (DATA.friendName || 'You');
    document.getElementById('cover-kicker').textContent = 'For ' + (DATA.friendName || 'You') + ' · ' + DATA.dateLabel;
    document.getElementById('cover-headline').textContent = DATA.coverHeadline;
    document.getElementById('cover-sub').textContent = DATA.coverSubtitle;
    document.getElementById('open-letter-btn').textContent = (DATA.coverButtonLabel || 'Open Your Letter') + ' →';
    document.getElementById('cover-sender').textContent = 'Prepared with care by ' + DATA.senderName;
    const coverImgEl = document.getElementById('cover-photo-img');
    if (DATA.coverPhoto) {
      coverImgEl.src = DATA.coverPhoto;
    } else {
      coverImgEl.style.display = 'none';
      const ph = document.createElement('div');
      ph.style.cssText = 'width:100%;aspect-ratio:3/4;background:linear-gradient(155deg,#FFF8F1,#F7DEC9);display:flex;align-items:center;justify-content:center;font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:24px;color:#9F1239;';
      ph.textContent = 'For ' + (DATA.friendName || 'You');
      coverImgEl.parentNode.insertBefore(ph, coverImgEl);
    }
    document.getElementById('cover-photo-cap').textContent = DATA.coverPhotoCaption;

    document.getElementById('env-sender').textContent = 'A Note From ' + DATA.senderName;
    document.getElementById('env-greeting').textContent = DATA.letterGreeting;
    document.getElementById('env-prompt-name').textContent = 'Tap the letter to open, ' + (DATA.friendName || 'You');

    document.getElementById('chapter-1-meta').textContent = 'Our Complete Story · ' + DATA.dateLabel;
    document.getElementById('letter-from').textContent = 'A Note From ' + DATA.senderName;
    document.getElementById('letter-greeting').textContent = DATA.letterGreeting;
    document.getElementById('letter-paragraphs').innerHTML = DATA.letterParagraphs.map((p) => '<p>' + p.replace(/</g, '&lt;') + '</p>').join('');
    document.getElementById('letter-closing').textContent = DATA.letterClosing;
    document.getElementById('letter-sender').textContent = DATA.senderName;
    document.getElementById('letter-quote').textContent = '“' + DATA.letterPullQuote + '”';

    const mediaBox = document.getElementById('letter-media-box');
    if (DATA.stillLifeVideo) {
      mediaBox.innerHTML = '<video src="' + DATA.stillLifeVideo + '" autoplay muted loop playsinline controls></video><div class="portrait-cap">Fig. 1 — Written with gratitude for ' + (DATA.friendName || 'You').replace(/</g, '&lt;') + '</div>';
    } else if (DATA.stillLifeImage) {
      mediaBox.innerHTML = '<img src="' + DATA.stillLifeImage + '" alt="Stationery" /><div class="portrait-cap">Fig. 1 — Written with gratitude for ' + (DATA.friendName || 'You').replace(/</g, '&lt;') + '</div>';
    } else {
      mediaBox.classList.add('hidden');
    }

    document.getElementById('video-title').textContent = DATA.videoTitle;
    document.getElementById('video-caption').textContent = DATA.videoCaption;
    document.getElementById('reveal-carousel-btn').textContent = '🎞 ' + (DATA.scrapbookButtonLabel || 'Open Our Sweet Memoirs') + ' ♥';
    document.getElementById('carousel-quote').textContent = DATA.scrapbookQuote;

    // Render Separate Photo Memories Grid
    const memGrid = document.getElementById('memories-grid');
    if (!DATA.memories || DATA.memories.length === 0) {
      memGrid.innerHTML = '<div style="grid-column:1/-1;background:#fff;border:1px dashed #D6BFA9;padding:32px;text-align:center;color:#57534E;">No memories in this gallery.</div>';
    } else {
      DATA.memories.forEach((m, idx) => {
        const card = document.createElement(m.videoDataUrl ? 'article' : 'button');
        if (card instanceof HTMLButtonElement) card.type = 'button';
        card.className = 'memory-card';
        card.innerHTML =
          '<div style="font-size:12px;color:#78716C;margin-bottom:4px;">' + m.dateOrPlace.replace(/</g, '&lt;') + '</div>' +
          '<div class="serif" style="font-size:22px;font-weight:500;margin-bottom:6px;">' + m.title.replace(/</g, '&lt;') + '</div>' +
          '<div style="font-size:13.5px;color:#57534E;">' + m.caption.replace(/</g, '&lt;') + '</div>';
        const media = document.createElement(m.videoDataUrl ? 'video' : 'img');
        if (media instanceof HTMLVideoElement) {
          media.src = m.videoDataUrl;
          media.controls = true;
          media.playsInline = true;
          media.preload = 'metadata';
          media.setAttribute('aria-label', m.title);
        } else {
          media.src = m.image || '';
          media.alt = m.title;
          card.addEventListener('click', () => askStickerPrompt(() => openFullscreen(idx, 'photo')));
        }
        card.insertBefore(media, card.firstChild);
        memGrid.appendChild(card);
      });
    }

    // Render Merged Story Phases (Phase 1 inside Letter -> Phase 2 before Media -> Phase 3+ & Ending Surprise inside Finale)
    const safePhases = Array.isArray(DATA.phases) ? DATA.phases : [];
    document.getElementById('phases-subtitle').textContent =
      DATA.phasesSubtitle || 'How our conversations started unexpectedly during coaching days—every chapter woven into this letter.';

    function buildPhaseRow(p, idx, reversed) {
      const row = document.createElement('div');
      row.className = 'phase-row' + (reversed ? ' rev' : '');

      const photoCol = document.createElement('div');
      photoCol.className = 'phase-photo-col';
      const frame = document.createElement('figure');
      frame.className = 'phase-photo-card';
      frame.style.margin = '0';
      if (p.videoDataUrl) {
        const video = document.createElement('video');
        video.src = p.videoDataUrl;
        video.muted = true;
        video.loop = true;
        video.autoplay = true;
        video.playsInline = true;
        video.controls = true;
        video.style.width = '100%';
        video.style.height = '100%';
        video.style.objectFit = 'cover';
        frame.appendChild(video);
      } else if (p.photo) {
        const img = document.createElement('img');
        img.src = p.photo;
        img.alt = p.title || '';
        img.addEventListener('click', () => openFullscreen(idx, 'phase'));
        frame.appendChild(img);
      } else {
        const empty = document.createElement('div');
        empty.style.cssText = 'width:100%;aspect-ratio:4/3;background:#F5F1E9;display:flex;align-items:center;justify-content:center;color:#78716C;font-style:italic;';
        empty.textContent = p.title || 'Phase memory';
        frame.appendChild(empty);
      }
      const cap = document.createElement('figcaption');
      cap.className = 'portrait-cap';
      cap.textContent = p.photoCaption || p.periodLabel || '';
      frame.appendChild(cap);
      photoCol.appendChild(frame);

      const storyCol = document.createElement('div');
      storyCol.className = 'phase-story-col';
      const card = document.createElement('article');
      card.className = 'phase-story-embedded';
      card.innerHTML =
        '<div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#9F1239;margin-bottom:8px;">' +
        (p.phaseNumber || '').replace(/</g, '&lt;') +
        (p.periodLabel ? ' · <span style="color:#78716C;text-transform:none;letter-spacing:0;">' + p.periodLabel.replace(/</g, '&lt;') + '</span>' : '') +
        '</div>' +
        '<h3 class="serif" style="font-size:32px;font-weight:500;margin:0 0 12px;">' + (p.title || '').replace(/</g, '&lt;') + '</h3>' +
        '<div style="width:48px;height:1px;background:rgba(159,18,57,0.5);margin-bottom:14px;"></div>' +
        '<p style="margin:0;font-size:16.5px;line-height:1.82;color:#292524;">' + (p.story || '').replace(/</g, '&lt;') + '</p>';

      storyCol.appendChild(card);
      row.appendChild(photoCol);
      row.appendChild(storyCol);
      return row;
    }

    if (safePhases[0]) {
      document.getElementById('story-phases').classList.remove('hidden');
      document.getElementById('phase-1-slot').appendChild(buildPhaseRow(safePhases[0], 0, false));
    }
    if (safePhases[1]) {
      document.getElementById('thread-1-2').classList.remove('hidden');
      document.getElementById('phase-2-card').classList.remove('hidden');
      document.getElementById('phase-2-slot').appendChild(buildPhaseRow(safePhases[1], 1, true));
    }

    const finalePhasesSlot = document.getElementById('finale-phases-slot');
    const finalePhases = safePhases.slice(2);
    finalePhases.forEach((p, offset) => {
      const wrap = document.createElement('div');
      if (offset > 0) {
        wrap.style.cssText = 'margin-top:36px;padding-top:34px;border-top:1px solid #E8D5C4;';
      }
      wrap.appendChild(buildPhaseRow(p, offset + 2, offset % 2 === 1));
      finalePhasesSlot.appendChild(wrap);
    });
    if (finalePhases.length > 0) {
      const notesBox = document.getElementById('little-notes');
      notesBox.style.marginTop = '36px';
      notesBox.style.paddingTop = '34px';
      notesBox.style.borderTop = '1px solid #E8D5C4';
    }

    // Collect pre-loaded photo choices for the ending surprise
    const surpriseChoices = [];
    const seenChoiceSrc = new Set();
    function addSurpriseChoice(id, label, src) {
      if (!src || seenChoiceSrc.has(src)) return;
      seenChoiceSrc.add(src);
      surpriseChoices.push({ id, label, src });
    }
    const finaleSurprisePhase = [...safePhases].reverse().find((p) => p.surpriseTitle || p.surpriseMessage || p.surprisePhoto);
    if (finaleSurprisePhase && finaleSurprisePhase.surprisePhoto) {
      addSurpriseChoice('surprise-main', 'Special Portrait', finaleSurprisePhase.surprisePhoto);
    }
    if (DATA.coverPhoto) addSurpriseChoice('cover', 'Cover Portrait', DATA.coverPhoto);
    safePhases.forEach((p, idx) => {
      if (p.photo) addSurpriseChoice('phase-' + idx, p.title || p.phaseNumber || 'Memory', p.photo);
    });
    (DATA.memories || []).forEach((m, idx) => {
      if (m.image) addSurpriseChoice('mem-' + idx, m.title || 'Photo', m.image);
    });
    if (DATA.stillLifeImage) addSurpriseChoice('letter', 'Letter Keepsake', DATA.stillLifeImage);

    function createAsciiEngine(stageWrap, canvasEl, statusEl) {
      const aCtx = canvasEl.getContext('2d');
      const RAMP = '  .:-~=+*?!7%8@0';
      const BG_RAMP = ' .,:;~-';
      const SCRAMBLE = '!<>-_\\\\/[]{}=+*^?#%@$&01';
      const FONT = "'Courier New', ui-monospace, Menlo, monospace";
      const CHAR_ASPECT = 0.6;
      const REVEAL_SECONDS = 3.4;
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
      const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
      const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

      let theme = 'dark';
      let image = null;
      let settings = { face: { x: 0.5, y: 0.36, w: 0.2, h: 0.26 }, wind: { x: 1, y: 0 } };
      const savedCalib = {};
      let currentSrc = '';
      let calib = null;
      let cells = [], grid = [], eyes = [];
      let cols = 0, rows = 0, cellW = 0, cellH = 0, offsetX = 0, offsetY = 0;
      let stage = { w: 0, h: 0 };
      let bg = { cols: 0, rows: 0, w: 0, h: 0, skip: null };
      let mouseRadius = 160;
      let grain = null;
      let startTime = performance.now();
      let destroyed = false;
      const mouse = { x: 0, y: 0, sx: 0, sy: 0, active: false, presence: 0 };
      const gaze = { x: 0, y: 0 };
      const ripples = [];
      const dust = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), s: 0.2 + Math.random() * 0.8, p: Math.random() * 6.28 }));
      const bloomCanvas = document.createElement('canvas');
      const bCtx = bloomCanvas.getContext('2d');

      function showStatus(msg, ttl) {
        if (!statusEl) return;
        statusEl.textContent = msg || '';
        statusEl.classList.toggle('hidden', !msg);
        if (msg && ttl) setTimeout(() => { if (!calib && statusEl.textContent === msg) statusEl.classList.add('hidden'); }, ttl);
      }

      function applyTheme() {
        stageWrap.style.background = theme === 'dark' ? '#050505' : '#FBF7F2';
        for (const cell of cells) {
          const n = clamp(((theme === 'dark' ? cell.lum : 1 - cell.lum) - 0.04) / 0.92, 0, 1);
          const ink = (0.2 + 0.8 * Math.pow(n, 0.85)) * (0.45 + 0.55 * cell.fade);
          cell.ink = ink;
          cell.ch = cell.wisp || RAMP[clamp(Math.round(ink * (RAMP.length - 1)), 0, RAMP.length - 1)];
          const grey = (cell.R + cell.G + cell.B) / 3, sat = 1.35;
          let r = grey + (cell.R - grey) * sat, g = grey + (cell.G - grey) * sat, b = grey + (cell.B - grey) * sat;
          const m = Math.max(r, g, b, 1);
          const value = theme === 'dark' ? 120 + ink * 135 : 110 - ink * 100;
          r = clamp((r / m) * value, 0, 255) | 0; g = clamp((g / m) * value, 0, 255) | 0; b = clamp((b / m) * value, 0, 255) | 0;
          cell.color = 'rgb(' + r + ',' + g + ',' + b + ')';
        }
        const gc = document.createElement('canvas');
        gc.width = 160; gc.height = 160;
        const gctx = gc.getContext('2d');
        const gimg = gctx.createImageData(160, 160);
        for (let i = 0; i < gimg.data.length; i += 4) {
          const v = Math.random() * 255;
          gimg.data[i] = gimg.data[i + 1] = gimg.data[i + 2] = v; gimg.data[i + 3] = 255;
        }
        gctx.putImageData(gimg, 0, 0);
        grain = aCtx.createPattern(gc, 'repeat');
      }

      function buildEyes() {
        eyes = (settings.eyes || []).map((e) => {
          const cx = e.x * cols, cy = e.y * rows, rx = (e.w * cols) / 2, ry = Math.max((e.h * rows) / 2, 1.5);
          const list = [];
          for (let r = Math.floor(cy - ry); r <= Math.ceil(cy + ry); r++) {
            for (let c = Math.floor(cx - rx); c <= Math.ceil(cx + rx); c++) {
              const cell = grid[r] && grid[r][c];
              if (!cell) continue;
              const u = (c - cx) / rx, v = (r - cy) / ry;
              if (u * u + v * v <= 1) { cell.eye = { u, v }; list.push(cell); }
            }
          }
          const lid = (grid[Math.round(cy - ry - 1.5)] && grid[Math.round(cy - ry - 1.5)][Math.round(cx)]) || list[0];
          for (const cell of list) cell.eye.lid = lid;
          return { cells: list, cx, cy, rx, ry };
        });
      }

      function addFlyaways() {
        const SUB = 4, w = cols * SUB, h = rows * SUB;
        if (w <= 0 || h <= 0) return;
        const hi = document.createElement('canvas');
        hi.width = w; hi.height = h;
        const hctx = hi.getContext('2d', { willReadFrequently: true });
        hctx.drawImage(image, 0, 0, w, h);
        const d = hctx.getImageData(0, 0, w, h).data;
        const dark = new Uint8Array(w * h);
        for (let i = 0; i < w * h; i++) {
          const j = i * 4;
          if (d[j + 3] < 128) continue;
          if ((0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]) / 255 < 0.8) dark[i] = 1;
        }
        const face = settings.face || { x: 0.5 };
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (grid[r][c]) continue;
            let touching = false;
            for (let y = r - 1; y <= r + 1 && !touching; y++) {
              for (let x = c - 1; x <= c + 1; x++) if (grid[y] && grid[y][x]) { touching = true; break; }
            }
            if (touching) continue;
            let n = 0, R = 0, G = 0, B = 0;
            for (let y = r * SUB; y < (r + 1) * SUB; y++) {
              for (let x = c * SUB; x < (c + 1) * SUB; x++) {
                const i = y * w + x;
                if (dark[i]) { n++; R += d[i * 4]; G += d[i * 4 + 1]; B += d[i * 4 + 2]; }
              }
            }
            const cover = n / (SUB * SUB);
            if (cover < 0.06 || cover > 0.55) continue;
            let m = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
            for (let y = (r - 1) * SUB; y < (r + 2) * SUB; y++) {
              for (let x = (c - 1) * SUB; x < (c + 2) * SUB; x++) {
                if (x < 0 || y < 0 || x >= w || y >= h || !dark[y * w + x]) continue;
                const X = x * CHAR_ASPECT, Y = y;
                m++; sx += X; sy += Y; sxx += X * X; syy += Y * Y; sxy += X * Y;
              }
            }
            const mx = sx / m, my = sy / m;
            const cxx = sxx / m - mx * mx, cyy = syy / m - my * my, cxy = sxy / m - mx * my;
            const angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
            const spread = Math.sqrt((cxx - cyy) ** 2 + 4 * cxy * cxy) / (cxx + cyy + 1e-6);
            let ch = '~';
            if (spread > 0.35) {
              const a = ((angle % Math.PI) + Math.PI) % Math.PI;
              ch = a < Math.PI / 8 || a > (7 * Math.PI) / 8 ? '-' : a < (3 * Math.PI) / 8 ? '\\\\' : a < (5 * Math.PI) / 8 ? '|' : '/';
            }
            const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
            cells.push({
              c, r, R: R / n, G: G / n, B: B / n, lum: 0.3, wisp: ch,
              fade: clamp(cover * 2.2, 0.25, 0.85), hair: 1, strand, body: r / rows,
              sPhase: hash(strand, 1) * 6.283, sSpeed: 0.6 + hash(strand, 2) * 0.8,
              sAmp: (0.7 + hash(strand, 3) * 0.8) * (0.4 + 0.6 * smooth(face.x - 0.05, face.x + 0.3, c / cols)),
              delay: 0.4 + (REVEAL_SECONDS - 1.2) + hash(c, r) * 0.6, seed: hash(r, c, 7),
            });
          }
        }
      }

      function build() {
        const rect = stageWrap.getBoundingClientRect();
        const W = Math.max(Math.round(rect.width), 1), H = Math.max(Math.round(rect.height), 1);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvasEl.width = W * dpr; canvasEl.height = H * dpr;
        canvasEl.style.width = W + 'px'; canvasEl.style.height = H + 'px';
        aCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        stage = { w: W, h: H };
        if (!image || !image.width || !image.height) return;

        const charSize = H < 460 ? 7.2 : 9.2;
        const imgAspect = image.width / image.height;
        const portraitH = W >= H ? H * (imgAspect > 1 ? 0.96 : 1.06) : Math.min(H * 0.9, (W * 0.94) / imgAspect);
        rows = clamp(Math.round(portraitH / charSize), 38, 120);
        cols = Math.max(20, Math.round((rows * imgAspect) / CHAR_ASPECT));
        cellH = portraitH / rows; cellW = cellH * CHAR_ASPECT;
        offsetX = (W - cols * cellW) / 2;
        offsetY = W >= H ? H * 0.04 : (H - rows * cellH) / 2;
        mouseRadius = Math.max(95, H * 0.17);

        const off = document.createElement('canvas');
        off.width = cols; off.height = rows;
        const octx = off.getContext('2d', { willReadFrequently: true });
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(image, 0, 0, cols, rows);
        const px = octx.getImageData(0, 0, cols, rows).data;
        const lumAt = (c, r) => {
          const j = (clamp(r, 0, rows - 1) * cols + clamp(c, 0, cols - 1)) * 4;
          return (0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2]) / 255;
        };
        const localMean = (c, r) => {
          let sum = 0, n = 0;
          for (let y = r - 2; y <= r + 2; y++) for (let x = c - 4; x <= c + 4; x++) { sum += lumAt(x, y); n++; }
          return sum / n;
        };
        const isBackdrop = (c, r) => {
          const j = (r * cols + c) * 4;
          if (px[j + 3] < 200) return true;
          const sat = Math.max(px[j], px[j + 1], px[j + 2]) - Math.min(px[j], px[j + 1], px[j + 2]);
          return lumAt(c, r) > 0.85 && sat < 26;
        };
        const bgMask = new Uint8Array(cols * rows);
        const stack = [];
        for (let c = 0; c < cols; c++) stack.push(c, 0, c, rows - 1);
        for (let r = 0; r < rows; r++) stack.push(0, r, cols - 1, r);
        while (stack.length) {
          const r = stack.pop(), c = stack.pop();
          if (c < 0 || r < 0 || c >= cols || r >= rows || bgMask[r * cols + c] || !isBackdrop(c, r)) continue;
          bgMask[r * cols + c] = 1;
          stack.push(c + 1, r, c - 1, r, c, r + 1, c, r - 1);
        }
        const bgAt = (c, r) => c < 0 || r < 0 || c >= cols || r >= rows ? r < rows : bgMask[r * cols + c];

        const face = settings.face || { x: 0.5, y: 0.36, w: 0.2, h: 0.26 };
        const fcx = face.x * cols, fcy = face.y * rows;
        cells = []; grid = Array.from({ length: rows }, () => new Array(cols).fill(null));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const i = (r * cols + c) * 4;
            if (bgAt(c, r) || bgAt(c - 1, r) || bgAt(c + 1, r) || bgAt(c, r - 1) || bgAt(c, r + 1)) continue;
            const R = px[i], G = px[i + 1], B = px[i + 2];
            const base = lumAt(c, r);
            const detail = base - localMean(c, r);
            const lum = clamp(base + detail * 1.6, 0, 1);
            const fd = Math.hypot((c - fcx) / (face.w * cols), (r - fcy) / (face.h * rows));
            const cell = {
              c, r, R, G, B, lum, body: r / rows, fade: 1,
              hair: fd > 1 && lum < 0.33 ? clamp((fd - 1) * 1.4, 0, 1) * smooth(fcy - face.h * rows, rows * 0.7, r) : 0,
              delay: 0.35 + clamp(fd / 3.2, 0, 1) * (REVEAL_SECONDS - 1.2) + hash(c, r) * 0.55,
              seed: hash(r, c, 7),
            };
            if (cell.hair) {
              const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
              cell.strand = strand; cell.sPhase = hash(strand, 1) * 6.283;
              cell.sSpeed = 0.6 + hash(strand, 2) * 0.8;
              cell.windSide = smooth(face.x - 0.05, face.x + 0.3, c / cols);
            }
            cells.push(cell); grid[r][c] = cell;
          }
        }

        bg.h = cellH * 2; bg.w = bg.h * CHAR_ASPECT;
        bg.cols = Math.ceil(W / bg.w); bg.rows = Math.ceil(H / bg.h);
        bg.skip = new Uint8Array(bg.cols * bg.rows);
        for (let r = 0; r < bg.rows; r++) for (let c = 0; c < bg.cols; c++) {
          const gc = Math.floor(((c + 0.5) * bg.w - offsetX) / cellW);
          const gr = Math.floor(((r + 0.5) * bg.h - offsetY) / cellH);
          if (grid[gr] && grid[gr][gc]) bg.skip[r * bg.cols + c] = 1;
        }

        const sorted = cells.map((k) => k.lum).sort((a, b) => a - b);
        const lo = sorted[Math.floor(sorted.length * 0.03)] || 0, hi = sorted[Math.floor(sorted.length * 0.97)] || 1;
        for (const k of cells) k.lum = clamp((k.lum - lo) / (hi - lo || 1), 0, 1);

        const FEATHER = Math.max(4, Math.round(48 / cellH));
        const dist = new Float32Array(cols * rows).fill(FEATHER);
        const queue = [];
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (bgMask[i]) { dist[i] = 0; queue.push(i); }
          else { const edge = Math.min(c + 1, cols - c, r + 1, rows - r); if (edge < FEATHER) { dist[i] = edge; queue.push(i); } }
        }
        for (let q = 0; q < queue.length; q++) {
          const i = queue[q], c = i % cols, r = (i / cols) | 0, d = dist[i] + 1;
          if (d >= FEATHER) continue;
          for (const j of [c > 0 ? i - 1 : -1, c < cols - 1 ? i + 1 : -1, r > 0 ? i - cols : -1, r < rows - 1 ? i + cols : -1]) {
            if (j >= 0 && dist[j] > d) { dist[j] = d; queue.push(j); }
          }
        }
        for (const k of cells) {
          const f = smooth(0, FEATHER, dist[k.r * cols + k.c]);
          k.fade = f;
          if (k.hair) {
            const loose = f < 0.9;
            const active = hash(k.strand, 4) > 0.75 || (loose && hash(k.strand, 5) > 0.4);
            k.sAmp = active ? (0.6 + hash(k.strand, 3) * 0.9) * (0.3 + 0.7 * k.windSide) : 0.08;
          }
        }

        addFlyaways();
        applyTheme();
        buildEyes();
      }

      function blinkAmount(t) {
        const period = 4.2, n = Math.floor(t / period), local = t - n * period - hash(n, 3) * 1.5;
        const one = (x) => (x > 0 && x < 0.22 ? Math.sin((x / 0.22) * Math.PI) : 0);
        return Math.max(one(local), hash(n, 9) > 0.7 ? one(local - 0.3) : 0);
      }

      function loop(now) {
        if (destroyed) return;
        requestAnimationFrame(loop);
        const { w: W, h: H } = stage;
        if (W <= 0 || H <= 0) return;
        const t = (now - startTime) / 1000;
        const motion = calib ? 0 : reduceMotion ? 0.2 : 1;
        const dark = theme === 'dark';

        aCtx.fillStyle = dark ? '#050505' : '#FBF7F2';
        aCtx.fillRect(0, 0, W, H);
        if (!cells.length) return;

        mouse.sx += (mouse.x - mouse.sx) * 0.14;
        mouse.sy += (mouse.y - mouse.sy) * 0.14;
        mouse.presence += ((mouse.active ? 1 : 0) - mouse.presence) * 0.06;

        if (bg.skip) {
          aCtx.font = (bg.h * 0.95) + 'px ' + FONT;
          aCtx.textBaseline = 'top';
          aCtx.fillStyle = dark ? 'rgb(205,205,205)' : 'rgb(110,95,85)';
          const tm = t * motion, fade = smooth(0, 1.5, t);
          for (let r = 0; r < bg.rows; r++) for (let c = 0; c < bg.cols; c++) {
            if (bg.skip[r * bg.cols + c]) continue;
            const n = Math.sin(c * 0.09 + tm * 0.35) + Math.sin(r * 0.15 - tm * 0.25 + c * 0.03) + Math.sin((c + r) * 0.05 + tm * 0.2);
            const v = (n + 3) / 6, u = c / bg.cols, w = r / bg.rows;
            const beam = Math.exp(-Math.pow((u - 0.15 - w * 0.55) * 4.2, 2)) * (1 - w * 0.5);
            const level = v * (0.35 + beam * 0.9);
            if (level < 0.26) continue;
            aCtx.globalAlpha = fade * clamp((level - 0.26) * (dark ? 0.9 : 0.55), 0, 0.42);
            aCtx.fillText(BG_RAMP[clamp(Math.floor(level * BG_RAMP.length), 1, BG_RAMP.length - 1)], c * bg.w, r * bg.h);
          }
          aCtx.globalAlpha = 1;
          aCtx.fillStyle = dark ? 'rgba(255,255,255,0.35)' : 'rgba(159,18,57,0.18)';
          for (const d of dust) {
            aCtx.fillRect(((d.x + t * 0.004 * d.s) % 1) * W, ((d.y - t * 0.006 * d.s + 1) % 1) * H + Math.sin(t * 0.5 + d.p) * 8, d.s * 1.8, d.s * 1.8);
          }
        }

        const face = settings.face || { x: 0.5, y: 0.36 };
        const eyeY = eyes.length ? eyes[0].cy / rows : face.y;
        const intro = easeOut(t / (REVEAL_SECONDS + 1.5));
        const fx = offsetX + face.x * cols * cellW;
        const fy = offsetY + (eyeY + (face.y - eyeY) * intro) * rows * cellH;
        const zoom = (1 + (1 - intro) * 0.8 * motion) * (1 + motion * 0.05 * smooth(REVEAL_SECONDS, REVEAL_SECONDS + 5, t) * (0.5 - 0.5 * Math.cos(t * 0.14)));
        const driftX = Math.sin(t * 0.21) * 7 * motion, driftY = Math.cos(t * 0.17) * 4.5 * motion;
        const breathe = Math.sin(t * 1.25) * motion;

        aCtx.save();
        aCtx.translate(fx + driftX, fy + driftY);
        aCtx.scale(zoom, zoom);
        aCtx.translate(-fx, -fy);
        const toWorld = (sx, sy) => [(sx - fx - driftX) / zoom + fx, (sy - fy - driftY) / zoom + fy];
        const [mx, my] = toWorld(mouse.sx, mouse.sy);
        const R = mouseRadius / zoom, pres = mouse.presence;

        if (pres > 0.01) {
          const spot = aCtx.createRadialGradient(mx, my, 0, mx, my, R * 1.3);
          spot.addColorStop(0, dark ? 'rgba(255,255,255,' + (0.12 * pres) + ')' : 'rgba(255,255,255,' + (0.48 * pres) + ')');
          spot.addColorStop(1, 'rgba(0,0,0,0)');
          aCtx.fillStyle = spot;
          aCtx.fillRect(mx - R * 1.3, my - R * 1.3, R * 2.6, R * 2.6);
        }

        const eyeMidX = offsetX + (eyes.length ? eyes.reduce((s, e) => s + e.cx, 0) / eyes.length : cols * 0.5) * cellW;
        const eyeMidY = offsetY + (eyes.length ? eyes[0].cy : rows * 0.34) * cellH;
        const wanderX = Math.sin(t * 0.4) * 0.4, wanderY = Math.sin(t * 0.3) * 0.2;
        gaze.x += (wanderX + (clamp((mx - eyeMidX) / 260, -1, 1) - wanderX) * pres - gaze.x) * 0.08;
        gaze.y += (wanderY + (clamp((my - eyeMidY) / 260, -1, 1) - wanderY) * pres - gaze.y) * 0.08;
        const blink = blinkAmount(t), wind = settings.wind || { x: 1, y: 0 }, chestX = offsetX + cols * cellW * 0.5;
        for (let i = ripples.length - 1; i >= 0; i--) if (t - ripples[i].t > 2.5) ripples.splice(i, 1);
        const rippleWorld = ripples.map((rp) => { const [x, y] = toWorld(rp.x, rp.y); return { x, y, age: t - rp.t }; });

        aCtx.font = 'bold ' + (cellH * 1.1) + 'px ' + FONT;
        aCtx.textBaseline = 'top';
        let lastStyle = '';
        const glowing = [];
        for (const cell of cells) {
          const p = (t - cell.delay) / 0.7;
          if (p <= 0) continue;
          let ch = cell.ch, color = cell.color, alpha = cell.fade;
          if (p < 1) { alpha *= p; ch = SCRAMBLE[Math.floor(t * 30 + cell.seed * 100) % SCRAMBLE.length]; }
          let x = offsetX + cell.c * cellW, y = offsetY + cell.r * cellH, glow = 0;
          const lower = smooth(0.45, 1, cell.body);
          y -= breathe * 3.2 * lower;
          x += (x - chestX) * 0.006 * breathe * lower + Math.sin(t * 0.55) * 1.6 * lower * motion;
          if (cell.hair && cell.sAmp) {
            const w = cell.hair * motion * cell.sAmp, sp = cell.sSpeed, ph = cell.sPhase;
            const gust = Math.pow(0.5 + 0.5 * Math.sin(t * sp + ph - cell.r * 0.09), 2);
            const flutter = Math.sin(t * sp * 3.1 + cell.r * 0.35 + ph * 2) * 0.25;
            x += (wind.x * gust * 2.4 + flutter) * w * cellW;
            y += wind.y * gust * 2.4 * w * cellH * 0.6;
          }
          if (cell.eye && p >= 1) {
            const src = grid[cell.r - Math.round(gaze.y)] && grid[cell.r - Math.round(gaze.y)][cell.c - Math.round(gaze.x * 2)];
            if (src && src.eye && Math.abs(cell.eye.u) < 0.85) { ch = src.ch; color = src.color; }
            const lidLine = -1 + 2.2 * blink;
            if (cell.eye.v < lidLine - 0.35 && cell.eye.lid) { ch = cell.eye.lid.ch; color = cell.eye.lid.color; }
            else if (cell.eye.v < lidLine + 0.35 && blink > 0.05) { ch = '-'; color = dark ? '#2a2a2a' : '#111'; }
          }
          if (pres > 0.01) {
            const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
            if (d2 < R * R) {
              const d = Math.sqrt(d2) || 1, f = Math.pow(1 - d2 / (R * R), 2) * pres, wave = Math.sin(d * 0.09 - t * 6), push = wave * f * 4.5 * motion;
              x += (dx / d) * push; y += (dy / d) * push; glow = Math.max(0, wave) * f * 0.6;
            }
          }
          for (const rp of rippleWorld) {
            const radius = rp.age * 420, rdx = x - rp.x, rdy = y - rp.y, rd = Math.hypot(rdx, rdy), band = 1 - Math.abs(rd - radius) / 50;
            if (band > 0) { const k = band * band * (1 - rp.age / 2.5); x += (rdx / (rd || 1)) * k * 10; y += (rdy / (rd || 1)) * k * 10; glow = Math.max(glow, k); }
          }
          if (p >= 1 && hash(cell.c, cell.r, Math.floor(t * 4)) > 0.996) glow = Math.max(glow, 0.6);
          if (ch === ' ') continue;
          const sk = color + '|' + alpha.toFixed(2);
          if (sk !== lastStyle) { aCtx.fillStyle = color; aCtx.globalAlpha = alpha; lastStyle = sk; }
          aCtx.fillText(ch, x, y);
          if (glow > 0.03) glowing.push(ch, x, y, glow * cell.fade);
        }
        aCtx.fillStyle = dark ? '#ffffff' : '#1C1917';
        for (let i = 0; i < glowing.length; i += 4) {
          aCtx.globalAlpha = Math.min(1, glowing[i + 3] * 0.8);
          aCtx.fillText(glowing[i], glowing[i + 1], glowing[i + 2]);
        }
        aCtx.globalAlpha = 1;
        aCtx.restore();

        if (dark && bCtx) {
          const bw = Math.max(1, Math.ceil(W / 3)), bh = Math.max(1, Math.ceil(H / 3));
          if (bloomCanvas.width !== bw || bloomCanvas.height !== bh) { bloomCanvas.width = bw; bloomCanvas.height = bh; }
          bCtx.drawImage(canvasEl, 0, 0, bw, bh);
          aCtx.save(); aCtx.globalCompositeOperation = 'lighter'; aCtx.globalAlpha = 0.58; aCtx.filter = 'blur(5px)';
          aCtx.drawImage(bloomCanvas, 0, 0, W, H); aCtx.restore();
        }
        const vig = aCtx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, Math.max(W, H) * 0.68);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, dark ? 'rgba(0,0,0,0.58)' : 'rgba(60,30,20,0.14)');
        aCtx.fillStyle = vig; aCtx.fillRect(0, 0, W, H);
        if (grain) {
          aCtx.save(); aCtx.globalAlpha = dark ? 0.05 : 0.04; aCtx.globalCompositeOperation = 'overlay';
          aCtx.translate(Math.random() * 160, Math.random() * 160); aCtx.fillStyle = grain;
          aCtx.fillRect(-160, -160, W + 160, H + 160); aCtx.restore();
        }
        const fadeIn = 1 - smooth(0, 1.1, t);
        if (fadeIn > 0) { aCtx.fillStyle = dark ? 'rgba(5,5,5,' + fadeIn + ')' : 'rgba(251,247,242,' + fadeIn + ')'; aCtx.fillRect(0, 0, W, H); }
      }

      canvasEl.addEventListener('pointermove', (e) => {
        const rect = stageWrap.getBoundingClientRect();
        const x = e.clientX - rect.left, y = e.clientY - rect.top;
        if (!mouse.active && mouse.presence < 0.05) { mouse.sx = x; mouse.sy = y; }
        mouse.x = x; mouse.y = y; mouse.active = true;
      });
      canvasEl.addEventListener('pointerleave', () => { mouse.active = false; });
      canvasEl.addEventListener('pointerdown', (e) => {
        const rect = stageWrap.getBoundingClientRect();
        const x = e.clientX - rect.left, y = e.clientY - rect.top;
        if (calib) {
          calib.pts.push([(x - offsetX) / (cols * cellW), (y - offsetY) / (rows * cellH)]);
          if (calib.pts.length === 1) { showStatus('Tap 2/3: center of the right eye'); return; }
          if (calib.pts.length === 2) { showStatus('Tap 3/3: bottom of the chin'); return; }
          const [[lx, ly], [rx, ry], [, chinY]] = calib.pts;
          const dx = Math.abs(rx - lx), eyeY = (ly + ry) / 2, aspect = image.width / image.height;
          const ew = Math.max(0.03, dx * 0.45), eh = Math.max(0.02, dx * 0.45 * aspect * 0.42);
          settings = {
            ...settings,
            eyes: [{ x: lx, y: ly, w: ew, h: eh }, { x: rx, y: ry, w: ew, h: eh }],
            face: { x: (lx + rx) / 2, y: eyeY + (chinY - eyeY) * 0.25, w: Math.max(0.1, dx), h: Math.max(0.12, (chinY - eyeY) * 0.83) },
          };
          savedCalib[currentSrc] = settings;
          calib = null;
          build();
          showStatus('Blinking & gaze tracking enabled!', 3500);
          return;
        }
        ripples.push({ x, y, t: (performance.now() - startTime) / 1000 });
      });

      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => build()) : null;
      if (ro) ro.observe(stageWrap);
      requestAnimationFrame(loop);

      return {
        loadSrc(src) {
          currentSrc = src;
          const img = new Image();
          img.onload = () => {
            image = img;
            settings = savedCalib[src] || { face: { x: 0.5, y: 0.36, w: 0.2, h: 0.26 }, wind: { x: 1, y: 0 } };
            calib = null;
            startTime = performance.now();
            build();
          };
          img.src = src;
        },
        replay() { startTime = performance.now(); },
        toggleTheme() { theme = theme === 'dark' ? 'paper' : 'dark'; applyTheme(); return theme; },
        startCalib() { if (!image) return; calib = { pts: [] }; startTime = performance.now() - 60000; showStatus('Tap 1/3: center of the left eye'); },
        savePng() {
          const a = document.createElement('a');
          a.download = 'animated-ascii-portrait.png';
          a.href = canvasEl.toDataURL('image/png');
          a.click();
          showStatus('Portrait PNG saved.', 3000);
        },
        rebuild: build,
        destroy() { destroyed = true; if (ro) ro.disconnect(); },
      };
    }

    if (finaleSurprisePhase || surpriseChoices.length > 0) {
      const surpriseSlot = document.getElementById('finale-surprise-slot');
      let open = false;
      let activeAsciiEngine = null;
      let selectedChoice = surpriseChoices[0] || null;
      let viewMode = 'ascii';

      function drawFinaleSurprise() {
        if (activeAsciiEngine) { activeAsciiEngine.destroy(); activeAsciiEngine = null; }
        const title = (finaleSurprisePhase && finaleSurprisePhase.surpriseTitle) || 'A Little Surprise Waiting at the End';
        const message = (finaleSurprisePhase && finaleSurprisePhase.surpriseMessage) || '';

        if (!open) {
          surpriseSlot.className = 'phase-surprise-box';
          surpriseSlot.innerHTML =
            '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">' +
            '<div><div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#9F1239;font-weight:600;margin-bottom:4px;">At The End of Our Story</div>' +
            '<div class="serif" style="font-style:italic;font-size:24px;color:#1C1917;">' + title.replace(/</g, '&lt;') + '</div>' +
            '<div style="font-size:12.5px;color:#57534E;margin-top:4px;">Pick one of our photos inside to watch it come alive as an animated character portrait.</div></div>' +
            '<button type="button" class="btn btn-primary" style="padding:10px 20px;font-size:13px;">🎁 Open Your Ending Surprise</button></div>';
          surpriseSlot.querySelector('button').addEventListener('click', () => {
            askStickerPrompt(() => {
              open = true;
              burstHearts(window.innerWidth / 2, window.innerHeight / 2);
              AudioEngine.chime();
              drawFinaleSurprise();
            });
          });
        } else {
          surpriseSlot.className = 'phase-surprise-open';
          surpriseSlot.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
            '<span style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#9F1239;font-weight:600;">✨ Your Ending Surprise</span>' +
            '<button type="button" id="surp-fold-btn" style="border:0;background:transparent;font-size:12px;color:#78716C;cursor:pointer;">Fold back</button></div>' +
            '<h4 class="serif" style="font-style:italic;font-size:30px;font-weight:500;margin:0 0 8px;">' + title.replace(/</g, '&lt;') + '</h4>' +
            '<p style="margin:0 0 18px;font-size:15.5px;line-height:1.78;color:#44403C;">' + message.replace(/</g, '&lt;') + '</p>' +
            '<div style="padding-top:16px;border-top:1px solid #E8D5C4;">' +
            '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">' +
            '<div><div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#9F1239;">Choose a Photo to Bring to Life</div>' +
            '<div style="font-size:12.5px;color:#57534E;margin-top:2px;">Tap any photo below (or upload one) to watch it transform into a living ASCII portrait.</div></div>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
            '<label class="ascii-tool-btn" style="cursor:pointer;">Upload Photo<input type="file" accept="image/*" id="surp-upload-input" style="display:none;" /></label>' +
            '<button type="button" class="ascii-tool-btn" id="surp-mode-btn">' + (viewMode === 'ascii' ? 'View Original Photo' : 'Living ASCII Art') + '</button>' +
            '</div></div>' +
            '<div class="ascii-choice-grid" id="surp-choice-grid"></div>' +
            '<div id="surp-stage-holder"></div>' +
            '</div>';

          surpriseSlot.querySelector('#surp-fold-btn').addEventListener('click', () => {
            open = false;
            drawFinaleSurprise();
          });

          const choiceGrid = surpriseSlot.querySelector('#surp-choice-grid');
          surpriseChoices.forEach((choice) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ascii-choice-btn' + (selectedChoice && selectedChoice.src === choice.src ? ' active' : '');
            btn.innerHTML = '<img src="' + choice.src + '" alt="" /><div style="font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#44403C;">' + choice.label.replace(/</g, '&lt;') + '</div>';
            btn.addEventListener('click', () => {
              selectedChoice = choice;
              viewMode = 'ascii';
              burstHearts(window.innerWidth / 2, window.innerHeight / 2);
              drawFinaleSurprise();
            });
            choiceGrid.appendChild(btn);
          });

          surpriseSlot.querySelector('#surp-mode-btn').addEventListener('click', () => {
            viewMode = viewMode === 'ascii' ? 'original' : 'ascii';
            drawFinaleSurprise();
          });

          surpriseSlot.querySelector('#surp-upload-input').addEventListener('change', (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = () => {
              const newChoice = { id: 'custom-' + Date.now(), label: f.name.replace(/\\.[^.]+$/, ''), src: String(r.result) };
              surpriseChoices.unshift(newChoice);
              selectedChoice = newChoice;
              viewMode = 'ascii';
              drawFinaleSurprise();
            };
            r.readAsDataURL(f);
          });

          const holder = surpriseSlot.querySelector('#surp-stage-holder');
          if (selectedChoice) {
            if (viewMode === 'original') {
              holder.innerHTML = '<div style="padding:12px;background:#FFF9F3;border:1px solid #E8D5C4;max-width:560px;"><img src="' + selectedChoice.src + '" alt="" style="width:100%;aspect-ratio:16/10;object-fit:cover;display:block;" /></div>';
            } else {
              holder.innerHTML =
                '<div class="ascii-stage-box" id="ascii-box">' +
                '<div class="ascii-toolbar">' +
                '<span class="serif" style="font-style:italic;font-size:17px;">Living Portrait — ' + selectedChoice.label.replace(/</g, '&lt;') + '</span>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                '<button type="button" class="ascii-tool-btn" id="ascii-theme-btn">Paper Mode</button>' +
                '<button type="button" class="ascii-tool-btn" id="ascii-replay-btn">Replay</button>' +
                '<button type="button" class="ascii-tool-btn" id="ascii-calib-btn">Align Eyes</button>' +
                '<button type="button" class="ascii-tool-btn" id="ascii-save-btn">Save Art</button>' +
                '<button type="button" class="ascii-tool-btn" id="ascii-full-btn">Full Screen</button>' +
                '</div></div>' +
                '<div class="ascii-canvas-wrap" id="ascii-wrap"><canvas id="ascii-canvas"></canvas><div class="ascii-status-toast hidden" id="ascii-toast"></div></div>' +
                '</div>';

              const box = holder.querySelector('#ascii-box');
              const wrap = holder.querySelector('#ascii-wrap');
              const cvs = holder.querySelector('#ascii-canvas');
              const tst = holder.querySelector('#ascii-toast');
              activeAsciiEngine = createAsciiEngine(wrap, cvs, tst);
              activeAsciiEngine.loadSrc(selectedChoice.src);

              holder.querySelector('#ascii-theme-btn').addEventListener('click', (ev) => {
                const next = activeAsciiEngine.toggleTheme();
                ev.currentTarget.textContent = next === 'dark' ? 'Paper Mode' : 'Dark Cinema';
              });
              holder.querySelector('#ascii-replay-btn').addEventListener('click', () => activeAsciiEngine.replay());
              holder.querySelector('#ascii-calib-btn').addEventListener('click', () => activeAsciiEngine.startCalib());
              holder.querySelector('#ascii-save-btn').addEventListener('click', () => activeAsciiEngine.savePng());
              holder.querySelector('#ascii-full-btn').addEventListener('click', (ev) => {
                const isFull = box.classList.toggle('fullscreen');
                ev.currentTarget.textContent = isFull ? 'Exit Full' : 'Full Screen';
                setTimeout(() => activeAsciiEngine && activeAsciiEngine.rebuild(), 40);
              });
            }
          }
        }
      }
      drawFinaleSurprise();
    }

    // Render Notes Grid
    const notesGrid = document.getElementById('notes-grid');
    document.getElementById('notes-eyebrow').textContent =
      DATA.openWhenNotesEyebrow || 'Open Anytime · Little Reminders';
    document.getElementById('notes-title').textContent =
      DATA.openWhenNotesTitle || 'Four small notes for different days';
    DATA.openWhenNotes.forEach((n) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'note-card';
      let open = false;
      function drawNote() {
        btn.innerHTML = '<div><div class="serif" style="font-size:21px;font-weight:600;margin-bottom:10px;">' + n.prompt.replace(/</g, '&lt;') + '</div>' +
          (open ? '<p style="margin:0;font-size:14px;color:#44403C;">' + n.message.replace(/</g, '&lt;') + '</p>' : '<p class="serif" style="margin:0;font-style:italic;color:#78716C;">Sealed note — tap to open</p>') +
          '</div><span style="margin-top:14px;font-size:12px;font-weight:600;color:#9F1239;">' + (open ? 'Tap to fold back' : 'Unseal note') + '</span>';
      }
      drawNote();
      btn.addEventListener('click', () => { open = !open; drawNote(); });
      notesGrid.appendChild(btn);
    });

    // ---- 4. Gift Box Opening & Replay ----
    const openingStage = document.getElementById('opening-stage');
    const mainShell = document.getElementById('main-shell');
    const bottomDock = document.getElementById('bottom-dock');
    const giftBtn = document.getElementById('gift-box-btn');

    function finishOpening() {
      openingStage.classList.add('fade-out');
      setTimeout(() => openingStage.classList.add('hidden'), 550);
      mainShell.classList.remove('dimmed');
      bottomDock.classList.remove('hidden');
    }

    function openGiftBox() {
      giftBtn.classList.add('is-open');
      document.getElementById('opening-title').textContent = 'With love, just for you';
      if (AudioEngine.start()) updateMusicUi(true);
      AudioEngine.chime();
      burstHearts(window.innerWidth / 2, window.innerHeight / 2);
      setTimeout(finishOpening, 1250);
    }

    giftBtn.addEventListener('click', openGiftBox);
    document.getElementById('open-box-cta').addEventListener('click', openGiftBox);
    document.getElementById('skip-box-cta').addEventListener('click', finishOpening);

    // ---- 5. Cute Sticker Yes/No Prompt (with dodging No button) ----
    const stickerModal = document.getElementById('sticker-modal');
    const yesBtn = document.getElementById('sticker-yes-btn');
    const noBtn = document.getElementById('sticker-no-btn');
    let pendingStickerAction = null;
    let dodgeCount = 0;

    function resetStickerArena() {
      dodgeCount = 0;
      yesBtn.style.transform = 'translate(-50px, 0px)';
      noBtn.style.transform = 'translate(50px, 0px)';
      document.getElementById('sticker-question').textContent = DATA.stickerQuestion || 'Do you love me? 🤗';
      document.getElementById('sticker-subtext').textContent = DATA.stickerSubtext || 'Always yours, with all my heart';
    }
    function dodgeNo(e) {
      e.preventDefault();
      dodgeCount++;
      const odd = dodgeCount % 2 === 1;
      yesBtn.style.transform = 'translate(0px, 24px)';
      noBtn.style.transform = 'translate(' + (odd ? -86 : 86) + 'px, ' + (dodgeCount % 4 <= 1 ? -28 : -10) + 'px)';
      const hints = ['Hehe, nice try!', 'Too slow! Try Yes 💕', 'Oops, slipped away!', 'Only Yes works here 😉'];
      document.getElementById('sticker-subtext').textContent = hints[(dodgeCount - 1) % hints.length];
    }
    noBtn.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') dodgeNo(e); });
    noBtn.addEventListener('pointerdown', dodgeNo);
    noBtn.addEventListener('click', dodgeNo);

    function askStickerPrompt(action) {
      pendingStickerAction = action;
      resetStickerArena();
      stickerModal.classList.remove('hidden');
    }
    document.getElementById('sticker-close-btn').addEventListener('click', () => {
      stickerModal.classList.add('hidden');
      pendingStickerAction = null;
    });
    yesBtn.addEventListener('click', () => {
      stickerModal.classList.add('hidden');
      if (AudioEngine.start()) updateMusicUi(true);
      AudioEngine.chime();
      burstHearts(window.innerWidth / 2, window.innerHeight / 2);
      const fn = pendingStickerAction;
      pendingStickerAction = null;
      if (fn) fn();
    });

    // ---- 6. Cover Gate -> Sealed Envelope -> Letter Page ----
    const pageCover = document.getElementById('page-cover');
    const pageLetter = document.getElementById('page-letter');
    const envBtn = document.getElementById('env-btn');
    let currentPage = 'cover';
    let targetSection = null;
    let envelopeReady = false;

    function showCover() {
      currentPage = 'cover';
      envelopeReady = false;
      pageCover.classList.remove('hidden', 'gate-open');
      envBtn.classList.remove('unsealing');
      pageLetter.classList.add('hidden');
      document.getElementById('nav-cover').classList.add('active');
      document.getElementById('nav-letter').classList.remove('active');
      document.getElementById('top-cta-btn').textContent = 'Read Letter';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function showLetter(sectionId) {
      currentPage = 'letter';
      pageCover.classList.add('hidden');
      pageLetter.classList.remove('hidden');
      document.getElementById('nav-cover').classList.remove('active');
      document.getElementById('nav-letter').classList.add('active');
      document.getElementById('top-cta-btn').textContent = 'View Cover';
      if (sectionId) {
        setTimeout(() => {
          const el = document.getElementById(sectionId);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }

    function triggerGateToEnvelope(sectionId) {
      if (currentPage !== 'cover') { showLetter(sectionId); return; }
      targetSection = sectionId;
      pageCover.classList.add('gate-open');
      setTimeout(() => { envelopeReady = true; }, 1400);
    }

    envBtn.addEventListener('click', () => {
      if (!envelopeReady) return;
      envelopeReady = false;
      envBtn.classList.add('unsealing');
      AudioEngine.chime();
      burstHearts(window.innerWidth / 2, window.innerHeight / 2);
      setTimeout(() => showLetter(targetSection), 1350);
    });

    document.getElementById('open-letter-btn').addEventListener('click', () => askStickerPrompt(() => triggerGateToEnvelope('letter-top')));
    document.getElementById('nav-letter').addEventListener('click', () => askStickerPrompt(() => triggerGateToEnvelope('letter-top')));
    document.getElementById('nav-film').addEventListener('click', () => askStickerPrompt(() => triggerGateToEnvelope('video-reveal')));
    document.getElementById('nav-memories').addEventListener('click', () => askStickerPrompt(() => triggerGateToEnvelope('memories')));
    document.getElementById('nav-phases').addEventListener('click', () => askStickerPrompt(() => triggerGateToEnvelope('story-phases')));
    document.getElementById('top-cta-btn').addEventListener('click', () => {
      if (currentPage === 'cover') askStickerPrompt(() => triggerGateToEnvelope('letter-top'));
      else showCover();
    });
    document.getElementById('nav-cover').addEventListener('click', showCover);
    document.getElementById('brand-home-btn').addEventListener('click', showCover);
    document.getElementById('back-to-cover-btn').addEventListener('click', showCover);

    let smileCount = 1;
    document.getElementById('smile-btn').addEventListener('click', () => {
      smileCount++;
      document.getElementById('smile-count').textContent = String(smileCount);
      burstHearts(window.innerWidth / 2, window.innerHeight / 2);
      AudioEngine.chime();
    });

    // ---- 7. 3D Clockwise Muted Video Carousel (Separate Videos Section) ----
    const carouselInvite = document.getElementById('carousel-invite');
    const carouselWrap = document.getElementById('carousel-stage-wrap');
    const carouselViewport = document.getElementById('carousel-viewport');
    const carouselRing = document.getElementById('carousel-ring');
    const videoList = Array.isArray(DATA.videos) ? DATA.videos : [];
    if (videoList.length === 0) {
      carouselInvite.innerHTML = '<h3 class="serif" style="font-style:italic;font-size:28px;font-weight:500;margin:0 0 8px;">No videos in this film reel</h3><p style="margin:0;font-size:14px;color:#57534E;">This keepsake currently has no video clips.</p>';
    }
    let orbiting = true, rotDeg = 0, dragging = false, dragStartX = 0, dragStartRot = 0, dragDist = 0, carouselBuilt = false;

    function buildCarousel() {
      carouselRing.innerHTML = '';
      const compact = window.innerWidth < 600;
      const cw = compact ? 128 : 182;
      const ch = compact ? 182 : 256;
      const count = Math.max(videoList.length, 3);
      const step = 360 / Math.max(videoList.length, 1);
      const radius = Math.min(Math.max(Math.round((cw + 36) / (2 * Math.tan(Math.PI / count))), compact ? 132 : 200), compact ? 180 : 300);
      carouselRing.style.width = cw + 'px';
      carouselRing.style.height = ch + 'px';

      videoList.forEach((v, idx) => {
        const slot = document.createElement('div');
        slot.className = 'carousel-slot';
        slot.style.width = cw + 'px';
        slot.style.height = ch + 'px';
        slot.style.transform = 'rotateY(' + (idx * step) + 'deg) translateZ(' + radius + 'px)';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'carousel-card';
        const mediaHtml = v.videoDataUrl
          ? '<video src="' + v.videoDataUrl + '" autoplay muted loop playsinline></video>'
          : '<img class="kenburns" src="' + v.posterImage + '" alt="" />';
        btn.innerHTML = mediaHtml +
          '<div class="carousel-card-meta">' +
          '<div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#FDE8D7;">' + v.dateOrPlace.replace(/</g, '&lt;') + '</div>' +
          '<div class="serif" style="font-style:italic;font-size:16px;">' + v.title.replace(/</g, '&lt;') + '</div>' +
          '</div>';
        btn.addEventListener('click', () => { if (dragDist < 10) openFullscreen(idx, 'video'); });

        const refl = document.createElement('div');
        refl.className = 'carousel-reflection';
        refl.innerHTML = '<div class="carousel-reflection-inner">' + (v.videoDataUrl ? '<video src="' + v.videoDataUrl + '" autoplay muted loop playsinline></video>' : '<img src="' + v.posterImage + '" alt="" />') + '</div><div class="carousel-reflection-fade"></div>';

        slot.appendChild(btn);
        slot.appendChild(refl);
        carouselRing.appendChild(slot);
      });
      carouselBuilt = true;
    }

    let lastOrb = performance.now();
    function tickCarousel(now) {
      const dt = Math.min((now - lastOrb) / 1000, 0.05);
      lastOrb = now;
      if (carouselBuilt && orbiting && !dragging && !carouselWrap.classList.contains('hidden')) {
        rotDeg -= dt * 16;
      }
      carouselRing.style.transform = 'translateY(-18px) rotateX(-9deg) rotateY(' + rotDeg + 'deg)';
      requestAnimationFrame(tickCarousel);
    }
    requestAnimationFrame(tickCarousel);

    carouselViewport.addEventListener('pointerdown', (e) => { dragging = true; dragStartX = e.clientX; dragStartRot = rotDeg; dragDist = 0; });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - dragStartX;
      dragDist = Math.max(dragDist, Math.abs(dx));
      rotDeg = dragStartRot + dx * 0.4;
    });
    window.addEventListener('pointerup', () => { dragging = false; });

    const revealBtn = document.getElementById('reveal-carousel-btn');
    if (revealBtn) {
      revealBtn.addEventListener('click', () => {
        if (videoList.length === 0) return;
        askStickerPrompt(() => {
          carouselInvite.classList.add('hidden');
          carouselWrap.classList.remove('hidden');
          orbiting = true;
          buildCarousel();
        });
      });
    }
    document.getElementById('toggle-spin-btn').addEventListener('click', (e) => {
      orbiting = !orbiting;
      e.target.textContent = orbiting ? 'Pause Spin' : 'Spin Clockwise';
    });
    document.getElementById('close-carousel-btn').addEventListener('click', () => {
      carouselWrap.classList.add('hidden');
      carouselInvite.classList.remove('hidden');
    });

    // ---- 8. Fullscreen Video / Photo Modal ----
    const fsModal = document.getElementById('fullscreen-modal');
    const fsStage = document.getElementById('fullscreen-stage');
    let fsIdx = 0;
    let fsKind = 'video';

    function openFullscreen(idx, kind) {
      fsKind = kind || 'video';
      const list = fsKind === 'photo' ? DATA.memories : (fsKind === 'phase' ? safePhases : videoList);
      if (!list || list.length === 0) return;
      fsIdx = idx;
      const item = list[fsIdx];
      document.getElementById('fs-meta').textContent = item.dateOrPlace || item.periodLabel || '';
      document.getElementById('fs-title').textContent = item.title;
      document.getElementById('fs-counter').textContent = (fsIdx + 1) + ' / ' + list.length;
      if ((fsKind === 'video' || fsKind === 'photo') && item.videoDataUrl) {
        fsStage.innerHTML = '<video src="' + item.videoDataUrl + '" autoplay playsinline loop controls style="width:100%;height:100%;object-fit:contain;"></video>';
      } else {
        const imgSrc = item.posterImage || item.image || item.photo;
        fsStage.innerHTML = '<img src="' + imgSrc + '" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;" alt="" />';
      }
      fsModal.classList.remove('hidden');
    }
    document.getElementById('fs-close-btn').addEventListener('click', () => {
      fsModal.classList.add('hidden');
      fsStage.innerHTML = '';
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    });
    document.getElementById('fs-native-btn').addEventListener('click', () => {
      if (!document.fullscreenElement && fsModal.requestFullscreen) fsModal.requestFullscreen().catch(() => {});
      else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    });
    document.getElementById('fs-prev-btn').addEventListener('click', () => {
      const list = fsKind === 'photo' ? DATA.memories : (fsKind === 'phase' ? safePhases : videoList);
      if (!list || list.length === 0) return;
      openFullscreen((fsIdx - 1 + list.length) % list.length, fsKind);
    });
    document.getElementById('fs-next-btn').addEventListener('click', () => {
      const list = fsKind === 'photo' ? DATA.memories : (fsKind === 'phase' ? safePhases : videoList);
      if (!list || list.length === 0) return;
      openFullscreen((fsIdx + 1) % list.length, fsKind);
    });

    // ---- 9. Bottom Control Dock (Independent Sound Switcher + Upload + Delete) ----
    const musicBtn = document.getElementById('dock-music-btn');
    const tjnBtn = document.getElementById('dock-mood-tjn');
    const waltzBtn = document.getElementById('dock-mood-waltz');
    const pianoBtn = document.getElementById('dock-mood-piano');
    const serenadeBtn = document.getElementById('dock-mood-serenade');
    const customBtn = document.getElementById('dock-mood-custom');
    const deleteCustomBtn = document.getElementById('dock-delete-custom');
    const noneBtn = document.getElementById('dock-mood-none');
    const soundInput = document.getElementById('dock-sound-upload');

    if (AudioEngine.hasCustom()) {
      customBtn.classList.remove('hidden');
      deleteCustomBtn.classList.remove('hidden');
      if (DATA.backgroundAudioName) {
        const clean = DATA.backgroundAudioName.replace(/\.[^.]+$/, '').trim();
        customBtn.textContent = '♪ ' + (clean.length > 14 ? clean.slice(0, 14) + '…' : clean);
      }
    }

    function updateMusicUi(isOn) {
      musicBtn.textContent = isOn ? 'Sound On' : 'Sound Off';
      musicBtn.classList.toggle('active', isOn);
    }
    updateMusicUi(false);

    function syncActiveMoodUi() {
      const m = AudioEngine.getMood();
      tjnBtn.classList.toggle('active', m === 'tu-jaane-na');
      waltzBtn.classList.toggle('active', m === 'waltz');
      pianoBtn.classList.toggle('active', m === 'piano');
      serenadeBtn.classList.toggle('active', m === 'serenade');
      customBtn.classList.toggle('active', m === 'custom');
      noneBtn.classList.toggle('active', m === 'none');
    }
    syncActiveMoodUi();

    const activeAudioVideos = new Set();
    let resumeBackgroundAfterVideo = false;
    function untrackAudioVideo(video) {
      if (!activeAudioVideos.delete(video)) return;
      video.removeEventListener('pause', handleAudioVideoStopped);
      video.removeEventListener('ended', handleAudioVideoStopped);
      if (activeAudioVideos.size === 0 && resumeBackgroundAfterVideo) {
        resumeBackgroundAfterVideo = false;
        updateMusicUi(AudioEngine.resume());
      }
    }
    function handleAudioVideoStopped(event) {
      if (event.currentTarget instanceof HTMLVideoElement) untrackAudioVideo(event.currentTarget);
    }
    function trackAudioVideo(video) {
      if (!video.controls || video.muted || activeAudioVideos.has(video)) return;
      const isFirstVideo = activeAudioVideos.size === 0;
      activeAudioVideos.add(video);
      video.addEventListener('pause', handleAudioVideoStopped);
      video.addEventListener('ended', handleAudioVideoStopped);
      if (isFirstVideo) {
        resumeBackgroundAfterVideo = AudioEngine.isPlaying();
        if (resumeBackgroundAfterVideo) {
          AudioEngine.pause();
          updateMusicUi(false);
        }
      }
    }
    document.addEventListener('play', (event) => {
      if (event.target instanceof HTMLVideoElement) trackAudioVideo(event.target);
    }, true);
    document.addEventListener('volumechange', (event) => {
      if (!(event.target instanceof HTMLVideoElement)) return;
      const video = event.target;
      if (video.paused || video.muted) untrackAudioVideo(video);
      else trackAudioVideo(video);
    }, true);
    const videoObserver = new MutationObserver(() => {
      activeAudioVideos.forEach((video) => {
        if (!video.isConnected || video.paused || video.muted) untrackAudioVideo(video);
      });
    });
    videoObserver.observe(document.body, { childList: true, subtree: true });

    musicBtn.addEventListener('click', () => { if (activeAudioVideos.size) return; updateMusicUi(AudioEngine.toggle()); syncActiveMoodUi(); });
    tjnBtn.addEventListener('click', () => { if (activeAudioVideos.size) return; AudioEngine.setMood('tu-jaane-na'); if (AudioEngine.start()) updateMusicUi(true); syncActiveMoodUi(); });
    waltzBtn.addEventListener('click', () => { if (activeAudioVideos.size) return; AudioEngine.setMood('waltz'); if (AudioEngine.start()) updateMusicUi(true); syncActiveMoodUi(); });
    pianoBtn.addEventListener('click', () => { if (activeAudioVideos.size) return; AudioEngine.setMood('piano'); if (AudioEngine.start()) updateMusicUi(true); syncActiveMoodUi(); });
    serenadeBtn.addEventListener('click', () => { if (activeAudioVideos.size) return; AudioEngine.setMood('serenade'); if (AudioEngine.start()) updateMusicUi(true); syncActiveMoodUi(); });
    customBtn.addEventListener('click', () => { if (activeAudioVideos.size) return; AudioEngine.setMood('custom'); if (AudioEngine.start()) updateMusicUi(true); syncActiveMoodUi(); });
    deleteCustomBtn.addEventListener('click', () => {
      AudioEngine.removeCustom();
      customBtn.classList.add('hidden');
      deleteCustomBtn.classList.add('hidden');
      syncActiveMoodUi();
    });
    noneBtn.addEventListener('click', () => {
      AudioEngine.disableAll();
      customBtn.classList.add('hidden');
      deleteCustomBtn.classList.add('hidden');
      updateMusicUi(false);
      syncActiveMoodUi();
    });
    soundInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (activeAudioVideos.size) { e.target.value = ''; return; }
      const url = URL.createObjectURL(file);
      AudioEngine.setCustomUrl(url);
      customBtn.classList.remove('hidden');
      deleteCustomBtn.classList.remove('hidden');
      const clean = file.name.replace(/\.[^.]+$/, '').trim();
      customBtn.textContent = '♪ ' + (clean.length > 14 ? clean.slice(0, 14) + '…' : clean);
      updateMusicUi(true);
      syncActiveMoodUi();
      e.target.value = '';
    });
    document.getElementById('dock-hearts-btn').addEventListener('click', () => {
      burstHearts(window.innerWidth / 2, window.innerHeight / 2);
      AudioEngine.chime();
    });
    document.getElementById('dock-replay-btn').addEventListener('click', () => {
      giftBtn.classList.remove('is-open');
      document.getElementById('opening-title').textContent = 'Tap the gift box to open';
      showCover();
      mainShell.classList.add('dimmed');
      bottomDock.classList.add('hidden');
      openingStage.classList.remove('hidden', 'fade-out');
    });
  </script>
</body>
</html>`;
}
