import { KeepsakeData } from '../types/keepsake';

export const DEFAULT_KEEPSAKE: KeepsakeData = {
  friendName: 'Clara',
  senderName: 'Your Friend Always',
  dateLabel: 'December 2026',
  coverHeadline: 'This is for you',
  coverSubtitle:
    'A quiet little corner made just to celebrate your kindness, your laugh, and every bright moment you bring into my life.',
  coverButtonLabel: 'Open Your Letter',
  coverPhoto: '/src/assets/images/cover_portrait_keepsake_1796298838342.jpg',
  coverPhotoCaption: 'Always bringing warmth wherever you go.',
  letterGreeting: 'Dearest Clara,',
  letterParagraphs: [
    'Sometimes the days move so quickly that we forget to pause and tell the people we love most just how much they mean to us. Today I wanted to slow everything down and leave this little note where you can always come back to it.',
    'Thank you for being the kind of friend who listens without judgment, celebrates small victories as if they were monumental, and makes even an ordinary afternoon feel effortless and bright. Your warmth changes the whole atmosphere of every room you walk into.',
    'No matter what season you are walking through, I hope you always see yourself with the same gentleness, pride, and admiration that everyone around you feels every single day. You deserve every good thing waiting ahead.',
  ],
  letterPullQuote:
    'Some people arrive in our lives and quietly become the reason ordinary days feel worth remembering.',
  letterClosing: 'With all my gratitude,',
  stillLifeImage: '/src/assets/images/letter_botanical_stilllife_1796298839389.jpg',
  stillLifeVideo:
    'https://obxgtoociuioouitezjd.supabase.co/storage/v1/object/public/Projecther/polriod/1.mp4',
  backgroundAudioUrl: '',
  backgroundAudioName: '',
  defaultSoundMood: 'tu-jaane-na',
  videoTitle: 'Our Sweetest Moments on Film',
  videoCaption: 'Tap below to spin our 3D video carousel on mute, then tap any reel to watch it full screen.',
  videoDataUrl: '',
  scrapbookButtonLabel: 'Open Our Sweet Memoirs',
  scrapbookQuote: '“Here is to every laugh, every quiet coffee, and all the memories still waiting for us.”',
  stickerQuestion: 'Do you love me? 🤗',
  stickerSubtext: 'Always yours, with all my heart',
  closingQuestionLabel: 'One last question',
  closingQuestion: 'Will you keep making beautiful memories with me?',
  memories: [
    {
      id: 'mem-1',
      title: 'Long Morning Catch-Ups',
      dateOrPlace: 'Corner Café · Late Spring',
      caption:
        'Hours that felt like minutes over warm cups of coffee, talking about everything and nothing at all.',
      image: '/src/assets/images/memory_golden_coffee_1796298839526.jpg',
    },
    {
      id: 'mem-2',
      title: 'Golden Hour Walks',
      dateOrPlace: 'Lakeside Path · Autumn',
      caption:
        'Unrushed evening walks when the sky turned amber and every worry felt a little lighter just by talking it through.',
      image: '/src/assets/images/memory_sunset_walk_1796298839964.jpg',
    },
    {
      id: 'mem-3',
      title: 'Little Notes Worth Keeping',
      dateOrPlace: 'Always · Anywhere',
      caption:
        'Every inside joke, quiet check-in text, and thoughtful gesture you never realized stayed with me long after.',
      image: '/src/assets/images/letter_botanical_stilllife_1796298839389.jpg',
    },
  ],
  videos: [
    {
      id: 'vid-1',
      title: 'Golden Afternoon Reel',
      dateOrPlace: 'Film Clip 01 · Sunset',
      caption: 'Add your favorite video clip here to loop quietly in 3D and play full screen.',
      posterImage: '/src/assets/images/memory_sunset_walk_1796298839964.jpg',
      videoDataUrl: '',
    },
    {
      id: 'vid-2',
      title: 'Coffee & Laughter',
      dateOrPlace: 'Film Clip 02 · Morning',
      caption: 'A sweet little video memory captured together.',
      posterImage: '/src/assets/images/memory_golden_coffee_1796298839526.jpg',
      videoDataUrl: '',
    },
    {
      id: 'vid-3',
      title: 'Always Celebrating You',
      dateOrPlace: 'Film Clip 03 · Keepsake',
      caption: 'Every bright moment worth replaying again and again.',
      posterImage: '/src/assets/images/cover_portrait_keepsake_1796298838342.jpg',
      videoDataUrl: '',
    },
  ],
  phasesTitle: 'Three Phases of Our Story',
  phasesSubtitle:
    'From unexpected coaching-day talks to the quiet gap and finding our way back—add your favorite candid photos to bring every phase to life.',
  phases: [
    {
      id: 'phase-1',
      phaseNumber: 'Phase 01',
      title: 'The Beginning',
      periodLabel: 'Coaching Days · Unexpected Talks',
      story:
        'It started so unexpectedly during our coaching days—a small doubt, a quick laugh between lectures, and conversations that slowly became the best part of every day. Somewhere between hurried notes, shared jokes, and walking out after class, talking to you felt effortless and real.',
      photo: '/src/assets/images/memory_golden_coffee_1796298839526.jpg',
      photoCaption:
        'Where unexpected conversations turned ordinary coaching days into favorite memories.',
    },
    {
      id: 'phase-2',
      phaseNumber: 'Phase 02',
      title: 'No Contact',
      periodLabel: 'The Quiet Gap · Unspoken Thoughts',
      story:
        'Then came the silence—days that stretched quietly without our usual messages. In that emotional gap, I caught myself replaying little moments, missing the comfort of your voice, and realizing just how deeply your presence mattered even when neither of us knew how to break the quiet.',
      photo: '/src/assets/images/letter_botanical_stilllife_1796298839389.jpg',
      photoCaption:
        'Even in the quietest days of no contact, you never really left my thoughts.',
    },
    {
      id: 'phase-3',
      phaseNumber: 'Phase 03',
      title: 'Talking Again',
      periodLabel: 'Reconnecting · No Outside Noise',
      story:
        'When we finally started talking again, it felt like breathing fresh air after holding my breath for too long. My only wish now is that no misunderstanding or outside noise ever comes between us again—because what we share is too genuine to let anything dim it.',
      photo: '/src/assets/images/memory_sunset_walk_1796298839964.jpg',
      photoCaption:
        'So happy to be talking again—leaving misunderstandings and outside noise behind.',
      surpriseTitle: 'A Little Surprise Waiting at the End',
      surpriseMessage:
        'No matter how busy life gets or what anyone says around us, here is my promise to you: I will always choose honest talks over silence with you. Look forward to a sweet little treat waiting for you from me soon!',
      surprisePhoto: '/src/assets/images/cover_portrait_keepsake_1796298838342.jpg',
    },
  ],
  openWhenNotesEyebrow: 'Open Anytime · Little Reminders',
  openWhenNotesTitle: 'Four small notes for different days',
  openWhenNotes: [
    {
      id: 'note-1',
      prompt: '01. On a quiet morning',
      message:
        'Take a slow breath before the rush begins. Today does not need perfection from you—just your steady, kind heart.',
    },
    {
      id: 'note-2',
      prompt: '02. When you doubt yourself',
      message:
        'Remember how many things you have already navigated with grace. I am always cheering in your corner, even from afar.',
    },
    {
      id: 'note-3',
      prompt: '03. Whenever you need a laugh',
      message:
        'Think of our funniest shared moments—and text me right now so we can make a brand new one soon.',
    },
    {
      id: 'note-4',
      prompt: '04. Just because',
      message:
        'You are deeply appreciated, genuinely admired, and so very easy to love as a friend. Never forget that.',
    },
  ],
};
