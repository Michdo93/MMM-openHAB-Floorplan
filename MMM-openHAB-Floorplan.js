/* MMM-openHAB-Floorplan
 * Grundriss mit Lichtern, Fenstern, Türen und Messwerten aus openHAB.
 * Lichter leuchten, offene Fenster und Türen werden markiert; auf Wunsch
 * schaltet ein Tipp auf ein Licht es um.
 */
Module.register("MMM-openHAB-Floorplan", {
  defaults: {
    url: "http://localhost:8080",
    token: "",
    image: "images/grundriss.svg",   // relativ zum Modulordner oder absolute URL
    width: 400,
    height: 300,
    clickable: false,                // Lichter und Geräte per Tipp schalten
    grid: 0,                         // > 0: Raster mit Koordinaten zum Einrichten (z. B. 50)
    items: []                        // { item, type: light|window|door|value|device, x, y, w?, h?, icon?, label? }
  },

  getStyles () { return ["MMM-openHAB-Floorplan.css", "font-awesome.css"]; },
  getTranslations () { return { de: "translations/de.json", en: "translations/en.json" }; },

  start () {
    this.zustaende = {};
    this.verbunden = true;
    this.sendSocketNotification("OH_START", { id: this.identifier, config: this.config });
  },

  socketNotificationReceived (notification, p) {
    if (!p || p.id !== this.identifier) return;
    if (notification === "OH_STATES") { this.zustaende = p.states; this.updateDom(0); }
    if (notification === "OH_STATE") {
      this.zustaende[p.name] = { ...this.zustaende[p.name], state: p.state, text: p.text };
      const el = document.getElementById(`${this.identifier}-${p.name}`);
      const eintrag = this.config.items.find((e) => e.item === p.name);
      if (el && eintrag) el.replaceWith(this.element(eintrag)); else this.updateDom(0);
    }
    if (notification === "OH_CONNECTION" && p.connected !== this.verbunden) {
      this.verbunden = p.connected; this.updateDom(0);
    }
  },

  aktiv (eintrag, zustand) {
    const s = zustand ? String(zustand.state) : "";
    if (eintrag.type === "light" || eintrag.type === "device") {
      if (eintrag.activeState !== undefined) return s === String(eintrag.activeState);
      return s === "ON" || s === "OPEN" || s === "PLAY" || (parseFloat(s) > 0 && !s.includes(","));
    }
    if (eintrag.type === "window" || eintrag.type === "door") return s === "OPEN";
    return false;
  },

  element (e) {
    const z = this.zustaende[e.item];
    const el = document.createElement("div");
    el.id = `${this.identifier}-${e.item}`;
    el.dataset.item = e.item;
    el.dataset.state = z ? z.state : "";
    el.style.left = `${e.x}px`;
    el.style.top = `${e.y}px`;
    const an = this.aktiv(e, z);
    el.className = `oh-fp oh-fp-${e.type || "value"}${an ? " oh-fp-active" : ""}`;
    if (e.type === "light" || e.type === "device") {
      const symbol = e.icon || (e.type === "light" ? "lightbulb" : "circle");
      el.innerHTML = `<span class="fa fa-${symbol}"></span>`;
      if (e.size) el.style.fontSize = `${e.size}px`;
      if (e.type === "device" && e.showValue && z) {
        const wert = document.createElement("span");
        wert.className = "oh-fp-devvalue";
        wert.textContent = z.text;
        el.appendChild(wert);
      }
      if (this.config.clickable && e.clickable !== false) {
        el.classList.add("oh-fp-clickable");
        el.addEventListener("click", () => this.sendSocketNotification("OH_COMMAND",
          { id: this.identifier, name: e.item, value: an ? "OFF" : "ON" }));
      }
    } else if (e.type === "window" || e.type === "door") {
      el.style.width = `${e.w || 8}px`;
      el.style.height = `${e.h || 30}px`;
      el.title = an ? this.translate("OPEN") : this.translate("CLOSED");
    } else {
      el.textContent = z ? z.text : "–";
    }
    if (e.label) el.title = e.label;
    return el;
  },

  // Hilfsraster zum Einrichten: Linien alle `grid` Pixel, beschriftet mit der Koordinate
  raster () {
    const ns = "http://www.w3.org/2000/svg";
    const { width: w, height: h, grid: g } = this.config;
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "oh-fp-grid");
    svg.setAttribute("width", w); svg.setAttribute("height", h);
    const linie = (x1, y1, x2, y2) => {
      const l = document.createElementNS(ns, "line");
      Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => l.setAttribute(k, v));
      svg.appendChild(l);
    };
    const text = (x, y, t) => {
      const e = document.createElementNS(ns, "text");
      e.setAttribute("x", x); e.setAttribute("y", y); e.textContent = t;
      svg.appendChild(e);
    };
    for (let x = g; x < w; x += g) { linie(x, 0, x, h); text(x + 2, 10, x); }
    for (let y = g; y < h; y += g) { linie(0, y, w, y); text(2, y - 2, y); }
    return svg;
  },

  getDom () {
    const huelle = document.createElement("div");
    huelle.className = "oh-floorplan";
    huelle.style.width = `${this.config.width}px`;
    huelle.style.height = `${this.config.height}px`;
    const bild = document.createElement("img");
    bild.src = /^https?:/.test(this.config.image) ? this.config.image : this.file(this.config.image);
    bild.width = this.config.width;
    bild.height = this.config.height;
    huelle.appendChild(bild);
    if (this.config.grid > 0) huelle.appendChild(this.raster());
    this.config.items.forEach((e) => huelle.appendChild(this.element(e)));
    if (!this.verbunden) {
      const h = document.createElement("div");
      h.className = "oh-fp-offline xsmall";
      h.textContent = this.translate("OFFLINE");
      huelle.appendChild(h);
    }
    return huelle;
  }
});
