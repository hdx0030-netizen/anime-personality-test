import { getCharacter, mainCharacters } from '@/data/characters';
import { dimensions, type Report } from './model';
import { portraitSrc } from './paths';

const ink = '#252d47';
const muted = '#565c72';
const font = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", sans-serif';

// Fetching a same-origin file as a blob also rules out redirects to remote images.
async function loadPortrait(id: string) {
  const src = portraitSrc(id);
  if (src.endsWith('/pending.svg')) return null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  let url: string | undefined;
  try {
    const response = await fetch(src, { mode: 'same-origin', redirect: 'error', signal: controller.signal });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!/^image\/(png|webp|jpeg)$/i.test(blob.type)) return null;
    const source = URL.createObjectURL(blob);
    url = source;
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('立绘加载失败'));
      controller.signal.addEventListener('abort', () => reject(new Error('立绘读取超时')), { once: true });
      image.src = source;
    });
    return image.naturalWidth && image.naturalHeight ? image : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    if (url) URL.revokeObjectURL(url);
  }
}

/** Preserve the full character silhouette, including alpha and the original aspect ratio. */
function drawPortrait(ctx: CanvasRenderingContext2D, image: HTMLImageElement) {
  const scale = Math.min(820 / image.naturalWidth, 860 / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 540 - width / 2, 675 - height / 2, width, height);
}

// The build checks the HTTPS home URL. Do not create codes for previews or result URLs.
async function siteCode(onError?: () => void) {
  const url = process.env.NEXT_PUBLIC_SITE_URL;
  if (!url || !url.startsWith('https://')) return null;
  try {
    const { create } = await import('qrcode');
    const { modules } = create(url, { errorCorrectionLevel: 'M' });
    const tile = Math.floor(226 / (modules.size + 8));
    if (tile < 2) throw new Error('地址过长，二维码无法清晰显示');
    return { modules, tile };
  } catch {
    // Optional offline chunk or invalid code. A complete code-free poster is still usable.
    onError?.();
    return null;
  }
}

function drawRadar(ctx: CanvasRenderingContext2D, scores: Report['scores'], color: string) {
  ctx.save();
  ctx.translate(248, 1642);
  const point = (i: number, length: number): [number, number] => {
    const angle = (i * 60 - 90) * Math.PI / 180;
    return [length * Math.cos(angle), length * Math.sin(angle)];
  };
  const radius = 96;
  const polygon = (length: number[]) => {
    ctx.beginPath();
    length.forEach((r, i) => ctx.lineTo(...point(i, r)));
    ctx.closePath();
  };
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#dcdde6';
  for (const scale of [1, .75, .5, .25]) {
    polygon(dimensions.map(() => radius * scale));
    ctx.stroke();
  }
  ctx.beginPath();
  dimensions.forEach((_, i) => {
    ctx.moveTo(0, 0);
    ctx.lineTo(...point(i, radius));
  });
  ctx.stroke();
  const levels = dimensions.map(d => radius * scores[d.key] / 100);
  polygon(levels);
  ctx.fillStyle = color + '55';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  dimensions.forEach((d, i) => {
    ctx.beginPath();
    ctx.arc(...point(i, levels[i]), 6, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    const [x, y] = point(i, i % 3 === 0 ? 142 : 155);
    ctx.fillStyle = muted;
    ctx.font = `500 25px ${font}`;
    ctx.fillText(d.short, x, y - 3);
    ctx.font = `700 30px ${font}`;
    ctx.fillStyle = ink;
    ctx.fillText(String(scores[d.key]), x, y + 30);
  });
  ctx.restore();
}

/** Short Chinese copy usually reads better at a clause break than at a fixed character count. */
function wrapNote(ctx: CanvasRenderingContext2D, value: string, width: number, size: number) {
  if (ctx.measureText(value).width <= width) return [value];
  const clauses = value.match(/[^，。！？；：]+[，。！？；：]*/g) ?? [];
  if (clauses.length >= 2 && clauses.length <= 4 &&
      clauses.every(c => ctx.measureText(c).width <= width * size / 25)) {
    // Shrink the two halves together so they share a consistent optical weight.
    if (clauses.some(c => ctx.measureText(c).width > width)) return null;
    return clauses;
  }
  const lines: string[] = [];
  const punctuation = /^[，、。！？：；”」』）》…]/;
  const chars = Array.from(value);
  let offset = 0;
  while (offset < chars.length) {
    let end = offset + 1;
    while (end < chars.length && ctx.measureText(chars.slice(offset, end + 1).join('')).width <= width) end++;
    while (end > offset + 1 && (punctuation.test(chars[end]) || /[“「『（《]/.test(chars[end - 1]))) end--;
    if (end < chars.length && chars.length - end < 3 && end - offset > 4) {
      end -= 2;
      if (punctuation.test(chars[end])) end--;
    }
    lines.push(chars.slice(offset, end).join(''));
    offset = end;
  }
  return lines;
}

export async function renderShareCard(report: Report, onMissing?: () => void, onCodeError?: () => void): Promise<Blob> {
  const c = getCharacter(report.main.characterId);
  const number = String(mainCharacters.findIndex(ch => ch.id === c.id) + 1).padStart(2, '0');
  const [image, qr] = await Promise.all([loadPortrait(c.id), siteCode(onCodeError), document.fonts?.ready]);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器不支持图片生成');

  const text = (value: string, x: number, y: number, size: number, color = ink,
    weight = 500, align: CanvasTextAlign = 'left', width = 920) => {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = `${weight} ${size}px ${font}`;
    while (ctx.measureText(value).width > width && size > 16) {
      ctx.font = `${weight} ${--size}px ${font}`;
    }
    ctx.fillText(value, x, y, width);
  };
  const star = (x: number, y: number, radius: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - radius);
    for (const [u, v] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      ctx.quadraticCurveTo(x, y, x + u * radius, y + v * radius);
    }
    ctx.fill();
  };

  // Paper, masthead and numbered illustration plate.
  ctx.fillStyle = '#fffdf9';
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = c.color;
  ctx.fillRect(0, 0, 1080, 18);
  star(102, 108, 40, c.color);
  text('测测你是哪个动漫人物', 160, 127, 50, ink, 700);
  text(`N° ${number}  /  ${mainCharacters.length}`, 1002, 120, 31, muted, 600, 'right');
  const sky = ctx.createLinearGradient(76, 190, 1004, 1140);
  sky.addColorStop(0, c.accent + 'bc');
  sky.addColorStop(.55, '#f9f8fa');
  sky.addColorStop(1, c.color + '62');
  ctx.fillStyle = sky;
  ctx.fillRect(76, 190, 928, 950);
  ctx.beginPath();
  ctx.arc(540, 624, 350, Math.PI, 0);
  ctx.lineTo(890, 1105);
  ctx.lineTo(190, 1105);
  ctx.closePath();
  ctx.fillStyle = c.color + '16';
  ctx.fill();
  star(152, 318, 40, '#fffdfb');
  star(199, 274, 16, '#fffdfb');
  star(927, 1004, 50, '#fffdfb');
  star(886, 1069, 18, '#fffdfb');
  if (image) {
    drawPortrait(ctx, image);
  } else {
    onMissing?.();
    text(c.name, 540, 655, 72, ink, 700, 'center');
    text('角色立绘暂不可用', 540, 737, 34, muted, 500, 'center');
  }

  text(c.name, 72, 1242, 82, ink, 700, 'left', 595);
  text(`《${c.work}》`, 61, 1305, 35, muted, 500, 'left', 612);
  text(`${report.main.similarity}%`, 1004, 1242, 78, ink, 700, 'right', 302);
  text('角色匹配度', 1002, 1305, 32, muted, 500, 'right');
  ctx.fillStyle = c.color + '22';
  ctx.fillRect(76, 1352, 928, 85);
  c.tags.forEach((tag, i) => {
    const x = 76 + 928 * (i + .5) / 3;
    text(tag, x, 1407, 35, ink, 600, 'center', 270);
    if (i) {
      ctx.fillStyle = c.color;
      ctx.fillRect(x - 155, 1378, 2, 32);
    }
  });

  drawRadar(ctx, report.scores, c.color);
  const noteWidth = qr ? 292 : 520;
  let size = qr ? 32 : 36;
  let lines: string[] | null;
  do {
    ctx.font = `500 ${size}px ${font}`;
    lines = wrapNote(ctx, c.message, noteWidth, size);
    if (lines && (lines.length <= 4 || size <= 18)) break;
    size--;
  } while (true);
  const leading = Math.min(Math.round(size * 1.45), 188 / lines.length);
  const y = 1640 - (lines.length * leading + 90) / 2;
  text('人格原型', 468, y, 25, muted, 500);
  text(c.archetype, 466, y + 62, 46, ink, 700, 'left', noteWidth);
  ctx.fillStyle = c.color;
  ctx.fillRect(468, y + 86, 52, 4);
  lines.forEach((line, i) => {
    text(line, 468, y + 100 + (i + 1) * leading, size, ink, 500, 'left', noteWidth);
  });

  if (qr) {
    // Draw whole modules with a white quiet zone of at least four modules.
    const { modules, tile } = qr;
    const margin = Math.floor((226 - modules.size * tile) / 2);
    ctx.fillStyle = '#fff';
    ctx.fillRect(778, 1548, 226, 226);
    ctx.fillStyle = ink;
    for (let y = 0; y < modules.size; y++) {
      for (let x = 0; x < modules.size; x++) {
        if (modules.get(y, x)) ctx.fillRect(778 + margin + x * tile, 1548 + margin + y * tile, tile, tile);
      }
    }
    text('扫码测一测', 891, 1804, 25, muted, 600, 'center');
  }
  ctx.fillStyle = c.color + '68';
  ctx.fillRect(76, 1835, 928, 2);
  text('ANIME SOUL ARCHIVE', 76, 1876, 29, muted, 600);
  text('原创娱乐测试 · 仅供参考', 1004, 1876, 27, muted, 500, 'right');
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('图片生成失败'));
  }, 'image/png'));
}
