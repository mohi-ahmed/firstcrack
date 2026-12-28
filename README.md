# First Crack

An interactive coffee roast explorer built with React, TypeScript, Three.js, and GSAP. Turn the roast dial to see how the color, lighting, product scene, and illustrative temperature curve change from green beans to dark roast.

> **Repository status:** This initial GitHub release contains the project documentation. Running the app requires the application source and assets.

## Explore the site

| View | What you can do |
| --- | --- |
| **Roasts** | Move through Raw, Light, Medium, and Dark with a rotary dial. Confirm Dark by releasing the dial there or pressing **End** to open the animated product showcase. |
| **Beans** | Compare roast profiles and tasting notes, then open your chosen profile directly on the dial. |
| **Brew Guide** | Switch between pour-over, French press, and AeroPress to see a starting ratio, grind size, and recipe for each method. |
| **Story** | Learn what first crack means in coffee roasting and how it inspired the project. |

The site supports pointer, touch, and keyboard input, a responsive mobile menu, reduced motion, and an image fallback for environments without WebGL. Search and shopping bag controls show demo notices. Temperatures and chart curves illustrate each roast profile.

## How it works

- **React, TypeScript, and Vite** manage pages, roast state, and the build. HTML and SVG render the controls and chart.
- **React Three Fiber and Three.js** render depth-layered product imagery, instanced beans, and steam in the showcase. The 3D renderer loads separately, and the WebP image composition is visible while it initializes.
- **GSAP** drives the cancellable showcase sequence. CSS handles page reveals, roast image crossfades, and brewing tab transitions.

## Run locally

From a checkout containing the application files, install the locked dependencies and start Vite:

```sh
npm ci
npm run dev -- --port 4173
```

Open [http://localhost:4173/](http://localhost:4173/). In Windows PowerShell, use `npm.cmd` if your execution policy blocks `npm.ps1`.

Build and preview the production output:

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

The checks cover dial input, WebGL readiness and fallback, showcase cancellation and reset, browser history, recipe tabs, mobile navigation, and reduced motion. They use Microsoft Edge by default. Set `FIRST_CRACK_BROWSER` to use another Chromium browser executable or `FIRST_CRACK_TEST_URL` for a different local URL.
