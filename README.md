# Cube Lab

A website that teaches kids to solve cubes, one turn at a time, on a 3D cube they can twist themselves.

The first course is the **mirror cube**: one color, six sizes, solved by shape. It has a guide for a real cube that is
mixed up, 10 short lessons (two to get ready, then the 8 steps of a beginner layer-by-layer method), a coach that
follows every move, and a free playground. A 3×3 cube, a 2×2 cube and a pyramid are sketched on the home page as "on the drawing board".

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

## Pictures and plain words

The site is made for a child of about 8, who may be alone with it and a cube.

- **Every turn is a small picture.** The gold part turns, the arrow shows which way, and a few plain words say the same:
  "Right side goes up". `src/ui/turn.tsx` draws them.
- **The letters cubers write (`R U R' U'`) are an extra.** They are off. The last page of the lesson "How to turn it"
  explains them and has the switch, and so has the playground. When they are on they show under the pictures.
- **Questions have pictures as answers.** The learner taps the picture that looks like their own cube.
- **The piece it is about is pink**, on the big cube and in every small picture.
- **Few terms**, and always the same ones: top, bottom, side, middle layer, tall center, thin tile, flat, smooth
  ("your finger slides straight down"), bump. No "floor", "roof" or "slot".

## What is in a lesson

Every lesson page has a 3D cube on a blue drawing board and a notebook beside it.

- **Watch**: a demo plays a few turns. Play, pause, step forward and back, change the speed.
- **Copy it on my cube**: under every demo. The learner does the turns on a real cube, one at a time (see below).
- **Try**: on "your turn" pages the learner swipes a layer, or taps the picture of a turn. The coach shows the next turn
  with a pink arrow, makes the piece it is about pink, and refuses a turn that would break a step already built. The
  Righty Move pages can be done on a real cube instead.
- **Check**: "X-ray goggles" paint each of the six sizes in its own color, so the mirror cube can be read
  like a normal one.

## Fix my cube

For a learner who already has a real mirror cube that is mixed up (`#mirror-fix`). The page cannot see the cube,
so it works like a guide you follow with the cube in your hands. Everything happens right under the 3D cube:

1. Find the tall center and hold it on top.
2. At each of the 8 steps the cube shows the goal, and a question asks what the learner's own cube looks like. The
   answers are pictures.
3. Tapping one shows that case on the 3D cube and walks through it, one turn at a time.
4. The last card asks the next question, with the pictures of what can come next (`check` and `then` in `fix.ts`), so a
   whole step is done without looking anywhere else.
5. The step, the answer and the turn are saved, so a solve can take several sittings, and nothing is lost when a phone
   drops the page.

### When a turn goes wrong

It will. Nobody makes 150 turns without a slip, least of all a child, and on a mirror cube you hardly see it happen.

- **Oops** on every turn card says how to put a wrong turn right. Turned the wrong way? Then the same turn two times: the
  first one takes it back, the second one does it.
- **It does not work** on every "turn until" card says what that can mean.
- **Two quick taps count as one.** A new card ignores taps for half a second. Otherwise a second tap on "Done" would skip
  a turn, or answer a question nobody has read.
- **No endless "again".** A trick that is repeated until something happens can only be needed so many times (`most` in a
  scene). After that a "not yet" means that a turn went wrong, and the page says so.
- **Check my cube** finds the step to do: it goes through the goals from the bottom up, asks yes or no with a picture of
  each, and the first "no" is the step. It is on every page of the guide, and in the help of the cards.

### A child who tries it out

The answers and their examples live in `src/courses/mirror/fix.ts`. The page never sees the learner's cube, so every
example has to work on any cube that looks like that, not only on the example's own. `tests/kid.ts` is a child who
follows the cards to the letter, from how to hold the cube to whether what the last card says is true, and
`tests/kid.test.ts` gives that child hundreds of random cubes: also a child who turns the wrong way now and then without
noticing, one who guesses left or right, and one who knows the tricks by heart. It lists every sentence a learner acts
on, so new or changed words fail the test until someone has said there what a child would do with them.

This shows that the guide is right and forgives mistakes. It does not show that it is easy: only a real child can.

Progress is kept in the browser (`localStorage`). There are no accounts and no server.

## Copy it on my cube

Videos run on while a child is still looking for the right side. Here the screen waits instead:

- **One turn at a time.** The turn is shown big, as a picture and in words ("Right side goes up"), and the 3D cube makes
  it again and again until the learner presses **Done** (or Space, Enter, the right arrow key). Back and the left arrow
  key go one card back.
- **Tricks with a name.** "I know the Righty Move!" turns its four cards into one, here and everywhere after. "Show me one
  turn at a time" brings them back.
- **How to hold it.** The first card says which piece to find and where to hold it. When the example's own spot is
  only chance, it says so in words (`hold` in a scene).
- **Fixed tricks and "turn until" steps.** A trick such as the Righty Move is copied exactly. A step such as
  "turn the top until that spot is free" depends on the learner's cube, so it is shown as an instruction, with the
  example's turn beside it: "That is what this cube needs. Yours may need another turn, or none at all."
- **Questions about the real cube.** After a trick the screen asks what a finger can feel ("Slide a finger over your
  corner, on both sides. Is it smooth?").
- **Read aloud.** Each card can be spoken (English or Chinese voice, from the browser). It can be switched off.
- **The screen stays on** while the learner's hands are on their own cube, for up to 10 minutes after the last tap.
- On a phone the cube, the turn and the Done button fit on one screen.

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

The cube is always held with the tall center on top.

| Step | Goal | Trick |
| --- | --- | --- |
| 1 The tower | Four thin tiles lie flat around the tall center | free turns |
| 2 The bottom cross | Each tile goes down under the side it fits | `F2` |
| 3 Bottom corners | Four thin corners | one Righty Move `R U R' U'` or one Lefty Move `L' U' L U` |
| 4 Middle layer | Four middle edges | `U`, Righty Move, whole cube left, Lefty Move, or its mirror image |
| 5 The top cross | A flat cross on top | Cross Trick `F`, Righty Move, `F'` |
| 6 Match the cross | Every arm smooth with its side | Arm Swap `R U R' U R U2 R'` |
| 7 Flat corners | The whole top flat | Down Move `R' D' R D`, two or four times |
| 8 Last corners | Each corner in its own place | Corner Swap `L F' L B2 L' F L B2 L2` |

It is a common beginner method with three changes, for small hands and for a cube without colors:

- **A corner goes in with one trick.** The usual "Righty Move until it fits" takes up to five, and every one is a chance to
  slip. Held above its home with the flat face to the side, one Righty or one Lefty Move is always enough.
- **The last corners are made flat first (step 7) and sent home after that (step 8).** Many guides do it the other way
  round, but then you must tell which corner is home while it is twisted. On a flat corner a finger feels it: smooth, or a
  bump. A corner that is not flat is always lower than the tall center.
- **The back never turns once by itself**, because nobody can see which way it goes. In step 8 it turns twice, which is
  the same either way.

The solver in `src/cube/solver.ts` solves exactly this way, so the coach never shows a move the lessons did not teach.

## How the code is laid out

```
src/
  cube/            Cube logic. No drawing, no browser APIs.
    rot.ts           the 24 ways a piece can be turned
    notation.ts      "R U R' U'"  ->  turns
    state.ts         a cube position
    pieces.ts        names for pieces and places
    words.ts         a turn in plain words, and the words to say aloud with a trick
    solver.ts        the beginner method, as a list of small jobs with reasons
    practice.ts      a learner's session: follow the plan, undo, protect finished steps
  view/            three.js. A file of its own in the built site: the words show before it has loaded
    mirror.ts        the mirror cube's measurements (9, 13, 17, 21, 25, 29 mm) and from where the camera looks
    CubeView.ts      the 26 pieces and their stickers
    Stage.ts         camera, lights, animated turns, swipe-to-turn, hint arrow, and the small pictures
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
  ui/              the pictures of turns (turn.tsx), questions with picture answers (ask.tsx), the copy panel (copy.tsx),
                   the demo player and the coach (decks.tsx), the frame around the cube, buttons
  i18n/            t('English', '中文'), and Chinese for the solver's hints and the moves
  lib/             saved settings and progress, sounds, reading aloud, keeping the screen on, the language to start in
  sw.js            keeps a copy of the site for when there is no internet
  styles/app.css   the whole look
scripts/gen-cases.ts   finds real example positions for the lessons and the guide
scripts/visible.ts     works out how much of a piece the camera sees
scripts/offline.ts     part of the build: lists the files that sw.js keeps
tests/             unit tests, and kid.ts, the child who tries out the guide
```

### Example positions

Lessons and the guide show real positions, such as "a thin corner on top, lying flat". They are not written by hand:
`scripts/gen-cases.ts` runs the solver over many scrambles and collects hundreds of positions that fit each description.
On a mixed mirror cube a thin piece easily hides behind the tall ones next to it, so it then takes the position in which
the piece shows best, at the start, in the picture of the answer and at the end. The result is
`src/courses/mirror/cases.ts`. Run `npm run gen:cases` again after changing the solver, its texts or a camera angle in
`mirror.ts`. The tests fail when less than a third of a piece shows.

### Adding another cube

1. Describe its shape next to `src/view/mirror.ts` (a normal 3×3 is the same model with equal layers and colored stickers).
2. Write its lessons in `src/courses/<cube>/lessons.ts` using the types in `src/courses/types.ts`.
3. Add its routes in `src/router.ts` and switch its card on the home page from "on the drawing board" to open.

## Built with

[three.js](https://threejs.org) for the 3D cube, React and TypeScript for the pages, Vite for the build, Vitest for the tests.
Fonts (Rubik, Lexend, JetBrains Mono) are bundled, so the site makes no outside requests.
