# MMM-openHAB-Floorplan

A [MagicMirror²](https://magicmirror.builders) module that draws your floor plan with live states from **openHAB 5**: lights glow when on, open windows and doors turn red, values (temperature, humidity …) appear where they belong. Optionally a tap on a light switches it.

Modernized successor of [paphko/mmm-openhabfloorplan](https://github.com/paphko/mmm-openhabfloorplan) – rewritten for openHAB 4/5 with Server-Sent Events, token authentication and touch control.

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-☕-yellow)](https://buymeacoffee.com/Michdo93)

![Screenshot](img/screenshot.png)
## Installation

```sh
cd ~/MagicMirror/modules
git clone https://github.com/Michdo93/MMM-openHAB-Floorplan.git
cd MMM-openHAB-Floorplan
npm install --omit=dev
```

Requirements: MagicMirror² 2.30 or newer, Node.js 18 or newer, openHAB 4 or 5.
The module talks to openHAB through [nodejs-openhab-rest-client](https://github.com/Michdo93/nodejs-openhab-rest-client):
commands go out as `sendCommand`, states arrive in real time via Server-Sent Events – no polling.

Create an API token in openHAB under *Profile → API Tokens*. Keep it out of shared configs,
e.g. `token: process.env.OPENHAB_TOKEN` in `config.js`.

## Configuration

```js
{
  module: "MMM-openHAB-Floorplan",
  position: "bottom_left",
  config: {
    url: "http://openhab:8080",
    token: process.env.OPENHAB_TOKEN,
    image: "images/grundriss.svg",   // in the module folder, or an absolute URL
    width: 400, height: 300,
    clickable: true,
    items: [
      { item: "Wohnzimmer_Deckenlampe_Schalter", type: "light", x: 100, y: 90 },
      { item: "Wohnzimmer_Fenster_Kontakt", type: "window", x: 6, y: 70, w: 8, h: 40 },
      { item: "Diele_Haustuer_Kontakt", type: "door", x: 180, y: 286, w: 40, h: 8 },
      { item: "Wohnzimmer_Thermostat_Ist", type: "value", x: 100, y: 130 }
    ]
  }
}
```

| Option | Default | Meaning |
|---|---|---|
| `url` | `http://localhost:8080` | openHAB base URL (a trailing `/rest/...` is ignored) |
| `token` | `""` | API token (recommended) |
| `username`, `password` | – | only without token |
| `image` | `images/grundriss.svg` | floor plan (SVG or PNG), dark background recommended |
| `width`, `height` | `400`, `300` | size in pixels; coordinates refer to it |
| `clickable` | `false` | tap on a light or device toggles it (`ON`/`OFF`) |
| `grid` | `0` | draw a labelled grid every *n* pixels – handy for finding coordinates while setting up |
| `items` | `[]` | see below |

Per item: `item`, `type` (`light`, `window`, `door`, `value`, `device`), `x`, `y` (lights, devices and values: center; windows and doors: top left corner), `w`, `h` (windows and doors), `label` (tooltip).

Type `device` places any [Font Awesome](https://fontawesome.com/search?ic=free) icon on the plan, e.g. a TV, a fan or a socket:

```js
{ item: "Wohnzimmer_TV_Power", type: "device", icon: "tv", x: 60, y: 40 },
{ item: "Bad_Luefter", type: "device", icon: "fan", x: 300, y: 60, size: 22 },
{ item: "Kueche_Steckdose_Leistung", type: "device", icon: "plug", x: 250, y: 200, showValue: true }
```

Device options: `icon` (name without `fa-`), `size` (pixels), `showValue` (state below the icon), `activeState` (state that counts as active, e.g. `"PLAY"`), `clickable: false` (exclude a single device from tapping).

Lights and devices count as on for `ON`, `OPEN`, `PLAY` and any number above 0 (unless `activeState` is set). Windows and doors are open for `OPEN`.
The included `images/grundriss.svg` matches [openHAB-Virtual-Smart-Home](https://github.com/Michdo93/openHAB-Virtual-Smart-Home).

## Tests

```sh
npm install
npm test                                              # unit tests
OPENHAB_URL=http://localhost:8080 OPENHAB_TOKEN=oh.… npm test   # plus a live test against openHAB
```

The live test expects [openHAB-Virtual-Smart-Home](https://github.com/Michdo93/openHAB-Virtual-Smart-Home).

## Related modules

[MMM-openHAB-Items](https://github.com/Michdo93/MMM-openHAB-Items) ·
[MMM-openHAB-Floorplan](https://github.com/Michdo93/MMM-openHAB-Floorplan) ·
[MMM-openHAB-QuickWatch](https://github.com/Michdo93/MMM-openHAB-QuickWatch) ·
[MMM-openHAB-Remote](https://github.com/Michdo93/MMM-openHAB-Remote) ·
for Node-RED: [node-red-contrib-openhab5](https://github.com/Michdo93/node-red-contrib-openhab5)

## Changelog

- **1.1.0** – type `device` with any icon, `grid` option for positioning.
- **1.0.0** – first release.

## License

MIT – see [LICENSE](LICENSE).
