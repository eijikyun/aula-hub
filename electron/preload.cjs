const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('aulaDesktop', {
  isDesktop: true,
  getInfo: () => ipcRenderer.invoke('desktop:get-info'),
  loadData: () => ipcRenderer.invoke('desktop:load-data'),
  saveData: (data) => ipcRenderer.invoke('desktop:save-data', data),
  openExternal: (url) => ipcRenderer.invoke('desktop:open-external', url),
  openDataFolder: () => ipcRenderer.invoke('desktop:open-data-folder'),
  openPath: (targetPath) => ipcRenderer.invoke('desktop:open-path', targetPath),
  openPlatform: (url) => ipcRenderer.invoke('desktop:open-platform', url),
  focusPlatform: () => ipcRenderer.invoke('desktop:focus-platform'),
  closePlatform: () => ipcRenderer.invoke('desktop:close-platform'),
  capturePlatform: () => ipcRenderer.invoke('desktop:capture-platform'),
  onDataChanged: (callback) => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('desktop:data-changed', listener);
    return () => ipcRenderer.removeListener('desktop:data-changed', listener);
  },
  onPlatformState: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('desktop:platform-state', listener);
    return () => ipcRenderer.removeListener('desktop:platform-state', listener);
  }
});
