/* ==========================================================================
   common.js – gemeinsame Bausteine für alle Seiten (edpj.github.io)

   Einbinden (als ERSTES Skript im <head>, vor dem seiteneigenen <style>):
     <script src="../common.js"></script>   (Pfad relativ zur Seite)

   Inhalt:
     1. Design-Variablen (Farben, Schrift, Abstände, Zeiten)  (Variablen im CSS)
     2. Gemeinsames CSS (wird automatisch eingefügt)
     3. Texte und Einstellungen                               -> App.text
     4. Helfer und Formatierung                               -> App.esc, App.escHtml, App.fmt ...
     5. Toasts                                                -> App.toast()
     6. localStorage                                          -> App.store, App.onNewDay
     7. Sicherheitsabfrage "Zweimal tippen"                   (data-confirm)
     8. Klick- und Submit-Handler                             -> App.on()
     9. Screens                                               -> App.screens(), App.go(), App.refresh()
    10. Ton, Vibration, Display-Sperre, Mikrofon              -> App.audio, App.vibrate, App.wake, App.mic
    11. Bausteine als HTML                                    -> App.ui.*

   Grundmuster einer Seite:
     App.screens({ home: renderHome, rules: renderRules, play: renderPlay });
     App.on((a, el, i) => { switch (a) { case "start": ...; } });
     App.go("home");

   --------------------------------------------------------------------------
   REGEL FÜR ZURÜCK-BUTTONS (gilt für alle Seiten, keine eigenen Varianten)

   Es gibt genau drei Arten. Beschriftungen kommen aus App.text, nicht frei getippt.

   1. Text-Zurück oben:  App.ui.back(action, label?)
      Aussehen: Ghost-Button mit Pfeil-Icon und "Zurück" (sieht aus wie die anderen Buttons).
      Gilt für Unterscreens (Anleitung, Punktetafel, Korrigieren).
      Führt genau EINE Ebene zurück.
      Anleitung: Aktion "closerules" (zurück dorthin, woher man kam).
      Andere Unterscreens: Aktion des Screens, aus dem man kam.
      Steht ein Ziel im Label ("Zur Punktetafel"), kommt die Beschriftung
      aus der Seite: App.ui.back("scoreboard", "Zur Punktetafel").

   2. Menü oben:  App.ui.topbar(extra, { menu: true })
      Aussehen: Ghost-Button mit Pfeil-Icon und "Menü" (Aktion "menu", springt zum Startscreen).
      Gilt für laufende Spiele und Übungen.
      Dort steht KEIN Home-Button, das Menü ist der Rückweg.
      Auf Menü- und Startscreens steht stattdessen "Home" mit Haus-Icon (Standard von topbar).
      Nie eigene Namen wie "Zur Übersicht" verwenden.

   3. Schritt zurück unten:  App.ui.stepBack(label?, opts)
      Aussehen: Ghost-Button in der unteren Leiste, immer Pfeil-Icon + Verb/Ziel.
      Gilt für Schritte innerhalb eines Ablaufs.
      Beispiele: "Vorherige Übung", "Ansagen ändern", "Stiche korrigieren" (jeweils mit Pfeil-Icon davor).
      Ohne Label steht dort App.text.prev ("Vorherige" mit Pfeil-Icon).
      "Zurück" allein steht NUR oben (Regel 1), nie in der unteren Leiste.

   Der Pfeil (SVG-Icon) wird automatisch ergänzt, wenn er im Label fehlt.

   ICONS: Es gibt keine Emoji in common.js, alle Symbole sind SVG (siehe ICONS unten).
     App.icon("home")            liefert das SVG als HTML-String (Größe = Schriftgröße, Farbe = Textfarbe)
     ":home:" in einem Text      wird in allen Texten, die durch App.esc laufen (Buttons, Hinweise,
                                 Anleitungen, Karten), zum Icon, z. B. App.ui.btn(":arrow-right: Weiter")
     "→" und "←" im Text         werden automatisch zu den Pfeil-Icons (auch die entsprechenden Emoji-Pfeile)
     Namen: arrow-left, arrow-right, home, info, save, warning, close, plus, minus,
            game, construction, medal-1, medal-2, medal-3
     Eintragsicons (it.icon in ui.item): Icon-Name oder eigener Text/Emoji der Seite.
   ========================================================================== */
(function () {
  "use strict";

  /* Schutz vor Clickjacking: nicht in fremden Frames anzeigen (frame-ancestors geht nicht per <meta>) */
  if (window.top !== window.self) {
    document.documentElement.style.display = "none";
    throw new Error("Einbetten nicht erlaubt");
  }

  /* Adresse des Projektordners (dort liegt common.js): macht alle Pfade relativ */
  const BASE = new URL(".", document.currentScript.src).href;

  /* Offline-Betrieb (siehe sw.js). Geht nur über https bzw. localhost. */
  if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
    navigator.serviceWorker.register(BASE + "sw.js").catch(() => {});
  }

  /* ======================================================================
     1. DESIGN-VARIABLEN
     Farben mit Transparenz stehen nur als RGB-Tripel (--xyz-rgb).
     Daraus entstehen --xyz und alle halbtransparenten Varianten.
     ====================================================================== */
  const THEME = {
    /* Farben (RGB-Tripel) */
    "--bg-rgb": "11,13,18",
    "--a1-rgb": "255,59,107",
    "--a2-rgb": "124,92,255",
    "--ok-rgb": "46,229,157",
    "--warn-rgb": "255,176,32",
    "--gold-rgb": "255,210,74",

    /* Farben (fertig) */
    "--bg": "rgb(var(--bg-rgb))",
    "--a1": "rgb(var(--a1-rgb))",
    "--a2": "rgb(var(--a2-rgb))",
    "--ok": "rgb(var(--ok-rgb))",
    "--warn": "rgb(var(--warn-rgb))",
    "--gold": "rgb(var(--gold-rgb))",
    "--card": "#151922",
    "--card2": "#1c2230",
    "--line": "#262d3d",
    "--text": "#f2f4f8",
    "--muted": "#8c95a8",
    "--text-soft": "#c9d0de",
    "--row-active": "#232b3d",
    "--grad": "linear-gradient(135deg,var(--a1),var(--a2))",
    "--grad-ok": "linear-gradient(135deg,#1fcf8a,#16a0c9)",
    "--grad-bad": "linear-gradient(135deg,var(--a1),#ff7a3b)",
    "--warn-bg": "rgba(var(--warn-rgb),.1)",
    "--ok-bg": "rgba(var(--ok-rgb),.1)",
    "--bad-bg": "rgba(var(--a1-rgb),.12)",
    "--glow-a1": "rgba(var(--a1-rgb),.18)",
    "--glow-a2": "rgba(var(--a2-rgb),.2)",
    "--glow-gold": "0 0 24px rgba(var(--gold-rgb),.18)",
    "--shadow-card": "0 10px 30px rgba(0,0,0,.35)",
    "--shadow-main": "0 8px 24px rgba(var(--a1-rgb),.3)",

    /* Toast */
    "--toast-bg": "var(--text)",
    "--toast-text": "var(--bg)",
    "--toast-ok-bg": "var(--ok)",
    "--toast-ok-text": "#05281b",
    "--toast-warn-bg": "var(--warn)",
    "--toast-warn-text": "#2b1b00",
    "--toast-shadow": "0 10px 30px rgba(0,0,0,.55)",
    "--toast-bottom": "30px",
    "--toast-bottom-bar": "96px",

    /* Schrift */
    "--font": '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif',
    "--fs-xxs": "9px",
    "--fs-xs": "11px",
    "--fs-hint": "12px",
    "--fs-small": "13px",
    "--fs-text": "14px",
    "--fs-base": "15px",
    "--fs-btn": "16px",
    "--fs-input": "16px",
    "--fs-title": "17px",
    "--fs-icon": "18px",
    "--fs-btn-big": "19px",
    "--fs-stat": "22px",
    "--fs-big": "26px",
    "--fs-logo-md": "28px",
    "--fs-logo": "34px",
    "--fs-emoji": "28px",
    "--ls-logo": "4px",
    "--ls-head": "1.5px",
    "--ls-label": "1px",
    "--lh-text": "1.55",
    "--lh-small": "1.4",

    /* Abstände */
    "--sp-3": "3px",
    "--sp-4": "4px",
    "--sp-6": "6px",
    "--sp-8": "8px",
    "--sp-10": "10px",
    "--sp-12": "12px",
    "--sp-14": "14px",
    "--sp-16": "16px",
    "--sp-18": "18px",
    "--sp-28": "28px",

    /* Layout */
    "--app-width": "480px",
    "--pad": "16px",
    "--pad-top": "18px",
    "--pad-bottom": "40px",
    "--pad-bottom-bar": "120px",
    "--pad-bottom-bar-tall": "150px",

    /* Rundungen */
    "--r-card": "20px",
    "--r-row": "16px",
    "--r-btn": "14px",
    "--r-btn-big": "16px",
    "--r-small": "12px",
    "--r-mini": "10px",
    "--r-pill": "99px",

    /* Feste Größen */
    "--size-icon": "38px",
    "--size-icon-mini": "32px",
    "--size-tile": "54px",
    "--size-avatar": "36px",
    "--size-switch-w": "54px",
    "--size-switch-h": "32px",
    "--size-knob": "24px",

    /* Zeiten */
    "--ease": "cubic-bezier(.2,.8,.2,1)",
    "--t-press": ".12s",
    "--t-fade": ".2s",
    "--t-move": ".25s",
    "--t-enter": ".3s"
  };

  /* ======================================================================
     1b. ICONS (SVG)
     Alle Icons: viewBox 24 x 24, Linien in currentColor (Farbe folgt dem Text),
     Größe 1.15em (siehe .ic im CSS). Medaillen sind farbig gefüllt.
     ====================================================================== */
  const ICONS = {
    "check": '<path d="M5 12.5l4.5 4.5L19 7"/>',
    "spy": '<path d="M3 11h18M6 11l2-6h8l2 6"/><circle cx="7.5" cy="16" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/><path d="M10 16h4"/>',
    "numbers": '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><path d="M14 7h6M17 4v6M4 17h6"/>',
    "wizard": '<path d="M3 20h18M6 20l6-17 6 17M9 13l6 3"/>',
    "disc": '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
    "four": '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M16 8h.01M8 16h.01M16 16h.01M12 12h.01" stroke-width="3.2"/>',
    "ship": '<path d="M3 14h18l-3 6H6zM7 14V9h10v5M12 9V4"/>',
    "stretch": '<circle cx="12" cy="4.5" r="2"/><path d="M5 3l7 5 7-5M12 8v7l-3.5 6M12 15l3.5 6"/>',
    "music": '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    "metronome": '<path d="M8 3h8l3 18H5zM12 15l5-9M6.5 15h11"/>',
    "wave": '<path d="M3 12h2c2 0 2-7 4-7s3 14 5 14 2-7 4-7h3"/>',
    "tuner": '<path d="M8 3v7a4 4 0 0 0 8 0V3M12 14v7"/>',
    "speaker": '<path d="M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
    "mic": '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    "table": '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    "trophy": '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 4 5M17 6h3c0 3-1 5-4 5M12 14v4M8 20h8"/>',
    "target": '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    "cards": '<rect x="8" y="3" width="12" height="16" rx="2"/><path d="M5 7l-1 .3a2 2 0 0 0-1 2.5L6.5 20l7 1"/>',
    "chat": '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
    "bulb": '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3 11v1h6v-1a6 6 0 0 0-3-11z"/>',
    "phone": '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
    "mute": '<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/>',
    "vote": '<path d="M4 12v8h16v-8M7 12h10M9 12V4h6v8M11 7.5l1 1 2-2"/>',
    "tap": '<path d="M9 12V5a1.5 1.5 0 0 1 3 0v6l5 1a2 2 0 0 1 2 2l-1 7h-7l-5-7a1.5 1.5 0 0 1 3-1z"/>',
    "key": '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    "repeat": '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',
    "play": '<path d="M7 5l12 7-12 7z"/>',
    "stop": '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
    "skip": '<path d="M5 5l9 7-9 7zM18 5v14"/>',
    "flag": '<path d="M5 21V4h13l-3 4.5 3 4.5H5"/>',
    "compass": '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.500l-2 5-5 2 2-5z"/>',
    "bot": '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13h.01M15 13h.01M9 17h6"/>',
    "undo": '<path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10"/>',
    "party": '<path d="M4 21l5-13 8 8zM14 7c0-2 1-3 3-3M17 11c2-1 3 0 4 1M11 4v.01M20 7v.01"/>',
    "spark": '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
    "buoy": '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.600 5.600l3.600 3.600M14.800 14.800l3.600 3.600M18.400 5.600l-3.600 3.600M9.200 14.800l-3.600 3.600"/>',
    "timer": '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    "up": '<path d="M6 15l6-7 6 7z"/>',
    "down": '<path d="M6 9l6 7 6-7z"/>',
    "leaf": '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-12 14M5 21c2-6 6-9 10-11"/>',
    "car": '<path d="M4 17v-5l2-5h12l2 5v5zM4 12h16M7 17v3M17 17v3"/>',
    "horn": '<path d="M3 10v4h4l11 5V5L7 10zM8 15l1 5h3l-1-4"/>',
    "counter": '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 9v6M6 12h4M14 12h4"/>',
    "arrow-left": '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
    "arrow-right": '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    "home": '<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M6 10v9.5h12V10"/><path d="M10 19.5v-5h4v5"/>',
    "info": '<path d="M12 6.8C10 5.3 7 4.8 4 5.3v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z"/><path d="M12 6.8v13"/>',
    "save": '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4"/><path d="M8 20v-6h8v6"/>',
    "warning": '<path d="M12 4 3 19.5h18z"/><path d="M12 10v4.5"/><path d="M12 17.2h.01"/>',
    "close": '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
    "plus": '<path d="M12 5v14"/><path d="M5 12h14"/>',
    "minus": '<path d="M5 12h14"/>',
    "game": '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M8 10.5v4"/><path d="M6 12.5h4"/><path d="M15.5 11.5h.01"/><path d="M17.5 13.8h.01"/>',
    "construction": '<path d="M3 6.5h18V12H3z"/><path d="M8 6.5 5.5 12"/><path d="M13.5 6.5 11 12"/><path d="M19 6.5 16.5 12"/><path d="M6 12v7.5"/><path d="M18 12v7.5"/>',
    "medal-1": medalSvg("#ffd24a", "#b8860b", "1"),
    "medal-2": medalSvg("#c9d1de", "#7d8798", "2"),
    "medal-3": medalSvg("#d98c52", "#8a4f24", "3")
  };
  function medalSvg(fill, edge, n) {
    return '<path d="M8 2.5 11 9" stroke="' + edge + '"/><path d="M16 2.5 13 9" stroke="' + edge + '"/>' +
      '<circle cx="12" cy="15" r="6.3" fill="' + fill + '" stroke="' + edge + '"/>' +
      '<text x="12" y="18.2" text-anchor="middle" font-size="8.5" font-weight="800" font-family="sans-serif" ' +
      'fill="#1a1d26" stroke="none">' + n + '</text>';
  }
  /* SVG-Icon als HTML-String. cls (optional): zusätzliche CSS-Klasse. Unbekannter Name: leer. */
  const hasIcon = name => Object.prototype.hasOwnProperty.call(ICONS, name);
  const icon = (name, cls) => hasIcon(name)
    ? '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONS[name] + "</svg>"
    : "";


  /* ======================================================================
     1c. WEBSEITEN-ICONS UND LOGO (hier erzeugt; das Manifest enthält dasselbe Logo als SVG)
     Einbinden:  <script src="../common.js" data-icon="spy"></script>
       data-icon = "logo" oder ein Name aus ICONS -> Favicon + Home-Bildschirm-Icon
     Im Seiteninhalt:  App.logo("logo", 88)   bzw.  App.logo("wizard", 48)
     ====================================================================== */
  const LOGO = '<rect x="12" y="12" width="17" height="17" rx="4" fill="#fff"/><circle cx="43.5" cy="20.5" r="9" fill="#fff"/>' +
    '<path d="M20.5 35l10 17h-20z" fill="#fff"/><path d="M43.5 35v17M35 43.5h17" stroke="#fff" stroke-width="6" stroke-linecap="round"/>';
  const iconUrl = name => {
    const inner = name === "logo" ? LOGO :
      '<g transform="translate(10 10) scale(1.833)" fill="none" stroke="#fff" color="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      (ICONS[name] || ICONS.game) + "</g>";
    return "data:image/svg+xml," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop stop-color="#ff3b6b"/><stop offset="1" stop-color="#7c5cff"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/>' + inner + "</svg>");
  };
  const logo = (name, size) => '<img src="' + iconUrl(name || "logo") + '" alt="" width="' + (size || 88) +
    '" height="' + (size || 88) + '" style="border-radius:25%">';

  function addLink(rel, href) {
    const l = document.createElement("link");
    l.rel = rel; l.href = href;
    document.head.appendChild(l);
  }
  const pageIcon = document.currentScript && document.currentScript.dataset.icon;
  if (pageIcon) {
    addLink("icon", iconUrl(pageIcon));
    /* iPhone braucht für den Home-Bildschirm ein PNG: wird aus dem SVG erzeugt */
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 180;
      c.getContext("2d").drawImage(img, 0, 0, 180, 180);
      addLink("apple-touch-icon", c.toDataURL("image/png"));
    };
    img.src = iconUrl(pageIcon);
  }

  /* ======================================================================
     2. GEMEINSAMES CSS
     ====================================================================== */
  const CSS = `
:root{${Object.keys(THEME).map(k => k + ":" + THEME[k]).join(";")}}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;background:var(--bg);color:var(--text);font-family:var(--font)}
body{min-height:100vh;touch-action:manipulation;overscroll-behavior-y:contain;
  background:
    radial-gradient(600px 300px at 10% -5%,var(--glow-a1),transparent 60%),
    radial-gradient(600px 300px at 100% 0%,var(--glow-a2),transparent 60%),
    var(--bg);
  background-attachment:fixed}
#app{max-width:var(--app-width);margin:0 auto;
  padding:calc(env(safe-area-inset-top) + var(--pad-top)) var(--pad) calc(env(safe-area-inset-bottom) + var(--pad-bottom))}
#app.has-bar{--pad-bottom:var(--pad-bottom-bar)}
#app.has-bar-tall{--pad-bottom:var(--pad-bottom-bar-tall)}
button{font:inherit;color:inherit;border:0;cursor:pointer;-webkit-user-select:none;user-select:none;touch-action:manipulation}
a{color:inherit;text-decoration:none}
.row{display:flex;align-items:center;gap:var(--sp-10)}
.grow{flex:1;min-width:0}
.grow2{flex:2;min-width:0}
.muted{color:var(--muted)}
.big{font-size:var(--fs-big);font-weight:800}
.center{min-height:70vh;display:flex;flex-direction:column;justify-content:center;gap:var(--sp-18);text-align:center}
.num{font-variant-numeric:tabular-nums}

/* Kopf */
header{text-align:center;margin-bottom:var(--sp-14)}
.logo{font-size:var(--fs-logo);font-weight:900;letter-spacing:var(--ls-logo);
  background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.logo.md{font-size:var(--fs-logo-md)}
.sub{color:var(--muted);font-size:var(--fs-small);margin-top:2px}
.topbar{margin-bottom:var(--sp-14)}

/* Karten */
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r-card);padding:var(--pad);
  margin-bottom:var(--sp-14);box-shadow:var(--shadow-card)}
.card h2{margin:0 0 var(--sp-12);font-size:var(--fs-small);text-transform:uppercase;letter-spacing:var(--ls-head);
  color:var(--muted);font-weight:700}

/* Buttons */
.btn{display:inline-block;text-align:center;background:var(--grad);color:#fff;font-weight:700;
  border-radius:var(--r-btn);padding:var(--sp-14) var(--sp-18);font-size:var(--fs-btn);
  transition:transform var(--t-press) var(--ease),opacity var(--t-fade)}
.btn:active{transform:scale(.97)}
.btn.block{width:100%}
.btn.big{font-size:var(--fs-btn-big);padding:var(--sp-18);border-radius:var(--r-btn-big);box-shadow:var(--shadow-main)}
.btn.ghost{background:var(--card2);border:1px solid var(--line);color:var(--text)}
.btn.ok{background:var(--grad-ok)}
.btn.bad{background:var(--grad-bad)}
.btn:disabled{opacity:.4;cursor:default}
.btn small{font-weight:500;opacity:.9;font-size:var(--fs-hint)}
.btn.pulse{animation:app-pulse 1.4s ease-out infinite}
@keyframes app-pulse{0%{box-shadow:0 0 0 0 rgba(var(--ok-rgb),.55)}100%{box-shadow:0 0 0 18px rgba(var(--ok-rgb),0)}}
.link{background:none;color:var(--muted);font-size:var(--fs-small);text-decoration:underline;padding:var(--sp-8)}
.back{display:inline-flex;align-items:center;justify-content:center;gap:var(--sp-8);background:var(--card2);border:1px solid var(--line);color:var(--text);font-weight:700;font-size:var(--fs-btn);border-radius:var(--r-btn);padding:var(--sp-10) var(--sp-16);margin-bottom:var(--sp-14);min-height:44px;box-shadow:var(--shadow-card);transition:transform var(--t-press),border-color var(--t-fade)}
.back:active{transform:scale(.97);border-color:var(--a2)}
.icon{width:var(--size-icon);height:var(--size-icon);border-radius:var(--r-small);background:var(--card2);
  border:1px solid var(--line);font-size:var(--fs-icon);display:grid;place-items:center;flex:none}
.icon:active{transform:scale(.97)}
.icon.armed{border-color:var(--a1);color:var(--a1)}

/* SVG-Icons (aus common.js) */
.nw{white-space:nowrap}
.ic{width:1.15em;height:1.15em;vertical-align:-.22em;flex:none;fill:none;stroke:currentColor;
  stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.icon .ic{width:1em;height:1em;vertical-align:0;stroke-width:2.4}
.item-icon .ic{width:1em;height:1em;vertical-align:0;stroke:#fff;stroke-width:1.8}
.item.soon .item-icon .ic{stroke:var(--muted)}
.rank-pos .ic{width:1.3em;height:1.3em;vertical-align:-.35em}

/* Eingabe */
input[type=text]{width:100%;background:var(--card2);border:1px solid var(--line);border-radius:var(--r-btn);
  color:var(--text);font-size:var(--fs-input);padding:var(--sp-14);outline:none;transition:border var(--t-fade)}
input[type=text]:focus{border-color:var(--a2)}

/* Spieler, Avatar */
.player{display:flex;align-items:center;gap:var(--sp-10);padding:var(--sp-10);background:var(--card2);
  border:1px solid var(--line);border-radius:var(--r-btn);margin-top:var(--sp-8);
}
.player.tap{cursor:pointer;text-align:left;width:100%}
.player.tap:active{transform:scale(.97)}
.player.cur{border-color:var(--a2)}
.avatar{width:var(--size-avatar);height:var(--size-avatar);border-radius:50%;background:var(--grad);
  display:grid;place-items:center;font-weight:800;flex:none}
.avatar.done{background:var(--grad-ok)}
.pname{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.psub{font-size:var(--fs-hint);color:var(--muted);font-weight:500;margin-top:1px}
.pts{font-weight:800;min-width:34px;text-align:center;font-variant-numeric:tabular-nums}
.pts small{display:block;font-size:var(--fs-xxs);color:var(--muted);font-weight:600;letter-spacing:var(--ls-label)}
.pts.right{min-width:44px;text-align:right;font-size:var(--fs-small);color:var(--muted)}
.empty{color:var(--muted);text-align:center;font-size:var(--fs-text);padding:var(--sp-10) 0 2px}
@keyframes app-pop{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes app-bump{50%{transform:scale(1.08)}}
.app-in{animation:app-pop var(--t-enter) var(--ease) backwards}
.bottom.app-in{animation-name:app-fade}
.app-out{animation:app-out var(--t-fade) var(--ease) forwards;pointer-events:none}
@keyframes app-out{to{opacity:0;transform:translateX(24px)}}
.overlay.show>*{animation:app-pop var(--t-enter) var(--ease) backwards}
.app-bump{animation:app-bump var(--t-enter) var(--ease)}
button,a.item,a.btn{transition:transform var(--t-press) var(--ease),opacity var(--t-fade),background-color var(--t-fade),border-color var(--t-fade)}
button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid var(--a2);outline-offset:2px}

/* Einstellungen */
.setting{display:flex;align-items:center;justify-content:space-between;gap:var(--sp-12);padding:var(--sp-6) 0}
.setting + .setting{border-top:1px solid var(--line);margin-top:var(--sp-8);padding-top:var(--sp-14)}
.setting b{display:block;font-size:var(--fs-base)}
.setting span{color:var(--muted);font-size:var(--fs-hint)}
.switch{width:var(--size-switch-w);height:var(--size-switch-h);border-radius:var(--r-pill);background:var(--card2);
  border:1px solid var(--line);position:relative;flex:none;transition:background var(--t-move)}
.switch::after{content:"";position:absolute;top:var(--sp-3);left:var(--sp-3);width:var(--size-knob);height:var(--size-knob);
  border-radius:50%;background:#fff;transition:transform var(--t-move)}
.switch.on{background:var(--grad);border-color:transparent}
.switch.on::after{transform:translateX(22px)}
.stepper{display:flex;align-items:center;gap:var(--sp-10);flex:none}
.stepper .val{font-size:var(--fs-stat);font-weight:800;min-width:28px;text-align:center;font-variant-numeric:tabular-nums}
.mstep{display:flex;flex-direction:column;align-items:center;gap:var(--sp-4)}
.mstep .lbl{font-size:var(--fs-xxs);letter-spacing:var(--ls-label);color:var(--muted);font-weight:700;text-transform:uppercase}
.mstep .stepper{gap:5px}
.mstep .icon{width:var(--size-icon-mini);height:var(--size-icon-mini);font-size:var(--fs-btn);border-radius:var(--r-mini)}
.mstep .val{font-size:var(--fs-icon);min-width:20px}

/* Untere Leiste */
.bottom{position:fixed;left:0;right:0;bottom:0;z-index:10;
  padding:var(--sp-14) var(--pad) calc(env(safe-area-inset-bottom) + var(--sp-14));
  background:linear-gradient(to top,var(--bg) 60%,transparent)}
.bottom .inner{max-width:var(--app-width);margin:0 auto}
.bottom .inner.col{display:flex;flex-direction:column;gap:var(--sp-10)}
.bottom .inner.cols{display:flex;gap:var(--sp-10)}

/* Hinweise */
.hint{color:var(--muted);font-size:var(--fs-hint);text-align:center;margin-top:var(--sp-10)}
.hint.warn{color:var(--warn)}
.warnbox,.okbox{border-radius:var(--r-btn);padding:var(--sp-10) var(--sp-12);font-size:var(--fs-small);
  margin-bottom:var(--sp-14);line-height:var(--lh-small)}
.warnbox{background:var(--warn-bg);border:1px solid var(--warn);color:var(--warn)}
.okbox{background:var(--ok-bg);border:1px solid var(--ok);color:var(--ok)}
.okbox.center{text-align:center;font-weight:600;font-size:var(--fs-text)}

/* Chips, Tags, Fortschritt */
.chips{display:flex;flex-wrap:wrap;gap:var(--sp-6);justify-content:center;margin-top:var(--sp-12)}
.chip{padding:var(--sp-6) var(--sp-12);border-radius:var(--r-pill);background:var(--card2);
  border:1px solid var(--line);font-size:var(--fs-small)}
.chip.first{border-color:var(--a2);color:#fff;font-weight:700}
.chip.gold{border-color:var(--gold);color:var(--gold);font-weight:700}
.tag{display:inline-block;padding:var(--sp-6) var(--sp-12);border-radius:var(--r-pill);background:var(--card2);
  border:1px solid var(--line);font-size:var(--fs-text);color:var(--warn);font-weight:600}
.tag.small{margin-top:var(--sp-8);padding:var(--sp-3) var(--sp-10);font-size:var(--fs-xs);font-weight:700}
.tag.inline{font-size:var(--fs-xs);padding:2px var(--sp-8);margin-left:var(--sp-6);vertical-align:middle}
.tag.dealer{color:#fff;border-color:var(--a2)}
.tag.start{color:var(--ok);border-color:var(--ok)}
.progress{display:flex;gap:var(--sp-6);justify-content:center}
.progress i{width:22px;height:5px;border-radius:9px;background:var(--line);transition:background var(--t-fade)}
.progress i.d{background:var(--grad)}
.progress i.now{background:var(--warn)}
.progress.small{gap:var(--sp-4);flex-wrap:wrap;margin:var(--sp-10) 0 var(--sp-4)}
.progress.small i{width:14px}

/* Ranking */
.rank{display:flex;align-items:center;gap:var(--sp-10);padding:var(--sp-12);background:var(--card2);
  border:1px solid var(--line);border-radius:var(--r-row);margin-top:var(--sp-8);text-align:left;
}
.rank.r1{border-color:var(--gold);box-shadow:var(--glow-gold)}
.rank-pos{width:34px;text-align:center;font-size:var(--fs-stat);font-weight:800;flex:none}
.rank-total{font-size:var(--fs-stat);font-weight:900;min-width:44px;text-align:right;font-variant-numeric:tabular-nums}
.gain{font-size:var(--fs-hint);font-weight:800;color:var(--ok);background:var(--ok-bg);border:1px solid var(--ok);
  border-radius:var(--r-pill);padding:2px var(--sp-8);white-space:nowrap}
.gain.neg{color:var(--a1);background:var(--bad-bg);border-color:var(--a1)}

/* Regeln / Info */
.rules h3{margin:var(--sp-18) 0 var(--sp-6);font-size:var(--fs-btn)}
.rules h3:first-child{margin-top:0}
.rules p,.rules li{color:var(--text-soft);font-size:var(--fs-text);line-height:var(--lh-text);margin:0 0 var(--sp-6)}
.rules ul,.rules ol{padding-left:20px;margin:0 0 var(--sp-6)}

/* Startseite / Hub */
.section{margin-bottom:var(--sp-28)}
.section-head{display:flex;align-items:center;justify-content:space-between;margin:0 var(--sp-4) var(--sp-12)}
.section-head h2{margin:0;font-size:var(--fs-small);text-transform:uppercase;letter-spacing:var(--ls-head);
  color:var(--muted);font-weight:700}
.count{font-size:var(--fs-hint);color:var(--muted);background:var(--card2);border:1px solid var(--line);
  border-radius:var(--r-pill);padding:2px var(--sp-10);font-weight:700}
a.item,.item.soon{display:flex;align-items:center;gap:var(--sp-14);padding:var(--pad);margin-bottom:var(--sp-10);
  background:var(--card);border:1px solid var(--line);border-radius:var(--r-card);color:inherit;
  box-shadow:var(--shadow-card);transition:transform var(--t-press),border-color var(--t-fade)}
a.item:active{transform:scale(.97);border-color:var(--a2)}
.item-icon{width:var(--size-tile);height:var(--size-tile);border-radius:var(--r-btn-big);background:var(--grad);
  display:grid;place-items:center;font-size:var(--fs-emoji);flex:none}
.item .info{flex:1;min-width:0}
.item .title{font-weight:800;font-size:var(--fs-title)}
.item .text{color:var(--muted);font-size:var(--fs-small);margin-top:2px;line-height:var(--lh-small)}
.item.soon{border-style:dashed;box-shadow:none;opacity:.7}
.item.soon .item-icon{background:var(--card2);border:1px solid var(--line)}

/* Große Zahl (Metronom, Tongenerator, Dezibelmesser) */
.tc{text-align:center}
.bignum{font-size:84px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1.05;
  background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.unit{color:var(--muted);font-size:var(--fs-text);font-weight:600;margin-top:2px}
.btn.small{padding:var(--sp-10) var(--sp-14);font-size:var(--fs-base);border-radius:var(--r-small)}
@media (max-width:360px){.bignum{font-size:64px}}
/* Schieberegler */
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:10px;border-radius:var(--r-pill);
  background:var(--card2);border:1px solid var(--line);outline:none;margin:var(--sp-16) 0 var(--sp-4)}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;border-radius:50%;
  background:var(--grad);border:0;box-shadow:0 2px 10px rgba(0,0,0,.5)}
input[type=range]::-moz-range-thumb{width:30px;height:30px;border-radius:50%;background:var(--a1);border:0}
/* Spiele: Startknöpfe, letztes Ergebnis, Overlay über dem Brett */
.startbox{margin-bottom:var(--sp-14)}
.startbox .btn + .btn{margin-top:var(--sp-10)}
.lastbig{text-align:center;padding:4px 0 0}
.lastbig .num{font-size:44px;font-weight:900;line-height:1.1;
  background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.lastbig .lbl{font-size:var(--fs-xs);letter-spacing:var(--ls-head);color:var(--muted);font-weight:700;text-transform:uppercase}
.overlay{position:absolute;inset:0;z-index:5;border-radius:var(--r-card);background:rgba(var(--bg-rgb),.85);
  backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);display:none;flex-direction:column;
  align-items:center;justify-content:center;gap:var(--sp-10);padding:20px;text-align:center}
.overlay.show{display:flex;animation:app-fade var(--t-move) var(--ease)}
@keyframes app-fade{from{opacity:0}to{opacity:1}}
.overlay .big{font-size:var(--fs-big);font-weight:900}
.overlay p{margin:0 0 var(--sp-6);color:var(--text-soft);font-size:var(--fs-text);line-height:1.45}
.overlay .btn{width:100%;max-width:260px}
/* Toast */
.app-toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + var(--toast-bottom));
  transform:translate(-50%,16px);max-width:min(440px,calc(100vw - 32px));padding:var(--sp-14) 20px;
  border-radius:var(--r-btn-big);font:700 var(--fs-btn)/1.35 var(--font);text-align:center;
  background:var(--toast-bg);color:var(--toast-text);box-shadow:var(--toast-shadow);
  opacity:0;pointer-events:none;z-index:100;transition:opacity var(--t-move) ease,transform var(--t-move) ease}
.app-toast.with-bar{bottom:calc(env(safe-area-inset-bottom) + var(--toast-bottom-bar))}
.app-toast.show{opacity:1;transform:translate(-50%,0)}
.app-toast.success{background:var(--toast-ok-bg);color:var(--toast-ok-text)}
.app-toast.warn{background:var(--toast-warn-bg);color:var(--toast-warn-text)}

@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01ms!important;transition-delay:0s!important}
}
`;
  const styleEl = document.createElement("style");
  styleEl.id = "common-css";
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);

  /* <head>-Grundlagen: Sprache und theme-color (viewport bleibt im HTML der Seite) */
  document.documentElement.lang = "de";
  if (!document.querySelector('meta[name="theme-color"]')) {
    const m = document.createElement("meta");
    m.name = "theme-color";
    m.content = "#" + THEME["--bg-rgb"].split(",").map(n => (+n).toString(16).padStart(2, "0")).join("");
    document.head.appendChild(m);
  }

  /* Home-Bildschirm: als eigenständige App öffnen (iPhone und Android) */
  ["mobile-web-app-capable", "apple-mobile-web-app-capable"].forEach(name => {
    if (document.querySelector('meta[name="' + name + '"]')) return;
    const m = document.createElement("meta");
    m.name = name;
    m.content = "yes";
    document.head.appendChild(m);
  });

  /* Notennamen (Halbtöne immer mit #, H wie im Deutschen) */
  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "H"];
  /* MIDI-Nummer -> { name: "C#", octave: 4 } */
  const note = m => ({ name: NOTE_NAMES[((m % 12) + 12) % 12], octave: Math.floor(m / 12) - 1 });

  /* ======================================================================
     3. TEXTE UND EINSTELLUNGEN
     ====================================================================== */
  const CFG = {
    homeUrl: BASE + "index.html",
    confirmMs: 4000,       /* Zeit für die Sicherheitsabfrage */
    confirmGuardMs: 400,   /* früher gilt der zweite Tipp nicht (Doppeltipp) */
    toastMs: 3500,         /* Standarddauer eines Toasts */
    dayChangeHour: 3,      /* logischer Tageswechsel */
    dayCheckMs: 15000,     /* Prüfintervall für App.onNewDay */
    maxName: 20,           /* Zeichen pro Spielername */
    maxPlayers: 20,        /* Standard-Höchstzahl Spieler */
    minPlayers: 3          /* Standard-Mindestzahl Spieler */
  };

  const TEXT = {
    home: ":home: Home",
    info: ":info: Info",
    rulesTitle: "INFO",
    back: ":arrow-left: Zurück",          /* Regel 1: Text-Zurück oben (eine Ebene zurück) */
    menu: ":arrow-left: Menü",            /* Regel 2: Menü oben in Spielen und Übungen */
    prev: ":arrow-left: Vorherige",       /* Regel 3: Standard für Schritt zurück unten */
    understood: "Verstanden",
    confirm: "Sicher? Nochmal tippen",
    brokenKept: "Gespeicherte Daten waren unlesbar. Eine Kopie wurde aufbewahrt.",
    brokenBlocked: "Gespeicherte Daten sind unlesbar. Es wird nicht gespeichert.",
    micUnsupported: "Mikrofon wird nicht unterstützt (HTTPS und aktueller Browser nötig)",
    micDenied: "Kein Zugriff auf das Mikrofon. Bitte im Browser erlauben.",
    micLost: "Verbindung zum Mikrofon verloren",
    storageTitle: "Speicher",
    settingsTitle: "Einstellungen",
    storageOk: "Wird nur lokal auf diesem Gerät gespeichert",   /* reiner Text, kommt auch per textContent vor */
    storageFail: "Speichern nicht möglich (nur bis zum Neuladen)",
    playersTitle: "Spieler",
    add: "Hinzufügen",
    namePlaceholder: "Name eingeben…",
    msg: {
      clearAll: "Alles gelöscht",
      resetPoints: "Punkte zurückgesetzt",
      resetRecord: "Rekord zurückgesetzt",
      resetDay: "Fortschritt zurückgesetzt",
      nameExists: "Name gibt es schon",
      minPlayers: n => "Mindestens " + n + " Spieler nötig",
      maxPlayers: n => "Maximal " + n + " Spieler"
    }
  };

  /* Arten von Speicher-Buttons: Beschriftung und Toast stehen fest */
  const STORAGE_KINDS = {
    clearAll: { label: "Alles löschen", msg: TEXT.msg.clearAll },
    resetPoints: { label: "Punkte zurücksetzen", msg: TEXT.msg.resetPoints },
    resetRecord: { label: "Rekord zurücksetzen", msg: TEXT.msg.resetRecord },
    resetDay: { label: "Heutigen Fortschritt zurücksetzen", msg: TEXT.msg.resetDay }
  };

  /* ======================================================================
     4. HELFER UND FORMATIERUNG
     ====================================================================== */
  /* Maskiert HTML (für Attribute und Nutzereingaben, ohne Icons) */
  const escHtml = s => String(s == null ? "" : s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Ersetzt Pfeil-Zeichen (←, →, auch als Emoji) und :icon-name: durch SVG-Icons.
     Erwartet bereits maskierten Text. Unbekannte :namen: bleiben unverändert. */
  const withIcons = t => t
    .replace(/(?:←|\u2B05\uFE0F?)/g, ":arrow-left:")
    .replace(/(?:→|\u27A1\uFE0F?)/g, ":arrow-right:")
    /* Icon + folgendes Wort bleiben zusammen (kein Umbruch zwischen Icon und Text) */
    .replace(/:([a-z][a-z0-9-]*):(\s+[^\s:<]+)?/g, (m, n, w) =>
      !hasIcon(n) ? m : w ? '<span class="nw">' + icon(n) + w + "</span>" : icon(n));

  /* Maskiert HTML und ersetzt Pfeile und :icon-name: durch SVG-Icons (für sichtbaren Text) */
  const esc = s => withIcons(escHtml(s));

  /* Maskiert alles, **Text** wird fett */
  const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");

  /* Setzt das Pfeil-Icon vor das Label, ersetzt ein vorhandenes ← (für alle Zurück-Buttons) */
  const arrow = s => ":arrow-left: " + String(s).trim().replace(/^(?:←|\u2B05\uFE0F?|:arrow-left:)\s*/, "");

  /* Kopie, gemischt */
  const shuffle = a => shuffleInPlace(a.slice());
  /* Verändert die Liste direkt und gibt sie zurück */
  function shuffleInPlace(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* true, wenn x eine nicht-leere Liste ist (für Datendateien) */
  const isFilled = x => Array.isArray(x) && x.length > 0;

  const fmt = {
    pad: (n, len) => String(n).padStart(len || 2, "0"),
    date: ts => new Date(ts == null ? Date.now() : ts).toLocaleDateString("de-DE"),
    /* "24.12.2026, 18:05" */
    dateTime: ts => fmt.date(ts) + ", " + new Date(ts).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }),
    /* Sekunden -> "MM:SS" */
    time: sec => {
      sec = Math.max(0, Math.round(sec));
      return fmt.pad(Math.floor(sec / 60)) + ":" + fmt.pad(sec % 60);
    },
    /* +3, 0, -2 */
    signed: v => (v > 0 ? "+" + v : String(v))
  };

  /* Tagesschlüssel "JJJJ-MM-TT", wechselt erst um dayChangeHour Uhr */
  const dayKey = hour => {
    const h = hour == null ? CFG.dayChangeHour : hour;
    /* über die Ortszeit rechnen, damit die Zeitumstellung nichts verschiebt */
    const d = new Date();
    if (d.getHours() < h) d.setDate(d.getDate() - 1);
    return d.getFullYear() + "-" + fmt.pad(d.getMonth() + 1) + "-" + fmt.pad(d.getDate());
  };

  /* Prüft Spielerzahl. Zeigt bei Fehler einen Toast und gibt false zurück. */
  function checkPlayers(count, min, max) {
    min = min == null ? CFG.minPlayers : min;
    max = max == null ? CFG.maxPlayers : max;
    if (count < min) { toast(TEXT.msg.minPlayers(min)); return false; }
    if (count > max) { toast(TEXT.msg.maxPlayers(max)); return false; }
    return true;
  }

  /* ======================================================================
     5. TOASTS
     App.toast("Text");  App.toast("Text", "success" | "info" | "warn", 3500);
     Der Abstand zum Rand passt sich an: 96px mit unterer Leiste, sonst 30px.
     ====================================================================== */
  let toastEl = null, toastTimer = null;
  function toast(msg, type, ms) {
    type = type || "info";
    ms = ms || CFG.toastMs;
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.className = "app-toast " + type + (document.querySelector(".bottom") ? " with-bar" : "");
    toastEl.innerHTML = esc(msg);
    void toastEl.offsetWidth; /* Animation neu starten */
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms);
  }

  /* ======================================================================
     6. LOCALSTORAGE
     Einfach:
       App.store.save("key", daten);   const d = App.store.load("key", {});
     Mit Store-Objekt:
       const st = App.store.create("key", {
         defaults: {...},          Rückgabe, wenn nichts oder Defektes gespeichert ist
         validate: d => true,      prüft die geladenen (decodierten) Daten
         encode: d => kompakt,     vor dem Speichern
         decode: kompakt => d,     nach dem Laden
         daily: true,              Daten gelten nur für den heutigen Tag (Wechsel 3:00 Uhr)
         onFull: e => true|false   bei vollem Speicher kürzen, true = erneut versuchen
       });
       const d = st.load();  st.save(d);  st.remove();
     Unlesbare Daten werden vor dem Ersetzen unter "<key>.defekt" aufbewahrt.
     Ältere Sicherungen werden nie überschrieben (dann "<key>.defekt2" usw.).
     Klappt das nicht, wird für diesen Schlüssel nicht gespeichert.
     st.remove() löscht die Daten samt allen Sicherungen.
     st.watch(() => ...) meldet Änderungen aus anderen Tabs: dort neu laden und zeichnen.
     Es gibt keine Versionen. Ohne daily wird das Format unverändert gespeichert.
     Es gibt keine Migration: Wer das Format ändert, nimmt einen neuen Schlüsselnamen
     (ohne Versionsnummer im Namen). Alter Fortschritt darf verschwinden.
     ====================================================================== */
  const store = {
    ok: true,

    save(key, data, opts) {
      try {
        localStorage.setItem(key, JSON.stringify(data));
        store.ok = true;
        return true;
      } catch (e) {
        if (opts && typeof opts.onFull === "function" && opts.onFull(e)) {
          return store.save(key, data, { onFull: null });
        }
        store.ok = false;
        return false;
      }
    },

    load(key, fallback, opts) {
      if (fallback === undefined) fallback = null;
      let raw = null;
      try { raw = localStorage.getItem(key); } catch (e) { return fallback; }
      if (raw == null) return fallback;
      try {
        const d = JSON.parse(raw);
        if (opts && typeof opts.validate === "function" && !opts.validate(d)) return fallback;
        return d;
      } catch (e) { return fallback; }
    },

    remove(key) {
      try { localStorage.removeItem(key); return true; } catch (e) { return false; }
    },

    /* Testet beim Start, ob Speichern möglich ist (setzt store.ok) */
    check() {
      try {
        localStorage.setItem("__test__", "1");
        localStorage.removeItem("__test__");
        store.ok = true;
      } catch (e) { store.ok = false; }
      return store.ok;
    },

    status() { return store.ok ? TEXT.storageOk : TEXT.storageFail; },

    create(key, opts) {
      opts = opts || {};
      const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
      const wrap = data => opts.daily ? { _day: dayKey(), data } : data;
      let blocked = false;   /* true: Original nicht gesichert, also nicht überschreiben */
      const BACKUPS = [".defekt", ".defekt2", ".defekt3", ".defekt4", ".defekt5"].map(s => key + s);
      function keepBroken(raw) {
        try {
          /* schon gesichert? Sonst der erste freie Platz. Alles belegt: nicht speichern. */
          if (!BACKUPS.some(k => localStorage.getItem(k) === raw)) {
            const free = BACKUPS.find(k => localStorage.getItem(k) === null);
            if (free) localStorage.setItem(free, raw);
            else blocked = true;
          }
        } catch (e) { blocked = true; }
        if (blocked) store.ok = false;
        if (document.body) toast(blocked ? TEXT.brokenBlocked : TEXT.brokenKept, "warn", 6000);
      }
      return {
        load() {
          blocked = false;
          let raw = null;
          try { raw = localStorage.getItem(key); } catch (e) { return clone(opts.defaults); }
          if (raw == null) return clone(opts.defaults);
          try {
            let d = JSON.parse(raw);
            if (opts.daily) {
              if (!d || typeof d._day !== "string") throw new Error("Format");
              if (d._day !== dayKey()) return clone(opts.defaults);
              d = d.data;
            }
            if (typeof opts.decode === "function") d = opts.decode(d);
            if (typeof opts.validate === "function" && !opts.validate(d)) throw new Error("Format");
            return d;
          } catch (e) {
            keepBroken(raw);
            return clone(opts.defaults);
          }
        },
        save(data) {
          if (blocked) { store.ok = false; return false; }
          let p = data;
          try { if (typeof opts.encode === "function") p = opts.encode(data); }
          catch (e) { store.ok = false; return false; }
          return store.save(key, wrap(p), opts);
        },
        remove() { blocked = false; BACKUPS.forEach(store.remove); return store.remove(key); },
        /* Anderer Tab hat gespeichert oder gelöscht (auch: Seite kommt aus dem Zurück-Cache) */
        watch(fn) {
          const changed = () => {
            disarm();   /* eine offene Sicherheitsabfrage könnte sonst einen anderen Eintrag treffen */
            const typed = [...document.querySelectorAll("#app input[type=text]")].map(i => [i.id, i.value]);
            fn();
            typed.forEach(([id, v]) => { const i = id && document.getElementById(id); if (i) i.value = v; });
          };
          window.addEventListener("storage", e => { if (e.key === key || e.key === null) changed(); });
          window.addEventListener("pageshow", e => { if (e.persisted) changed(); });
        }
      };
    }
  };

  /* Tageswechsel: App.onNewDay(tag => { ... }) – prüft alle 15 s und beim Zurückkehren in den Tab */
  const dayCbs = [];
  let lastDay = dayKey();
  function checkDay() {
    const d = dayKey();
    if (d !== lastDay) { lastDay = d; dayCbs.slice().forEach(f => f(d)); }
  }
  setInterval(checkDay, CFG.dayCheckMs);
  const onNewDay = fn => { dayCbs.push(fn); };

  /* ======================================================================
     7. SICHERHEITSABFRAGE "ZWEIMAL TIPPEN"
     Buttons mit data-confirm: erster Tipp ändert den Text, zweiter Tipp
     innerhalb von confirmMs führt die Aktion aus. Der Inhalt (auch <small>)
     wird danach wiederhergestellt.
     ====================================================================== */
  let armedEl = null, armedT = null, armedAt = 0, armedHtml = "";
  function restore(el) {
    el.innerHTML = armedHtml;
    el.classList.remove("armed");
  }
  function disarm() {
    clearTimeout(armedT);
    if (armedEl && armedEl.isConnected) restore(armedEl);
    armedEl = null;
  }
  function confirmTap(el) {
    if (armedEl === el) {
      if (Date.now() - armedAt < CFG.confirmGuardMs) return false;
      clearTimeout(armedT);
      restore(el);
      armedEl = null;
      return true;
    }
    disarm();
    armedEl = el;
    armedAt = Date.now();
    armedHtml = el.innerHTML;
    if (el.classList.contains("icon")) {   /* kleiner Knopf: kein Platz für Text */
      el.classList.add("armed");
      el.innerHTML = icon("warning");
      toast(TEXT.confirm, "warn", CFG.confirmMs);
    } else {
      el.textContent = TEXT.confirm;
    }
    armedT = setTimeout(disarm, CFG.confirmMs);
    return false;
  }

  /* ======================================================================
     8. KLICK- UND SUBMIT-HANDLER
     Buttons tragen data-a="aktion" (und optional data-i="index").
       App.on((aktion, element, index, event) => { ... });
     Gibt dein Handler true zurück, wird die eingebaute Aktion
     (menu, rules, closerules, player-del, store-N) übersprungen.
     ====================================================================== */
  const handlers = [];
  const on = fn => { handlers.push(fn); };

  document.addEventListener("click", e => {
    if (!e.isTrusted) return;
    const c = e.target.closest("button, a.item, a.tile, a.btn, [data-a]");
    if (!c || c.disabled) return;
    /* erster Tipp einer Sicherheitsabfrage: Warnmuster */
    haptic(c.hasAttribute("data-confirm") && armedEl !== c ? "warn" : "tap");
  }, true);

  let leaving = false;   /* während etwas ausblendet, keine weiteren Aktionen */

  document.addEventListener("click", e => {
    if (leaving) return;
    const el = e.target.closest("[data-a]");
    if (!el) { disarm(); return; }
    if (el.hasAttribute("data-confirm")) {
      if (!confirmTap(el)) return;
    } else {
      disarm();
    }
    const a = el.dataset.a, i = Number(el.dataset.i);
    let handled = false;
    const run = () => {
      handlers.forEach(fn => { if (fn(a, el, i, e) === true) handled = true; });
      if (!handled) builtin(a, el);
    };
    const box = el.dataset.leave && el.closest(el.dataset.leave);
    if (!box) return run();
    /* Löschen: erst ausblenden, dann entfernen */
    leaving = true;
    box.classList.add("app-out");
    setTimeout(() => { leaving = false; if (box.isConnected) run(); }, 200);
  });

  let enterPressed = false;
  document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "nameInput") enterPressed = true; });
  document.addEventListener("pointerdown", () => { enterPressed = false; });

  /* Spieler hinzufügen (Formular aus ui.playerCard) */
  document.addEventListener("submit", e => {
    if (e.target.id !== "addForm") return;
    e.preventDefault();
    const o = activePlayers;
    if (!o) return;
    const inp = document.getElementById("nameInput");
    const viaEnter = enterPressed;
    enterPressed = false;
    const name = inp.value.trim();
    if (!name) return;
    const names = o.players.map(p => (typeof p === "string" ? p : p.name).toLowerCase());
    if (names.indexOf(name.toLowerCase()) > -1) return toast(TEXT.msg.nameExists);
    const max = o.max || CFG.maxPlayers;
    if (names.length >= max) return toast(TEXT.msg.maxPlayers(max));
    if (typeof o.onAdd === "function") o.onAdd(name);
    refresh();
    const again = document.getElementById("nameInput");
    /* Enter: weitere Namen tippen. Knopf angetippt: Tastatur bleibt zu. */
    if (again && viaEnter && names.length + 1 < max) again.focus();
    else if (document.activeElement) document.activeElement.blur();
  });

  function builtin(a, el) {
    if (a === "rules") go("rules");
    else if (a === "closerules") go(prevScreen || homeScreen);
    else if (a === "menu") go(homeScreen);
    else if (a === "player-del") {
      if (activePlayers && typeof activePlayers.onDelete === "function") {
        activePlayers.onDelete(Number(el.dataset.i));
        refresh();
      }
    } else if (a.indexOf("store-") === 0) {
      const it = storageRuns[Number(a.slice(6))];
      if (it) {
        if (typeof it.run === "function") it.run();
        if (it.msg) toast(it.msg);
        refresh();
      }
    }
  }

  /* ======================================================================
     9. SCREENS
       App.screens({ home: fn, rules: fn, play: fn }, { home: "home" });
       App.go("play");        wechselt, scrollt nach oben
       App.refresh();         zeichnet den aktuellen Screen neu (ohne Scrollen)
       App.screen             Name des aktuellen Screens
     Eingebaute Aktionen: "menu" -> Startscreen, "rules" -> Screen "rules"
     (merkt sich, woher), "closerules" -> zurück dorthin.
     Die Zurück-Taste des Handys führt eine Ebene zurück: Sie drückt den
     Zurück-Button (oben) bzw. "Menü" des aktuellen Screens.
     ====================================================================== */
  let screenMap = {}, currentScreen = null, prevScreen = null, homeScreen = "home", keepScroll = false;
  let activePlayers = null;
  const storageRuns = [];

  function screens(map, o) {
    screenMap = map || {};
    homeScreen = (o && o.home) || "home";
    if (!currentScreen) currentScreen = homeScreen;
    if (history.state && history.state.app) history.replaceState(null, "");   /* Rest vom Neuladen */
  }
  function draw() {
    activePlayers = null;
    storageRuns.length = 0;
    const fn = screenMap[currentScreen];
    if (typeof fn === "function") fn();
  }
  function go(name) {
    if (!screenMap[name]) return;
    if (name === "rules" && currentScreen !== "rules") prevScreen = currentScreen;
    currentScreen = name;
    draw();
    syncHistory();
  }
  /* Solange man nicht auf dem Startscreen ist, gibt es genau einen zusätzlichen Verlaufseintrag */
  let ignorePop = false;
  function syncHistory() {
    if (ignorePop) return;
    const deep = currentScreen !== homeScreen;
    const guarded = !!(history.state && history.state.app);
    if (deep && !guarded) history.pushState({ app: 1 }, "");
    else if (!deep && guarded) { ignorePop = true; history.back(); }
  }
  window.addEventListener("popstate", () => {
    if (ignorePop) { ignorePop = false; syncHistory(); return; }
    if (currentScreen === homeScreen) return;
    const app = document.getElementById("app");
    const btn = app.querySelector(".back[data-a]") || app.querySelector('[data-a="menu"]');
    if (btn) btn.click(); else go(homeScreen);
    syncHistory();
  });
  function refresh() {
    keepScroll = true;
    try { draw(); } finally { keepScroll = false; }
  }

  /* ---------- Animationen (für alle Seiten gleich) ---------- */
  /* Neuer Screen: Blöcke erscheinen kurz nacheinander */
  function enter(app) {
    const blocks = [];
    [...app.children].forEach(el => blocks.push(...(el.matches(".section, .grid") ? el.children : [el])));
    blocks.forEach((el, n) => {
      if (el.matches(".secret")) return;   /* hat eine eigene Animation */
      el.style.animationDelay = Math.min(n, 8) * 40 + "ms";
      el.classList.add("app-in");
    });
  }
  /* Gleicher Screen: nur Neues einblenden, geänderte Zahlen und Schalter bewegen */
  const keysOf = app => {
    const seen = {};
    return [...app.querySelectorAll(".card, .player, .rank")].map((el, n) => {
      const name = el.querySelector(".pname, .cname, h2");
      const key = el.classList[0] + "|" + (name ? name.textContent.replace(/\(\d+\)/, "") : n);
      seen[key] = (seen[key] || 0) + 1;
      return { el, key: key + "|" + seen[key] };
    });
  };
  const numbers = app => [...app.querySelectorAll(".val, .pts, .rank-total")];
  const snapshot = app => ({
    keys: new Set(keysOf(app).map(x => x.key)),
    numbers: numbers(app).map(el => el.textContent)
  });
  function animateChanges(app, before) {
    keysOf(app).forEach(x => { if (!before.keys.has(x.key)) x.el.classList.add("app-in"); });
    const nums = numbers(app);
    if (nums.length === before.numbers.length)
      nums.forEach((el, n) => { if (el.textContent !== before.numbers[n]) { void el.offsetWidth; el.classList.add("app-bump"); } });
  }

  /* ---------- Sanftes Neuzeichnen ----------
     App.patch(element, html) gleicht den Inhalt an, statt ihn zu ersetzen. Unveränderte Elemente
     bleiben bestehen (kein Flackern, Übergänge laufen, Fokus bleibt).
     data-keep: Inhalt füllt die Seite selbst, er bleibt unangetastet.
     Listener auf solchen Elementen als el.oninput = ... setzen, sonst werden sie doppelt. */
  /* Name eines Blocks: nur seine eigene Überschrift; Zahlen darin (Anzahl, Prozent) zählen nicht */
  const nameOf = n => {
    if (n.matches(".player, .rank")) return (n.querySelector(".pname") || {}).textContent || "";
    const h = n.querySelector(":scope > h2");
    return h ? h.textContent.replace(/\d+/g, "") : (n.querySelector(":scope > .cname") || {}).textContent || "";
  };
  const idOf = n => n.nodeType !== 1 ? "#" + n.nodeType : [n.tagName, n.id, [...n.classList].find(c => !c.startsWith("app-")), nameOf(n)].join("|");
  function morph(from, to) {
    if (from.nodeType !== 1) {
      if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
      return;
    }
    [...from.attributes].forEach(a => { if (!to.hasAttribute(a.name)) from.removeAttribute(a.name); });
    [...to.attributes].forEach(a => { if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value); });
    if (!from.hasAttribute("data-keep")) morphChildren(from, to);
    /* Eingaben verhalten sich wie neu gezeichnet */
    if (from.tagName === "INPUT" && from.type !== "file") from.value = to.getAttribute("value") || "";
  }
  function morphChildren(from, to) {
    const old = [...from.childNodes];
    [...to.childNodes].forEach((next, n) => {
      let i = old.findIndex(o => idOf(o) === idOf(next));
      const node = i < 0 ? next : old.splice(i, 1)[0];
      if (node !== next) morph(node, next);
      if (from.childNodes[n] !== node) from.insertBefore(node, from.childNodes[n] || null);
    });
    old.forEach(o => o.remove());
  }
  function patch(el, html) {
    const t = el.cloneNode(false);
    t.innerHTML = html;
    morphChildren(el, t);
  }

  /* Schreibt HTML nach #app. Die Höhe der unteren Leiste wird automatisch erkannt. */
  function render(html, opts) {
    opts = opts || {};
    const app = document.getElementById("app");
    disarm();
    app.className = html.indexOf('class="bottom" data-tall') > -1 ? "has-bar-tall"
      : html.indexOf('class="bottom"') > -1 ? "has-bar" : "";
    const active = document.activeElement;
    /* Fokus nur bei Tastaturbedienung nachführen; so öffnet sich nie von selbst die Tastatur */
    const byKeys = !!active && active !== document.body && active.tagName !== "INPUT" && active.matches(":focus-visible");
    const before = keepScroll ? snapshot(app) : null;
    if (before) patch(app, html);   /* gleicher Screen: nur Geändertes anfassen */
    else app.innerHTML = html;
    if (before) animateChanges(app, before);
    else enter(app);
    if (byKeys) {
      const same = before && active.dataset.a && [...app.querySelectorAll("[data-a]")]
        .find(el => el.dataset.a === active.dataset.a && el.dataset.i === active.dataset.i);
      const target = same || app.querySelector("button, a[href]");
      if (target) target.focus({ preventScroll: true });
    }
    if (!keepScroll && opts.top !== false) window.scrollTo(0, 0);
    return app;
  }

  /* ======================================================================
     10. TON, VIBRATION, DISPLAY-SPERRE
     App.audio.unlock()  wird beim ersten Tipp/Tastendruck automatisch aufgerufen;
                         ein manueller Aufruf ist nicht nötig, aber harmlos
     App.audio.beep(880, 0.7, 0.5)   Frequenz Hz, Dauer s, Lautstärke; funktioniert danach
     App.vibrate(500)
     App.audio.context()             gemeinsamer AudioContext für eigene Klänge und Mikrofon
     App.wake.on() / App.wake.off()  Display bleibt an, solange on
     ====================================================================== */
  let audioCtx = null;
  function getCtx() {
    if (audioCtx && audioCtx.state === "closed") audioCtx = null;
    if (!audioCtx) { try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) {
      try { audioCtx = new AC(audio.latencyHint ? { latencyHint: audio.latencyHint } : undefined); }
      catch (e) { audioCtx = new AC(); }
    } } catch (e) {} }
    return audioCtx;
  }
  /* iOS: Ton auch im Stumm-Modus */
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
  const audio = {
    /* vor dem ersten Tipp setzen, z. B. "playback" (größerer Puffer, weniger Knacken) */
    latencyHint: null,
    /* der eine gemeinsame AudioContext aller Seiten (null, wenn nicht unterstützt). Nie schließen! */
    context: getCtx,
    unlock() {
      try {
        const ctx = getCtx(); if (!ctx) return;
        if (ctx.state !== "running") { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
        const buffer = ctx.createBuffer(1, 1, 22050); const source = ctx.createBufferSource();
        source.buffer = buffer; source.connect(ctx.destination); source.start(0);
      } catch (e) {}
    },
    beep(freq, dur, vol) {
      try {
        const ctx = getCtx(); if (!ctx) return;
        freq = freq || 880; dur = dur || 0.7; vol = vol == null ? 0.5 : Math.min(1, vol);
        if (vol <= 0) return;
        const play = () => {
          const t0 = ctx.currentTime, osc = ctx.createOscillator(), gain = ctx.createGain();
          const att = Math.min(0.05, dur / 4), rel = Math.min(0.2, dur / 2);
          osc.type = "sine"; osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.0001, t0); gain.gain.exponentialRampToValueAtTime(vol, t0 + att);
          gain.gain.setValueAtTime(vol, t0 + Math.max(att, dur - rel)); gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          osc.connect(gain); gain.connect(ctx.destination); osc.start(t0); osc.stop(t0 + dur + 0.02);
        };
        if (ctx.state === "running") play(); else { const p = ctx.resume(); if (p && p.then) p.then(play).catch(() => {}); else play(); }
      } catch (e) {}
    }
  };
  const UNLOCK_EVENTS = ["pointerdown", "touchend", "click", "keydown"];
  function autoUnlock() { audio.unlock(); if (audioCtx && audioCtx.state === "running") UNLOCK_EVENTS.forEach(ev => document.removeEventListener(ev, autoUnlock, true)); }
  UNLOCK_EVENTS.forEach(ev => document.addEventListener(ev, autoUnlock, { capture: true, passive: true }));
  const vibrate = ms => { try { if (navigator.vibrate) navigator.vibrate(ms || 500); } catch (e) {} };

  /* Einheitliche Vibrationen: App.haptic("tap" | "warn" | "alarm"). Jeder Tipp auf ein
     Bedienelement vibriert automatisch; Seiten rufen nur Gesten und Signale selbst auf. */
  const HAPTIC = { tap: 10, warn: [10, 60, 10], alarm: 500 };
  const haptic = kind => vibrate(HAPTIC[kind || "tap"]);

  let wakeLock = null, wakePending = false, wakeWanted = false;
  async function requestWake() {
    if (!wakeWanted || !("wakeLock" in navigator) || wakeLock || wakePending || document.hidden) return;
    wakePending = true;
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (!wakeWanted) {   /* während der Anforderung wieder abgeschaltet */
        wakePending = false;
        await lock.release();
        requestWake();     /* falls inzwischen erneut eingeschaltet */
        return;
      }
      wakeLock = lock;
      lock.addEventListener("release", () => {
        if (wakeLock !== lock) return;   /* absichtlich freigegeben */
        wakeLock = null;                 /* vom System freigegeben -> neu anfordern */
        requestWake();
      });
    } catch (e) {}
    wakePending = false;
  }
  const wake = {
    on() { wakeWanted = true; requestWake(); },
    off() {
      wakeWanted = false;
      try { if (wakeLock) { const l = wakeLock; wakeLock = null; l.release(); } } catch (e) {}
    }
  };

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      checkDay(); requestWake();
      try { if (audioCtx && audioCtx.state !== "running" && audioCtx.state !== "closed") { const p = audioCtx.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
    }
  });

  /* Mikrofon: const mic = App.mic({ fftSize, onStart(analyser, buffer, sampleRate), onStop() });
     mic.start(), mic.stop(), mic.running. Stoppt selbst, wenn die Seite verlassen wird. */
  function createMic(o) {
    let starting = false, running = false, stream = null, source = null;
    function release() {
      try { if (source) source.disconnect(); } catch (e) {}
      try { if (stream) stream.getTracks().forEach(t => t.stop()); } catch (e) {}
      source = stream = null;
    }
    const mic = {
      get running() { return running; },
      async start() {
        if (starting || running) return;
        const ctx = getCtx();
        if (!ctx || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          toast(TEXT.micUnsupported, "warn", 5000);
          return;
        }
        starting = true;   /* verhindert einen zweiten Stream, solange die Freigabe offen ist */
        try {
          if (ctx.state !== "running") await ctx.resume();
          stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
          });
          if (document.hidden) { release(); return; }
          source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = o.fftSize;
          source.connect(analyser);
          running = true;
          wake.on();
          o.onStart(analyser, new Float32Array(o.fftSize), ctx.sampleRate);
          /* Mikrofon abgezogen oder Freigabe entzogen: Messung beenden */
          const own = stream;
          const lost = () => {
            if (stream !== own || !running) return;
            mic.stop();
            toast(TEXT.micLost, "warn", 5000);
          };
          own.getTracks().forEach(t => t.addEventListener("ended", lost));
          if (own.getTracks().some(t => t.readyState === "ended")) lost();
        } catch (e) {
          release();
          toast(TEXT.micDenied, "warn", 5000);
        } finally {
          starting = false;
        }
      },
      stop() {
        if (!running) return;
        running = false;
        release();
        wake.off();
        o.onStop();
      }
    };
    document.addEventListener("visibilitychange", () => { if (document.hidden) mic.stop(); });
    return mic;
  }

  /* ======================================================================
     11. BAUSTEINE (liefern HTML-Strings)
     Alle Texte werden maskiert. Fett schreibst du als **Text**.
     Ausnahme: card(), bottom(), warnbox() und okbox() erwarten fertiges HTML
     (zusammengesetzt aus diesen Bausteinen).
     ====================================================================== */
  const ui = {
    /* Button. opts: action, href, kind ("ghost"|"ok"|"bad"), block, big, disabled,
       sub (Zusatztext in derselben Zeile), subLine (Zusatztext in neuer Zeile),
       i, confirm, grow, grow2, cls */
    btn(label, opts) {
      opts = opts || {};
      const cls = ["btn", opts.kind || "", opts.block ? "block" : "", opts.big ? "big" : "",
        opts.grow ? "grow" : "", opts.grow2 ? "grow2" : "", opts.cls || ""].filter(Boolean).join(" ");
      const inner = esc(label) + (opts.sub ? (opts.subLine ? "<br>" : " ") + `<small>${esc(opts.sub)}</small>` : "");
      if (opts.href) return `<a class="${cls}" href="${escHtml(opts.href)}">${inner}</a>`;
      return `<button class="${cls}" data-a="${escHtml(opts.action || "")}"` +
        (opts.i != null ? ` data-i="${escHtml(opts.i)}"` : "") +
        (opts.confirm ? " data-confirm" : "") +
        (opts.leave ? ` data-leave="${escHtml(opts.leave)}"` : "") +
        (opts.disabled ? " disabled" : "") + `>${inner}</button>`;
    },

    /* Kopfzeile. extra: [{label, action | href}] nach dem Home- bzw. Menü-Button.
       opts:
         { menu:true }   Regel 2: "Menü" (Pfeil-Icon) als erster Button, KEIN Home-Button
                         (für laufende Spiele und Übungen)
         { home:false }  ohne Home-Button
         { confirm:true } "Menü" braucht zweimal Tippen
         { info:true }   "Info" (Buch-Icon) als letzter Button */
    topbar(extra, opts) {
      opts = opts || {};
      const list = [];
      if (opts.menu) list.push({ label: arrow(TEXT.menu), action: "menu", confirm: opts.confirm });
      else if (opts.home !== false) list.push({ label: TEXT.home, href: CFG.homeUrl });
      (extra || []).forEach(b => list.push(b));
      if (opts.info) list.push({ label: TEXT.info, action: "rules" });
      return `<div class="row topbar">${list.map(b =>
        ui.btn(b.label, { kind: "ghost", grow: true, href: b.href, action: b.action, confirm: b.confirm })).join("")}</div>`;
    },

    /* Titel mit Verlauf. size: "" (34px) oder "md" (28px) */
    header(title, sub, size) {
      return `<header><div class="logo ${size || ""}">${esc(title)}</div>` +
        (sub ? `<div class="sub">${esc(sub)}</div>` : "") + `</header>`;
    },

    /* Regel 1: Ghost-Button "Zurück" mit Pfeil-Icon (sieht aus wie die anderen Buttons), eine Ebene zurück.
       label ist optional, Standard "Zurück". Das Pfeil-Icon wird bei Bedarf ergänzt. */
    back(action, label) {
      return `<button class="back" data-a="${escHtml(action || "menu")}">${esc(arrow(label || TEXT.back))}</button>`;
    },

    /* Regel 3: Schritt zurück in der unteren Leiste (Ghost-Button).
       label: Verb oder Ziel ohne Pfeil, z. B. "Vorherige Übung". Ohne Label: "Vorherige" (mit Pfeil-Icon).
       opts wie bei ui.btn (action, grow, grow2, confirm, disabled ...).
       Standardaktion ist "prev". */
    stepBack(label, opts) {
      opts = Object.assign({ action: "prev", kind: "ghost" }, opts || {});
      return ui.btn(arrow(label || TEXT.prev), opts);
    },

    /* Karte mit kleiner grauer Überschrift. inner ist fertiges HTML. */
    card(title, inner, cls) {
      return `<div class="card ${cls || ""}">${title ? `<h2>${esc(title)}</h2>` : ""}${inner}</div>`;
    },

    hint(text, cls) { return `<div class="hint ${cls || ""}">${esc(text)}</div>`; },
    empty(text) { return `<div class="empty">${esc(text)}</div>`; },
    warnbox(html) { return `<div class="warnbox">${html}</div>`; },
    /* center: true -> zentriert und fett */
    okbox(html, center) { return `<div class="okbox ${center ? "center" : ""}">${html}</div>`; },
    chip(text, cls) { return `<span class="chip ${cls || ""}">${esc(text)}</span>`; },
    /* cls: "inline dealer", "inline start", "small" */
    tag(text, cls) { return `<span class="tag ${cls || ""}">${esc(text)}</span>`; },
    avatar(name, cls) {
      return `<div class="avatar ${cls || ""}">${escHtml((Array.from(String(name))[0] || "").toUpperCase())}</div>`;
    },

    /* Warnbox, wenn eine Datendatei fehlt oder leer ist. Gibt "" zurück, wenn alles da ist. */
    missingFile(file, ok) {
      return ok ? "" : ui.warnbox(`${icon("warning")} Die Datei <b>${esc(file)}</b> wurde nicht gefunden oder ist leer. ` +
        `Lege sie in denselben Ordner wie diese Seite.`);
    },

    /* Fortschrittspunkte.
       done: Anzahl (die ersten n sind gefüllt) ODER Liste mit true/false
       current: Index des aktuellen Punktes (orange), optional
       Ab 12 Punkten automatisch klein und umbrechend. */
    progress(total, done, current) {
      const dots = Array.from({ length: total }, (_, i) => {
        const d = Array.isArray(done) ? !!done[i] : i < done;
        return `<i class="${d ? "d" : i === current ? "now" : ""}"></i>`;
      }).join("");
      return `<div class="progress ${total > 12 ? "small" : ""}">${dots}</div>`;
    },

    /* Feste untere Leiste. inner ist fertiges HTML.
       layout: "col" (Buttons untereinander, höhere Leiste) | "cols" (nebeneinander) | leer (ein Button)
       Schritt zurück darin: ui.stepBack("Vorherige Übung") (Regel 3). */
    bottom(inner, layout) {
      return `<div class="bottom"${layout === "col" ? " data-tall" : ""}>` +
        `<div class="inner ${layout || ""}">${inner}</div></div>`;
    },

    /* Zahl ändern. o: { action | dec + inc, data:{f:"bids", r:1}, mini:true, label:"Ansage" }
       Mit action wird zusätzlich data-d="-1" bzw. "1" gesetzt. */
    stepper(value, o) {
      o = o || {};
      const extra = Object.keys(o.data || {}).map(k => ` data-${escHtml(k)}="${escHtml(o.data[k])}"`).join("");
      const btn = (act, d, sign, lbl) =>
        `<button class="icon" data-a="${escHtml(act)}"${o.action ? ` data-d="${d}"` : ""}${extra} aria-label="${lbl}">${sign}</button>`;
      const core = `<div class="stepper">${btn(o.action || o.dec, -1, icon("minus"), "Weniger")}` +
        `<div class="val">${esc(value)}</div>${btn(o.action || o.inc, 1, icon("plus"), "Mehr")}</div>`;
      return o.mini ? `<div class="mstep">${o.label ? `<div class="lbl">${esc(o.label)}</div>` : ""}${core}</div>` : core;
    },

    /* Einstellungsbereich.
       items: [
         { type:"switch",  title, desc, on, action, label },
         { type:"stepper", title, desc, value, dec:"aktion", inc:"aktion" }
       ] */
    settings(items, title) {
      const rows = items.map(it => {
        const head = `<div><b>${esc(it.title)}</b>${it.desc ? `<span>${esc(it.desc)}</span>` : ""}</div>`;
        if (it.type === "stepper") {
          return `<div class="setting">${head}${ui.stepper(it.value, { dec: it.dec, inc: it.inc })}</div>`;
        }
        return `<div class="setting">${head}
          <button class="switch ${it.on ? "on" : ""}" data-a="${escHtml(it.action)}" role="switch"
            aria-checked="${!!it.on}" aria-label="${escHtml(it.label || it.title)}"></button></div>`;
      }).join("");
      return ui.card(title || TEXT.settingsTitle, rows);
    },

    /* Speicherbereich: Ghost-Buttons mit Zweimal-Tippen und Statushinweis.
       items: [{ kind, run, label?, action? }]
         kind:  "clearAll" | "resetPoints" | "resetRecord" | "resetDay"
                (legt Beschriftung und Toast fest)
         run:   Funktion, die nach der Bestätigung läuft. Danach zeigt App den Toast
                und zeichnet den Screen neu.
         action: statt run eine eigene Aktion für App.on() (kommt erst nach Bestätigung an) */
    storageCard(items, title) {
      const btns = items.map(it => {
        const k = STORAGE_KINDS[it.kind] || {};
        let action = it.action;
        if (!action) {
          storageRuns.push({ run: it.run, msg: k.msg });
          action = "store-" + (storageRuns.length - 1);
        }
        return ui.btn(it.label || k.label || "", { kind: "ghost", grow: true, action, confirm: true });
      }).join("");
      return ui.card(title || TEXT.storageTitle,
        `<div class="row">${btns}</div>${ui.hint((store.ok ? ":save: " : ":warning: ") + store.status(), store.ok ? "" : "warn")}`);
    },

    /* Spielerkarte mit Eingabe, Liste, Löschen, Prüfungen.
       o: {
         players: ["Anna", ...] oder [{name, points}],
         onAdd: name => {...}, onDelete: index => {...},   (Speichern machst du dort)
         points: true       zeigt Punkte ("PKT")
         locked: true       "· gesperrt", keine Eingabe, kein Löschen
         min, max           Standard 3 und 20 (max gilt für Hinzufügen)
         hint: "Text"       kleiner Hinweis unter der Liste
       }
       Name doppelt, leer und Höchstzahl prüft common.js selbst.
       Die Mindestzahl prüfst du vor dem Start mit App.checkPlayers(n, min, max). */
    playerCard(o) {
      activePlayers = o;
      const n = o.players.length;
      const rows = n ? o.players.map((p, i) => {
        const name = typeof p === "string" ? p : p.name;
        const pts = o.points ? `<div class="pts">${esc((p && p.points) || 0)}<small>PKT</small></div>` : "";
        const del = o.locked ? "" :
          `<button class="icon" data-a="player-del" data-leave=".player" data-i="${i}"${o.points && p.points ? " data-confirm" : ""} aria-label="Entfernen">${icon("close")}</button>`;
        return `<div class="player">${ui.avatar(name)}<div class="grow pname">${escHtml(name)}</div>${pts}${del}</div>`;
      }).join("") : "";
      const form = o.locked ? "" : ui.addForm("addForm", "nameInput", CFG.maxName);
      return ui.card(`${TEXT.playersTitle} (${n})${o.locked ? " · gesperrt" : ""}`,
        form + rows + (o.hint ? ui.hint(o.hint) : ""));
    },

    /* Eingabezeile "Name + Hinzufügen" (Submit behandelt die Seite bzw. common.js) */
    addForm(formId, inputId, maxLength) {
      return `<form class="row" id="${escHtml(formId)}" autocomplete="off">
          <div class="grow"><input type="text" id="${escHtml(inputId)}" placeholder="${escHtml(TEXT.namePlaceholder)}" maxlength="${maxLength}" enterkeyhint="${inputId === "nameInput" ? "next" : "done"}"></div>
          <button class="btn" type="submit">${esc(TEXT.add)}</button></form>`;
    },

    /* Startknöpfe eines Spiels. o: { running, sub, newAction } -> Aktionen "cont", "start" */
    startBox(o) {
      return `<div class="startbox">` + (o.running
        ? ui.btn(":play: Weiterspielen", { big: true, block: true, action: "cont", sub: o.sub }) +
          ui.btn("Neues Spiel", { kind: "ghost", block: true, action: o.newAction, confirm: true })
        : ui.btn(":play: Spiel starten", { big: true, block: true, action: "start" })) + `</div>`;
    },

    /* Karte "Letztes Ergebnis". ohne r keine Karte; r: { value, label, chips: [[text, cls]] } */
    lastResult(r) {
      return !r ? "" : ui.card("Letztes Ergebnis", `<div class="lastbig"><div class="num">${esc(r.value)}</div><div class="lbl">${esc(r.label)}</div></div>` +
          `<div class="chips">${r.chips.map(c => ui.chip(c[0], c[1])).join("")}</div>`);
    },

    /* "Zug zurück" (Aktion "undo") und "Neues Spiel" (Aktion "newgame") samt Speicherhinweis */
    gameButtons() {
      return `<div class="row">
          <button class="btn grow" id="undoBtn" data-a="undo"></button>
          <button class="btn ghost grow" id="newBtn" data-a="newgame">Neues Spiel</button>
        </div>
        <div class="hint" id="saveHint"></div>`;
    },
    updateGameButtons(undoCount, confirmNew) {
      const undo = document.getElementById("undoBtn");
      undo.innerHTML = esc(":undo: Zug zurück" + (undoCount > 0 ? " (" + undoCount + ")" : ""));
      undo.disabled = !(undoCount > 0);
      document.getElementById("newBtn").toggleAttribute("data-confirm", !!confirmNew);
      const hint = document.getElementById("saveHint");
      hint.textContent = store.status();
      hint.className = "hint" + (store.ok ? "" : " warn");
    },

    /* Ranking. rows: [{ name, total, gain?, sub? }] (Reihenfolge egal, wird sortiert)
       Gleichstand teilt sich den Platz. Platz 1 bekommt Gold.
       gain: Zahl -> grüne bzw. rote Pille. opts.hideZero: Pille bei 0 ausblenden. */
    ranking(rows, opts) {
      opts = opts || {};
      const sorted = rows.slice().sort((a, b) => b.total - a.total);
      let rank = 0, prev = null;
      return sorted.map((r, k) => {
        if (r.total !== prev) { rank = k + 1; prev = r.total; }
        const medal = rank <= 3 ? icon("medal-" + rank) : rank + ".";
        const hasGain = r.gain != null && !(opts.hideZero && r.gain === 0);
        return `<div class="rank ${rank === 1 ? "r1" : ""}" style="animation-delay:${k * 60}ms">
          <div class="rank-pos">${medal}</div>
          ${ui.avatar(r.name)}
          <div class="grow"><div class="pname">${escHtml(r.name)}</div>${r.sub ? `<div class="psub">${esc(r.sub)}</div>` : ""}</div>
          ${hasGain ? `<span class="gain ${r.gain < 0 ? "neg" : ""}">${esc(fmt.signed(r.gain))}</span>` : ""}
          <div class="rank-total">${esc(r.total)}</div></div>`;
      }).join("");
    },

    /* Info-/Regeln-Screen.
       o: { title (Standard "INFO"), sub:"So funktioniert …",
            sections:[{ h:"Idee", p:"Text mit **fett**", ul:["…"], ol:["…"] }] }
       "Zurück" (Regel 1) und "Verstanden" führen über "closerules" dorthin zurück,
       woher du kamst. */
    rules(o) {
      const sec = o.sections.map(s => `<h3>${esc(s.h)}</h3>` +
        (s.p ? `<p>${rich(s.p)}</p>` : "") +
        (s.ul ? `<ul>${s.ul.map(x => `<li>${rich(x)}</li>`).join("")}</ul>` : "") +
        (s.ol ? `<ol>${s.ol.map(x => `<li>${rich(x)}</li>`).join("")}</ol>` : "")).join("");
      return ui.back("closerules") +
        ui.header(o.title || TEXT.rulesTitle, o.sub, "md") +
        `<div class="card rules">${sec}</div>` +
        ui.btn(TEXT.understood, { block: true, action: "closerules" });
    },

    /* Eintrag für Startseite und Hubs. it: {titel, text, icon, url, tag} */
    item(it, i) {
      const ic = it.icon || "game";
      return `<a class="item" href="${escHtml(it.url)}" style="animation-delay:${i * 60}ms">
        <div class="item-icon">${hasIcon(ic) ? icon(ic) : escHtml(ic)}</div>
        <div class="info">
          <div class="title">${esc(it.titel)}</div>
          <div class="text">${esc(it.text || "")}</div>
          ${it.tag ? `<span class="tag small">${esc(it.tag)}</span>` : ""}
        </div></a>`;
    },

    /* Abschnitt mit Zähler. Leere Liste zeigt die gestrichelte Karte. */
    section(name, items, emptyText) {
      return `<div class="section">
        <div class="section-head"><h2>${esc(name)}</h2><span class="count">${items.length}</span></div>
        ${items.length ? items.map(ui.item).join("")
          : `<div class="item soon"><div class="item-icon">${icon("construction")}</div><div class="info"><div class="title">${esc(emptyText || "")}</div></div></div>`}
      </div>`;
    }
  };

  /* ======================================================================
     Öffentliche Schnittstelle
     ====================================================================== */
  window.App = {
    text: TEXT,
    fmt, note, esc, escHtml, icon, shuffle, shuffleInPlace, isFilled, checkPlayers,
    toast, store, onNewDay,
    on,
    screens, go, refresh, render,
    get screen() { return currentScreen; },
    audio, vibrate, haptic, patch, wake, mic: createMic, logo,
    ui
  };
})();
