# First Crack

First Crack is an interactive coffee roast explorer. A rotary dial shows how the beans, lighting, and illustrative roast curve change from green to dark. Explore the roast profiles, try a brew recipe, or release the dial at Dark to reveal a cinematic product showcase.

![First Crack in Dark roast mode, with the rotary dial, roast chart, glass jar, and steaming cup](docs/dark-roast.png)

> **Repository status:** This GitHub repository currently contains the documentation and screenshots. The local setup commands require the application source and assets.

## Explore the site

| View | What you can do |
| --- | --- |
| **Roasts** | Move through Raw, Light, Medium, and Dark with a rotary dial. Confirm Dark by releasing the dial there or pressing **End** to open the animated product showcase. |
| **Beans** | Compare roast profiles and tasting notes, then open your chosen profile directly on the dial. |
| **Brew Guide** | Switch between pour-over, French press, and AeroPress to see a starting ratio, grind size, and recipe for each method. |
| **Story** | Learn what first crack means in coffee roasting and how it inspired the project. |

Search and shopping bag controls show demo notices. The roast chart uses illustrative data, and the recipes are starting points.

## Final showcase

Release the dial at Dark or press **End** to reveal the showcase. **Find Your Roast** returns you to the Raw stage.

![The final First Crack showcase, with a glass jar, a coffee cup, and the Find Your Roast button](docs/showcase.png)

## Technology stack

| Technology | Role in First Crack |
| --- | --- |
| **React 19 and TypeScript** | Typed components, roast and scene state, and browser-history navigation |
| **Vite** | Development server and production bundling |
| **CSS, HTML, and SVG** | Responsive layout, semantic controls, roast chart, and editorial transitions |
| **Three.js and React Three Fiber** | WebGL product scene with textured planes, instanced beans, shadows, and steam |
| **GSAP** | Cancellable showcase and reference replay timelines |
| **Phosphor Icons** | Navigation and interaction icons |
| **Playwright Core** | Browser verification for the dial, showcase, fallback, and page flows |

## UI and motion

- **Coordinated state.** The dial maps continuous input to four roast profiles. A single selection drives the headline, palette, chart, and product treatment.
- **Motion follows the task.** Roasts uses a cinematic sequence. Beans crossfades the jar and backdrop as the selection moves. Brew Guide swaps the photo and recipe while holding the recipe area at a stable height. Story gives the image and text a one-time entrance.
- **Accessible input.** The dial supports pointer and touch input, Arrow keys, **Home** for Raw, and **End** for Dark and the showcase. Brew Guide tabs support Arrow keys, **Home**, and **End**. Reduced Motion removes the editorial transitions and shortens the showcase timing.
- **Rendering and loading.** The text and controls are standard HTML and SVG. The lazy-loaded WebGL product scene uses photographic cutouts on 3D planes. The image composition appears during initialization and serves as the fallback. Converting the four Beans images to WebP reduced their combined size from 8.13 MB to 1.66 MB at the same resolution and alpha.

## Project structure

| Path | Responsibility |
| --- | --- |
| `src/App.tsx`, `src/navigation.ts` | Page and scene state, roast dial, chart, and navigation |
| `src/components/ProductExperience.tsx`, `ProductScene.tsx`, `ProductFallback.tsx` | Renderer selection, WebGL scene, and image fallback |
| `src/components/EditorialPage.tsx`, `editorial.css` | Beans, Brew Guide, and Story views |
| `src/hooks/useShowcaseSequence.ts` | Showcase timing, cancellation, and replay |
| `public/assets/` | Product textures and editorial imagery |
| `scripts/` | Interaction tests and reference screenshot tools |

## Run locally

Use Node.js **20.19+ on the 20.x line**, or **22.12+**. From a checkout containing the application files, install the locked dependencies and start Vite:

```sh
npm ci
npm run dev -- --port 4173
```

Open [http://localhost:4173/](http://localhost:4173/). In Windows PowerShell, use `npm.cmd` if your execution policy blocks `npm.ps1`.

Stop the development server before previewing the production build on the same port:

```sh
npm run build
npm run preview -- --port 4173
```

## Preview routes

Append one of these paths to your running app URL.

| Path | Opens |
| --- | --- |
| `/?page=beans&stage=1` | Beans with Light selected |
| `/?page=brew-guide` | Brew Guide |
| `/?page=story` | Story |
| `/?stage=3` | Dark roast on the dial |
| `/?scene=showcase&stage=3` | Final product showcase |
| `/?renderer=fallback` | Image renderer for fallback checks |
| `/?dev` | Reference replay controls on the Roasts page |

## Verification

With the app running on port `4173`, run the Playwright checks:

```sh
node scripts/verify.mjs
node scripts/verify-editorial.mjs
```

| Check | Coverage |
| --- | --- |
| `verify.mjs` | Pointer, touch, and keyboard dial input, WebGL readiness and fallback, showcase cancellation and reset, mobile navigation, and reduced motion |
| `verify-editorial.mjs` | Roast selection across pages, Back and Forward, showcase restoration, recipe tabs, mobile focus, reduced motion, and image loading |

The scripts use Microsoft Edge by default. Set `FIRST_CRACK_BROWSER` to use another Chromium executable or `FIRST_CRACK_TEST_URL` for a different local URL. Set `FIRST_CRACK_CAPTURE_EDITORIAL=1` to save screenshots from the editorial suite.
