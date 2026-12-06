const { app, BrowserWindow, Menu, ipcMain, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const https = require("https");

app.setAppUserModelId("com.pablox.scan");

/* ------------------------------------------------------------------
   PABLOX Scan keeps its data in its own folder, separate from
   PABLOX Cashier. Nothing is imported from the cashier app.
   ------------------------------------------------------------------ */
function pinDataFolder() {
  const appData = app.getPath("appData");
  const target = path.join(appData, "PABLOX Scan");
  try {
    fs.mkdirSync(target, { recursive: true });
    app.setPath("userData", target);
  } catch (e) {}
}
pinDataFolder();

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 660,
    backgroundColor: "#08090d",
    title: "PABLOX Scan — كاشير بالباركود",
    icon: path.join(__dirname, "icon.ico"),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: false,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: false
    }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, "index.html"));
  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.on("closed", () => (win = null));
  if (process.env.PABLOX_SHOT) {
    win.webContents.once("did-finish-load", () => {
      setTimeout(async () => {
        try {
          const img = await win.webContents.capturePage();
          require("fs").writeFileSync(process.env.PABLOX_SHOT, img.toPNG());
          app.quit();
        } catch (e) {}
      }, 3500);
    });
  }
}

app.whenReady().then(createWindow);
app.on("activate", () => { if (!win) createWindow(); });
app.on("window-all-closed", () => app.quit());

/* quiet update check: main process fetches, so no CORS and no page blocking */
ipcMain.handle("pablox-check-update", function (ev, url) {
  return new Promise(function (resolve) {
    try {
      if (typeof url !== "string" || url.indexOf("https://") !== 0) return resolve(null);
      const req = https.get(url, { timeout: 5000 }, function (res) {
        if (res.statusCode !== 200) { res.resume(); return resolve(null); }
        let body = "";
        res.setEncoding("utf8");
        res.on("data", function (c) { body += c; if (body.length > 20000) req.destroy(); });
        res.on("end", function () {
          try { resolve(JSON.parse(body)); } catch (e) { resolve(null); }
        });
      });
      req.on("timeout", function () { req.destroy(); resolve(null); });
      req.on("error", function () { resolve(null); });
    } catch (e) { resolve(null); }
  });
});

ipcMain.on("pablox-open-external", function (ev, url) {
  try {
    if (typeof url === "string" && /^https:\/\//i.test(url)) shell.openExternal(url);
  } catch (e) {}
});

ipcMain.on("pablox-print", (ev) => {
  const wc = ev.sender;
  try {
    wc.print({ silent: false, printBackground: false, margins: { marginType: "none" } }, () => {});
  } catch (e) {
    try { wc.print({ silent: false }); } catch (e2) {}
  }
});
