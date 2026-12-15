const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow, shell, Menu, session, dialog, screen } = require('electron');

// Enable WebXR + OpenXR on Windows PCVR headsets (Quest Link / Air Link / SteamVR)
app.commandLine.appendSwitch('enable-features', 'WebXR,OpenXR');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

// Identite Windows stable : barre des taches, raccourcis, notifications.
if (process.platform === 'win32') {
  app.setAppUserModelId('app.uranie.vr.desktop');
}

const LOCAL_PORT = 41789;
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function logError(context, err) {
  try {
    const logDir = path.join(app.getPath('userData'), 'logs');
    fs.mkdirSync(logDir, { recursive: true });
    const line = `[${new Date().toISOString()}] ${context}: ${err && err.stack ? err.stack : err}\n`;
    fs.appendFileSync(path.join(logDir, 'uranie-vr.log'), line);
  } catch {
    // Le journal ne doit jamais faire planter l'application.
  }
}

process.on('uncaughtException', (err) => logError('uncaughtException', err));
process.on('unhandledRejection', (err) => logError('unhandledRejection', err));

function resolveDistDir() {
  const packagedDist = path.join(__dirname, 'dist');
  if (fs.existsSync(path.join(packagedDist, 'index.html'))) {
    return packagedDist;
  }
  const repoDist = path.join(__dirname, '..', 'dist');
  if (fs.existsSync(path.join(repoDist, 'index.html'))) {
    return repoDist;
  }
  throw new Error('Dossier dist/ introuvable. Lancez le build web d\'abord.');
}

function startStaticServer(distDir) {
  const distRoot = path.resolve(distDir);
  const server = http.createServer((req, res) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405);
        res.end('Method Not Allowed');
        return;
      }
      const rawUrl = (req.url || '/').split('?')[0].split('#')[0];
      let relPath;
      try {
        relPath = decodeURIComponent(rawUrl);
      } catch {
        res.writeHead(400);
        res.end('Bad Request');
        return;
      }
      if (relPath === '/' || relPath === '') {
        relPath = '/index.html';
      }

      const safeTarget = path.resolve(distRoot, '.' + relPath);
      if (safeTarget !== distRoot && !safeTarget.startsWith(distRoot + path.sep)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      let fileToServe = safeTarget;
      if (!fs.existsSync(fileToServe) || fs.statSync(fileToServe).isDirectory()) {
        fileToServe = path.join(distRoot, 'index.html');
      }

      const ext = path.extname(fileToServe).toLowerCase();
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(fileToServe);
      stream.on('error', (err) => {
        logError('static-server stream', err);
        if (!res.headersSent) res.writeHead(500);
        res.end();
      });
      stream.pipe(res);
    } catch (err) {
      logError('static-server request', err);
      if (!res.headersSent) res.writeHead(500);
      res.end('Internal Server Error');
    }
  });

  // Port fixe : l'origine http://127.0.0.1:41789 porte le localStorage
  // (profils). Changer de port ferait "disparaitre" les profils, donc en cas
  // d'occupation on reessaie quelques secondes puis on explique, sans bascule
  // silencieuse vers une autre origine.
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const tryListen = () => {
      const onError = (err) => {
        server.removeListener('error', onError);
        if (err && err.code === 'EADDRINUSE' && attempts < 10) {
          attempts += 1;
          setTimeout(tryListen, 500);
        } else {
          reject(err);
        }
      };
      server.once('error', onError);
      server.listen(LOCAL_PORT, '127.0.0.1', () => {
        server.removeListener('error', onError);
        resolve({ server, port: LOCAL_PORT });
      });
    };
    tryListen();
  });
}

// --- Etat de la fenetre (taille, position, maximise) ---
function windowStatePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadWindowState() {
  try {
    const state = JSON.parse(fs.readFileSync(windowStatePath(), 'utf8'));
    const { x, y, width, height, maximized } = state;
    if (![x, y, width, height].every((n) => Number.isFinite(n))) return null;
    // Ne restaurer que si la fenetre reste visible sur un ecran actuel.
    const visible = screen.getAllDisplays().some((d) => {
      const b = d.workArea;
      return x < b.x + b.width && x + width > b.x && y < b.y + b.height && y + height > b.y;
    });
    if (!visible) return null;
    return {
      x,
      y,
      width: Math.max(1024, width),
      height: Math.max(680, height),
      maximized: Boolean(maximized),
    };
  } catch {
    return null;
  }
}

function saveWindowState(win) {
  try {
    const bounds = win.getNormalBounds();
    fs.writeFileSync(
      windowStatePath(),
      JSON.stringify({ ...bounds, maximized: win.isMaximized() })
    );
  } catch (err) {
    logError('saveWindowState', err);
  }
}

let activeServer = null;
let mainWindow = null;

async function createMainWindow() {
  const distDir = resolveDistDir();
  const { server, port } = await startStaticServer(distDir);
  activeServer = server;
  const localOrigin = `http://127.0.0.1:${port}`;

  Menu.setApplicationMenu(null);

  const saved = loadWindowState();
  const iconPath = path.join(distDir, 'pwa-512x512.png');
  const win = new BrowserWindow({
    width: saved ? saved.width : 1440,
    height: saved ? saved.height : 900,
    x: saved ? saved.x : undefined,
    y: saved ? saved.y : undefined,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    title: 'Uranie VR — Observatoire Astrologique',
    backgroundColor: '#05070e',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });
  mainWindow = win;
  if (saved && saved.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());

  let saveTimer = null;
  const scheduleSave = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveWindowState(win), 400);
  };
  win.on('resize', scheduleSave);
  win.on('move', scheduleSave);
  win.on('maximize', scheduleSave);
  win.on('unmaximize', scheduleSave);
  win.on('close', () => saveWindowState(win));
  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null;
  });

  // Correcteur orthographique francais (champs de saisie).
  try {
    session.defaultSession.setSpellCheckerLanguages(['fr-FR', 'en-US']);
  } catch (err) {
    logError('setSpellCheckerLanguages', err);
  }

  // Menu contextuel : copier/coller dans les champs, suggestions d'orthographe.
  win.webContents.on('context-menu', (_event, params) => {
    const template = [];
    for (const suggestion of params.dictionarySuggestions || []) {
      template.push({
        label: suggestion,
        click: () => win.webContents.replaceMisspelling(suggestion),
      });
    }
    if (params.misspelledWord) {
      template.push({
        label: 'Ajouter au dictionnaire',
        click: () => session.defaultSession.addWordToSpellCheckerDictionary(params.misspelledWord),
      });
      template.push({ type: 'separator' });
    }
    if (params.isEditable) {
      template.push(
        { label: 'Couper', role: 'cut', enabled: params.editFlags.canCut },
        { label: 'Copier', role: 'copy', enabled: params.editFlags.canCopy },
        { label: 'Coller', role: 'paste', enabled: params.editFlags.canPaste },
        { type: 'separator' },
        { label: 'Tout sélectionner', role: 'selectAll' }
      );
    } else if (params.selectionText) {
      template.push({ label: 'Copier', role: 'copy' });
    }
    if (template.length > 0) {
      Menu.buildFromTemplate(template).popup({ window: win });
    }
  });

  // Raccourcis PC : plein ecran, zoom, impression, rechargement.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const ctrl = input.control || input.meta;
    if (input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    } else if (ctrl && (input.key === '+' || input.key === '=')) {
      win.webContents.setZoomLevel(Math.min(3, win.webContents.getZoomLevel() + 0.5));
      event.preventDefault();
    } else if (ctrl && input.key === '-') {
      win.webContents.setZoomLevel(Math.max(-3, win.webContents.getZoomLevel() - 0.5));
      event.preventDefault();
    } else if (ctrl && input.key === '0') {
      win.webContents.setZoomLevel(0);
      event.preventDefault();
    } else if (ctrl && input.key.toLowerCase() === 'p') {
      win.webContents.print();
      event.preventDefault();
    } else if (input.key === 'F5' || (ctrl && input.key.toLowerCase() === 'r')) {
      win.webContents.reload();
      event.preventDefault();
    }
  });

  // Permissions : uniquement l'origine locale, uniquement le necessaire.
  const allowedPerms = new Set(['media', 'audioCapture', 'fullscreen', 'clipboard-sanitized-write']);
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const url = webContents.getURL() || '';
    callback(url.startsWith(localOrigin) && allowedPerms.has(permission));
  });
  session.defaultSession.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    return requestingOrigin === localOrigin && allowedPerms.has(permission);
  });

  // Telechargements (PDF, sauvegardes JSON, fiches HTML) : boite "Enregistrer"
  // Windows, puis ouverture du dossier sur le fichier enregistre.
  session.defaultSession.on('will-download', (_event, item) => {
    item.setSaveDialogOptions({
      title: 'Enregistrer le fichier',
      defaultPath: path.join(app.getPath('downloads'), item.getFilename()),
    });
    item.once('done', (_e, state) => {
      if (state === 'completed') {
        shell.showItemInFolder(item.getSavePath());
      } else if (state === 'interrupted') {
        logError('download interrupted', item.getFilename());
      }
    });
  });

  const openExternalIfSafe = (url) => {
    if (url.startsWith('https://') || url.startsWith('mailto:')) {
      void shell.openExternal(url);
      return true;
    }
    return false;
  };

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(localOrigin)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          autoHideMenuBar: true,
          backgroundColor: '#05070e',
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
          },
        },
      };
    }
    openExternalIfSafe(url);
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(localOrigin)) {
      event.preventDefault();
      openExternalIfSafe(url);
    }
  });

  // Plantage du rendu : proposer un rechargement plutot qu'une fenetre morte.
  win.webContents.on('render-process-gone', (_event, details) => {
    logError('render-process-gone', details.reason);
    if (details.reason === 'clean-exit') return;
    dialog
      .showMessageBox(win, {
        type: 'error',
        title: 'Uranie VR',
        message: 'L\'affichage a rencontré un problème.',
        detail: 'Vos profils sont conservés. Recharger l\'application ?',
        buttons: ['Recharger', 'Fermer'],
        defaultId: 0,
      })
      .then(({ response }) => {
        if (response === 0) win.webContents.reload();
        else win.close();
      })
      .catch(() => {});
  });

  await win.loadURL(`${localOrigin}/`);
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      await createMainWindow();
    } catch (err) {
      logError('createMainWindow', err);
      const portBusy = err && err.code === 'EADDRINUSE';
      dialog.showErrorBox(
        'Uranie VR — démarrage impossible',
        portBusy
          ? `Le port local ${LOCAL_PORT} est déjà utilisé par un autre programme.\n\n` +
            'Uranie VR en a besoin pour retrouver vos profils. Fermez le programme ' +
            'qui l\'occupe, puis relancez Uranie VR.'
          : `Une erreur a empêché le démarrage :\n${err && err.message ? err.message : err}\n\n` +
            'Le détail est dans le journal : %APPDATA%\\Uranie VR\\logs\\uranie-vr.log'
      );
      app.quit();
      return;
    }
    app.on('activate', async () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        try {
          await createMainWindow();
        } catch (err) {
          logError('activate createMainWindow', err);
        }
      }
    });
  });

  app.on('window-all-closed', () => {
    if (activeServer) {
      activeServer.close();
      activeServer = null;
    }
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
