import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("buzzDesktop", {
  onWinner: (listener: (sound: string) => void) => {
    ipcRenderer.on("winner-sound", (_, sound: string) => listener(sound));
  },
  toggle: () => ipcRenderer.invoke("toggle-overlay"),
  onOverlay: (listener: (open: boolean) => void) => {
    ipcRenderer.on("overlay-state", (_, open: boolean) => listener(open));
  },
});
