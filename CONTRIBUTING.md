# Contributing to Jellyfin Seasonals Plugin

Thank you for your interest in contributing seasonal themes to the Jellyfin Seasonals Plugin! This guide explains how seasonal themes are structured, how to create your own, and how to test them locally before submitting a pull request.

---

## How it fits together

| File | Purpose |
| :--- | :--- |
| `Jellyfin.Plugin.Seasonals/Web/seasonals.js` | Picks the theme, settings menu, performance mode, playback guard. Loads the engine only when something has to be drawn |
| `Jellyfin.Plugin.Seasonals/Web/engine.js` | **Generated** from `web-src/`, do not edit |
| `web-src/src/themes.js` | One entry per theme |
| `web-src/src/core.js` | The `Stage`: canvas, particle layers, sprites, full-screen shaders, clean-up |
| `web-src/src/actors.js`, `shapes.js`, `art.js` | Reusable moving things, 3D models, drawn textures |

## Adding a theme

Add an entry to `THEMES` in `web-src/src/themes.js`:

```javascript
// name: [config section, async (stage, readOption) => {...}, optional z-index]
mytheme: ['MyTheme', async (S, c) => {
  S.cards(S.n(c('SymbolCount', 25), c('SymbolCountMobile', 10)), {
    atlas: S.atlas([art.star]), colors: ['#ffd166'], px: [20, 40], speed: [-1.2, -0.6], sway: [0.2, 0.8], tumble: [0.4, 1],
  });
}],
```

- `S.points` (dust, snow), `S.cards` (flat artwork), `S.solids` (3D meshes) and `S.fx` (full-screen shader) move on the GPU. Prefer them to `S.update`.
- Pass counts through `S.n()`, which halves them in low performance mode. Skip expensive extras when `S.q.low` is set.
- Sizes are in CSS pixels (`S.px(40)`). The world is 10 units tall, with y = -5 at the bottom.
- Do not add timers, observers or listeners. The engine stops the theme during playback and can only clean up what the `Stage` created (push extra DOM nodes to `S.dom`).

Then add the name to `THEMES` in `seasonals.js`, the options to `PluginConfiguration.cs`, and the theme to `configPage.html`.

## Testing

```bash
cd web-src
npm ci
npm run dev
```

- `http://localhost:8099/test-site.html#mytheme`: every theme, in both performance modes, with shader errors in the console
- `http://localhost:8099/test-playback.html`: must show only `PASS`. It proves that no frame, timer or observer callback runs during a film

Run `npm run build` before committing, and commit `engine.js` with your change.

---

## GitHub Issue Template for Theme Ideas

If you have an idea for a seasonal theme but don't want to implement it yourself, feel free to open an issue using the following template:

**Title:** `[Theme Idea] {Season/Holiday Name} Theme`

**Body:**
```
## 🎨 Theme Idea: {Season/Holiday Name}

**Occasion/Season:** What time of year is this for?

**Description:** Describe the visual effect you have in mind.

**Visual References:** Links to images, GIFs, or videos that capture the aesthetic.

**Suggested Active Period:** e.g. "March 1 – March 17" for St. Patrick's Day
```

---

## Questions?

If you have any questions about contributing, feel free to open an issue. Happy theming! 🎉
