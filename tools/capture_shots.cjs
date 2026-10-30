/* Re-shoots the README screenshots from the running game.
 *
 *   node tools/capture_shots.cjs [outDir] [--clip]     (outDir: screenshots/)
 *
 * --clip also records the corridor fly-through, which needs ffmpeg on PATH.
 * Needs Playwright and its Chromium:  npm i playwright && npx playwright install chromium
 *
 * Nothing here is a mock-up. The repo is served on a throwaway local port and
 * the real page is driven: keys go in through the keyboard, and the staging -
 * where Kelvin stands, how hurt the hater is - is set on the game's own
 * globals, the same way tools/check_game.js reaches into them.
 *
 * The page runs on virtual time. requestAnimationFrame is taken over before the
 * game loads and every frame is stepped by hand at 1/60s, with Math.random
 * seeded, so a shot is an exact moment of game time - the same frame on every
 * run, however long the screenshot itself takes.
 *
 * The HUD asks for Segoe Print, Bradley Hand or Comic Sans MS. Linux ships none
 * of them, so shoot on Windows or macOS, or alias a handwriting font to
 * `cursive` in fontconfig first, or the HUD text comes out in a plain sans.
 */

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const WANT_CLIP = args.includes('--clip');
const OUT = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(ROOT, 'screenshots'));
const VIEW = { width: 1280, height: 720 };

/* ------------------------------------------------------------------ server */

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
};

function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    const file = path.join(ROOT, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((res) => server.listen(0, '127.0.0.1', () => res(server)));
}

/* ------------------------------------------------------------ virtual time */

// Runs inside the page before any game script.
function virtualTime(seed) {
  let a = seed >>> 0;
  Math.random = function () {                   // the game's own mulberry32
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  let queue = [];
  let now = 0;
  window.requestAnimationFrame = (fn) => queue.push(fn);

  const vt = {
    before: null,                              // per-frame hook: pins, bots
    get waiting() { return queue.length; },
    step(frames) {
      for (let i = 0; i < frames; i++) {
        if (vt.before) vt.before();
        now += 1000 / 60;
        const run = queue;
        queue = [];
        for (const fn of run) fn(now);
      }
    },
    /** Step until pred() holds; returns frames taken, throws if it never does. */
    until(pred, max) {
      for (let i = 0; i < max; i++) {
        if (pred()) return i;
        vt.step(1);
      }
      throw new Error(`never happened within ${max} frames: ${pred}`);
    },
  };
  window.__vt = vt;
}

/* --------------------------------------------------------------------- run */

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: VIEW, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1; });
  await page.addInitScript(virtualTime, 7);
  await page.goto(url);
  // polled on a timer: the default polls on requestAnimationFrame, which is ours now
  await page.waitForFunction(() => window.__vt.waiting > 0 && !document.getElementById('loading'),
    null, { polling: 50 });

  const game = (fn, arg) => page.evaluate(fn, arg);
  const step = (n) => game((k) => window.__vt.step(k), n);
  const until = (src, max = 1200) =>
    game(([s, m]) => window.__vt.until(new Function(`return (${s});`), m), [src, max]);
  const press = async (key, settle) => { await page.keyboard.press(key); await step(settle); };
  // long enough for the longest caption to finish typing, so every press advances
  const BEAT = 260;

  async function shoot(name) {
    if (await game(() => typeof paused !== 'undefined' && paused)) {
      throw new Error(`${name}: the game paused itself (lost focus?)`);
    }
    const file = path.join(OUT, `${name}.png`);
    await page.screenshot({ path: file });
    console.log(`${path.relative(ROOT, file)}  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
  }

  // ---- the opening comic
  await step(30);
  await press('Space', BEAT);                       // first press lands panel 1
  for (let i = 0; i < 9; i++) await press('Space', BEAT);
  await shoot('intro-bob');                         // panel 4: "BOB IS A SQUIRREL."
  for (let i = 0; i < 6; i++) await press('Space', BEAT);
  await shoot('intro-wiring');                      // panel 5: "HE IS EATING THE SHIP."

  // ---- the landing: coming in on fire, a beat before it hits
  await press('Escape', 1);
  await until(`scene === 'crash'`);
  await step(50);
  await shoot('crash');
  await until(`scene === 'play'`, 600);

  // ---- platforming: a run-up and a jump at the first ledge, wreck still steaming
  await game(() => {
    player.x = 430; player.y = GROUND_Y - PLAYER_H; player.vx = 0; player.facing = 1;
  });
  await step(90);                                   // camera settles on him
  await page.keyboard.down('KeyD');
  await step(10);
  await page.keyboard.down('Space');
  await step(16);
  await shoot('platforming');
  await page.keyboard.up('Space');
  await page.keyboard.up('KeyD');

  // Kelvin can't be hurt from here on: a hit flickers him to 35% for over a
  // second, and the shots below are about the moment, not about him getting clipped
  await game(() => { window.hurtPlayer = () => {}; });

  // ---- the corridor: held mid-weave while the saucers find their range
  await game(() => {
    window.__vt.before = () => {
      player.x = 2540; player.y = 220; player.vx = 0; player.vy = 0; player.facing = 1;
    };
  });
  await page.keyboard.down('Space');                // thruster on, for the exhaust
  await step(60);
  await until('Flight.bullets.length >= 3', 900);
  await shoot('corridor');
  await page.keyboard.up('Space');
  await game(() => { window.__vt.before = null; });

  // ---- the hater: his claw sweeping the floor under Kelvin's boots - the jump dodge
  await game(() => {
    transformTriggered = true;                      // keep the cutscene out of this one
    boss.hp = 9;
    player.x = 4400; player.y = GROUND_Y - PLAYER_H; player.vx = 0; player.facing = 1;
  });
  await step(40);
  await page.keyboard.down('KeyF');
  await until(`boss.state === 'prep'`, 900);
  // he's committed to the swing now: step inside its span and jump it
  await game(() => { player.x = boss.x - 170; player.vx = 0; });
  await until(`boss.state === 'load' && boss.t > 0.1`, 300);
  await page.keyboard.down('Space');
  await until(`boss.state === 'strike' && boss.t > 0.05`, 300);
  await shoot('hater');
  await page.keyboard.up('Space');
  await page.keyboard.up('KeyF');

  // ---- the transformation: the UFO's beam on its way in
  await game(() => {
    transformTriggered = false;
    boss.hp = 7;
    boss.state = 'hang';
    player.x = 4400; player.y = GROUND_Y - PLAYER_H; player.vx = 0; player.facing = 1;
  });
  await step(60);
  await game(() => damageBoss());                   // tips him to half: the UFO arrives
  await until(`Transform.ufoT >= Transform.UFO_DUR * 0.76`, 600);
  await shoot('ufo');
  await until(`Transform.phase === 'panels'`, 600);
  await step(BEAT);
  // through "MUM...", "BOB...", "THEY NEED ME." and "I HAVE TO FIGHT."
  for (let i = 0; i < 5; i++) await press('Space', BEAT);
  await shoot('transformed');                       // panel 2: "NO MORE HIDING."
  await press('Space', BEAT);
  await press('Space', 1);
  await until(`scene === 'play'`, 600);

  // ---- the brawler: just after a jab lands, ink still flying. Caught between
  // jabs, because the three jab torsos are inked far lighter than the guard pose
  await step(110);                                  // let the power-up whiteout clear
  await game(() => {
    player.x = boss.x - 175; player.y = GROUND_Y - PLAYER_H; player.vx = 0; player.facing = 1;
    boss.state = 'hang'; boss.t = 0;
  });
  await step(30);
  await page.keyboard.down('KeyF');
  await until('inkSplatters.length >= 6 && player.jabAnim === 0 && player.cooldown > 0', 600);
  await shoot('jab');

  // ---- and the end card, for a full-stars run in a plausible time. The clock
  // is set before the last jabs land so the win records it as the best itself
  await game(() => {
    for (const p of pickups) p.taken = true;
    collected = pickups.length;
    elapsed = 92.4;
    best = null;
  });
  await until('won', 1200);
  await page.keyboard.up('KeyF');
  await step(10);
  await shoot('mission-complete');

  if (WANT_CLIP) await corridorClip(page, game, step);

  await browser.close();
  server.close();
}

/* -------------------------------------------------------------------- clip */

// The corridor flown end to end by the same look-ahead pilot tools/check_game.js
// uses: duck under a hanger, climb over a pillar, otherwise hold the middle.
async function corridorClip(page, game, step) {
  const FPS = 20;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-clip-'));
  await game(() => {
    reset();
    player.x = 1430; player.y = GROUND_Y - PLAYER_H;
    window.__vt.before = () => {
      const x = player.x;
      const nose = x + PLAYER_W + 90;
      let target = 300;
      for (const [hx, drop] of FLIGHT_HANG) if (nose > hx - 40 && x < hx + 94) target = drop + 70;
      for (const [px, top] of FLIGHT_RISE) if (nose > px - 40 && x < px + 94) target = top - PLAYER_H - 70;
      keys.add('KeyD');
      keys.add('KeyF');
      if (player.y > target && x > 1700) keys.add('Space'); else keys.delete('Space');
    };
  });
  await step(60);
  // ends on the far lip, a beat after he lands: past it, the run-up to the arena
  // starts with a knee-high ledge that the pilot would only walk into
  let n = 0;
  let landed = 0;
  for (; n < 400 && landed < FPS / 2; n++) {
    await page.screenshot({ path: path.join(tmp, `f${String(n).padStart(4, '0')}.png`) });
    await step(60 / FPS);
    if (landed || await game(() => player.x > FLIGHT.x1 + 20 && player.onGround)) landed++;
  }
  if (!landed) throw new Error('the pilot never made it across the corridor');
  await game(() => { window.__vt.before = null; keys.clear(); });

  // Animated WebP, not GIF. The paper grain drifts with the camera, so every
  // frame differs everywhere and a GIF of this clip runs to 7-40 MB however
  // hard it is cut down; lossy WebP keeps the pencil lines for about 2.5 MB.
  const clip = path.join(OUT, 'corridor.webp');
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'f%04d.png'),
    '-vf', 'scale=960:-1:flags=lanczos',
    '-c:v', 'libwebp_anim', '-lossless', '0', '-quality', '65', '-loop', '0',
    clip,
  ]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`${path.relative(ROOT, clip)}  ${(fs.statSync(clip).size / 1024).toFixed(0)} KB  (${n} frames)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
