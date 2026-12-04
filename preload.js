// UltrawideTube — preload (runs in index.html only, never in the YouTube page)
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ultrawide', {
  toggleWindowFullscreen: () => ipcRenderer.invoke('window:toggle-fullscreen'),
  quit: () => ipcRenderer.invoke('app:quit'),
  // Shortcuts pressed while focus is inside the video are routed through main.
  onShortcut: (callback) => {
    const listener = (_event, action) => callback(action);
    ipcRenderer.on('shortcut', listener);
    return () => ipcRenderer.removeListener('shortcut', listener);
  },
});
