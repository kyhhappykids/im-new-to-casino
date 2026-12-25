// Gives the page a small synchronous key-value store backed by save files (see main.cjs).
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gameStore', {
  getItem: (key) => ipcRenderer.sendSync('store:get', String(key)),
  setItem: (key, value) => { ipcRenderer.sendSync('store:set', String(key), String(value)); },
  removeItem: (key) => { ipcRenderer.sendSync('store:remove', String(key)); },
});
contextBridge.exposeInMainWorld('desktopApp', { platform: process.platform, deck: ipcRenderer.sendSync('app:deck') === true });
