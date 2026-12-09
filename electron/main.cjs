const { app, BrowserWindow, ipcMain, nativeImage, shell } = require('electron');
const fs = require('fs');
const path = require('path');

let mainWindow = null;
let platformWindow = null;
let watcher = null;
let ignoreWatchUntil = 0;

if (process.platform === 'win32') {
  app.setAppUserModelId('com.eijikyun.aulahub');
}

function getAppIcon() {
  const candidates = [
    path.join(process.resourcesPath || '', 'icon.ico'),
    path.join(__dirname, '..', 'build', 'icon.ico'),
    path.join(process.resourcesPath || '', 'icon.png'),
    path.join(__dirname, '..', 'build', 'icon.png')
  ];
  for (const p of candidates) {
    if (!p || !fs.existsSync(p)) continue;
    const img = nativeImage.createFromPath(p);
    if (!img.isEmpty()) return img;
  }
  return undefined;
}

function getDataPath() {
  return path.join(app.getPath('userData'), 'datos.json');
}

function isAllowedHttpUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sendToMain(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function startDataWatcher() {
  const dataPath = getDataPath();
  const dir = path.dirname(dataPath);
  fs.mkdirSync(dir, { recursive: true });
  let debounceTimer = null;

  try {
    watcher = fs.watch(dir, (eventType, filename) => {
      if (filename && filename.toLowerCase() !== 'datos.json') return;
      if (Date.now() < ignoreWatchUntil) return;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (!fs.existsSync(dataPath)) return;
        try {
          const raw = fs.readFileSync(dataPath, 'utf8');
          const parsed = JSON.parse(raw);
          sendToMain('desktop:data-changed', parsed);
        } catch {
          // Ignore partial writes while an external agent is finishing saving
        }
      }, 300);
    });
  } catch {
    // Directory watching can fail on unusual filesystems; manual F5 reload remains available
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 760,
    minHeight: 480,
    backgroundColor: '#242424',
    autoHideMenuBar: true,
    title: 'AulaHub',
    icon: getAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl && isAllowedHttpUrl(devUrl)) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedHttpUrl(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (platformWindow && !platformWindow.isDestroyed()) {
      platformWindow.close();
    }
  });
}

function emitPlatformState() {
  if (!platformWindow || platformWindow.isDestroyed()) {
    sendToMain('desktop:platform-state', { open: false, url: '', title: '' });
    return;
  }
  sendToMain('desktop:platform-state', {
    open: true,
    url: platformWindow.webContents.getURL() || '',
    title: platformWindow.getTitle() || ''
  });
}

function openPlatformWindow(targetUrl) {
  if (!isAllowedHttpUrl(targetUrl)) {
    return { ok: false, error: 'URL no valida. Usa http:// o https://.' };
  }

  if (platformWindow && !platformWindow.isDestroyed()) {
    platformWindow.loadURL(targetUrl);
    if (platformWindow.isMinimized()) platformWindow.restore();
    platformWindow.focus();
    emitPlatformState();
    return { ok: true };
  }

  platformWindow = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 680,
    minHeight: 460,
    backgroundColor: '#1e1e1e',
    autoHideMenuBar: true,
    title: 'Plataforma estudiantil - AulaHub',
    icon: getAppIcon(),
    webPreferences: {
      partition: 'persist:student-platform',
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  platformWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedHttpUrl(url)) {
      platformWindow.loadURL(url);
    }
    return { action: 'deny' };
  });

  platformWindow.webContents.on('did-navigate', emitPlatformState);
  platformWindow.webContents.on('did-navigate-in-page', emitPlatformState);
  platformWindow.webContents.on('page-title-updated', emitPlatformState);
  platformWindow.on('closed', () => {
    platformWindow = null;
    emitPlatformState();
  });

  platformWindow.loadURL(targetUrl);
  return { ok: true };
}

ipcMain.handle('desktop:get-info', () => ({
  isDesktop: true,
  dataPath: getDataPath(),
  version: app.getVersion(),
  platformOpen: Boolean(platformWindow && !platformWindow.isDestroyed())
}));

ipcMain.handle('desktop:load-data', () => {
  const dataPath = getDataPath();
  if (!fs.existsSync(dataPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  } catch {
    return null;
  }
});

ipcMain.handle('desktop:save-data', (_event, payload) => {
  const dataPath = getDataPath();
  const dir = path.dirname(dataPath);
  const tmpPath = dataPath + '.tmp';
  fs.mkdirSync(dir, { recursive: true });
  ignoreWatchUntil = Date.now() + 800;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmpPath, dataPath);
  return { ok: true, dataPath };
});

ipcMain.handle('desktop:open-external', (_event, url) => {
  if (!isAllowedHttpUrl(url)) return { ok: false, error: 'URL no valida' };
  shell.openExternal(url);
  return { ok: true };
});

ipcMain.handle('desktop:open-data-folder', () => {
  const dataPath = getDataPath();
  if (fs.existsSync(dataPath)) {
    shell.showItemInFolder(dataPath);
  } else {
    fs.mkdirSync(path.dirname(dataPath), { recursive: true });
    shell.openPath(path.dirname(dataPath));
  }
  return { ok: true };
});

ipcMain.handle('desktop:open-path', async (_event, targetPath) => {
  const clean = String(targetPath || '').trim();
  if (!clean) return { ok: false, error: 'Ruta vacia.' };
  if (!fs.existsSync(clean)) {
    return { ok: false, error: `No encontre la ruta: ${clean}` };
  }
  const errMsg = await shell.openPath(clean);
  if (errMsg) return { ok: false, error: errMsg };
  return { ok: true };
});

ipcMain.handle('desktop:open-platform', (_event, url) => openPlatformWindow(url));

ipcMain.handle('desktop:focus-platform', () => {
  if (!platformWindow || platformWindow.isDestroyed()) return { ok: false };
  if (platformWindow.isMinimized()) platformWindow.restore();
  platformWindow.focus();
  return { ok: true };
});

ipcMain.handle('desktop:close-platform', () => {
  if (platformWindow && !platformWindow.isDestroyed()) {
    platformWindow.close();
  }
  return { ok: true };
});

ipcMain.handle('desktop:capture-platform', async () => {
  if (!platformWindow || platformWindow.isDestroyed()) {
    return { ok: false, error: 'Abre primero la ventana de tu plataforma.' };
  }
  try {
    // Only extract visible structure and text; never inspect inputs or password fields
    const result = await platformWindow.webContents.executeJavaScript(`(() => {
      const clone = document.body ? document.body.cloneNode(true) : null;
      if (!clone) {
        return { url: location.href, title: document.title, text: '', links: [] };
      }
      clone.querySelectorAll('script, style, noscript, svg, input, textarea, select').forEach(n => n.remove());
      const links = Array.from(document.querySelectorAll('a[href]'))
        .map(a => ({
          text: (a.innerText || a.textContent || '').replace(/\\s+/g, ' ').trim(),
          href: a.href
        }))
        .filter(x => x.text && /^https?:/i.test(x.href))
        .slice(0, 120);
      const rawText = (clone.innerText || clone.textContent || '')
        .replace(/\\n{3,}/g, '\\n\\n')
        .trim();
      return {
        url: location.href,
        title: document.title,
        text: rawText.slice(0, 22000),
        links
      };
    })()`, true);
    return { ok: true, ...result };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'No pude leer la pagina actual.' };
  }
});

app.whenReady().then(() => {
  startDataWatcher();
  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (watcher) {
    watcher.close();
    watcher = null;
  }
  if (process.platform !== 'darwin') app.quit();
});
