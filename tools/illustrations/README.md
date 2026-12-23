# Illustrations djym

Instructions for the image agent (Antigravity).

## Goal
Generate one PNG image per entry of `prompts.json`, using the `prompt` field as is.
Each exercise has 2 images: `start` and `end` (the app alternates them like an animation).

## Rules
1. Work in the order of `prompts.json`. Stop after **2 images** unless told otherwise (small quota).
2. Save each image at the path in the `file` field (example: `out/barbell_bench_press_-_medium_grip-start.png`), square, 1024x1024.
3. Skip an entry if its file already exists in `out/`.
4. After each image, add one line to `out/progress.md`: file name, date, and any problem noticed.
5. The `end` image of an exercise must show the same man, same camera angle, same equipment as its `start` image: generate the `start` first and give it as a reference for the `end`.
6. Never use outside images (internet, books, stock photos) as a reference. Text prompts only.
7. Do not modify any other file of the project.

## Style
Grey 3D anatomical man on a white background, working muscles in red, helper muscles in soft orange. No text, no logo.

## Adding the images to the app
Not for the image agent. Once new files are in `out/`, on a Mac:

```
npm install --no-save playwright
BROWSER_PATH="/path/to/browser" node tools/illustrations/cutout/run.mjs
```

This removes the white background and the shadow, crops each pair, writes `public/exercise-media/djym/` and updates `src/lib/exercise-art.ts`.
`cutout/options.json` holds the fixes for single images: `floor` removes white patches, `grey` removes a wrongly coloured muscle, `sh` protects light equipment.
