# Clepsy docs animations

Looping GIFs for the docs page, one per sidebar section, rendered with
[Remotion](https://www.remotion.dev). A separate npm project from the app on purpose — Remotion
bundles with its own rspack setup, and none of this ships in the Next build.

```bash
npm i            # once, inside video/
npm run dev      # Remotion Studio on http://localhost:3100 (3000 is the app's own dev server)
npm run gifs     # renders every section into ../public/docs/*.gif
```

Single sections: `npm run gifs -- RunTimer History` (composition ids). Indonesian: `npm run gifs:id`
renders into `../public/docs/id/` — the docs page doesn't use those yet; it shows the English GIFs in
both locales.

`npm run story` renders the 20-second 9:16 Instagram story (`src/scenes/Story.tsx`, the
`InstagramStory` composition) to `out/clepsy-instagram-story.mp4` — 1080×1920, H.264 + AAC. It
keeps its headlines and devices clear of the bands Instagram covers with its own UI.

`npm run reel:week2` renders the 14-second 9:16 Week 2 reel of the January 2027 social plan
(`src/scenes/Week2Reel.tsx`, the `Week2Reel` composition) to `out/clepsy-reel-week2.mp4`. `npm run reel:week1` does the same for the 12-second text-only Week 1 reel (`Week1Reel`).
`SocialAssets` renders transparent PNG stills of real app surfaces for the posts (agenda, a +1 min adjustment on every screen, the "Give control" hand-over): `npx remotion still SocialAssets out/agenda.png --props='{"asset":"agenda"}' --scale=2`.
Both avoid CSS `filter` on anything large: the headless renderer intermittently dropped filtered devices from single frames, which showed up as flicker. Use box-shadow and opacity instead, and check a render by comparing frames (the stage screen must never vanish for a frame). It reuses
the story's headline and device pieces and its synthesised audio, and its cues sit on the same
15-frame beat. Social compositions live in the Studio's `Social` folder.

Its soundtrack is synthesised, not downloaded: `scripts/make-story-audio.mjs` writes an original
120 BPM music bed and the UI sound effects into `public/story/` (git-ignored; `npm run story` runs
it first, and `npm run story:audio` alone is enough before opening the story in the Studio). At
30 fps a beat is 15 frames, so every cut and cue in `Story.tsx` sits on a multiple of 15 — keep it
that way when retiming, or the clicks drift off the kick.

## How it stays in sync with the app

- **Real primitives.** Scenes import `@/components/ui/*` (Button, Card, Input, Tabs…) and pure
  helpers like `@/lib/timer/model`'s `formatDuration` straight from `../src`, styled by the app's own
  `src/app/globals.css` — restyle a button in the app and the next render follows.
  `remotion.config.ts` aliases `@` to `../src` and pins React to this project's copy, so files under
  `../src` never pull in a second React.
- **Real copy.** Every string comes from `messages/en.json` / `id.json` via `src/lib/i18n.ts`. The
  only local copy is the Overview's device captions, which have no app equivalent.
- **Hand-mirrored surfaces.** Components that need Next or next-intl at runtime (sidebar, navbar,
  operator panel, agenda rows, the screen) are re-rendered as static markup in
  `src/components/app/`, using the same class strings as the originals. Each one's doc comment names
  the file it mirrors — **update the mirror when that file's markup changes**.
- **Cursor targets are measured, not hard-coded.** `<Cursor>` takes refs and finds each control's
  live position every frame, so layout changes don't leave it clicking empty space.

## Adding a section

1. Add `src/scenes/<Name>.tsx` — `Stage` → `BrowserFrame` → `Screen` with one `<Page>` per route
   (all mounted, cross-faded by opacity) and a `<Cursor>` overlay.
2. Register it in `src/Root.tsx`, add its id → slug to `scripts/render-gifs.mjs`, and add the section
   (same slug) to the app's `src/lib/docs/sections.ts` plus its copy under `docs.sections` in both
   `messages/*.json`.
3. Check frames without opening Studio:
   `npx remotion render <Id> out/frames --frames=30,90,150 --image-format=png`.

Remotion's license is free for individuals and companies of up to 3 people; larger companies need a
[company license](https://www.remotion.pro/license).
