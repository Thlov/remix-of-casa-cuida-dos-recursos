const { app, BrowserWindow, dialog, nativeTheme, session, shell } = require("electron");
const path = require("node:path");

const DEFAULT_SITE = "https://nexocasa-thlov.nexocasa-thlov.workers.dev";

function resolveSite() {
  const raw = process.env.NEXOCASA_URL || DEFAULT_SITE;
  try {
    const url = new URL(raw);
    if (!/^https?:$/.test(url.protocol)) throw new Error("unsupported protocol");
    return url.toString().replace(/\/$/, "");
  } catch {
    return DEFAULT_SITE;
  }
}

const SITE = resolveSite();
const ORIGIN = new URL(SITE).origin;
let mainWindow = null;

function createWindow() {
  let offlineDialogOpen = false;
  const win = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 1024,
    minHeight: 720,
    title: "NexoCasa",
    icon: path.join(__dirname, "icon.png"),
    backgroundColor: "#0B1218",
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      spellcheck: false,
    },
  });

  mainWindow = win;
  win.setMenuBarVisibility(false);
  win.once("ready-to-show", () => win.show());

  win.webContents.on("did-fail-load", (_event, code, _description, _url, isMainFrame) => {
    if (!isMainFrame || code === -3 || offlineDialogOpen) return;
    offlineDialogOpen = true;
    void dialog
      .showMessageBox(win, {
        type: "warning",
        title: "NexoCasa",
        message: "Não foi possível abrir o NexoCasa.",
        detail: `Esta versão usa o site publicado (${SITE}). Confira sua conexão com a internet e tente novamente.`,
        buttons: ["Tentar novamente", "Abrir no navegador", "Fechar"],
        defaultId: 0,
        cancelId: 2,
      })
      .then(({ response }) => {
        if (response === 0) void win.loadURL(SITE);
        else if (response === 1) {
          void shell.openExternal(SITE);
          win.close();
        } else win.close();
      })
      .finally(() => {
        offlineDialogOpen = false;
      });
  });

  win.webContents.on("will-navigate", (event, url) => {
    try {
      if (new URL(url).origin === ORIGIN) return;
    } catch {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    if (/^https?:/.test(url)) void shell.openExternal(url);
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      if (new URL(url).origin === ORIGIN) {
        void win.loadURL(url);
        return { action: "deny" };
      }
    } catch {
      return { action: "deny" };
    }
    if (/^https?:/.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });

  win.webContents.on("will-attach-webview", (event) => event.preventDefault());
  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });
  void win.loadURL(SITE);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.on("web-contents-created", (_event, contents) => {
    contents.setWindowOpenHandler(({ url }) => {
      if (/^https?:/.test(url)) void shell.openExternal(url);
      return { action: "deny" };
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });

  app.whenReady().then(() => {
    app.setAppUserModelId("app.nexocasa.desktop");
    nativeTheme.themeSource = "dark";
    // The wrapper only renders the published app; it does not need camera, mic,
    // geolocation, notifications or any other browser permission.
    session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) =>
      callback(false),
    );
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}
