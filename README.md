# Cube Lab

A website that teaches kids to solve cubes, one turn at a time, on a 3D cube they can twist themselves.

The first course is the **mirror cube**: one color, six sizes, solved by shape. It has 10 short lessons
(two to get ready, then the 8 steps of the beginner layer-by-layer method), a coach that follows every move,
and a free playground. A 3×3 cube, a 2×2 cube and a pyramid are sketched on the home page as "on the drawing board".

## English and Chinese

Every page is in English and in Simplified Chinese (简体中文). English is the default. The button next to the
sound button switches between them, and the choice is remembered. A link can also choose: add `?lang=zh`
(Chinese) or `?lang=en` (English) before the `#`, for example `https://noahyao1024.github.io/cube-tutorial/?lang=zh`.

- Short interface text sits next to its English in the components, written as `t('English', '中文')`.
- The lessons and the "Fix my cube" guide are translated in `src/courses/mirror/lessons.zh.ts` and `fix.zh.ts`.
  They change only the words: the scenes, tasks and moves always come from the English files.
- The coach's hints come from the solver in English and are looked up in `src/i18n/zh.ts`.
- Tests check that every lesson page, every answer and every hint the solver can give has a Chinese version,
  and that no English is left in the Chinese text. After adding or changing a hint, add its Chinese in `zh.ts`.

## Run it

```bash
npm install
npm run dev        # open the address it prints
```

Other commands:

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests (cube math, solver, practice sessions, lesson content, a child who follows "Fix my cube", the copy for when there is no internet) |
| `npm run build` | Type-checks, then builds the site into `dist/` |
| `npm run preview` | Serves the built site |
| `npm run gen:cases` | Rebuilds the lesson example positions (see below) |

The build uses relative paths, so `dist/` can be hosted from any folder (GitHub Pages, Netlify, a plain file server).

## Put it online

The repository has a workflow (`.github/workflows/deploy.yml`) that tests and builds every pull request, and
publishes `main` to GitHub Pages.

1. One time: on GitHub open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Merge to `main`. A few minutes later the site is at `https://<user>.github.io/<repository>/`.

To publish again without a new commit, open the **Actions** tab, pick "Build and deploy" and press **Run workflow**.

## What is in a lesson

Every lesson page has a 3D cube on a blue drawing board and a notebook beside it.

- **Watch**: a demo plays a few moves. Play, pause, step forward and back, change the speed.
- **Copy it on my cube**: under every demo. The learner does the moves on a real cube, one at a time
  (see below).
- **Try**: on "your turn" pages the learner swipes a layer (or taps a letter, or uses the keyboard).
  The coach shows the next move with a pink arrow, lights up the piece it is about, and refuses a turn
  that would break a step already built. The Righty Move pages can be done on a real cube instead.
- **Check**: "X-ray goggles" paint each of the six sizes in its own color, so the mirror cube can be read
  like a normal one.

## Fix my cube

For a learner who already has a real mirror cube that is mixed up (`#mirror-fix`). The page cannot see the cube,
so it works like a guide you follow with the cube in your hands:

1. Find the thick center and hold it on top.
2. At each of the 8 steps the page shows the goal, then asks what the cube looks like
   ("a thin tile in the middle layer", "two flat edges make a line", ...).
3. Tapping an answer shows that case on the 3D cube. "Copy it on my cube" then walks through it one move at a time.
4. The last card says what to feel or look for on the real cube, and offers the answers that can follow (`check` and
   `then` in `fix.ts`). A whole step can be done from the cards, without scrolling back to the question.
5. "Goal reached! Next step" moves on. The step, the answer and the move are saved, so a solve can take several
   sittings, and nothing is lost when a phone drops the page.

The answers and their examples live in `src/courses/mirror/fix.ts`. The page never sees the learner's cube, so every
example has to work on any cube that looks like that, not only on the example's own. `tests/kid.ts` is a child who
follows the cards to the letter, from how to hold the cube to whether what the last card says is true, and
`tests/kid.test.ts` gives that child hundreds of random cubes. It lists every sentence a learner acts on, so new or
changed words fail the test until someone has said there what a child would do with them.

Progress is kept in the browser (`localStorage`). There are no accounts and no server.

## Copy it on my cube

Videos run on while a child is still looking for the right side. Here the screen waits instead:

- **One move at a time.** The move is shown big (`R`, "Right side up"), and the 3D cube turns it again and
  again until the learner presses **Done** (or Space, Enter, the right arrow key). Back and the left arrow key
  go one move back. **Oops** shows the turn that undoes a wrong one.
- **How to hold it.** The first card says which piece to find and where to hold it. When the example's own spot is
  only chance, it says so in words (`hold` in a scene, the sentences are `HOLD` in `scenes.ts`).
- **Fixed tricks and "turn until" steps.** A trick such as the Righty Move is copied exactly. A step such as
  "turn the top until the corner sits above its home" depends on the learner's cube, so it is shown as an
  instruction, with the example's turn as a hint: "Yours may need a different turn, or none at all."
- **Questions about the real cube.** After a trick that is repeated until something happens, the screen asks
  ("Is the corner sitting flat in the floor now?"). Yes moves on; "Not yet" does the trick again.
- **Read aloud.** Each step can be spoken (English or Chinese voice, from the browser). It can be switched off.
- **The screen stays on** while the learner's hands are on their own cube, for up to 10 minutes after the last tap.
- On a phone the cube, the move and the Done button fit on one screen.

Which steps are tricks, which are "turn until" steps and which questions follow them is set in
`src/courses/mirror/scenes.ts`. The steps themselves are worked out in `src/courses/copy.ts`, which has its own tests.

## Without internet, and on the home screen

After the first visit the site also opens without internet: the browser keeps a copy of it (about 1 MB).
Progress was already kept on the device.

- With internet, the page always comes from the server, so a new version shows at the next visit. Only when the
  server cannot be reached, or does not answer in 3 seconds, the copy is used.
- The build writes `sw.js`, which makes the copy: `scripts/offline.ts` lists the files, `src/sw.js` is what it does.
  A new version is copied whole or not at all. `tests/offline.test.ts` tries it out.
- To stop using it, replace what is in `src/sw.js` by the lines below and publish that. They throw the copy away.
  Only deleting the file would leave the copy in browsers that already have it.

  ```js
  async function stop() {
    for (const name of await caches.keys()) if (name.startsWith('cubelab-')) await caches.delete(name);
    await self.registration.unregister();
  }
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', (event) => event.waitUntil(stop()));
  ```

To open it like an app: on an iPhone or iPad, open the site in Safari, tap **Share**, then **Add to Home Screen**. On
Android, open Chrome's menu and tap **Add to Home screen**.

On an iPhone or iPad it is best to do that before starting, and to open the app once with internet:

- The app has its own memory, [apart from Safari](https://webkit.org/tracking-prevention/). Progress made in Safari does
  not come along, and the app starts in English until **中文** is tapped.
- That memory lasts. Safari deletes what a site has saved when the site is not used for seven days, the copy and the
  progress too. The app is exempt from that.
- The screen stays on while a trick is copied. In the app that needs
  [iOS 18.4](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes) or later.

The icon is `public/icon.svg`. The PNG files are the same picture at 180, 192 and 512 pixels.

## The method that is taught

The cube is always held with the thick layer on top and the thin layer as the floor.

| Step | Goal | Trick |
| --- | --- | --- |
| 1 The tower | Four thin tiles around the thick center | free moves |
| 2 Thin cross | Match each tile to its side wall, turn it down | `F2` |
| 3 Floor corners | Four thin corners | Righty Move `R U R' U'` |
| 4 Middle layer | Four middle edges | `U R U' R' U' F' U F` and its mirror |
| 5 Roof cross | Flat cross on the roof | `F R U R' U' F'` |
| 6 Roof edges | Cross pieces match their walls | `R U R' U R U2 R'` |
| 7 Roof corners | Corners in the right spots | `U R U' L' U R' U' L` |
| 8 Final twists | Corners turned flat | Down Move `R' D' R D` |

The solver in `src/cube/solver.ts` solves exactly this way, so the coach never shows a move the lessons did not teach.

## How the code is laid out

```
src/
  cube/            Cube logic. No drawing, no browser APIs.
    rot.ts           the 24 ways a piece can be turned
    notation.ts      "R U R' U'"  ->  turns
    state.ts         a cube position
    pieces.ts        names for pieces and places
    solver.ts        the beginner method, as a list of small jobs with reasons
    practice.ts      a learner's session: follow the plan, undo, protect finished steps
  view/            three.js. A file of its own in the built site: the words show before it has loaded
    mirror.ts        the mirror cube's measurements (9, 13, 17, 21, 25, 29 mm)
    CubeView.ts      the 26 pieces and their stickers
    Stage.ts         camera, lights, animated turns, swipe-to-turn, hint arrow
    Player.ts        play / pause / step for demos
    Copier.ts        shows one move turning, over and over, for copying
  courses/
    types.ts         what a lesson, a slide, a scene and a task are
    copy.ts          the steps of copying an example onto a real cube
    mirror/lessons.ts  the words and scenes of the mirror cube course
    mirror/fix.ts      the "Fix my cube" guide: what you might see at each step, and what to do
    mirror/*.zh.ts     the Chinese words for both; mirror/localize.ts puts them in place
    mirror/scenes.ts   helpers that turn the generated examples into scenes
    mirror/cases.ts    example positions (generated)
  pages/           Home, Course, Lesson, Playground, Fix
  ui/              buttons, keycaps, the stage frame, the coach box, the copy panel (copy.tsx)
  i18n/            t('English', '中文'), and Chinese for the solver's hints and the moves
  lib/             saved settings and progress, sounds, reading aloud, keeping the screen on, the language to start in
  sw.js            keeps a copy of the site for when there is no internet
  styles/app.css   the whole look
scripts/gen-cases.ts   finds real example positions for the lessons
scripts/offline.ts     part of the build: lists the files that sw.js keeps
tests/             unit tests, and kid.ts, the child who tries out the guide
```

### Example positions

Lessons show real positions, such as "a corner that needs the Righty Move three times". They are not written by hand:
`scripts/gen-cases.ts` runs the solver over many scrambles, picks a position that fits each description and writes
`src/courses/mirror/cases.ts`. Run `npm run gen:cases` again after changing the solver or its texts.

### Adding another cube

1. Describe its shape next to `src/view/mirror.ts` (a normal 3×3 is the same model with equal layers and colored stickers).
2. Write its lessons in `src/courses/<cube>/lessons.ts` using the types in `src/courses/types.ts`.
3. Add its routes in `src/router.ts` and switch its card on the home page from "on the drawing board" to open.

## Built with

[three.js](https://threejs.org) for the 3D cube, React and TypeScript for the pages, Vite for the build, Vitest for the tests.
Fonts (Rubik, Lexend, JetBrains Mono) are bundled, so the site makes no outside requests.
