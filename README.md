# Paper Soldier

*Kelvin and Bob at System C-137*

A small 2D platformer built from pencil animations and Figma panels. The
characters are cut out of the page and the level is sketched around them in the
same graphite.

Kelvin was never coming to System C-137. He hired Bob. Bob is a squirrel.

**[▶ Play it in the browser](https://bibkin-maks.github.io/Kelvin-and-Bob-at-system-C-137/)**,
or open `index.html` locally. No server or build step needed.

![Kelvin flies the jetpack corridor, weaving under hangers and over pillars while saucers wind up and fire](screenshots/corridor.webp)

<table>
  <tr>
    <td width="50%"><img src="screenshots/intro-bob.png" alt="Comic panel: Kelvin and Bob the squirrel in the cockpit, caption BOB IS A SQUIRREL."></td>
    <td width="50%"><img src="screenshots/intro-wiring.png" alt="Comic panel: Bob chewing through a wall of cables, caption HE IS EATING THE SHIP."></td>
  </tr>
  <tr>
    <td>The opening comic types itself out one beat at a time.</td>
    <td>Then Bob eats the wiring.</td>
  </tr>
  <tr>
    <td><img src="screenshots/crash.png" alt="The ship coming down nose-first on fire, trailing smoke over the sketched ground"></td>
    <td><img src="screenshots/platforming.png" alt="Kelvin mid-jump with his rifle between sketched ledges and floating stars"></td>
  </tr>
  <tr>
    <td>So the ship comes down on fire.</td>
    <td>Kelvin climbs out into a level drawn around him.</td>
  </tr>
  <tr>
    <td><img src="screenshots/corridor.png" alt="Kelvin on his jetpack between a hanger and a pillar, saucers above and below, one shot in the air"></td>
    <td><img src="screenshots/hater.png" alt="Kelvin jumping clear as the hater's claw sweeps the floor beneath him"></td>
  </tr>
  <tr>
    <td>The corridor has no floor, and every saucer telegraphs its shot.</td>
    <td>The hater. Jump his claw, or get out of its span.</td>
  </tr>
  <tr>
    <td><img src="screenshots/ufo.png" alt="A UFO firing a green laser across the arena into Kelvin's chest"></td>
    <td><img src="screenshots/transformed.png" alt="Comic panel: a hugely muscled Kelvin among the rocks, caption NO MORE HIDING."></td>
  </tr>
  <tr>
    <td>At half health, something else arrives.</td>
    <td>Kelvin gets back up.</td>
  </tr>
  <tr>
    <td><img src="screenshots/jab.png" alt="Muscular Kelvin in a boxing guard under the hater, ink splattering from a hit"></td>
    <td><img src="screenshots/mission-complete.png" alt="End card: mission complete, 18 of 18 stars, 95.7s, 1 hit taken, a new best"></td>
  </tr>
  <tr>
    <td>The rest of the fight is fists.</td>
    <td>Your fastest clear is kept for next time.</td>
  </tr>
</table>

## Play

| | |
|---|---|
| move | `A` / `D` or `←` / `→` |
| jump | `Space` / `W` / `↑` (hold for height) |
| shoot | `F` or `J` (a jab, once Kelvin has transformed) |
| jetpack | hold `Space` to fly (in the corridor) |
| pause | `P` or `Esc` |
| restart | `R` |
| cutscene | `Space` advance / `Esc` skip |
| crash | any key to skip |

Collect the 18 stars, fly the corridor, then kill the hater at the end.

**Health.** Kelvin has 100 HP, shown as the hatched bar under the timer, which
goes red at 30. The hater's claw, a saucer's shot or hull, and dropping into the
corridor's dark each cost 20, and the UFO's laser costs 30. Falling into the gap
before the corridor only puts you back on the ledge. At 0 he is rubbed off the
page and the run is over: the clock stops, the hater lets his swing go, and an
*erased* card comes up. `R` starts again from the wreck.

The laser can't be the hit that ends a run. It lands inside a cutscene you can't
dodge or skip, so it always leaves him on at least 1 HP. The panels after it are
him getting up.

**Pausing.** `P` or `Esc` pauses a live run and stops the clock. The game also
pauses itself when the window loses focus. Before that, clicking away mid-fight
left Kelvin standing under the claw with every key released.

**Best time.** The fastest clear is kept in the browser's `localStorage`
(`paper-soldier.best`) and shown next to the timer and on the end card. Where
storage is refused, as in some private windows, the run just isn't remembered.

## Opening cutscene

`intro.js` plays six Figma panels as a comic before the game starts. Each panel
slams onto the page with a decaying shake, settles into an idle drift keyed to
what it depicts, then types its captions one **beat** at a time — a panel can
hold several lines of dialogue, and a beat can fire effects.

Effects, in the order the story uses them:

| fx | what it does |
|---|---|
| `dim` | shadow down — the cockpit lights drop |
| `bobGone` | swaps to `s4_empty.png`, the same cockpit drawn without Bob |
| `siren` | two-tone alarm on a repeating timer + a pulsing red wash |
| `explode` | whiteout, hard shake, noise burst |

**Bob vanishing** is an asset swap, not a runtime cutout. `s4_empty.png` is
built offline by `tools/` steps: Bob's head and gloves come off by taking his
area from the base layer (which has the wheel drawn but no Bob), then the empty
hoodie left behind is inpainted away and the wheel composited back on top. The
result is an empty seat with the wheel still turning — which is the joke.

**Sound is synthesised in WebAudio** — no audio files, so the game stays a
single self-contained folder. A short filtered square blip fires on every second
character (a per-character blip machine-guns; every second one reads as
printing), pitch-jittered ±6% so it never sounds mechanical, and punctuation
drops a fifth and rings longer to give each line a cadence. The siren, the
explosion, the impact and the steam all come from the same kit — filtered noise
and a couple of oscillators.

Browsers won't start audio without a gesture, so the first panel holds on
`PRESS ANY KEY` — that keypress unlocks the context and starts the scene.

Caption text is rendered small and upscaled with smoothing off, so it stays
blocky against the pixel-art plate instead of going soft.

### Re-exporting the panels

The panel PNGs in `assets/scenes/` are exported **with their caption boxes
empty** — the words live in `intro.js` so they can be typed. The Figma file
itself holds the same script as real text (so the file reads properly), which
means a straight re-export would bake the captions into the image. Blank the
text nodes first, export, then put the script back.

Panels 4, 5 and 6 had no caption box; one was cloned in from panel 1 at (60, 74)
for each, so there are six text nodes to blank, not four.

If a re-export moves a caption plate, its `box` in the panel list (`intro.js`
or `transform.js`) has to move with it, or the text is typed off the plate.

## The crash

`crash.js` runs on the game field between the cutscene and play. The ship comes
down trailing exhaust, hits hard, skids to a stop throwing dust, and settles
venting steam; Kelvin climbs out and the moment he lands the player has control.

It draws inside the game's own world transform, so the wreck is in level
coordinates and simply stays there afterwards as scenery, still steaming. It is
also **solid** — `WRECK` in `game.js` — so you can climb the hull. The collision
box is deliberately narrower and lower than the drawing, because the nose and
tail taper to nothing and standing on empty air reads as a bug.

Any key skips it.

## The jetpack corridor

The middle of the map has no floor. `FLIGHT` in `game.js` marks a 1620-unit
chasm with a roof you cannot climb over and a drop that kills; the only way
across is to hold `Space` and fly it.

Hangers drop from the roof and pillars rise out of the dark, alternating, and
their bands **do not overlap** — a hanger forces you low, the next pillar forces
you high. Crossing is a weave, not a straight line, which is the whole point.

`flight.js` holds the station-keeping saucers. Every one telegraphs before it
fires: it **banks toward you** and its **underside lamp charges**, then snaps
dark on release. A saucer is one drawing, so unlike the hater it cannot tell you
anything through its pose — the wind-up has to be motion and light instead. That
is what makes the patterns dodgeable rather than reactive, and the placement is
fixed, never random, so the corridor can be learned.

| type | pattern |
|---|---|
| `volley` | one fast aimed shot |
| `fan` | five-shot spread |
| `swoop` | charges your height, then a two-shot burst |

They have 2 HP and can be shot down, or simply flown past. Their hulls hurt too,
so a swooper stays dangerous after it has fired. The box that hurts you is
tighter than the box you can shoot: being clipped by a hull you thought you
cleared feels cheap, and missing a shot that looked on target feels worse.

`assets/ufo.png` is keyed off the page by `tools/key_asset.py`. If it is absent
the hater's frames stand in, so the corridor degrades instead of emptying.

Two failure modes the checks guard against, both of which bit during
development: a platform reaching into the corridor mouth wedges you against the
first hanger with no room to duck under, and a hanger dropping below standing
height makes the corridor impossible to enter at ground level.

## The fight

The hater hangs off a pipe over the last stretch. His cycle is
**hang → prep → load → strike**, straight from the drawn frames: the prep and
load poses are a 0.8s telegraph, and only the impact frame actually hurts. He
takes 12 hits, struck off as tally marks at the top of the page, and at six the
fight is interrupted (see below).

Two things make it a fight rather than a shooting gallery, and both are pinned
by checks in `tools/check_game.js`:

- **He slides along the pipe after you.** Backing off buys time, not safety.
- **Shots die at 520 units.** Anywhere you can hurt him from, he can reach you
  back — no standing at the edge of the arena plinking him down.

Two dodges work: get out of the claw's span, or jump so you're above it at the
moment it lands. Standing still and shooting costs you hits.

The arena is deliberately bare. The claw sweeps the floor, so any ledge inside
rifle range would be a free win — `check_game.js` asserts no platform can reach
him.

## The transformation

`transform.js` breaks into the fight when the hater drops to half health. It is
drawn over the live game frame rather than replacing it, so the hit lands on the
real Kelvin:

1. **The UFO.** A saucer screams across the arena with a charge glow building
   underneath, then fires a green beam into Kelvin's chest, aimed at wherever
   the camera has him on screen, and blows him apart for 30 HP: shards, ink, a
   whiteout. It can't be skipped.
2. **The panels.** Two comic panels (`assets/scenes/muscle1.png` and
   `muslce2.png`) are typed with the intro's caption machinery and synth. He
   remembers his mum and Bob, and gets back up, with a power-up arpeggio on the
   turn into the second panel.

He comes back as a brawler. `F` now throws a **jab** instead of firing: 130
units of reach, every 0.32s, with a lunge into it and ink splashing on a hit.
Melee means standing where the claw lands, so the second half of the fight is
about timing jabs between swings rather than spacing shots.

The buffed sprite is composited at runtime from separate torso and leg frames,
so a jab can play over the run cycle, with the head from `head_sheet.png` tucked
into the collar. Like the soldier, it is scaled by its own collar-to-boots
height (`MUSCLE_SCALE`), so its body fills the same hitbox.

## How the sprites were made

`tools/extract_sprites.py` turns the source videos into game-ready frames:

1. **Frames** — ffmpeg pulls the drawn frames out of each video into
   `frames_raw/`, `frames_hater/`, `frames_head/` and `frames_muscule/`
   (caches; delete to re-extract).
2. **White removal** — the pencil is treated as dark ink laid over paper, so
   `alpha = (paper - luma) / (paper - ink)`. Compositing the result back over a
   light background reproduces the original stroke weight, and the paper grain
   drops out instead of leaving a white box.
3. **Only the centre** — a noise gate, a density filter and a connected-component
   pass throw away paper specks, the FlipaClip watermark, and the stray stroke in
   the corner of soldier frame 7. Each subject's frames are then cropped to one
   shared box, so the figure stays anchored across its animation.
4. **Per-subject fixes** — see below.

Outputs land in `assets/`: individual frames, `soldier_sheet.png`,
`hater_sheet.png`, `muscule_sheet.png` and `head_sheet.png`, a seamless
`paper.png` lifted from an empty corner of the artwork, and `sprite.js` with the
frame sizes and anchor points.

Rebuild with:

```
python tools/extract_sprites.py
```

Needs `ffmpeg` on PATH plus `pillow`, `numpy` and `opencv-python`.

### The soldier

Built from `soldier2.mp4`: frames 1-3 are full-body idle, 4-13 are the
legs-only walk cycle, and frame 4 of `jet pack 4 frame.mp4` is pulled in as a
14th frame — the `fly` pose. Lifting it into the soldier's own frame list
(`extra` in the subject config) means it shares the crop box and the head graft,
so it lines up with every other pose for free. The idle/run split is clean, so
every run frame gets a torso grafted and none of them is a stray standing pose.
Airborne poses reuse run frames: knee tucked going up, leg reaching coming down.

`soldier2.mp4` is 1280x720 where the first pass was 1920x1080, so it is scaled
up on extraction (`scale` in the subject config) rather than retuning every
landmark constant into a second coordinate space.

**Torso graft** — the source run cycle is *legs only*; the artist never inked
the upper half. The idle pose is cut just below the belt and reattached to each
run frame, matched on the belt line. To use the untouched legs-only art, comment
out `build_run_torsos(frames, pad)` and rebuild.

**Head graft** — the body is inked *headless*: there's a collar arc at the top
of the sheet and nothing above it. `head.mp4` supplies the head (frame 1 is a
photo of the page and is dropped; the other two are drawn). Every soldier frame
grows `HEAD_PAD` rows upward to make room, then the head is dropped into the
collar — placed *behind* the body, so the collar laps over the chin instead of
the head sitting on top like a sticker. Only the idle frames are touched; the
run frames inherit it through the torso graft.

The two drawn heads alternate across the idle frames so the loop breathes. The
hair is drawn far lighter than the face, so this subject uses a lower noise gate
(`floor`/`gain`) — at the default most of the hair vanishes.

Knobs: `HEAD_SCALE` (the two sheets were drawn at different sizes),
`HEAD_TUCK` (how deep the chin sits in the collar), `COLLAR_X` (where to look
for the collar arc).

The game scales the sprite against `bodyH` (collar-to-boots) rather than the
padded canvas, so the body still fills the hitbox and the head rides above it.

### The hater

Six frames come out of `hater.mp4` (a seventh packet exists but is a
discardable duplicate and decodes to nothing). They map to:

| frame | use |
|---|---|
| h01 | photo of the paper — dropped, it isn't a drawn frame |
| h02 | `hurt` — flailing, not gripping |
| h03 | `hang` — both hands on the tube |
| h04 | `prep` |
| h05 | `load` |
| h06 | `strike` |

**On the hurt frame:** h06 is unmistakably the swing landing — it completes the
prep/load/strike run of 4-5-6 — so it can't double as the hit reaction. h02 is
the one that reads as hurt: hands open, not gripping, no tube. To assign them
differently, edit the `states` map in `tools/extract_sprites.py`.

**The tube** is only inked in h03, so keeping it would flash it on and off. It's
erased there and drawn by the game instead. `gripY: 47` in the subject config is
the line his hands close around, measured off the drawn tube before erasing —
it can't be recovered from the ink afterwards, and the topmost claw tip sits
well above it.

### The brawler

`muscule.mp4` goes through the same pipeline with no grafts, anchored at the
feet. Its 18 frames split by `states` into three idle torsos, three jab torsos,
three idle leg frames and nine run legs, and the game stacks one torso frame on
one leg frame every tick.

## Checks

```
node tools/check_game.js
```

Runs `game.js` headlessly against a stub canvas: physics, collision, pickups,
the render path, the boss state machine and its two dodges, the transformation
and the jab, running out of HP, pausing and the saved best run, plus a
reachability pass over the level (every platform jumpable, gap crossable, star
collectable, and no platform usable as a safe firing perch).

## Screenshots

Every image in this README is a real frame of the game, shot by
`tools/capture_shots.cjs`:

```
npm i playwright && npx playwright install chromium
node tools/capture_shots.cjs            # stills into screenshots/
node tools/capture_shots.cjs --clip     # plus the corridor fly-through (needs ffmpeg)
```

It serves the repo on a throwaway local port and drives the page in headless
Chromium. The page runs on **virtual time**: `requestAnimationFrame` is taken
over and stepped by hand at 1/60s, with `Math.random` seeded, so each shot is an
exact moment of game time however slow the screenshot itself is, and a re-run on
the same machine comes out byte-identical. The staging
(where Kelvin stands, how hurt the hater is) is set on the game's own globals,
the same way `check_game.js` reaches into them, and Kelvin is made unhittable so
no shot catches him mid-flicker. The fly-through is flown by the same
look-ahead pilot the checks use.

The clip is an animated WebP rather than a GIF. The paper grain drifts with the
camera, so every frame differs everywhere, and a GIF of it ran to 7-40 MB.

The HUD's handwriting is Segoe Print, Bradley Hand or Comic Sans MS, whichever
the OS has. Linux has none of them, so these were shot with
[Kalam](https://fonts.google.com/specimen/Kalam) aliased in through fontconfig.
On Windows or macOS no setup is needed.

## Layout

| | |
|---|---|
| `index.html`, `style.css` | the page: one canvas and a loading splash |
| `game.js` | level, physics, Kelvin, the hater, camera, HUD, scene flow |
| `intro.js` | the opening comic, and the WebAudio kit the other scenes borrow |
| `crash.js` | the landing |
| `flight.js` | the corridor's saucers |
| `transform.js` | the UFO and the transformation panels |
| `assets/` | sprite sheets and `sprite.js`, comic panels, paper, ship, saucer |
| `tools/` | sprite extraction, asset keying, Figma export, checks, screenshots |
| `screenshots/` | the images above |
| `*.mp4`, `frames_*/` | source animations and their extracted-frame caches |

Scenes run intro → crash → play → transform → play, and end on *mission
complete* or *erased*.
