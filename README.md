# Signature Bespoke, landing page

A scroll-driven landing page for Signature Bespoke, the Liverpool tailoring house with a Savile Row presence.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build
```

## What is in it

- React 19, Vite, Tailwind v4, TypeScript.
- GSAP 3.15 with ScrollTrigger, SplitText, ScrambleText, Draggable and Inertia. Lenis for smooth scrolling, synced to the GSAP ticker.
- Motion (Framer Motion) for the interface's springs and layout changes: the price figure, the Instagram wall tilts, the header notch and its rule, the scroll thread and the velocity marquee.
- React Three Fiber for the 3D models, all loaded at full resolution:
  - `public/models/shears.glb`, the tailor's shears. A fixed canvas carries them. In the hero they cut the veil off the film along a diagonal; in the atelier they travel the chalk lines on the cloth, cut each pattern piece free, then snip beside the form as the jacket goes on. The hero and the atelier each drive their own copy of the shears state (`src/lib/shearsState.ts`) so their scrubbed timelines never race.
  - `public/models/suit.glb` with `public/models/torso.glb`, the double breasted suit on the form, rendered with shadows. The cut pieces leave the cloth for the form, the suit assembles on scroll, the form turns its back and a basting needle (built in code, `Needle` in `SuitScene.tsx`) works down the centre back seam with a white thread read off the seam mesh, then the form turns to the front for the buttons and labels.
  - `public/models/crest-gold.glb`, the gold crest (`crest-lite.glb`). It appears twice, each on its own transparent canvas with its own state: beside the manifesto, where it rises as the words are read and makes a slow turn with the scroll; and at the close, where it comes up out of the dark and turns once as the invitation rises beneath it. Both lean toward the hand and can be dragged into a spin.
- A throwable drag strip with inertia, a marquee that follows scroll velocity, line-masked heading reveals. No custom cursor.
- Two looks. V1 is bottle green, ivory and gold in Newsreader. The "See V2" pill at the bottom right switches to a monochrome look in Manrope and Instrument Serif (photographs stay in colour). The choice is kept in `localStorage` as `sb-theme` and applied before paint by a script in `index.html`; the V2 tokens live at the end of `src/index.css`.
- Photography: the House's own Instagram photographs supplied by the client (`public/images/*.jpg`, named by subject), a few licensed stock pictures for the price cards (`buttoning-suit`, `tie-lapel`, `cuff-buttons-check`, `overcoat-hanger`, `dress-form-tape`, `pinning-form`, `pinstripe-cloth`), and the crest and wordmark from signaturebespoke.uk. Films: `public/video/hero.mp4` (a silent 1080p cut of the documentary footage supplied by the client, made with AVFoundation), `hero-portrait.mp4` for phones, `house-film.mp4` (the client's brand film, with sound), `house-loop.mp4` (showroom b-roll, no longer used), and three Instagram reels. Confirm the rights on the documentary footage before launch.
- Copy, prices and the Instagram captions live in `src/lib/content.ts`. Edit that one file to change the chronicle, commissions, pricing, people, journal or wall.

## Sections, in order

0. Header. A quiet full-width bar at the top of the page; once the page is scrolled it springs together into a small notch of glass at the top centre (Motion layout animation, the `.glass` rule in `src/index.css`: blurred and saturated backdrop, a light edge along the top, a soft sheen). In the notch the links stay folded away until the pointer rests on it (a tap on the crest opens it on phones), when it springs wider to show them; on phones the invitation is a WhatsApp icon. The link for the section in view, and any link under the pointer, turns gold.
1. Preloader, the monogram sewn. The SB monogram of the House (`public/brand/sb-monogram-1254.png`, revealed through SVG masks) is sewn in gold thread along five paths with a glowing needle point at the tip, pressed, caught by a glint, then grown toward the reader: the ring of the monogram becomes a hole punched through the ink and the hero shows through it. Any touch, key or scroll skips to the opening. The hero begins as the hole opens (`onReveal`), and the intro unmounts once the ink is gone (`onDone`).
2. Hero, pinned. The black suit of the House stands in the dark on the right (the same `black-suit.jpg`, blended into the green) over the film, with one headline, one line and one button set low on the left; the shears travel the diagonal and cut the veil away behind a gold hairline so the film shows in full.
3. Manifesto, ivory. Word by word reveal beside the gold crest, which rises and turns with the scroll; then a film window that grows from a card to the full screen with the brand film inside.
4. Story, the dial. The page holds while the years run up a column, the chapter in hand sits gold at the centre line, and each photograph rises over the last. Includes the 2025 film chapter. On phones the chapters stack.
5. Commissions, the thread. One gold thread runs the length of the section, drawn out by the scroll with a needle at its end (an SVG path whose dash offset follows the scroll). It sews each of the six photographs along its edge with a running stitch: along the edge the path passes in and out of the picture, and the picture is drawn above the thread, so only the stitches on the surface show. The thread trails down the side of each picture and crosses to the next, and finishes at the invitation. On phones it runs down the left margin and sews the left edge of each picture.
6. Atelier, the cutting table. First the cloth alone (a photograph of navy pinstripe suiting), chalked with the pattern; then the shears cut the pieces free; then the remnant leaves, the dressed form arrives on the right and the pieces fly onto it stage by stage, the form turns its back for the needle to baste the centre seam, and turns to the front for the finishing.
7. Cloth, a heading with its paragraph beside it, a velocity marquee and the fabric bolts on an endless loop (`LoopStrip`): they drift on their own, the hand can take the strip and throw it either way with inertia, and it rests while the pointer is over it. Nothing is skewed.
8. Investment, the cloth bunch. Pinned: a stack of swatch cards bound at one corner by a gold ring, one per garment, wardrobe and appointment. The scroll swings each card back on the ring to show the next while the figure beside it counts to the new price and the words change.
9. The House, three portrait bands wiped open by the scroll with the name set huge behind each; then the wall: it opens on the centre film filling the screen and the scroll draws back until the whole 3 by 3 wall of Instagram pictures is in view; then the journal, a book lying open on the dark (CSS 3D). Each scroll turns a leaf over the spine: the words of one note on its face, the photograph of the next on its back, with a shade that deepens mid-turn. The book leans toward the hand. On phones only the right page is in view, with the photograph printed on the page itself.
10. Visit, the black suit of the House (`public/images/black-suit.jpg`, from the supplied PNG, blended into the green with `mix-blend-mode: lighten` and faded along its left edge) standing in the dark on the right of the stage, the gold crest turning beside it over the invitation; then the appointment card, a stiff ivory card with the request written on it that is laid on the table by the scroll and leans toward the hand; the ways to reach the House in plain words, the two addresses, the footer.

## Notes

- Typefaces: Cormorant Garamond for headings and display lines, Newsreader for everything else in V1 (masked lines carry padding so no ascender or descender is cropped). V2 uses Manrope and Instrument Serif. No rule lines above content and no scroll progress bar, by the client's request.
- `?shot=<scrollY>` on the URL skips the preloader and jumps to a scroll position. Used for screenshots during review; harmless in production.
- The enquiry form posts to a mailto link as a placeholder. Wire it to the client's form handler before launch.

## Deploy

The site is a static Vite build and deploys to Vercel as it is: `vercel.json` sets the framework, `npm run build` and the `dist` output, with long cache headers for the hashed `assets/` and a week for the models, films, images and brand files. `.vercelignore` keeps the client's source material in the project root (the `Downloaded/` folder, the zip, the raw GLB, Blender and PNG files) out of the upload; only `public/` and the app are sent. From the project folder: `npx vercel` for a preview, `npx vercel --prod` for production. The build output is about 97 MB, mostly the films and the 3D models, all under Vercel's per-file limit.
