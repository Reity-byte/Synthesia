// Předváděcí dvorek pro HUD. Postavy jsou z ../../art/rig.js; plot, zem a Zvon jsou zástupné, do hry nepatří.
import { C, RGB } from '../../art/palette.js';
import { Pix, bayer, rng } from '../../art/pix.js';
import { drawHero, drawBrawler, drawVrana, POSES } from '../../art/rig.js';
import { lightLevels, lightImageData } from '../../art/light.js';
const W = 481, H = 271, G = 208, { P1, P2, P3, W1, W2, W3, W4, W5, B1, B2, B3, S2, S3, A3, A4, D1, D2, V2, V3, V4, F2, F3 } = C;
const U = new Uint32Array(RGB.map(([r, g, b], i) => i ? (255 << 24 | b << 16 | g << 8 | r) >>> 0 : 0));
function background() {
  const p = new Pix(W, H), r = rng(5);
  for (let y = 0; y < G; y++) for (let x = 0; x < W; x++) { const k = y / 125 + Math.sin(x / 90) * .05; p.px(x, y, k * 2 % 1 > (bayer[(y & 3) * 4 + (x & 3)] + .5) / 16 ? [A4, D2, D2][Math.min(2, k * 2 | 0)] : [A3, A4, D2][Math.min(2, k * 2 | 0)]); }
  for (let x = -10; x < W;) { const w = 26 + r() * 40 | 0, h = 26 + r() * 46 | 0, y = 150 - h; // vzdálené střechy
    p.poly([[x, y + 14], [x + w / 2, y], [x + w, y + 14], [x + w - 3, 170], [x + 3, 170]], D1); p.poly([[x - 3, y + 16], [x + w / 2, y - 1], [x + w / 2, y + 4], [x + 2, y + 18]], V4); p.poly([[x + w / 2, y - 1], [x + w + 3, y + 16], [x + w - 2, y + 18], [x + w / 2, y + 4]], V3); x += w - 4; }
  const far = p.d.slice(); // obloha a střechy: lucerny na ně nedosvítí
  for (const [y, x0] of [[150, 0], [184, 4]]) for (let x = 0; x < W; x++) { const s = Math.sin((x + x0) / 37) * 2; p.rect(x, y + s, 1, 6, W2); p.px(x, y + s, W3); p.px(x, y + 5 + s, W1); }
  for (let x = -4; x < W;) { const w = 9 + r() * 6 | 0, top = 118 + r() * 20 | 0, lean = r() * 4 - 2, t = r() > .3; // kůly, každý jiný
    p.poly([[x + lean, top + 6], [x + w / 2 + lean, top], [x + w + lean, top + 5 + r() * 5], [x + w, G + 2], [x, G + 2]], W3);
    p.line(x + lean + 1, top + 7, x + 1, G, t ? W4 : W3); p.line(x + w - 1 + lean, top + 8, x + w - 1, G, W1, 2);
    for (let i = 0; i < 3; i++) { const a = top + 16 + r() * 66 | 0; p.line(x + w * .45, a, x + w * .5, a + 6 + r() * 12, W2); } if (r() > .7) { const a = top + 24 + r() * 40 | 0; p.disc(x + w * .5, a, 1.6, W1); }
    p.px(x + w * .5, 153, B2); p.px(x + w * .5, 187, B1); x += w + (r() > .82 ? 4 : 1); }
  // udusaná hlína: světlé plochy, vyjeté rýhy, kamínky a sláma
  for (let y = G; y < H; y++) for (let x = 0; x < W; x++) { const n = Math.sin(x / 31 + y / 5) + Math.sin(x / 13 - y / 7) * .6 + Math.sin(x / 71 + 2) * .8 - (y - G) / 26, b = (bayer[(y & 3) * 4 + (x & 3)] / 16 - .5) * .5;
    p.px(x, y, y < G + 2 ? (x * 7 % 11 < 7 ? W5 : W4) : n + b > .75 ? W4 : n + b > -1.5 ? W3 : W2); }
  for (let i = 0; i < 26; i++) { const x = r() * W, y = G + 6 + r() * 56, l = 8 + r() * 26; p.line(x, y, x + l, y + 1, W2); p.line(x + 2, y + 1, x + l - 3, y + 2, W4); }
  for (let i = 0; i < 40; i++) { const x = r() * W, y = G + 4 + r() * 58, s = 1 + r() * 2 | 0; p.rect(x, y, s + 2, s, B1); p.rect(x, y, s + 1, 1, B3); p.line(x, y + s, x + s + 2, y + s, W1); }
  for (let i = 0; i < 34; i++) { const x = r() * W, y = G + 3 + r() * 55, a = r() * 3; p.line(x, y, x + Math.cos(a) * 6, y + Math.sin(a) * 3, W5); }
  for (let i = 0; i < 16; i++) { const x = r() * W; for (let j = -2; j < 3; j++) p.line(x + j, G + 1, x + j * 2, G - 3 - r() * 5, j % 2 ? V3 : V2); }
  for (const x of [66, 414]) { p.rect(x - 2, 96, 5, G - 96, W2); p.line(x - 2, 96, x - 2, G, W4); p.line(x, 98, x + 14, 98, W2, 3); p.line(x + 13, 100, x + 13, 105, P1); p.rect(x + 9, 105, 9, 11, P1); p.rect(x + 10, 107, 7, 8, F2); p.rect(x + 12, 109, 3, 5, F3); }
  p.far = p.d.map((c, i) => i < G * W && c === far[i] ? 1 : 0);
  return p;
}
function drawZvon(p, t, swing) { // zástupný obrys bosse: obrovský plášť a srdce zvonu na řetězu
  p.clear(); const b = Math.sin(t * 1.6) > 0 ? 1 : 0, x = 48, y = 88, s = Math.sin(t * 2);
  p.limb(x - 7, y - 10, x - 8, y - 2, 5, 4, P2); p.limb(x + 8, y - 10, x + 9, y - 2, 5, 4, P2); p.rect(x - 14, y - 2, 12, 3, W1); p.rect(x + 4, y - 2, 12, 3, W1);
  p.poly([[x - 9, y - 58 + b], [x + 8, y - 59 + b], [x + 18, y - 46 + b], [x + 22 + s, y - 9], [x + 12, y - 6], [x + 5, y - 11], [x - 4, y - 5], [x - 13, y - 10], [x - 24 + s, y - 6], [x - 19, y - 44 + b]], P3);
  p.poly([[x - 9, y - 58 + b], [x - 4, y - 50 + b], [x - 8, y - 9], [x - 13, y - 10], [x - 24 + s, y - 6], [x - 19, y - 44 + b]], P2); p.line(x + 9, y - 48 + b, x + 13, y - 14, P2, 2); p.line(x + 8, y - 58 + b, x + 17, y - 46 + b, B1);
  p.limb(x - 10, y - 55 + b, x + 11, y - 55 + b, 4, 4, W2); p.line(x - 8, y - 58 + b, x + 10, y - 58 + b, W3, 2); // kožešinový límec
  p.disc(x + 4, y - 65 + b, 7, S2); p.disc(x + 5, y - 65 + b, 6, S3); p.poly([[x, y - 62 + b], [x + 11, y - 63 + b], [x + 10, y - 53 + b], [x + 5, y - 49 + b], [x, y - 55 + b]], B1); p.line(x + 5, y - 67 + b, x + 9, y - 67 + b, P1); p.px(x + 8, y - 65 + b, P1); p.line(x - 2, y - 70 + b, x + 9, y - 72 + b, B1, 3);
  const hx = x + 17 + swing * 8, hy = y - 30 - swing * 14, cx = x + 24 + swing * 20, cy = y - 7 - Math.sin(swing * 3.14) * 34;
  p.limb(x + 13, y - 46 + b, hx, hy, 5, 4, P3); p.disc(hx, hy, 3.4, S3);
  p.outline(P1); for (let i = 0; i < 9; i++) { const k = i / 8; p.disc(hx + (cx - hx) * k, hy + (cy - hy) * k + Math.sin(k * 3.14) * 3, 1.3, i % 2 ? B1 : B2); }
  p.disc(cx, cy, 7, P1); p.disc(cx, cy, 6, B1); p.disc(cx - 1, cy - 2, 3.6, B2); p.rect(cx - 2, cy - 4, 2, 1, B3);
}
function drawDura(p, t, talk) { // zástupná kresba: vrátná na převráceném sudu, kabát přes ramena
  p.clear(); const b = Math.sin(t * 1.9) > .3 ? 1 : 0, x = 30, y = 56;
  for (let j = 0; j < 20; j++) { const w = 9 + Math.round(Math.sin(j / 19 * Math.PI) * 2); p.rect(x - w, y - 20 + j, w * 2, 1, j === 4 || j === 14 ? B1 : W2); p.rect(x - w + 2, y - 20 + j, 3, 1, j === 4 || j === 14 ? B2 : W3); }
  p.limb(x - 3, y - 21, x - 11, y - 16, 3.6, 3, V2); p.limb(x - 11, y - 16, x - 11, y - 3, 3, 2.4, V2); p.rect(x - 16, y - 3, 8, 3, W1); p.limb(x + 3, y - 21, x - 5, y - 14, 3.6, 3, V3); p.limb(x - 5, y - 14, x - 6, y - 3, 3, 2.4, V3); p.rect(x - 11, y - 3, 8, 3, W1);
  p.poly([[x - 9, y - 38 + b], [x + 8, y - 39 + b], [x + 13, y - 34 + b], [x + 11, y - 17], [x - 8, y - 18]], P3); p.poly([[x - 7, y - 37 + b], [x + 2, y - 37 + b], [x + 3, y - 20], [x - 6, y - 20]], B3); p.poly([[x + 1, y - 38 + b], [x + 8, y - 39 + b], [x + 13, y - 34 + b], [x + 12, y - 15], [x + 4, y - 17]], W2); p.line(x + 3, y - 36 + b, x + 5, y - 18, W3);
  const g = talk ? Math.round(Math.sin(t * 7) * 2) : 0; p.limb(x - 7, y - 34 + b, x - 13, y - 27 - g, 2.6, 2, B2); p.limb(x - 13, y - 27 - g, x - 17, y - 31 - g, 2, 1.8, S3); p.rect(x - 19, y - 34 - g, 2, 3, S3);
  p.disc(x - 1, y - 45 + b, 6, S3); p.poly([[x - 6, y - 48 + b], [x - 3, y - 52 + b], [x + 4, y - 52 + b], [x + 7, y - 47 + b], [x + 6, y - 40 + b], [x + 3, y - 42 + b], [x + 2, y - 47 + b]], W1); p.disc(x + 7, y - 41 + b, 2.6, W1); p.px(x - 5, y - 45 + b, P1); p.px(x - 2, y - 45 + b, P1); p.line(x - 5, y - 42 + b, x - 2, y - (talk && Math.sin(t * 16) > 0 ? 41 : 42) + b, W2);
  p.outline(P1);
}
function drawStarosta(p, t, hit) { // slaměný panák s řetězem z bramborové slupky
  p.clear(); const a = hit > 0 ? Math.sin(hit * 26) * hit * 16 : Math.sin(t) * .5, x = 28, y = 56, q = j => x + a * j / 44; p.rect(x - 2, y - 18, 4, 18, W2);
  for (let j = 14; j < 36; j++) { const w = 8 - Math.abs(j - 26) * .22; for (let i = -w | 0; i <= w; i++) p.px(q(j) + i, y - j, (i * 5 + j * 3) % 7 < 2 ? W4 : W5); } p.line(q(30) - 15, y - 31, q(30) + 15, y - 30, W4, 4); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.line(q(30) + s * 15, y - 31 + i, q(30) + s * 20, y - 34 + i * 3, W5);
  p.disc(q(41), y - 42, 6.4, B3); p.line(q(41) - 3, y - 44, q(41) - 1, y - 42, P1); p.line(q(41) + 3, y - 44, q(41) + 1, y - 42, P1); p.line(q(41) - 3, y - 39, q(41) + 3, y - 38, P1); p.rect(q(36) - 6, y - 37, 12, 2, W3); for (let i = -6; i <= 6; i++) p.rect(q(30) + i, y - 33 + Math.round((1 - (i / 6) ** 2) * 6), 2, 2, i % 2 ? W3 : W4); p.outline(P1);
}
export function createYard() {
  const bg = background(), f = new Pix(W, H), crow = new Pix(44, 40), boss = new Pix(104, 100), npc = new Pix(60, 60), img = new ImageData(W, H), px = new Uint32Array(img.data.buffer), levels = new Uint8Array(W * H);
  lightLevels(levels, W, H, [{ x: 79, y: 112, r: 165 }, { x: 427, y: 112, r: 165 }], []); bg.far.forEach((v, i) => { if (v) levels[i] = 0; });
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c2 = cv.getContext('2d');
  let t = 0, hero = ['idle', 9], atk = null, foeHurt = 9, dead = 0, id = null;
  const lie = (p, x, y, flip) => { for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { const c = p.d[j * p.w + i]; if (c) f.px(x + (flip ? -1 : 1) * (p.h - j) - 30 * (flip ? -1 : 1), y - (flip ? i : p.w - i) + p.w * .28, c); } };
  return {
    strike() { hero = ['strike', 0]; foeHurt = -.09; }, hurt() { hero = ['hurt', 0]; }, guard() { hero = ['guard', 0]; },
    attack(hit) { if (atk) return false; atk = { t: 0, hit }; return true; },
    draw(ctx, dt, { foe, down, night, cast = 'fight', talking }) {
      t += dt; hero[1] += dt; foeHurt += dt; if (atk) { atk.t += dt; if (atk.hit && atk.t >= .3) { const h = atk.hit; atk.hit = null; h(); } if (atk.t > .6) atk = null; }
      if (foe?.id !== id) { id = foe?.id; dead = 0; atk = null; foeHurt = 9; } if (foe && !foe.hp) dead += dt;
      f.d.set(bg.d); const T = Math.floor(t * 12) / 12, a = atk ? atk.t : 0, [kind, k] = hero, push = foeHurt > 0 && foeHurt < .2 ? (1 - foeHurt / .2) * 7 : 0, boss_ = id === 'zvon', fx = boss_ ? 282 : 258;
      const lunge = atk ? Math.sin(Math.min(1, a / .6) * Math.PI) : 0, shadow = (x, w) => { for (let j = 0; j < 4; j++) for (let i = -w; i <= w; i++) if ((i / w) ** 2 + ((j - 1.5) / 2.3) ** 2 < 1) f.px(x + i, G + j, W2); };
      let q = POSES.idle(T), smear = false, hx = 218;
      if (kind === 'strike' && k < .34) { q = k < .07 ? POSES.windup() : k < .17 ? POSES.hit() : POSES.recover(); smear = k >= .07 && k < .12; hx += k < .07 ? 0 : boss_ ? 16 : 8; }
      if (kind === 'hurt' && k < .4) { q = POSES.skid(); hx -= Math.sin(Math.min(1, k / .4) * Math.PI) * 12; } if (kind === 'guard' && k < .35) { q = { ...POSES.windup(), hf: [7, -1], hb: [6, 2] }; hx -= 3; }
      if (down) q = POSES.sit(T);
      if (cast === 'gate') { shadow(286, 13); drawDura(npc, T, talking === 'dura'); npc.blit(f, 256, G - 56); }
      if (cast === 'tutorial') { shadow(252, 9); drawStarosta(npc, T, foeHurt > 0 ? Math.max(0, .5 - foeHurt) : 0); npc.blit(f, 224, G - 56); shadow(360, 13); drawDura(npc, T, talking === 'dura'); npc.blit(f, 330, G - 56); }
      if (foe && cast === 'fight') { const x = fx + push - (id === 'jira' ? lunge * 9 : 0);
        if (id === 'vrana') { const fl = dead ? 0 : lunge, vx = fx + 12 + push - fl * 34, vy = G - 40 - (atk ? Math.sin(Math.min(1, a / .6) * 6.28) * 14 : 0) + fl * 18; f.rect(fx + 8, G - 40, 10, 42, W3); f.line(fx + 8, G - 40, fx + 8, G + 1, W5, 2); f.line(fx + 17, G - 40, fx + 17, G + 1, W1, 2); f.rect(fx + 8, G - 41, 10, 2, W4); shadow(fx + 13, 9);
          drawVrana(crow, T, -1, !!atk); if (dead) lie(crow, fx - 6, G - 2, true); else crow.blit(f, vx - 21, vy - 27, true); }
        else if (boss_) { shadow(x, 26); drawZvon(boss, T, atk ? Math.sin(Math.min(1, a / .6) * Math.PI) : 0); if (dead) { const sink = Math.min(18, dead * 60); for (let y = 0; y < boss.h; y++) for (let i = 0; i < boss.w; i++) { const c = boss.d[y * boss.w + i], Y = G - 88 + y + sink; if (c && Y < G + 2) f.px(x + 51 - i, Y, c); } } else boss.blit(f, x - 55, G - 88, true); }
        else { shadow(x, 14); const { buf } = drawBrawler(atk ? (.62 + a / .3 * .63) % 1 : T * .1, atk && a < .5 ? 0 : 1); if (dead) lie(buf, x + 4, G - 2, true); else buf.blit(f, x - 32, G - 56, true); } }
      shadow(hx, 9); drawHero(q, { smear, blink: t % 3.4 < .12 }).buf.blit(f, hx - 32, G - 56);
      for (let i = 0; i < px.length; i++) px[i] = U[f.d[i]]; if (night) lightImageData(img, levels, 'noc'); c2.putImageData(img, 0, 0); ctx.drawImage(cv, 0, 0);
    },
  };
}
