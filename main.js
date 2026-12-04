// UltrawideTube — main process
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

// YouTube serves a degraded page to user agents that advertise "Electron",
// so present as plain Chrome.
app.userAgentFallback = app.userAgentFallback
  .replace(/\sElectron\/\S+/, '')
  .replace(/\s(ultrawide-tube|UltrawideTube)\/\S+/gi, ''); // dev name and packaged productName

// Groups taskbar entries and pins under our own icon instead of Electron's.
app.setAppUserModelId('com.ultrawidetube.app');

const ICON = path.join(__dirname, 'assets', 'icon.ico');

let mainWindow = null;
let wantFullScreen = true; // what the user asked for (F11 toggles it)

// Shortcuts handled here so they work even when focus is inside the YouTube
// <webview> (keydown events there never reach index.html).
const SHORTCUTS = {
  F2: 'toggle-mode',     // Contain <-> Cover
  F11: 'toggle-window-fullscreen',
};
function shortcutFor(input) {
  if (input.type !== 'keyDown') return null;
  if (SHORTCUTS[input.key]) return SHORTCUTS[input.key];
  if (input.control && !input.shift && !input.alt) {
    const k = input.key.toLowerCase();
    if (k === 'l') return 'show-bar';
    if (k === 'q') return 'quit';
  }
  return null;
}

function attachShortcuts(contents) {
  contents.on('before-input-event', (event, input) => {
    const action = shortcutFor(input);
    if (!action) return;
    event.preventDefault();
    handleAction(action);
  });
}

function handleAction(action) {
  if (!mainWindow) return;
  switch (action) {
    case 'quit':
      app.quit();
      break;
    case 'toggle-window-fullscreen':
      wantFullScreen = !mainWindow.isFullScreen();
      mainWindow.setFullScreen(wantFullScreen);
      break;
    default:
      // toggle-mode, show-bar: the renderer owns that UI state
      mainWindow.webContents.send('shortcut', action);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1720,
    height: 720,
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    title: 'UltrawideTube',
    icon: ICON,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true,
    },
  });

  mainWindow.setMenu(null);
  mainWindow.loadFile('index.html');
  mainWindow.setFullScreen(true);

  attachShortcuts(mainWindow.webContents);

  // Leaving YouTube's own fullscreen (Esc) can drop the window out of
  // fullscreen too. Put it back if the user still wants fullscreen.
  mainWindow.on('leave-html-full-screen', () => {
    if (wantFullScreen && !mainWindow.isFullScreen()) {
      setTimeout(() => mainWindow && mainWindow.setFullScreen(true), 50);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('web-contents-created', (_e, contents) => {
  // Lock down any <webview>: no preload, no Node, YouTube only.
  contents.on('will-attach-webview', (event, webPreferences, params) => {
    delete webPreferences.preload;
    webPreferences.nodeIntegration = false;
    webPreferences.contextIsolation = true;
    webPreferences.sandbox = true;
    if (!/^https:\/\/(www\.|m\.)?youtube\.com\//.test(params.src || 'https://www.youtube.com/')) {
      event.preventDefault();
    }
  });

  contents.on('did-attach-webview', (_ev, guest) => {
    attachShortcuts(guest);
    // Popups (share links, ads, channel links with target=_blank) open in the
    // system browser instead of new Electron windows.
    guest.setWindowOpenHandler(({ url }) => {
      if (/^https?:\/\//.test(url)) require('electron').shell.openExternal(url);
      return { action: 'deny' };
    });
  });
});

ipcMain.handle('window:toggle-fullscreen', () => {
  handleAction('toggle-window-fullscreen');
  return mainWindow ? mainWindow.isFullScreen() : false;
});
ipcMain.handle('app:quit', () => app.quit());

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
