const { ipcRenderer } = require("electron");
window.print = function () {
  ipcRenderer.send("pablox-print");
};
window.addEventListener("contextmenu", function (e) { e.preventDefault(); });

/* quiet update check + open links in the system browser */
window.pabloxUpdate = {
  check: function (url) {
    return ipcRenderer.invoke("pablox-check-update", url);
  }
};
window.pabloxOpen = function (url) {
  ipcRenderer.send("pablox-open-external", url);
};
