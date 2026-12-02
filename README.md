# Flight Bench

A 3D electronics bench simulator for Raspberry Pi, Arduino, ESP32 and Pico projects, in a single HTML file.

Place boards and parts on a mat, wire them pin to pin, write code for each board, and press **Run** to simulate it. You can watch LEDs, motors, displays and sensors react, and check voltages on every net.

![Flight Bench with a Raspberry Pi 5 project on the 3D bench](docs/media/bench-3d.png)

![Orbiting a wired Arduino Uno and ESC project, then switching to the detailed 2D view](docs/media/demo-bench.gif)

| 3D bench | Detailed 2D view |
|---|---|
| ![Mega quad motor test in 3D](docs/media/quad-3d.png) | ![The same project in the detailed 2D view](docs/media/detailed-2d.png) |
| **2D schematic** | **Start screen** |
| ![Simple 2D schematic](docs/media/schematic-2d.png) | ![Start screen with templates](docs/media/home.png) |

Videos: [bench tour (MP4)](docs/media/demo-bench.mp4) · [quad motor test (MP4)](docs/media/demo-quad.mp4)

## Run it

Open `index.html` in a modern desktop browser (Chrome, Edge, Firefox or Safari). It needs an internet connection the first time, to load three.js and the fonts.

To host it, turn on **GitHub Pages** for this repository (Settings › Pages › deploy from the `main` branch, root folder). The app is then served at `https://<user>.github.io/flightbench/`.

## Features

- **Parts library:** about 670 parts, including boards, sensors, displays, motors, drivers, logic ICs, power parts, shields and HATs, expansion boards, Grove modules, breadboards, perfboards and double-sided prototype PCBs. You can browse it as a list or as 3D or 2D pictures.
- **Wiring:** wire in 3D or in the 2D top view. Wires can be curved or square, with right-angle bends like a Multisim schematic. You can add bend points with arrow handles, and drop a two-lead part onto a wire to put it in series.
- **Simulation:** nets and voltages, logic gates and flip-flops, regulators, PWM, servos, ESCs and motors. Buttons, joysticks and switches can be clicked directly on the parts while running.
- **Code:** a project file tree, with each board running its own main program.
- **Problems panel:** live electrical warnings.
- **Exports:**
  - breadboard view as PNG, JPEG or PDF, with paper styles and pin labels
  - wiring table as CSV
  - plain-text connection report
- **Projects:** multiple project tabs, autosave in the browser, and save and open as files.

## Windows app

Download **FlightBench-Setup-x.y.z.exe** (installer) or **FlightBench-x.y.z-portable.exe** (no install) from the [Releases](../../releases) page.

- The app bundles three.js, so it starts without an internet connection. Without a connection the fonts fall back to system fonts.
- The app isn't code-signed, so Windows SmartScreen may warn on first run. Choose **More info › Run anyway**.

### Assistant through your own Claude Code

The Assistant panel and the **Analysis** button run through the [Claude Code](https://claude.com/claude-code) CLI already installed on your computer, signed in with your own account:

1. Install Claude Code, open a terminal, run `claude` once and sign in.
2. Start Flight Bench and use the Assistant panel as normal.

Each request runs `claude -p` in an empty temporary folder with Claude Code's file, shell and web tools turned off. It can only reply with text, and Flight Bench applies the changes itself. If `claude` isn't on your PATH, set the `FLIGHTBENCH_CLAUDE` environment variable to its full path, for example `C:\Users\you\.local\bin\claude.exe`.

### Using Claude Code from the browser version

Run the bridge on the same computer, which needs Node.js 18 or newer:

```
node bridge/flightbench-bridge.js
```

Then open Flight Bench (GitHub Pages or `index.html`) and reload the page. The bridge listens only on `127.0.0.1:8787` and only answers these pages:

- this repository's GitHub Pages site
- local files
- `localhost`

Add other sites with `FLIGHTBENCH_ORIGINS`.

## Building

- **Demo media:** **Actions › Demo media › Run workflow** recaptures the screenshots and clips in `docs/media` with `tools/capture.js`.

- **Release:** push a tag such as `v1.0.1`. The **Windows release** GitHub Action builds the installer and the portable exe and attaches them to a new release.
- **Test build:** **Actions › Windows release › Run workflow** builds without releasing. The exe files are attached to the run.
- **Run locally:** `cd desktop && npm install && npm start`.

## Features that only work on claude.ai

The page was built as a claude.ai artifact. **Save to account** and **Open from account** use claude.ai's storage and turn themselves off anywhere else.

The assistant works on claude.ai, in the Windows app, and in a browser that has the bridge running. Everything else works in any browser, and saving to your computer uses a normal browser download.
