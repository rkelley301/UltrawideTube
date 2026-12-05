# UltrawideTube

<img src="assets/icon.png" alt="UltrawideTube icon" width="96" align="right" />

A small Windows desktop app that plays YouTube full-screen on a **21:9 ultrawide monitor (3440×1440)** without black bars on the left and right.

YouTube videos are almost always 16:9, so on an ultrawide they normally appear *pillarboxed*. UltrawideTube adds a **Cover** mode that zooms the video until it fills the whole screen. It crops a little off the top and bottom instead of leaving bars at the sides. You can switch back to **Contain** (the normal view) at any time.

## Screenshots

| Contain (normal, pillarboxed) | Cover (fills the screen) |
| --- | --- |
| ![Contain mode: 16:9 video with black bars on both sides](assets/screenshots/contain.png) | ![Cover mode: video fills the full 21:9 screen](assets/screenshots/cover.png) |

The control bar slides down from the top edge of the screen:

![Control bar with URL box, Play, Contain/Cover toggle and Fullscreen button](assets/screenshots/control-bar.png)

## Features

- Launches straight into fullscreen.
- Paste a YouTube link or video ID, press Enter, and the video opens in YouTube's own fullscreen player, with YouTube's normal controls.
- **Contain / Cover** toggle (F2), remembered between sessions.
- Stays signed in to YouTube between launches, so your subscriptions, history and Premium work as usual.
- Accepts messy links. Tracking parameters are removed and timestamps and playlists are kept.
- Builds to a regular `.exe` with its own icon, plus a single-file portable `.exe` and a desktop shortcut.

## Requirements

- Windows 10 or 11
- [Node.js](https://nodejs.org/) 20 or newer (tested on Node 24)
- Git, to clone the repo

## Setup

```powershell
git clone https://github.com/rkelley301/UltrawideTube.git
cd UltrawideTube
npm install
npm start
```

`npm start` runs the app straight from the source code. That's the quickest way to try it or test a change.

## Build the .exe and desktop shortcut

```powershell
npm run setup
```

This runs the tests, builds the app, and puts an **UltrawideTube** shortcut on your desktop. You can also run each step on its own:

| Command | What it does |
| --- | --- |
| `npm test` | Runs the URL-parser tests |
| `npm run icon` | Regenerates `assets/icon.ico` and `assets/icon.png` |
| `npm run dist` | Builds the app (output below) |
| `npm run shortcut` | Creates or refreshes the desktop shortcut |

### Where the build goes

By default the build is written to **`D:\Apps\UltrawideTube`**, so the large files stay off the C: drive. That includes the output, temp files and electron-builder's download cache:

```
D:\Apps\UltrawideTube\dist\win-unpacked\UltrawideTube.exe     ← the app (the shortcut points here)
D:\Apps\UltrawideTube\dist\UltrawideTube-Portable-1.0.0.exe  ← single-file copy you can put anywhere
```

To build somewhere else, set `ULTRAWIDE_BUILD_ROOT` first. The build and shortcut scripts both read it:

```powershell
$env:ULTRAWIDE_BUILD_ROOT = "C:\Builds\UltrawideTube"
npm run setup
```

> Close the app before rebuilding. Windows won't let the build replace an `.exe` that's running.
>
> The app isn't code-signed, so Windows SmartScreen may warn the first time you open the portable `.exe`. Choose **More info → Run anyway**.

## Usage

1. Open the app. It starts fullscreen with the control bar showing.
2. Paste a YouTube link (or just the video ID) and press **Enter** or click **Play**.
3. The video goes fullscreen automatically. Press **F2** to switch between Contain and Cover.

To bring the control bar back, move the mouse to the very top edge of the screen, or press **Ctrl+L** while a video is fullscreen.

### Keyboard shortcuts

These work even while the video has focus.

| Key | Action |
| --- | --- |
| **F2** | Switch between Contain and Cover |
| **Ctrl+L** | Leave video fullscreen and show the control bar with the URL box selected |
| **F11** | Toggle window fullscreen |
| **Ctrl+Q** | Quit |
| **Esc** | Leave YouTube's fullscreen (the window itself stays fullscreen). In the URL box, closes the bar |
| **F** | YouTube's own fullscreen toggle (use it if the automatic fullscreen didn't kick in) |

All of YouTube's normal player shortcuts (Space, ←/→, M, C for captions, and so on) still work.

### Links it understands

| You paste | It opens |
| --- | --- |
| `dQw4w9WgXcQ` | `https://www.youtube.com/watch?v=dQw4w9WgXcQ` |
| `youtube.com/watch?v=dQw4w9WgXcQ` | The same, with `https://` added |
| `https://youtu.be/dQw4w9WgXcQ?si=abc&t=42` | The video at 42 s (`si` tracking removed) |
| `https://www.youtube.com/watch?v=…&list=PL…&index=4` | The video inside its playlist |
| `youtube.com/shorts/…`, `/embed/…`, `/live/…`, `m.youtube.com/…` | The normal watch page |
| `https://www.youtube.com/playlist?list=PL…` | The playlist page |

If something is missing, the bar says what. For example, `https://www.youtube.com/watch` with no ID gives *"Missing video ID. Please provide a full YouTube link like https://www.youtube.com/watch?v=…"*.

## How Cover mode works

When YouTube's player is fullscreen, the app adds this CSS to the page:

```css
video {
  object-fit: cover !important;
  width: 100vw !important;
  height: 100vh !important;
  left: 0 !important;
  top: 0 !important;
}
```

YouTube positions the video with inline styles to letterbox it, so all four properties need `!important`. The CSS only applies while the player is fullscreen, so the normal YouTube page isn't affected.

**How much is cropped:** on a 3440×1440 screen, a 16:9 video scaled to 3440 px wide is 1935 px tall. Cover trims about **247 px from the top and the bottom**, roughly a quarter of the picture height. That's fine for most footage, but burned-in subtitles or on-screen text near the edges can be cut off. Press **F2** to switch back to Contain for those.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Video doesn't go fullscreen on its own | Press **F** in the video, or click **Fullscreen video** in the bar. YouTube may have changed its page layout. |
| Control bar won't appear | Press **Ctrl+L**. The bar can't draw over YouTube's own fullscreen, so Ctrl+L exits it first. |
| Window dropped out of fullscreen | Press **F11**. |
| Build fails with "not enough space on the disk" | Point `ULTRAWIDE_BUILD_ROOT` at a drive with at least 1 GB free (see [Where the build goes](#where-the-build-goes)). |
| `npm run shortcut` says the app wasn't found | Run `npm run dist` first, and make sure `ULTRAWIDE_BUILD_ROOT` matches the location you built to. |

## Project layout

```
main.js                       Electron main process: window, fullscreen, keyboard shortcuts, YouTube view lockdown
preload.js                    Small bridge between the page and the main process
index.html                    Control bar, Contain/Cover CSS, YouTube <webview>
parse-url.js                  Turns pasted text into a clean YouTube URL
test/parse-url.test.js        Tests for the URL parser (npm test)
scripts/build.js              Runs electron-builder with output/temp/cache on ULTRAWIDE_BUILD_ROOT
scripts/create-shortcut.ps1   Creates the desktop shortcut
scripts/make-icon.js          Draws the icon (no extra dependencies)
assets/                       Icon files and README screenshots
```

## License

MIT
