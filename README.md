# Flight Bench

A 3D electronics bench simulator for Raspberry Pi, Arduino, ESP32 and Pico projects, in a single HTML file.

Place boards and parts on a mat, wire them pin to pin, write code for each board, and press **Run** to simulate it. You can watch LEDs, motors, displays and sensors react, and check voltages on every net.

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

## Features that only work on claude.ai

The page was built as a claude.ai artifact. These features use claude.ai's runtime and turn themselves off when the page is opened anywhere else:

- the Assistant panel and the **Analysis** button
- **Save to account** and **Open from account**

Everything else works in any browser. Saving to your computer uses a normal browser download.
