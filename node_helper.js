/* MMM-openHAB-Floorplan – node_helper: Zustände der Grundriss-Items aus openHAB */
const NodeHelper = require("node_helper");
const Log = require("logger");
const { OpenHABBridge, formatieren } = require("./openhab_bridge");

module.exports = NodeHelper.create({
  start () { this.instanzen = {}; },
  stop () { Object.values(this.instanzen).forEach((i) => i.bridge.stoppen()); },

  async socketNotificationReceived (notification, payload) {
    if (notification === "OH_START") await this.starten(payload.id, payload.config);
    if (notification === "OH_COMMAND") {
      const i = this.instanzen[payload.id];
      if (i && i.namen.has(payload.name)) {
        const e = await i.bridge.sendCommand(payload.name, payload.value);
        if (e && e.error) Log.error(`MMM-openHAB-Floorplan: ${payload.name}: ${e.error}`);
      }
    }
  },

  async starten (id, config) {
    if (this.instanzen[id]) {
      this.sendSocketNotification("OH_STATES", { id, states: this.instanzen[id].zustaende });
      return;
    }
    const bridge = new OpenHABBridge(config, Log);
    const instanz = { bridge, zustaende: {}, muster: {}, namen: new Set() };
    this.instanzen[id] = instanz;
    for (const e of config.items || []) {
      const i = await bridge.item(e.item);
      if (i.error) { Log.warn(`MMM-openHAB-Floorplan: ${e.item}: ${i.error}`); continue; }
      instanz.namen.add(i.name);
      instanz.muster[i.name] = e.format || i.pattern;
      instanz.zustaende[i.name] = { state: i.state, text: formatieren(i.state, instanz.muster[i.name]), label: i.label };
    }
    this.sendSocketNotification("OH_STATES", { id, states: instanz.zustaende });
    bridge.beobachten([...instanz.namen], (name, wert) => {
      const text = formatieren(wert, instanz.muster[name]);
      instanz.zustaende[name] = { ...instanz.zustaende[name], state: wert, text };
      this.sendSocketNotification("OH_STATE", { id, name, state: wert, text });
    }, (verbunden, text) => {
      this.sendSocketNotification("OH_CONNECTION", { id, connected: verbunden, text });
    });
  }
});
