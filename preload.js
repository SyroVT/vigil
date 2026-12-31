const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('api', {
  boot: () => ipcRenderer.invoke('boot'), run: (n, a) => ipcRenderer.invoke('do', n, a),
  on: f => { ipcRenderer.on('state', (e, p) => f(p)); }, path: f => webUtils.getPathForFile(f), drag: p => ipcRenderer.send('drag', p),
});
