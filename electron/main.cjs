const { app, BrowserWindow, dialog, shell } = require("electron");
const path = require("node:path");
const SITE = "https://casa-cuida-dos-recursos.lovable.app";

function createWindow() {
  const win = new BrowserWindow({
    width: 520,
    height: 860,
    minWidth: 380,
    minHeight: 600,
    title: "NexoCasa",
    icon: path.join(__dirname, "icon.png"),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.webContents.on("did-fail-load", (_event, code, _description, _url, isMainFrame) => {
    if (!isMainFrame || code === -3) return;
    void dialog.showMessageBox(win, {
      type: "warning",
      title: "NexoCasa",
      message: "Não foi possível abrir o NexoCasa.",
      detail: "Esta versão usa o site publicado. Confira sua conexão com a internet e tente novamente.",
      buttons: ["Tentar novamente", "Fechar"],
    }).then(({ response }) => response === 0 ? win.loadURL(SITE) : win.close());
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin === SITE) return;
    event.preventDefault();
    if (/^https?:/.test(url)) void shell.openExternal(url);
  });
  void win.loadURL(SITE);
}

app.on("web-contents-created", (_event, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
});
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(createWindow);
}