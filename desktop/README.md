# Desktop game runtime

This folder packages a static web game with its own copy of Electron. The game runs from the local origin `game://local/`. No server, separate browser, Node.js installation or network connection is needed to play. Keep the executable and the rest of the extracted folder together. Linux needs a graphical desktop with normal Chromium system libraries.

## Running and building Big Wheel

Developers need Node.js 22.12 or newer, npm and an internet connection for dependencies and the initial Electron download for each target. Run these commands from the repository root.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the game build tools |
| `npm run desktop:setup` | Install the locked runtime tools |
| `npm test` | Check gameplay, restart behavior, the content policy and shortcuts |
| `npm run desktop:test` | Start Electron twice in a temporary profile, verify the menu, fonts, sound decoding, renderer isolation and storage across restarts |
| `npm run desktop` | Rebuild and launch the game locally |
| `npm run desktop:package` | Build a standalone folder for the current machine |

Target a specific platform with the commands below. Each one writes its own directory in `desktop/releases/`. Shipping packages contain the game build and the desktop entry point in `resources/app.asar` or the macOS bundle's Resources folder. The test scripts and developer dependencies stay outside the package.

| Target | Command | Open after extraction |
| --- | --- | --- |
| Linux x86-64 | `npm run desktop:package -- --platform=linux --arch=x64` | `BigWheel` |
| Windows x86-64 | `npm run desktop:package -- --platform=win32 --arch=x64` | `BigWheel.exe` |
| Apple Silicon | `npm run desktop:package -- --platform=darwin --arch=arm64` | `Big Wheel.app` |
| Intel Mac | `npm run desktop:package -- --platform=darwin --arch=x64` | `Big Wheel.app` |

For sharing, archive the entire output folder, preserving executable bits and macOS framework symlinks. Use a tar archive for Linux. Keep Electron and Chromium license files with the game. The default build has no publisher signing or notarization. Windows and macOS may warn or block opening it. For public releases, sign on each target platform, notarize on macOS and test on native hardware.

## Use the runtime with another game

Copy the tracked contents of this directory into your project as `desktop/`. It has its own lockfile. Run `npm ci --prefix desktop` from your project root. Provide a clean static build under `dist/`, with `index.html` at its root, and a separate manifest such as `arcade.json`.

```json
{
  "id": "org.example.orbit",
  "name": "Orbit",
  "executable": "Orbit",
  "version": "1.0.0",
  "width": 1280,
  "height": 800,
  "externalLinks": []
}
```

Use `node desktop/cli.mjs play --config=arcade.json --content=dist` to try it. Use `node desktop/cli.mjs pack --config=arcade.json --content=dist --platform=linux --arch=x64` to package it. Change the target using the table above. Add `--icon=art/icon.png` for a square custom icon. Omitting it uses Electron's default icon for custom games.

- Set a distinct reverse-DNS ID for each game and keep it stable between versions. It names the profile folder under the OS application data directory. Changing the ID selects a new profile. Web saves do not automatically migrate to desktop.
- Keep game files in the static build folder and use local URLs. Put JavaScript in separate files. The content policy blocks inline scripts, remote scripts, remote requests and embedded frames. WebAssembly may run. Only trusted, offline builds belong here. The runtime skips hidden files and dependency directories and rejects symlinks inside the build.
- The renderer has sandboxing and context isolation enabled. Node integration is off. The host serves only paths in the package manifest over GET and HEAD. It denies permission requests, unsolicited navigation and downloads. Exact HTTPS URLs listed in `externalLinks` may open in the system browser using `target="_blank"`.
- F11 and Alt+Enter toggle fullscreen. Ctrl+Q or Command+Q quits. A second launch focuses the game window. Closing the window quits the game. The stock game also provides a Quit button on the desktop menu.
- The runtime uses the primary display's work area for its initial size. It leaves GPU acceleration enabled. The isolated Linux smoke test selects a headless software renderer when no display is present.
