import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Download,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';

interface EyeSpec {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FaceSpec {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PortraitSettings {
  face?: FaceSpec;
  eyes?: EyeSpec[];
  wind?: { x: number; y: number };
}

interface AsciiCell {
  c: number;
  r: number;
  R: number;
  G: number;
  B: number;
  lum: number;
  hair: number;
  body: number;
  delay: number;
  seed: number;
  fade: number;
  ink?: number;
  ch?: string;
  color?: string;
  strand?: number;
  sPhase?: number;
  sSpeed?: number;
  sAmp?: number;
  windSide?: number;
  eye?: {
    u: number;
    v: number;
    lid?: AsciiCell;
  };
}

interface EyeGroup {
  cells: AsciiCell[];
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

interface AnimatedAsciiPortraitProps {
  src: string;
  label?: string;
}

const ELEMENT_SETS = [
  { id: 'cinema', label: 'Cinema', ramp: '  .:-~=+*?!7%8@0' },
  { id: 'glyphs', label: 'Glyphs', ramp: '  .,:;+=*#%@&$' },
  { id: 'matrix', label: 'Matrix', ramp: '  .:|!/\\701#$@' },
  { id: 'mosaic', label: 'Mosaic', ramp: '  .·:;░▒▓█' },
] as const;

const BG_RAMP = ' .,:;~-';
const SCRAMBLE = '!<>-_\\/[]{}=+*^?#%@$&01';
const FONT = "'Courier New', ui-monospace, Menlo, monospace";
const CHAR_ASPECT = 0.6;
const REVEAL_SECONDS = 2.4;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const hash = (a: number, b: number, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

const CALIB_PROMPTS = [
  'Tap 1/3: center of the left eye',
  'Tap 2/3: center of the right eye',
  'Tap 3/3: bottom of the chin',
];

export function AnimatedAsciiPortrait({ src, label }: AnimatedAsciiPortraitProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [theme, setTheme] = useState<'dark' | 'paper'>('dark');
  const [elementIdx, setElementIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [calibStep, setCalibStep] = useState<number | null>(null);
  const [statusNote, setStatusNote] = useState<string>('');
  const [replayNonce, setReplayNonce] = useState(0);

  const savedCalibRef = useRef<Record<string, PortraitSettings>>({});

  const engineRef = useRef<{
    theme: 'dark' | 'paper';
    ramp: string;
    calib: { pts: [number, number][] } | null;
    image: HTMLImageElement | null;
    settings: PortraitSettings;
    cells: AsciiCell[];
    grid: (AsciiCell | null)[][];
    eyes: EyeGroup[];
    cols: number;
    rows: number;
    cellW: number;
    cellH: number;
    offsetX: number;
    offsetY: number;
    stage: { w: number; h: number };
    bg: { cols: number; rows: number; w: number; h: number; skip: Uint8Array | null };
    mouseRadius: number;
    grain: CanvasPattern | null;
    startTime: number;
    mouse: { x: number; y: number; sx: number; sy: number; active: boolean; presence: number };
    gaze: { x: number; y: number };
    ripples: { x: number; y: number; t: number }[];
    dust: { x: number; y: number; s: number; p: number }[];
    bloomCanvas: HTMLCanvasElement | null;
    applyTheme: () => void;
    build: () => void;
  } | null>(null);

  if (!engineRef.current) {
    engineRef.current = {
      theme: 'dark',
      ramp: ELEMENT_SETS[0].ramp,
      calib: null,
      image: null,
      settings: { face: { x: 0.5, y: 0.36, w: 0.22, h: 0.28 }, wind: { x: 1, y: 0 } },
      cells: [],
      grid: [],
      eyes: [],
      cols: 0,
      rows: 0,
      cellW: 0,
      cellH: 0,
      offsetX: 0,
      offsetY: 0,
      stage: { w: 0, h: 0 },
      bg: { cols: 0, rows: 0, w: 0, h: 0, skip: null },
      mouseRadius: 170,
      grain: null,
      startTime: performance.now(),
      mouse: { x: 0, y: 0, sx: 0, sy: 0, active: false, presence: 0 },
      gaze: { x: 0, y: 0 },
      ripples: [],
      dust: Array.from({ length: 90 }, () => ({
        x: Math.random(),
        y: Math.random(),
        s: 0.2 + Math.random() * 0.8,
        p: Math.random() * 6.28,
      })),
      bloomCanvas: null,
      applyTheme: () => {},
      build: () => {},
    };
  }

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.theme = theme;
      engineRef.current.ramp = ELEMENT_SETS[elementIdx].ramp;
      engineRef.current.applyTheme();
    }
  }, [theme, elementIdx]);

  const handleReplay = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.startTime = performance.now();
    }
    setReplayNonce((n) => n + 1);
  }, []);

  const handleSavePng = useCallback(() => {
    const canvas = canvasRef.current;
    const eng = engineRef.current;
    if (!canvas || !eng) return;
    const link = document.createElement('a');
    link.download = 'animated-ascii-portrait.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    setStatusNote('Portrait PNG saved.');
    window.setTimeout(() => setStatusNote(''), 3000);
  }, []);

  const handleStartCalib = useCallback(() => {
    const eng = engineRef.current;
    if (!eng || !eng.image) return;
    eng.calib = { pts: [] };
    eng.startTime = performance.now() - 60000;
    setCalibStep(0);
    setStatusNote(CALIB_PROMPTS[0]);
  }, []);

  useEffect(() => {
    const stageEl = stageRef.current;
    const canvas = canvasRef.current;
    const eng = engineRef.current;
    if (!stageEl || !canvas || !eng) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let disposed = false;

    const applyTheme = () => {
      const dark = eng.theme === 'dark';
      const activeRamp = eng.ramp || ELEMENT_SETS[0].ramp;

      for (const cell of eng.cells) {
        const { lum, R, G, B } = cell;
        const n = clamp(((dark ? lum : 1 - lum) - 0.03) / 0.94, 0, 1);
        const ink = (0.16 + 0.84 * Math.pow(n, 0.85)) * (0.42 + 0.58 * cell.fade);
        cell.ink = ink;
        cell.ch = activeRamp[clamp(Math.round(ink * (activeRamp.length - 1)), 0, activeRamp.length - 1)];

        // Luminous cinema coloring with saturation control so neutral shadows stay clean (no compression color artifacts)
        const grey = (R + G + B) / 3;
        const chroma = Math.max(R, G, B) - Math.min(R, G, B);
        const sat = chroma > 14 ? 1.35 : 1.05;
        let r = clamp(grey + (R - grey) * sat, 0, 255);
        let g = clamp(grey + (G - grey) * sat, 0, 255);
        let b = clamp(grey + (B - grey) * sat, 0, 255);
        const m = Math.max(r, g, b, 1);
        const value = dark ? 115 + ink * 140 : 112 - ink * 100;
        r = clamp((r / m) * value, 0, 255) | 0;
        g = clamp((g / m) * value, 0, 255) | 0;
        b = clamp((b / m) * value, 0, 255) | 0;
        cell.color = `rgb(${r},${g},${b})`;
      }

      const grainCanvas = document.createElement('canvas');
      grainCanvas.width = 160;
      grainCanvas.height = 160;
      const gCtx = grainCanvas.getContext('2d');
      if (gCtx) {
        const gImg = gCtx.createImageData(160, 160);
        for (let i = 0; i < gImg.data.length; i += 4) {
          const v = Math.random() * 255;
          gImg.data[i] = v;
          gImg.data[i + 1] = v;
          gImg.data[i + 2] = v;
          gImg.data[i + 3] = 255;
        }
        gCtx.putImageData(gImg, 0, 0);
        eng.grain = ctx.createPattern(grainCanvas, 'repeat');
      }
    };

    const buildEyes = () => {
      eng.eyes = (eng.settings.eyes || []).map((e) => {
        const cx = e.x * eng.cols;
        const cy = e.y * eng.rows;
        const rx = (e.w * eng.cols) / 2;
        const ry = Math.max((e.h * eng.rows) / 2, 1.5);
        const list: AsciiCell[] = [];
        for (let r = Math.floor(cy - ry); r <= Math.ceil(cy + ry); r++) {
          for (let c = Math.floor(cx - rx); c <= Math.ceil(cx + rx); c++) {
            const cell = eng.grid[r] && eng.grid[r][c];
            if (!cell) continue;
            const u = (c - cx) / rx;
            const v = (r - cy) / ry;
            if (u * u + v * v <= 1) {
              cell.eye = { u, v };
              list.push(cell);
            }
          }
        }
        const lid = eng.grid[Math.round(cy - ry - 1.5)]?.[Math.round(cx)] || list[0];
        for (const cell of list) {
          if (cell.eye) cell.eye.lid = lid;
        }
        return { cells: list, cx, cy, rx, ry };
      });
    };

    const build = () => {
      const rect = stageEl.getBoundingClientRect();
      const W = Math.max(Math.round(rect.width), 1);
      const H = Math.max(Math.round(rect.height), 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      eng.stage = { w: W, h: H };

      const img = eng.image;
      if (!img || !img.width || !img.height) return;

      // Frame 100% of the photo inside the stage with room for the atmospheric feathered halo
      const imgAspect = img.width / img.height;
      const maxW = W * 0.92;
      const maxH = H * 0.94;
      let portraitH = maxH;
      let portraitW = portraitH * imgAspect;
      if (portraitW > maxW) {
        portraitW = maxW;
        portraitH = portraitW / imgAspect;
      }

      // Crisp readable neon typography density (~72-96 rows) matching the full cinema look
      const targetCharH = clamp(portraitH / 76, 6.4, 9.5);
      let rows = clamp(Math.round(portraitH / targetCharH), 56, 108);
      let cols = Math.round((rows * imgAspect) / CHAR_ASPECT);
      if (cols > 180) {
        cols = 180;
        rows = Math.max(46, Math.round((cols * CHAR_ASPECT) / imgAspect));
      } else if (cols < 42) {
        cols = 42;
        rows = Math.min(115, Math.round((cols * CHAR_ASPECT) / imgAspect));
      }
      const cellH = portraitH / rows;
      const cellW = portraitW / cols;

      eng.rows = rows;
      eng.cols = cols;
      eng.cellH = cellH;
      eng.cellW = cellW;
      eng.offsetX = (W - cols * cellW) / 2;
      eng.offsetY = (H - rows * cellH) / 2;
      eng.mouseRadius = Math.max(100, Math.min(W, H) * 0.22);

      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;

      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
      octx.drawImage(img, 0, 0, cols, rows);
      const px = octx.getImageData(0, 0, cols, rows).data;

      const lumAt = (c: number, r: number) => {
        const j = (clamp(r, 0, rows - 1) * cols + clamp(c, 0, cols - 1)) * 4;
        return (0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2]) / 255;
      };

      const localMean = (c: number, r: number) => {
        let sum = 0;
        let n = 0;
        for (let y = r - 2; y <= r + 2; y++) {
          for (let x = c - 3; x <= c + 3; x++) {
            sum += lumAt(x, y);
            n++;
          }
        }
        return sum / n;
      };

      const face = eng.settings.face || { x: 0.5, y: 0.36, w: 0.22, h: 0.28 };
      const fcx = face.x * cols;
      const fcy = face.y * rows;
      const cells: AsciiCell[] = [];
      const grid: (AsciiCell | null)[][] = Array.from({ length: rows }, () =>
        new Array(cols).fill(null),
      );

      // Soft cinema edge feathering (~7% of portrait width/height) so the whole frame melts cleanly into the dark space
      const featherX = Math.max(4, Math.round(cols * 0.07));
      const featherY = Math.max(4, Math.round(rows * 0.07));

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = (r * cols + c) * 4;
          if (px[i + 3] < 110) continue;

          const R = px[i];
          const G = px[i + 1];
          const B = px[i + 2];
          const base = lumAt(c, r);
          const detail = base - localMean(c, r);
          const lum = clamp(base + detail * 1.35, 0, 1);

          const fd = Math.hypot((c - fcx) / (face.w * cols), (r - fcy) / (face.h * rows));
          const hair =
            fd > 1 && lum < 0.33
              ? clamp((fd - 1) * 1.4, 0, 1) * smooth(fcy - face.h * rows, rows * 0.7, r)
              : 0;

          const dxEdge = Math.min(c + 1, cols - c) / featherX;
          const dyEdge = Math.min(r + 1, rows - r) / featherY;
          const edgeFade = smooth(0, 1, Math.min(dxEdge, dyEdge));

          const cell: AsciiCell = {
            c,
            r,
            R,
            G,
            B,
            lum,
            hair,
            body: r / rows,
            delay: 0.25 + clamp(fd / 3.2, 0, 1) * (REVEAL_SECONDS - 0.9) + hash(c, r) * 0.45,
            seed: hash(r, c, 7),
            fade: edgeFade,
          };

          if (cell.hair) {
            const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
            cell.strand = strand;
            cell.sPhase = hash(strand, 1) * 6.283;
            cell.sSpeed = 0.6 + hash(strand, 2) * 0.8;
            cell.windSide = smooth(face.x - 0.05, face.x + 0.3, c / cols);
            const active = hash(strand, 4) > 0.74 || (edgeFade < 0.9 && hash(strand, 5) > 0.45);
            cell.sAmp = active
              ? (0.55 + hash(strand, 3) * 0.85) * (0.3 + 0.7 * cell.windSide)
              : 0.08;
          }

          cells.push(cell);
          grid[r][c] = cell;
        }
      }

      // Contrast stretch so the full ASCII element ramp (? ! 7 % 8 @ 0 = + * ~ : .) plays evenly
      const sorted = cells.map((k) => k.lum).sort((a, b) => a - b);
      const lo = sorted[Math.floor(sorted.length * 0.03)] ?? 0;
      const hi = sorted[Math.floor(sorted.length * 0.97)] ?? 1;
      for (const k of cells) {
        k.lum = clamp((k.lum - lo) / (hi - lo || 1), 0, 1);
      }

      eng.cells = cells;
      eng.grid = grid;

      // Drifting backdrop characters around the portrait with diagonal light beam
      const bgh = Math.max(10, cellH * 2);
      const bgw = bgh * CHAR_ASPECT;
      const bgCols = Math.ceil(W / bgw);
      const bgRows = Math.ceil(H / bgh);
      const bgSkip = new Uint8Array(bgCols * bgRows);
      for (let r = 0; r < bgRows; r++) {
        for (let c = 0; c < bgCols; c++) {
          const gc = Math.floor(((c + 0.5) * bgw - eng.offsetX) / cellW);
          const gr = Math.floor(((r + 0.5) * bgh - eng.offsetY) / cellH);
          if (grid[gr] && grid[gr][gc] && grid[gr][gc]!.fade > 0.45) {
            bgSkip[r * bgCols + c] = 1;
          }
        }
      }
      eng.bg = { cols: bgCols, rows: bgRows, w: bgw, h: bgh, skip: bgSkip };

      applyTheme();
      buildEyes();
    };

    eng.applyTheme = applyTheme;
    eng.build = build;

    const blinkAmount = (t: number) => {
      const period = 4.2;
      const n = Math.floor(t / period);
      const local = t - n * period - hash(n, 3) * 1.5;
      const one = (x: number) => (x > 0 && x < 0.22 ? Math.sin((x / 0.22) * Math.PI) : 0);
      return Math.max(one(local), hash(n, 9) > 0.7 ? one(local - 0.3) : 0);
    };

    const drawBackdrop = (t: number, motion: number, dark: boolean) => {
      const { w: W, h: H } = eng.stage;
      const { cols: bgCols, rows: bgRows, w: bgW, h: bgH, skip } = eng.bg;
      if (!skip) return;

      ctx.font = `${bgH * 0.95}px ${FONT}`;
      ctx.textBaseline = 'top';
      ctx.fillStyle = dark ? 'rgb(200,200,200)' : 'rgb(95,90,85)';
      const tm = t * motion;
      const fade = smooth(0, 1.4, t);
      for (let r = 0; r < bgRows; r++) {
        for (let c = 0; c < bgCols; c++) {
          if (skip[r * bgCols + c]) continue;
          const n =
            Math.sin(c * 0.09 + tm * 0.35) +
            Math.sin(r * 0.15 - tm * 0.25 + c * 0.03) +
            Math.sin((c + r) * 0.05 + tm * 0.2);
          const v = (n + 3) / 6;
          const u = c / bgCols;
          const w = r / bgRows;
          const beam = Math.exp(-Math.pow((u - 0.15 - w * 0.55) * 4.2, 2)) * (1 - w * 0.5);
          const level = v * (0.35 + beam * 0.9);
          if (level < 0.26) continue;
          ctx.globalAlpha = fade * clamp((level - 0.26) * (dark ? 0.75 : 0.45), 0, 0.38);
          ctx.fillText(
            BG_RAMP[clamp(Math.floor(level * BG_RAMP.length), 1, BG_RAMP.length - 1)],
            c * bgW,
            r * bgH,
          );
        }
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = dark ? 'rgba(255,255,255,0.34)' : 'rgba(159,18,57,0.18)';
      for (const d of eng.dust) {
        const x = ((d.x + t * 0.004 * d.s) % 1) * W;
        const y = ((d.y - t * 0.006 * d.s + 1) % 1) * H + Math.sin(t * 0.5 + d.p) * 8;
        ctx.fillRect(x, y, d.s * 1.8, d.s * 1.8);
      }
    };

    const drawBloom = (W: number, H: number) => {
      if (!eng.bloomCanvas) {
        eng.bloomCanvas = document.createElement('canvas');
      }
      const bloom = eng.bloomCanvas;
      const bw = Math.max(1, Math.ceil(W / 3));
      const bh = Math.max(1, Math.ceil(H / 3));
      if (bloom.width !== bw || bloom.height !== bh) {
        bloom.width = bw;
        bloom.height = bh;
      }
      const bctx = bloom.getContext('2d');
      if (!bctx) return;
      bctx.clearRect(0, 0, bloom.width, bloom.height);
      bctx.drawImage(canvas, 0, 0, bloom.width, bloom.height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.46;
      ctx.filter = 'blur(4px)';
      ctx.drawImage(bloom, 0, 0, W, H);
      ctx.restore();
    };

    const drawLens = (t: number, dark: boolean) => {
      const { w: W, h: H } = eng.stage;
      const cx = W / 2;
      const cy = H / 2;
      const vig = ctx.createRadialGradient(cx, cy, H * 0.42, cx, cy, Math.max(W, H) * 0.68);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, dark ? 'rgba(0,0,0,0.62)' : 'rgba(60,30,20,0.2)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      if (eng.grain) {
        ctx.save();
        ctx.globalAlpha = dark ? 0.045 : 0.04;
        ctx.globalCompositeOperation = 'overlay';
        ctx.translate(Math.random() * 160, Math.random() * 160);
        ctx.fillStyle = eng.grain;
        ctx.fillRect(-160, -160, W + 160, H + 160);
        ctx.restore();
      }

      const fadeIn = 1 - smooth(0, 0.9, t);
      if (fadeIn > 0) {
        ctx.fillStyle = dark ? `rgba(5,5,5,${fadeIn})` : `rgba(251,247,242,${fadeIn})`;
        ctx.fillRect(0, 0, W, H);
      }
    };

    const renderFrame = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(renderFrame);

      const { w: W, h: H } = eng.stage;
      if (W <= 0 || H <= 0) return;

      const t = (now - eng.startTime) / 1000;
      const motion = eng.calib ? 0 : reduceMotion ? 0.2 : 1;
      const dark = eng.theme === 'dark';

      ctx.fillStyle = dark ? '#050505' : '#FBF7F2';
      ctx.fillRect(0, 0, W, H);
      if (!eng.cells.length) return;

      const { mouse, gaze, ripples } = eng;
      mouse.sx += (mouse.x - mouse.sx) * 0.14;
      mouse.sy += (mouse.y - mouse.sy) * 0.14;
      mouse.presence += ((mouse.active ? 1 : 0) - mouse.presence) * 0.06;

      drawBackdrop(t, motion, dark);

      const face = eng.settings.face || { x: 0.5, y: 0.36, w: 0.22, h: 0.28 };
      const eyeY = eng.eyes.length ? eng.eyes[0].cy / eng.rows : face.y;
      const intro = easeOut(t / (REVEAL_SECONDS + 1.0));
      const fx = eng.offsetX + face.x * eng.cols * eng.cellW;
      const fy = eng.offsetY + (eyeY + (face.y - eyeY) * intro) * eng.rows * eng.cellH;
      const zoom =
        (1 + (1 - intro) * 0.26 * motion) *
        (1 + motion * 0.035 * smooth(REVEAL_SECONDS, REVEAL_SECONDS + 4, t) * (0.5 - 0.5 * Math.cos(t * 0.14)));
      const driftX = Math.sin(t * 0.21) * 5 * motion;
      const driftY = Math.cos(t * 0.17) * 3.5 * motion;
      const breathe = Math.sin(t * 1.25) * motion;

      ctx.save();
      ctx.translate(fx + driftX, fy + driftY);
      ctx.scale(zoom, zoom);
      ctx.translate(-fx, -fy);

      const toWorld = (sx: number, sy: number): [number, number] => [
        (sx - fx - driftX) / zoom + fx,
        (sy - fy - driftY) / zoom + fy,
      ];
      const [mx, my] = toWorld(mouse.sx, mouse.sy);
      const R = eng.mouseRadius / zoom;
      const pres = mouse.presence;

      if (pres > 0.01) {
        const spot = ctx.createRadialGradient(mx, my, 0, mx, my, R * 1.3);
        spot.addColorStop(
          0,
          dark ? `rgba(255,255,255,${0.12 * pres})` : `rgba(255,255,255,${0.48 * pres})`,
        );
        spot.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = spot;
        ctx.fillRect(mx - R * 1.3, my - R * 1.3, R * 2.6, R * 2.6);
      }

      const eyeMidX =
        eng.offsetX +
        (eng.eyes.length
          ? eng.eyes.reduce((s, e) => s + e.cx, 0) / eng.eyes.length
          : eng.cols * 0.5) *
          eng.cellW;
      const eyeMidY = eng.offsetY + (eng.eyes.length ? eng.eyes[0].cy : eng.rows * 0.34) * eng.cellH;
      const wanderX = Math.sin(t * 0.4) * 0.4;
      const wanderY = Math.sin(t * 0.3) * 0.2;
      const targetX = wanderX + (clamp((mx - eyeMidX) / 280, -1, 1) - wanderX) * pres;
      const targetY = wanderY + (clamp((my - eyeMidY) / 280, -1, 1) - wanderY) * pres;
      gaze.x += (targetX - gaze.x) * 0.08;
      gaze.y += (targetY - gaze.y) * 0.08;

      const blink = blinkAmount(t);
      const wind = eng.settings.wind || { x: 1, y: 0 };
      const chestX = eng.offsetX + eng.cols * eng.cellW * 0.5;

      for (let i = ripples.length - 1; i >= 0; i--) {
        if (t - ripples[i].t > 2.5) ripples.splice(i, 1);
      }
      const rippleWorld = ripples.map((rp) => {
        const [rx, ry] = toWorld(rp.x, rp.y);
        return { x: rx, y: ry, age: t - rp.t };
      });

      ctx.font = `bold ${Math.max(5.2, eng.cellH * 1.1)}px ${FONT}`;
      ctx.textBaseline = 'top';
      let lastStyle = '';
      const glowing: (string | number)[] = [];

      for (const cell of eng.cells) {
        const p = (t - cell.delay) / 0.65;
        if (p <= 0) continue;

        let ch = cell.ch || ' ';
        let color = cell.color || '#fff';
        let alpha = cell.fade;
        if (p < 1) {
          alpha *= p;
          ch = SCRAMBLE[Math.floor(t * 30 + cell.seed * 100) % SCRAMBLE.length];
        }

        let x = eng.offsetX + cell.c * eng.cellW;
        let y = eng.offsetY + cell.r * eng.cellH;
        let glow = 0;

        const lower = smooth(0.45, 1, cell.body);
        y -= breathe * 2.8 * lower;
        x += (x - chestX) * 0.005 * breathe * lower + Math.sin(t * 0.55) * 1.4 * lower * motion;

        if (cell.hair && cell.sAmp) {
          const w = cell.hair * motion * cell.sAmp;
          const sp = cell.sSpeed || 0.8;
          const ph = cell.sPhase || 0;
          const gust = Math.pow(0.5 + 0.5 * Math.sin(t * sp + ph - cell.r * 0.09), 2);
          const flutter = Math.sin(t * sp * 3.1 + cell.r * 0.35 + ph * 2) * 0.25;
          x += (wind.x * gust * 2.1 + flutter) * w * eng.cellW;
          y += wind.y * gust * 2.1 * w * eng.cellH * 0.6;
        }

        if (cell.eye && p >= 1) {
          const src =
            eng.grid[cell.r - Math.round(gaze.y)]?.[cell.c - Math.round(gaze.x * 2)];
          if (src && src.eye && Math.abs(cell.eye.u) < 0.85) {
            ch = src.ch || ch;
            color = src.color || color;
          }
          const lidLine = -1 + 2.2 * blink;
          if (cell.eye.v < lidLine - 0.35 && cell.eye.lid) {
            ch = cell.eye.lid.ch || ch;
            color = cell.eye.lid.color || color;
          } else if (cell.eye.v < lidLine + 0.35 && blink > 0.05) {
            ch = '-';
            color = dark ? '#2a2a2a' : '#111';
          }
        }

        if (pres > 0.01) {
          const dx = x - mx;
          const dy = y - my;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1;
            const f = Math.pow(1 - d2 / (R * R), 2) * pres;
            const wave = Math.sin(d * 0.09 - t * 6);
            const push = wave * f * 4.2 * motion;
            x += (dx / d) * push;
            y += (dy / d) * push;
            glow = Math.max(0, wave) * f * 0.55;
          }
        }

        for (const rp of rippleWorld) {
          const radius = rp.age * 420;
          const rdx = x - rp.x;
          const rdy = y - rp.y;
          const rd = Math.hypot(rdx, rdy);
          const band = 1 - Math.abs(rd - radius) / 50;
          if (band > 0) {
            const k = band * band * (1 - rp.age / 2.5);
            x += (rdx / (rd || 1)) * k * 10;
            y += (rdy / (rd || 1)) * k * 10;
            glow = Math.max(glow, k);
          }
        }

        if (p >= 1 && hash(cell.c, cell.r, Math.floor(t * 4)) > 0.996) {
          glow = Math.max(glow, 0.55);
        }

        if (ch === ' ') continue;
        const styleKey = `${color}|${alpha.toFixed(2)}`;
        if (styleKey !== lastStyle) {
          ctx.fillStyle = color;
          ctx.globalAlpha = alpha;
          lastStyle = styleKey;
        }
        ctx.fillText(ch, x, y);
        if (glow > 0.03) glowing.push(ch, x, y, glow * cell.fade);
      }

      ctx.fillStyle = dark ? '#ffffff' : '#1C1917';
      for (let i = 0; i < glowing.length; i += 4) {
        ctx.globalAlpha = Math.min(1, Number(glowing[i + 3]) * 0.78);
        ctx.fillText(String(glowing[i]), Number(glowing[i + 1]), Number(glowing[i + 2]));
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      if (dark) drawBloom(W, H);
      drawLens(t, dark);
    };

    const ro = new ResizeObserver(() => build());
    ro.observe(stageEl);

    build();
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [isFullscreen]);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !src) return;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      eng.image = img;
      eng.settings = savedCalibRef.current[src] || {
        face: { x: 0.5, y: 0.36, w: 0.22, h: 0.28 },
        wind: { x: 1, y: 0 },
      };
      eng.calib = null;
      eng.startTime = performance.now();
      setCalibStep(null);
      eng.build();
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        if (engineRef.current?.calib) {
          engineRef.current.calib = null;
          setCalibStep(null);
          setStatusNote('');
        } else {
          setIsFullscreen(false);
        }
      } else if (k === 't') {
        setTheme((prev) => (prev === 'dark' ? 'paper' : 'dark'));
      } else if (k === 'r') {
        handleReplay();
      } else if (k === 's') {
        handleSavePng();
      } else if (k === 'c') {
        handleStartCalib();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen, handleReplay, handleSavePng, handleStartCalib]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const eng = engineRef.current;
    const stageEl = stageRef.current;
    if (!eng || !stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (!eng.mouse.active && eng.mouse.presence < 0.05) {
      eng.mouse.sx = x;
      eng.mouse.sy = y;
    }
    eng.mouse.x = x;
    eng.mouse.y = y;
    eng.mouse.active = true;
  };

  const handlePointerLeave = () => {
    if (engineRef.current) engineRef.current.mouse.active = false;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const eng = engineRef.current;
    const stageEl = stageRef.current;
    if (!eng || !stageEl || !eng.image) return;
    const rect = stageEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (eng.calib) {
      const normX = (x - eng.offsetX) / (eng.cols * eng.cellW);
      const normY = (y - eng.offsetY) / (eng.rows * eng.cellH);
      eng.calib.pts.push([normX, normY]);
      const n = eng.calib.pts.length;
      if (n < 3) {
        setCalibStep(n);
        setStatusNote(CALIB_PROMPTS[n]);
        return;
      }

      const [[lx, ly], [rx, ry], [, chinY]] = eng.calib.pts;
      const dx = Math.abs(rx - lx);
      const eyeY = (ly + ry) / 2;
      const aspect = eng.image.width / eng.image.height;
      const r3 = (v: number) => Math.round(v * 1000) / 1000;
      const ew = r3(Math.max(0.03, dx * 0.45));
      const eh = r3(Math.max(0.02, dx * 0.45 * aspect * 0.42));
      const eyesSet: EyeSpec[] = [
        { x: r3(lx), y: r3(ly), w: ew, h: eh },
        { x: r3(rx), y: r3(ry), w: ew, h: eh },
      ];
      const faceSet: FaceSpec = {
        x: r3((lx + rx) / 2),
        y: r3(eyeY + (chinY - eyeY) * 0.25),
        w: r3(Math.max(0.1, dx)),
        h: r3(Math.max(0.12, (chinY - eyeY) * 0.83)),
      };
      const nextSettings: PortraitSettings = {
        ...eng.settings,
        eyes: eyesSet,
        face: faceSet,
      };
      eng.settings = nextSettings;
      savedCalibRef.current[src] = nextSettings;
      eng.calib = null;
      setCalibStep(null);
      eng.build();
      setStatusNote('Blinking and cursor eye-tracking enabled for this photo.');
      window.setTimeout(() => setStatusNote(''), 4000);
      return;
    }

    eng.mouse.x = x;
    eng.mouse.y = y;
    eng.mouse.active = true;
    eng.ripples.push({
      x,
      y,
      t: (performance.now() - eng.startTime) / 1000,
    });
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#050506] flex flex-col p-3 sm:p-5'
          : 'border border-[#E8D5C4] bg-[#FFFDF9] overflow-hidden shadow-[0_18px_50px_-18px_rgba(28,25,23,0.18)]'
      }
      data-replay={replayNonce}
    >
      {/* Top Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b ${
          isFullscreen
            ? 'border-white/10 bg-[#0C0A09]/95 text-stone-200 rounded-t-xl'
            : 'border-[#E8D5C4] bg-[#FFF8F1] text-[#1C1917]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-[#9F1239] shrink-0" aria-hidden="true" />
          <span className="font-serif italic text-base truncate">
            {label ? `Living Portrait — ${label}` : 'Living ASCII Portrait'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'paper' : 'dark'))}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              isFullscreen
                ? 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                : 'bg-white border-[#E8D5C4] text-[#1C1917] hover:bg-[#FFF3E6]'
            }`}
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[#9F1239]" aria-hidden="true" />
            )}
            <span>{theme === 'dark' ? 'Paper Mode' : 'Dark Cinema'}</span>
          </button>

          <button
            type="button"
            onClick={() => setElementIdx((prev) => (prev + 1) % ELEMENT_SETS.length)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              isFullscreen
                ? 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                : 'bg-white border-[#E8D5C4] text-[#1C1917] hover:bg-[#FFF3E6]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#9F1239]" aria-hidden="true" />
            <span>Elements: {ELEMENT_SETS[elementIdx].label}</span>
          </button>

          <button
            type="button"
            onClick={handleReplay}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              isFullscreen
                ? 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                : 'bg-white border-[#E8D5C4] text-[#1C1917] hover:bg-[#FFF3E6]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Replay</span>
          </button>

          <button
            type="button"
            onClick={
              calibStep !== null
                ? () => {
                    if (engineRef.current) engineRef.current.calib = null;
                    setCalibStep(null);
                    setStatusNote('');
                  }
                : handleStartCalib
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              calibStep !== null
                ? 'bg-[#9F1239] border-[#9F1239] text-white'
                : isFullscreen
                ? 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                : 'bg-white border-[#E8D5C4] text-[#1C1917] hover:bg-[#FFF3E6]'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{calibStep !== null ? 'Cancel Eye Align' : 'Align Eyes'}</span>
          </button>

          <button
            type="button"
            onClick={handleSavePng}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              isFullscreen
                ? 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                : 'bg-white border-[#E8D5C4] text-[#1C1917] hover:bg-[#FFF3E6]'
            }`}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save Art</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              isFullscreen
                ? 'bg-[#9F1239] border-[#9F1239] text-white hover:bg-[#881337]'
                : 'bg-[#FFF3E6] border-[#E8D5C4] text-[#9F1239] hover:bg-[#FCE6D4]'
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Exit Full</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Full Screen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive ASCII Stage */}
      <div
        ref={stageRef}
        className={`relative w-full overflow-hidden select-none touch-none ${
          isFullscreen ? 'flex-1 rounded-b-xl' : 'h-[480px] sm:h-[600px]'
        } ${theme === 'dark' ? 'bg-[#050505]' : 'bg-[#FBF7F2]'}`}
      >
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handlePointerDown}
          aria-label="Animated ASCII portrait made from the selected photograph"
          className="block w-full h-full cursor-crosshair"
        />

        {statusNote && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[92%] px-3.5 py-2 rounded-lg bg-[#1C1917]/90 text-white text-xs text-center shadow-lg">
            {statusNote}
          </div>
        )}
      </div>

      {!isFullscreen && (
        <div className="px-3.5 py-2 bg-[#FFFDF9] border-t border-[#E8D5C4]/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#78716C]">
          <span>Move pointer or tap anywhere on the portrait for light ripples.</span>
          <span>Tap &ldquo;Align Eyes&rdquo; on any face to enable blinking &amp; gaze tracking.</span>
        </div>
      )}
    </div>
  );
}
