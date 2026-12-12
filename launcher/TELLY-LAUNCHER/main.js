const { app, BrowserWindow, ipcMain, dialog, shell, clipboard, safeStorage, globalShortcut, net: electronNet } = require('electron');
const path = require('path');
const fs = require('fs');
const net = require('net');
const crypto = require('crypto');
const os = require('os');
const { spawn, spawnSync } = require('child_process');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');

let mainWindow;
let gameProcess = null;
let launchInProgress = false;
let obsClient = null;
let obsConnected = false;
const dataDir = () => path.join(app.getPath('userData'), 'telly-data');
const stateFile = () => path.join(dataDir(), 'state.json');
const secretsFile = () => path.join(dataDir(), 'secrets.bin');
const gameRoot = () => path.join(app.getPath('appData'), '.telly');
const gameLogDir = () => path.join(gameRoot(), 'logs');
const tellyLaunchLog = () => path.join(gameLogDir(), 'telly-launch.log');
const resourcePackDir = () => path.join(gameRoot(), 'resourcepacks');
const modsDir = () => path.join(gameRoot(), 'mods');
const modrinthHeaders = { 'User-Agent': 'TELLYClient/1.0.9 (desktop launcher)' };
const defaultSkinUrls = {
  steve: 'https://assets.mojang.com/SkinTemplates/steve.png',
  alex: 'https://assets.mojang.com/SkinTemplates/alex.png'
};

function defaultState() {
  return {
    accounts: [], activeAccountId: null, activeSkinId: null,
    servers: [{ id: 'tellycraft', name: 'TellyCraft', address: 'play.telycraft.ir', isDefault: true }],
    skins: [], resourcePacks: [], cosmetics: [], profiles: [],
    theme: 'violet-night', brightness: 100, saturation: 110, ambienceVolume: 35, seasonalSound: true, defaultSkinModel: 'steve', selectedVersion: '', versionType: 'telly', modLoader: 'forge',
    uiLanguage: 'en', gameLanguageSync: false,
    tellyProfile: { id: 'local-telly-profile', name: 'Telly Player', level: 1, xp: 0, cosmetics: [] },
    memoryMin: 2, memoryMax: 4, javaPath: '',
    performance: {
      renderDistance: 8, simulationDistance: 6, maxFps: 120, graphics: 'fast',
      fov: 90, mouseSensitivity: 50, gamma: 100, attackIndicator: 1, guiScale: 0, autoJump: false, viewBobbing: true,
      particles: 'decreased', entityShadows: false, smoothLighting: false, clouds: false,
      biomeBlend: 0, mipmapLevels: 0, entityDistance: 75, vSync: false, fullscreen: false,
      dynamicFps: true, chunkBuilder: 'threads', reducedDebugInfo: false,
      useNativeMemory: true, lazyChunkLoading: true, entityCulling: true,
      animations: 'all', fog: false, weather: true, blockFaces: true,
      textureAnimations: true, compactChat: false, fastMath: true, particlesLevel: 'decreased'
    },
    obs: { host: '127.0.0.1', port: 4455, platform: 'Custom RTMP', serverUrl: '', recordPath: '', width: 1920, height: 1080, fps: 60, bitrate: 6000, recordQuality: 'high' },
    hotkeys: { record: 'F9', stream: 'F10' }
  };
}
function readState() {
  try {
    fs.mkdirSync(dataDir(), { recursive: true });
    const parsed = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    const merged = { ...defaultState(), ...parsed, performance: { ...defaultState().performance, ...(parsed.performance || {}) }, obs: { ...defaultState().obs, ...(parsed.obs || {}) }, hotkeys: { ...defaultState().hotkeys, ...(parsed.hotkeys || {}) }, tellyProfile: { ...defaultState().tellyProfile, ...(parsed.tellyProfile || {}) } };
    // Keep TellyCraft as the first and default server across upgrades without deleting user servers.
    const savedServers = Array.isArray(merged.servers) ? merged.servers : [];
    const tellyAddress = 'play.telycraft.ir';
    const existingTelly = savedServers.find(server => String(server?.address || '').toLowerCase() === tellyAddress);
    const tellyServer = { ...(existingTelly || {}), id: existingTelly?.id || 'tellycraft', name: 'TellyCraft', address: tellyAddress, isDefault: true };
    merged.servers = [tellyServer, ...savedServers.filter(server => String(server?.address || '').toLowerCase() !== tellyAddress)
      .map(server => ({ ...server, isDefault: false }))];
    // Migrate old launcher profiles to the single shared TELLY game setup. Keep global RAM,
    // version and loader values, but stop exposing or using legacy instance records.
    delete merged.instances;
    delete merged.activeInstanceId;
    return merged;
  } catch { return defaultState(); }
}
let state = readState();
function writeState() {
  fs.mkdirSync(dataDir(), { recursive: true });
  fs.writeFileSync(stateFile(), JSON.stringify(state, null, 2), 'utf8');
}
function send(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(channel, payload);
}
function makeOfflineAuthorization(username) {
  const bytes = crypto.createHash('md5').update(Buffer.from(`OfflinePlayer:${username}`, 'utf8')).digest();
  bytes[6] = (bytes[6] & 0x0f) | 0x30;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  const uuid = `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
  return { access_token: uuid, client_token: uuid, uuid, name: username, user_properties: '{}' };
}
function safeName(name) { return path.basename(name).replace(/[^a-zA-Z0-9._ -]/g, '_').slice(0, 120); }
function ensureDir(dir) { fs.mkdirSync(dir, { recursive: true }); return dir; }
function appendLaunchLog(message) {
  try { ensureDir(gameLogDir()); fs.appendFileSync(tellyLaunchLog(), `[${new Date().toISOString()}] ${String(message)}\r\n`, 'utf8'); } catch {}
}
const MAX_DOWNLOAD_ATTEMPTS = 10;
function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
function getErrorText(error) {
  const parts = [error?.code, error?.name, error?.message, error?.cause?.code, error?.cause?.message]
    .filter(Boolean).map(String);
  return parts.join(' | ');
}
function isRetryableDownloadFailure(error) {
  const code = String(error?.code || error?.name || '').toUpperCase();
  if (['FETCH_ERROR', 'DOWNLOAD_ERROR', 'ETIMEDOUT', 'ECONNRESET', 'ECONNREFUSED', 'ECONNABORTED', 'EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH', 'ERR_NETWORK', 'ERR_SOCKET_TIMEOUT', 'ERR_HTTP2_STREAM_ERROR', 'UND_ERR_CONNECT_TIMEOUT', 'ABORTERROR'].includes(code)) return true;
  const status = Number(error?.status || error?.statusCode || error?.response?.status || 0);
  if ([408, 425, 429, 500, 502, 503, 504, 521, 522, 523, 524].includes(status)) return true;
  return /\b(fetch|download|network|timed? ?out|timeout|socket|connection reset|connection closed|unexpected end|incomplete|checksum|integrity|corrupt|could not resolve|could not get|could not head|unknownhost|sockettimeoutexception|500|502|503|504|429|408|425|ECONNRESET|ECONNABORTED|ETIMEDOUT|EAI_AGAIN|ENOTFOUND|EHOSTUNREACH)\b/i.test(getErrorText(error));
}
function removePartialDownloadFiles(root) {
  const scanRoots = ['assets', 'libraries', 'versions', 'runtime', 'natives'].map(name => path.join(root, name));
  const partialPattern = /(?:\.part|\.partial|\.download|\.crdownload|\.tmp)$/i;
  let removed = 0;
  const walk = dir => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && partialPattern.test(entry.name)) {
        try { fs.unlinkSync(full); removed++; } catch {}
      }
    }
  };
  for (const dir of scanRoots) walk(dir);
  return removed;
}
function removeFailedDownloadFiles(root, failures = []) {
  const scanRoots = ['assets', 'libraries', 'versions', 'runtime', 'natives'].map(name => path.join(root, name));
  const failedNames = new Set(failures.map(item => typeof item === 'string' ? item : item?.filename || '').map(value => path.basename(String(value).trim())).filter(name => name && name !== '.' && name !== path.sep));
  if (!failedNames.size) return 0;
  let removed = 0;
  const walk = dir => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && failedNames.has(entry.name)) {
        try { fs.unlinkSync(full); removed++; } catch {}
      }
    }
  };
  for (const dir of scanRoots) walk(dir);
  return removed;
}
async function fetchWithDownloadRetry(url, options = {}, label = 'download', consume = null) {
  let lastError = null;
  for (let attempt = 1; attempt <= MAX_DOWNLOAD_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (response.ok) return typeof consume === 'function' ? await consume(response) : response;
      const error = new Error(`${label} request failed with HTTP ${response.status}.`);
      error.code = [408, 425, 429, 500, 502, 503, 504].includes(response.status) ? 'DOWNLOAD_ERROR' : 'HTTP_ERROR';
      if (error.code !== 'DOWNLOAD_ERROR') throw error;
      lastError = error;
    } catch (error) {
      lastError = error;
      if (!isRetryableDownloadFailure(error)) throw error;
    } finally {
      clearTimeout(timer);
    }
    if (attempt >= MAX_DOWNLOAD_ATTEMPTS) break;
    send('game:log', `${label} failed; retrying download (${attempt + 1}/${MAX_DOWNLOAD_ATTEMPTS}).`);
    appendLaunchLog(`${label} download attempt ${attempt} failed: ${getErrorText(lastError)}`);
    await delay(Math.min(10000, 1000 + (attempt - 1) * 1000));
  }
  const finalError = new Error(`${label} could not be downloaded after ${MAX_DOWNLOAD_ATTEMPTS} attempts. Last error: ${getErrorText(lastError)}`);
  finalError.code = 'DOWNLOAD_RETRIES_EXHAUSTED';
  throw finalError;
}
async function downloadFileWithProgress(url, destination, label, expectedSha256 = '') {
  ensureDir(path.dirname(destination));
  // Keep one resumable partial file across retries and even across launcher restarts.
  // Gradle's CDN sometimes closes long transfers early; restarting from byte zero
  // made a slow connection fail forever around the same point.
  const partial = `${destination}.part`;
  const fallbackPartial = path.join(app.getPath('temp'), 'TELLY-downloads', path.basename(partial));
  let lastError = null;
  for (let attempt = 1; attempt <= 8; attempt++) {
    let handle = null;
    let activePartial = partial;
    let controller = new AbortController();
    let timer = setTimeout(() => controller.abort(), 240000);
    try {
      let offset = 0;
      let primarySize = 0, fallbackSize = 0;
      try { primarySize = (await fs.promises.stat(partial)).size; } catch {}
      try { fallbackSize = (await fs.promises.stat(fallbackPartial)).size; } catch {}
      if (fallbackSize > primarySize) { activePartial = fallbackPartial; offset = fallbackSize; }
      else { activePartial = partial; offset = primarySize; }
      send('game:phase', { label: `${label} · ${offset ? `resuming at ${formatBytes(offset)}` : 'connecting'} (attempt ${attempt}/8)`, percent: 5 });
      const request = typeof electronNet?.fetch === 'function' ? electronNet.fetch.bind(electronNet) : fetch;
      const headers = { 'User-Agent': 'TELLYClient/1.0.9', 'Accept-Encoding': 'identity' };
      if (offset > 0) headers.Range = `bytes=${offset}-`;
      const response = await request(url, { headers, redirect: 'follow', signal: controller.signal });
      if (response.status === 416 && offset > 0) {
        const range = response.headers.get('content-range') || '';
        const match = range.match(/\*\/(\d+)/);
        if (match && Number(match[1]) === offset) {
          const existing = await fs.promises.readFile(activePartial);
          const digest = crypto.createHash('sha256').update(existing).digest('hex');
          if (expectedSha256 && digest.toLowerCase() !== expectedSha256.toLowerCase()) throw new Error(`${label}: SHA-256 mismatch for resumed file.`);
          await fs.promises.rename(activePartial, destination).catch(async error => {
            if (!['EPERM','EACCES','EXDEV','EBUSY'].includes(String(error?.code||''))) throw error;
            await fs.promises.copyFile(activePartial, destination); await fs.promises.unlink(activePartial).catch(()=>{});
          });
          send('game:download-status', { type: label, filename: path.basename(destination), percent: 100, downloadedBytes: offset, totalBytes: offset, speedBytesPerSecond: 0, overall: true, complete: true });
          return { bytes: offset, sha256: digest };
        }
      }
      if (!(response.status === 200 || response.status === 206) || !response.body) throw new Error(`${label}: HTTP ${response.status}`);
      if (response.status === 206) {
        const contentRange = response.headers.get('content-range') || '';
        const match = contentRange.match(/^bytes\s+(\d+)-(\d+)\/(\d+|\*)$/i);
        if (!match || Number(match[1]) !== offset) throw new Error(`${label}: server returned an invalid byte-range response (${contentRange || 'missing Content-Range'}).`);
      } else if (offset > 0) {
        // Server ignored Range; restart cleanly rather than appending a duplicate file.
        await fs.promises.rm(activePartial, { force: true });
        offset = 0;
      }
      const rangeMatch = (response.headers.get('content-range') || '').match(/\/(\d+)$/);
      const contentLength = Number(response.headers.get('content-length')) || 0;
      const total = rangeMatch ? Number(rangeMatch[1]) : (contentLength ? offset + contentLength : 0);
      let received = offset;
      let lastBytes = offset;
      let lastAt = Date.now();
      const hash = crypto.createHash('sha256');
      if (offset > 0) {
        const existing = await fs.promises.readFile(activePartial);
        hash.update(existing);
      }
      try {
        ensureDir(path.dirname(activePartial));
        handle = await fs.promises.open(activePartial, offset > 0 ? 'a' : 'w');
      } catch (openError) {
        if (activePartial === fallbackPartial) throw openError;
        activePartial = fallbackPartial;
        ensureDir(path.dirname(activePartial));
        if (offset > 0 && fs.existsSync(partial)) await fs.promises.copyFile(partial, fallbackPartial);
        handle = await fs.promises.open(activePartial, offset > 0 ? 'a' : 'w');
      }
      const reader = response.body.getReader();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (!value || !value.byteLength) continue;
        const buffer = Buffer.from(value);
        await handle.write(buffer);
        hash.update(buffer);
        received += buffer.length;
        const now = Date.now();
        if (now - lastAt >= 250 || (total && received >= total)) {
          const speed = (received - lastBytes) / Math.max(.001, (now - lastAt) / 1000);
          send('game:download-status', { type: label, filename: path.basename(destination), percent: total ? received / total * 100 : 0, downloadedBytes: received, totalBytes: total, speedBytesPerSecond: speed, overall: true });
          send('game:phase', { label: `${label} · ${formatBytes(received)}${total ? ` / ${formatBytes(total)}` : ''} · ${formatBytes(speed)}/s`, percent: total ? Math.min(90, 5 + received / total * 85) : 5 });
          lastBytes = received; lastAt = now;
        }
      }
      await handle.sync();
      await handle.close(); handle = null;
      const actualHash = hash.digest('hex');
      if (total && received !== total) throw new Error(`${label}: incomplete transfer (${formatBytes(received)} of ${formatBytes(total)}). The partial file is kept and will resume.`);
      if (expectedSha256 && actualHash.toLowerCase() !== expectedSha256.toLowerCase()) {
        await fs.promises.rm(activePartial, { force: true });
        throw new Error(`${label}: SHA-256 mismatch; partial file was discarded.`);
      }
      await fs.promises.rename(activePartial, destination).catch(async moveError => {
        if (!['EPERM','EACCES','EXDEV','EBUSY'].includes(String(moveError?.code || ''))) throw moveError;
        await fs.promises.copyFile(activePartial, destination);
        await fs.promises.unlink(activePartial).catch(() => {});
      });
      send('game:download-status', { type: label, filename: path.basename(destination), percent: 100, downloadedBytes: received, totalBytes: total || received, speedBytesPerSecond: 0, overall: true, complete: true });
      send('game:log', `${label} downloaded: ${formatBytes(received)}${expectedSha256 ? ' · SHA-256 verified' : ''}`);
      return { bytes: received, sha256: actualHash };
    } catch (error) {
      lastError = error;
      if (handle) { try { await handle.close(); } catch {} }
      appendLaunchLog(`${label} download attempt ${attempt}/8 failed: ${getErrorText(error)}; partial kept for resume.`);
      send('game:log', `${label} download attempt ${attempt}/8 failed: ${getErrorText(error)}. Keeping downloaded bytes for resume.`);
      if (attempt < 8) await delay(Math.min(15000, attempt * 2000));
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`${label} download failed after 8 resumable attempts. ${getErrorText(lastError)}. TELLY kept the partial download so the next launch can continue instead of starting over.`);
}
function formatBytes(value) {
  const n = Math.max(0, Number(value) || 0);
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

function tailText(file, maxChars = 9000) {
  try { if (!file || !fs.existsSync(file)) return ''; const stat=fs.statSync(file); const fd=fs.openSync(file,'r'); const size=Math.min(stat.size,maxChars); const buffer=Buffer.alloc(size); fs.readSync(fd,buffer,0,size,Math.max(0,stat.size-size)); fs.closeSync(fd); return buffer.toString('utf8'); } catch { return ''; }
}
function findLatestGameLog(crashData) {
  const root = gameRoot();
  const candidates = [
    crashData?.logsPath, crashData?.logPath, crashData?.latestLog,
    path.join(root, 'logs', 'latest.log'),
    path.join(root, 'shared', 'logs', 'latest.log'),
    path.join(root, 'instances', 'default', 'logs', 'latest.log'),
    path.join(root, 'default', 'logs', 'latest.log')
  ].filter(Boolean);
  return candidates.find(file => typeof file === 'string' && fs.existsSync(file)) || null;
}
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1500, height: 960, minWidth: 1180, minHeight: 740,
    backgroundColor: '#0d0f15', title: 'TELLY Client',
    icon: path.join(__dirname, 'assets', 'telly-client.ico'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  mainWindow.loadFile('index.html');
}
app.whenReady().then(() => {
  ensureDir(dataDir()); ensureDir(resourcePackDir()); ensureDir(modsDir());
  createWindow();
  registerTellyHotkeys();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { globalShortcut.unregisterAll(); if (obsClient && obsConnected) obsClient.disconnect().catch(() => {}); if (process.platform !== 'darwin') app.quit(); });

function readSecrets() {
  try {
    if (!fs.existsSync(secretsFile()) || !safeStorage.isEncryptionAvailable()) return {};
    const encrypted = fs.readFileSync(secretsFile());
    return JSON.parse(safeStorage.decryptString(encrypted));
  } catch { return {}; }
}
function writeSecrets(secrets) {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows secure storage is not available; secret values were not saved.');
  fs.writeFileSync(secretsFile(), safeStorage.encryptString(JSON.stringify(secrets)));
}
function setSecret(name, value) { const secrets = readSecrets(); secrets[name] = String(value || ''); writeSecrets(secrets); }
function getSecret(name) { return readSecrets()[name] || ''; }

ipcMain.handle('state:get', () => state);
ipcMain.handle('system:info', () => ({
  totalMemoryGB: Number((os.totalmem() / (1024 ** 3)).toFixed(1)),
  availableMemoryGB: Number((os.freemem() / (1024 ** 3)).toFixed(1)),
  platform: process.platform, arch: process.arch
}));
ipcMain.handle('state:patch', (_e, patch) => {
  if (!patch || typeof patch !== 'object') throw new Error('Invalid settings.');
  const allowed = ['servers','skins','activeSkinId','resourcePacks','cosmetics','profiles','theme','brightness','saturation','ambienceVolume','seasonalSound','defaultSkinModel','selectedVersion','versionType','modLoader','memoryMin','memoryMax','javaPath','performance','obs','hotkeys','tellyProfile','uiLanguage','gameLanguageSync'];
  for (const key of allowed) if (Object.prototype.hasOwnProperty.call(patch, key)) {
    if (['performance','obs','hotkeys','tellyProfile'].includes(key)) state[key] = { ...state[key], ...patch[key] };
    else state[key] = patch[key];
  }
  const supportedUiLanguages = ['en','fa','tr','es','de','fr','ru','ar','zh','ja'];
  if (!supportedUiLanguages.includes(state.uiLanguage)) state.uiLanguage = 'en';
  state.gameLanguageSync = state.gameLanguageSync === true;
  state.brightness = Math.max(60, Math.min(130, Number(state.brightness) || 100));
  state.saturation = Math.max(40, Math.min(180, Number(state.saturation) || 110));
  state.ambienceVolume = Math.max(0, Math.min(100, Number(state.ambienceVolume) || 0));
  if (state.tellyProfile) state.tellyProfile.name = String(state.tellyProfile.name || 'Telly Player').trim().slice(0, 24) || 'Telly Player';
  writeState();
  if (Object.prototype.hasOwnProperty.call(patch, 'hotkeys')) registerTellyHotkeys();
  return state;
});
ipcMain.handle('account:add-offline', (_e, username) => {
  if (typeof username !== 'string' || !/^[A-Za-z0-9_]{3,16}$/.test(username.trim())) throw new Error('Username must be 3–16 characters: English letters, numbers or underscore.');
  username = username.trim();
  const id = crypto.createHash('sha1').update('TELLY-OFFLINE:' + username.toLowerCase()).digest('hex').slice(0, 16);
  const account = { id, name: username, type: 'offline', createdAt: new Date().toISOString() };
  const duplicate = state.accounts.find(a => a.type === 'offline' && a.name.toLowerCase() === username.toLowerCase());
  if (duplicate) { state.activeAccountId = duplicate.id; writeState(); return state; }
  state.accounts.push(account); state.activeAccountId = id; writeState(); return state;
});
ipcMain.handle('account:add-microsoft', async () => {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows secure storage is unavailable; Microsoft tokens cannot be stored safely.');
  if (!mainWindow || mainWindow.isDestroyed()) throw new Error('TELLY window is not ready.');
  try {
    const { MicrosoftAuth } = await import('eml-lib');
    const microsoftAccount = await new MicrosoftAuth(mainWindow).auth();
    const identity = String(microsoftAccount.uuid || microsoftAccount.name || '');
    if (!identity) throw new Error('Microsoft authentication returned no player identity.');
    const id = crypto.createHash('sha256').update(`TELLY-MICROSOFT:${identity.toLowerCase()}`).digest('hex').slice(0, 20);
    const secrets = readSecrets();
    secrets[`account:${id}`] = microsoftAccount;
    writeSecrets(secrets);
    const record = { id, name: microsoftAccount.name, type: 'microsoft', uuid: microsoftAccount.uuid, createdAt: new Date().toISOString() };
    const existing = state.accounts.findIndex(a => a.id === id);
    if (existing >= 0) state.accounts[existing] = record; else state.accounts.push(record);
    state.activeAccountId = id;
    writeState();
    return state;
  } catch (error) {
    if (/closed|cancel/i.test(String(error?.message || error))) return { cancelled: true };
    throw error;
  }
});
ipcMain.handle('account:activate', (_e, id) => { if (!state.accounts.some(a => a.id === id)) throw new Error('Account not found.'); state.activeAccountId = id; writeState(); return state; });
ipcMain.handle('account:remove', (_e, id) => {
  state.accounts = state.accounts.filter(a => a.id !== id);
  const secrets = readSecrets(); delete secrets[`account:${id}`];
  if (safeStorage.isEncryptionAvailable()) writeSecrets(secrets);
  if (state.activeAccountId === id) state.activeAccountId = state.accounts[0]?.id || null;
  writeState(); return state;
});

ipcMain.handle('files:import-skin', async () => {
  const result = await dialog.showOpenDialog(mainWindow, { properties: ['openFile'], filters: [{ name: 'Minecraft skin', extensions: ['png'] }] });
  if (result.canceled || !result.filePaths[0]) return state;
  const source = result.filePaths[0];
  const bytes = fs.readFileSync(source);
  if (bytes.length < 100 || bytes.length > 2 * 1024 * 1024 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a') throw new Error('The selected file is not a valid PNG skin.');
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  if (!((width === 64 && height === 64) || (width === 64 && height === 32))) throw new Error('Minecraft skins must be 64×64 or legacy 64×32 PNG files.');
  const target = path.join(ensureDir(path.join(dataDir(), 'skins')), `${Date.now()}-${safeName(path.basename(source))}`);
  fs.copyFileSync(source, target); state.skins.push({ id: crypto.randomUUID(), name: path.basename(source), path: target, width, height }); writeState(); return state;
});
ipcMain.handle('files:skin-preview', (_e, id) => {
  const skin = state.skins.find(item => item.id === id); if (!skin || !fs.existsSync(skin.path)) return null;
  const stat = fs.statSync(skin.path); if (stat.size > 2 * 1024 * 1024) throw new Error('Skin image is unexpectedly large.');
  return `data:image/png;base64,${fs.readFileSync(skin.path).toString('base64')}`;
});
ipcMain.handle('files:remove-skin', (_e, id) => {
  const skin = state.skins.find(item => item.id === id);
  if (!skin) throw new Error('Skin not found.');
  state.skins = state.skins.filter(item => item.id !== id);
  if (state.activeSkinId === id) state.activeSkinId = null;
  try { if (skin.path && fs.existsSync(skin.path)) fs.unlinkSync(skin.path); } catch (error) { throw new Error(`Could not remove the skin file: ${error.message}`); }
  writeState();
  return state;
});

ipcMain.handle('skin:default', async (_e, variant='steve') => {
  const key = variant === 'alex' ? 'alex' : 'steve';
  const folder = ensureDir(path.join(dataDir(), 'default-skins'));
  const file = path.join(folder, `${key}.png`);
  try {
    if (!fs.existsSync(file)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(defaultSkinUrls[key], { signal: controller.signal, headers: { 'User-Agent': 'TELLYClient/1.0.9' } });
        if (!response.ok) throw new Error(`Could not download the official ${key} skin (${response.status}).`);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length > 1024 * 1024 || bytes.length < 100 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a') throw new Error(`The downloaded ${key} skin is not a valid PNG.`);
        const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
        if (!((width === 64 && height === 64) || (width === 64 && height === 32))) throw new Error(`Unexpected ${key} skin size: ${width}x${height}.`);
        fs.writeFileSync(file, bytes);
      } finally { clearTimeout(timer); }
    }
    return `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`;
  } catch (error) {
    throw new Error(`Official ${key} skin could not be loaded. Check your internet connection and retry. ${error.message}`);
  }
});
ipcMain.handle('files:import-resource-pack', async () => {
  const result = await dialog.showOpenDialog(mainWindow, { properties: ['openFile'], filters: [{ name: 'Resource pack', extensions: ['zip'] }] });
  if (result.canceled || !result.filePaths[0]) return state;
  const source = result.filePaths[0]; const target = path.join(ensureDir(resourcePackDir()), `${Date.now()}-${safeName(path.basename(source))}`);
  fs.copyFileSync(source, target); state.resourcePacks.push({ id: crypto.randomUUID(), name: path.basename(source), path: target, enabled: false, source: 'local' }); writeState(); return state;
});
ipcMain.handle('files:open-folder', async (_e, folder) => {
  const target = folder === 'mods' ? modsDir() : folder === 'resourcepacks' ? resourcePackDir() : gameRoot();
  ensureDir(target); await shell.openPath(target); return true;
});
ipcMain.handle('files:choose-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, { properties: ['openDirectory','createDirectory'] });
  return result.canceled ? null : result.filePaths[0];
});
ipcMain.handle('files:choose-java', async () => {
  const result = await dialog.showOpenDialog(mainWindow, { properties: ['openFile'], filters: [{ name: 'Java executable', extensions: ['exe'] }] });
  return result.canceled ? null : result.filePaths[0];
});
ipcMain.handle('versions:installed', () => {
  const dir=path.join(gameRoot(),'versions'); if(!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir,{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>{
    const folder=path.join(dir,x.name); const json=path.join(folder,`${x.name}.json`); const jar=path.join(folder,`${x.name}.jar`);
    return {id:x.name,installed:fs.existsSync(json)||fs.existsSync(jar),hasJar:fs.existsSync(jar),size:fs.existsSync(jar)?fs.statSync(jar).size:0};
  }).filter(x=>x.installed).sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}));
});
ipcMain.handle('versions:remove', (_e, versionId) => {
  const id=String(versionId||''); if(!/^[A-Za-z0-9._-]{1,80}$/.test(id)) throw new Error('Invalid Minecraft version identifier.');
  if(state.selectedVersion===id) throw new Error('Select another version before removing this one.');
  const target=path.join(gameRoot(),'versions',id); const base=path.resolve(path.join(gameRoot(),'versions'));
  if(!path.resolve(target).startsWith(base+path.sep)) throw new Error('Invalid version folder.');
  if(!fs.existsSync(target)) throw new Error('Installed version was not found.');
  fs.rmSync(target,{recursive:true,force:false}); return {removed:id};
});

function compareMinecraftReleaseIds(a, b) {
  const left = String(a).split('.').map(part => Number(part) || 0);
  const right = String(b).split('.').map(part => Number(part) || 0);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] || 0) - (right[i] || 0);
    if (diff) return diff;
  }
  return 0;
}

ipcMain.handle('versions:list', async () => {
  const cacheFile = path.join(dataDir(), 'minecraft-version-manifest.json');
  const toRows = manifest => {
    if (!manifest || !Array.isArray(manifest.versions)) throw new Error('Invalid Minecraft version manifest.');
    return manifest.versions
      .filter(v => v && v.type === 'release' && /^\d+(?:\.\d+){1,2}$/.test(String(v.id || '')) && compareMinecraftReleaseIds(v.id, '1.8') >= 0)
      .map(v => ({ id: v.id, type: 'release', releaseTime: v.releaseTime, url: v.url }));
  };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', { signal: controller.signal, headers: { 'User-Agent': 'TELLYClient/1.0.9' } });
    if (!response.ok) throw new Error(`Minecraft manifest request failed (${response.status}).`);
    const manifest = await response.json();
    const rows = toRows(manifest);
    try { fs.writeFileSync(cacheFile, JSON.stringify(manifest), 'utf8'); } catch {}
    return rows;
  } catch (error) {
    try {
      if (fs.existsSync(cacheFile)) {
        const cached = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
        const rows = toRows(cached);
        if (rows.length) return rows;
      }
    } catch {}
    throw new Error(error?.name === 'AbortError' ? 'The Mojang version list timed out. A bundled version list will be shown.' : (error?.message || 'Could not load the Mojang version list.'));
  } finally {
    clearTimeout(timeout);
  }
});

function encodeVarInt(value) { const out=[]; do { let temp=value & 0x7f; value >>>= 7; if(value!==0) temp|=0x80; out.push(temp); } while(value!==0); return Buffer.from(out); }
function readVarInt(buffer, offset=0) { let num=0, shift=0, pos=offset; while(pos<buffer.length){const b=buffer[pos++]; num|=(b&0x7f)<<shift; if((b&0x80)!==0){shift+=7; if(shift>35) throw new Error('Invalid packet length');} else return { value:num, offset:pos };} return null; }
function pingMinecraftServer(address) {
  return new Promise(resolve => {
    const pingStartedAt = Date.now();
    let host=String(address||'').trim(), port=25565;
    if (host.startsWith('[')) { const match=host.match(/^\[([^\]]+)\](?::(\d+))?$/); if(match){host=match[1];port=Number(match[2]||25565);} }
    else if ((host.match(/:/g)||[]).length===1) { const parts=host.split(':'); if(/^\d+$/.test(parts[1])){host=parts[0];port=Number(parts[1]);} }
    if(!host || !Number.isInteger(port) || port<1 || port>65535) return resolve({online:false,error:'Invalid address'});
    const socket=net.createConnection({host,port}); let chunks=Buffer.alloc(0), done=false;
    const finish=value=>{if(done)return;done=true;socket.destroy();resolve(value);};
    socket.setTimeout(4500,()=>finish({online:false,error:'Timeout'}));
    socket.on('error',e=>finish({online:false,error:e.message}));
    socket.on('connect',()=>{
      const addressBuf=Buffer.from(host,'utf8'); const handshake=Buffer.concat([encodeVarInt(0),encodeVarInt(760),encodeVarInt(addressBuf.length),addressBuf,Buffer.from([port>>8,port&255]),encodeVarInt(1)]);
      socket.write(Buffer.concat([encodeVarInt(handshake.length),handshake,Buffer.from([1,0])]));
    });
    socket.on('data',data=>{
      chunks=Buffer.concat([chunks,data]);
      try {
        const length=readVarInt(chunks,0); if(!length) return;
        if(chunks.length<length.offset+length.value) return;
        const packet=chunks.subarray(length.offset,length.offset+length.value); const id=readVarInt(packet,0); if(!id || id.value!==0) return finish({online:false,error:'Unexpected status packet'});
        const strLen=readVarInt(packet,id.offset); if(!strLen) return;
        const json=JSON.parse(packet.subarray(strLen.offset,strLen.offset+strLen.value).toString('utf8'));
        finish({online:true,latencyMs:Date.now()-pingStartedAt,description:typeof json.description==='string'?json.description:(json.description?.text||'Online'),players:json.players||null,version:json.version?.name||'',favicon:json.favicon||null});
      } catch { finish({online:false,error:'Could not parse server response'}); }
    });
  });
}
ipcMain.handle('server:ping', (_e, address) => pingMinecraftServer(address));

async function modrinthSearch(query, type, gameVersion='') {
  const facets = [[`project_type:${type}`]];
  if (!query && type === 'mod') facets.push(['categories:optimization']);
  if (gameVersion && /^\d+\.\d+(\.\d+)?$/.test(gameVersion)) facets.push([`versions:${gameVersion}`]);
  if (type === 'mod' && state.modLoader && state.modLoader !== 'vanilla') facets.push([`categories:${state.modLoader}`]);
  const params = new URLSearchParams({ limit: '24', index: 'downloads', facets: JSON.stringify(facets) });
  if (query) params.set('query', query);
  const response = await fetch(`https://api.modrinth.com/v2/search?${params}`, { headers: modrinthHeaders });
  if (!response.ok) throw new Error(`Modrinth search failed (${response.status}).`);
  const payload = await response.json();
  return (payload.hits || []).map(p => { const galleryItem = p.gallery?.find?.(g => g?.featured && typeof g.url === 'string') || p.gallery?.find?.(g => typeof g?.url === 'string') || null; const gallery = (typeof p.featured_gallery === 'string' ? p.featured_gallery : null) || galleryItem?.url || (typeof p.gallery?.[0] === 'string' ? p.gallery[0] : null) || p.icon_url || null; return { id:p.project_id, slug:p.slug, title:p.title, description:p.description, author:p.author, downloads:p.downloads, icon:p.icon_url || null, gallery, categories:p.categories || [], url:`https://modrinth.com/${type}/${p.slug}` }; });
}
ipcMain.handle('catalog:search-resourcepacks', (_e, query='') => modrinthSearch(String(query).slice(0,100), 'resourcepack', state.selectedVersion));
ipcMain.handle('catalog:search-mods', (_e, query='') => modrinthSearch(String(query).slice(0,100), 'mod', state.selectedVersion));
async function downloadModrinthProject(projectId, type) {
  if (!/^[A-Za-z0-9]{5,32}$/.test(String(projectId))) throw new Error('Invalid project identifier.');
  const url=`https://api.modrinth.com/v2/project/${projectId}/version`;
  const params=new URLSearchParams();
  if(state.selectedVersion && /^\d+\.\d+(\.\d+)?$/.test(state.selectedVersion)) params.set('game_versions',JSON.stringify([state.selectedVersion]));
  if(type==='mod' && state.modLoader && state.modLoader!=='vanilla') params.set('loaders',JSON.stringify([state.modLoader]));
  const response=await fetch(`${url}?${params}`,{headers:modrinthHeaders});
  if(!response.ok) throw new Error(`Could not find a compatible ${type} download (${response.status}).`);
  const versions=await response.json(); const version=versions.find(v=>v.files?.some(f=>f.primary))||versions[0];
  const file=version?.files?.find(f=>f.primary)||version?.files?.[0];
  if(!file?.url || !file.url.startsWith('https://cdn.modrinth.com/')) throw new Error('The project does not have a supported primary file.');
  const fileResponse=await fetch(file.url,{headers:modrinthHeaders}); if(!fileResponse.ok) throw new Error(`File download failed (${fileResponse.status}).`);
  const arrayBuffer=await fileResponse.arrayBuffer(); if(arrayBuffer.byteLength>300*1024*1024) throw new Error('Download is larger than TELLY’s 300 MB safety limit.');
  const dir=type==='resourcepack'?resourcePackDir():modsDir(); ensureDir(dir);
  const target=path.join(dir,`${Date.now()}-${safeName(file.filename||`${projectId}.${type==='mod'?'jar':'zip'}`)}`);
  fs.writeFileSync(target,Buffer.from(arrayBuffer));
  if(type==='resourcepack') { state.resourcePacks.push({id:crypto.randomUUID(),name:file.filename||version.name,path:target,enabled:false,source:'modrinth',projectId}); writeState(); }
  return {name:file.filename||version.name,path:target,version:version.version_number};
}
ipcMain.handle('catalog:download-resourcepack', (_e, id) => downloadModrinthProject(id,'resourcepack'));
ipcMain.handle('catalog:download-mod', (_e, id) => downloadModrinthProject(id,'mod'));

// Local mod manager: only operate on files inside TELLY's dedicated mods directory.
ipcMain.handle('mods:list', () => {
  ensureDir(modsDir());
  return fs.readdirSync(modsDir(), { withFileTypes: true }).filter(entry => entry.isFile() && /\.(jar|disabled)$/i.test(entry.name)).map(entry => { const full=path.join(modsDir(),entry.name); const stat=fs.statSync(full); return { name:entry.name, size:stat.size, enabled:!entry.name.endsWith('.disabled'), modified:stat.mtime.toISOString() }; }).sort((a,b)=>a.name.localeCompare(b.name));
});
ipcMain.handle('mods:toggle', (_e, name) => {
  const safe=path.basename(String(name||'')); if(!safe || safe!==name) throw new Error('Invalid mod filename.');
  const source=path.join(modsDir(),safe); if(!fs.existsSync(source)) throw new Error('Mod file was not found.');
  const target=safe.endsWith('.disabled')?path.join(modsDir(),safe.slice(0,-9)):path.join(modsDir(),safe+'.disabled');
  fs.renameSync(source,target); return {name:path.basename(target),enabled:!target.endsWith('.disabled')};
});
ipcMain.handle('mods:remove', (_e, name) => {
  const safe=path.basename(String(name||'')); if(!safe || safe!==name) throw new Error('Invalid mod filename.');
  const target=path.join(modsDir(),safe); if(!fs.existsSync(target)) throw new Error('Mod file was not found.'); fs.unlinkSync(target); return {removed:safe};
});

ipcMain.handle('profile:export', async (_e, profile) => {
  const safeProfile={format:'tellyprofile',version:1,name:String(profile?.name||'TELLY Profile').slice(0,50),createdAt:new Date().toISOString(),settings:{theme:state.theme,brightness:state.brightness,saturation:state.saturation,ambienceVolume:state.ambienceVolume,seasonalSound:state.seasonalSound,defaultSkinModel:state.defaultSkinModel,memoryMin:state.memoryMin,memoryMax:state.memoryMax,performance:state.performance}};
  const result=await dialog.showSaveDialog(mainWindow,{defaultPath:`${safeName(safeProfile.name)}.tellyprofile`,filters:[{name:'TELLY Profile',extensions:['tellyprofile']}]});
  if(result.canceled||!result.filePath)return {cancelled:true}; fs.writeFileSync(result.filePath,JSON.stringify(safeProfile,null,2),'utf8'); return {path:result.filePath,name:safeProfile.name};
});
ipcMain.handle('profile:import', async () => {
  const result=await dialog.showOpenDialog(mainWindow,{properties:['openFile'],filters:[{name:'TELLY Profile',extensions:['tellyprofile','json']}]});
  if(result.canceled||!result.filePaths[0])return {cancelled:true};
  const data=JSON.parse(fs.readFileSync(result.filePaths[0],'utf8'));
  if(data.format!=='tellyprofile'||!data.settings)throw new Error('This is not a valid TELLY profile file.');
  const s=data.settings; const allowedThemes=['violet-night','spring','summer','autumn','winter','light','dark','aurora','sakura'];
  if(allowedThemes.includes(s.theme))state.theme=s.theme;
  if(Number.isFinite(s.brightness))state.brightness=Math.max(60,Math.min(130,s.brightness));
  if(Number.isFinite(s.saturation))state.saturation=Math.max(40,Math.min(180,s.saturation));
  if(Number.isFinite(s.ambienceVolume))state.ambienceVolume=Math.max(0,Math.min(100,s.ambienceVolume));
  if(typeof s.seasonalSound==='boolean')state.seasonalSound=s.seasonalSound;
  if(['steve','alex'].includes(s.defaultSkinModel))state.defaultSkinModel=s.defaultSkinModel;
  if(Number.isFinite(s.memoryMin))state.memoryMin=Math.max(1,Math.min(32,s.memoryMin));
  if(Number.isFinite(s.memoryMax))state.memoryMax=Math.max(state.memoryMin,Math.min(64,s.memoryMax));
  if(s.performance && typeof s.performance==='object')state.performance={...state.performance,...s.performance};
  state.profiles=[...(state.profiles||[]),{id:crypto.randomUUID(),name:data.name||path.basename(result.filePaths[0]),createdAt:new Date().toISOString()}];
  writeState();return {cancelled:false,state};
});

function writeOptionLines(values) {
  const file=path.join(gameRoot(),'options.txt'); ensureDir(gameRoot());
  let lines=[]; try{lines=fs.readFileSync(file,'utf8').split(/\r?\n/).filter(Boolean);}catch{}
  const map=new Map(lines.map(line=>{const i=line.indexOf(':');return i>0?[line.slice(0,i),line.slice(i+1)]:[line,''];}));
  for(const [key,value] of Object.entries(values)) map.set(key,String(value));
  fs.writeFileSync(file,[...map.entries()].map(([k,v])=>`${k}:${v}`).join('\n')+'\n','utf8');
}
const MINECRAFT_LANGUAGE_CODES = {
  en: 'en_us', fa: 'fa_ir', tr: 'tr_tr', es: 'es_es', de: 'de_de',
  fr: 'fr_fr', ru: 'ru_ru', ar: 'ar_sa', zh: 'zh_cn', ja: 'ja_jp'
};
function applySelectedGameLanguage() {
  // Do not alter Minecraft's saved language unless the player explicitly enables this option.
  if (state.gameLanguageSync !== true) return;
  const languageCode = MINECRAFT_LANGUAGE_CODES[state.uiLanguage] || 'en_us';
  writeOptionLines({ lang: languageCode });
  appendLaunchLog(`In-game language synchronized to ${languageCode}.`);
}

function applyResourcePacks() {
  ensureDir(resourcePackDir());
  const enabled=state.resourcePacks.filter(p=>p.enabled && p.path && fs.existsSync(p.path)).map(p=>`file/${path.basename(p.path)}`);
  writeOptionLines({resourcePacks:JSON.stringify(['vanilla',...enabled])});
}
function applyPerformanceOptions(versionId = '') {
  const p=state.performance||{};
  const legacy = /^1\.(?:[0-8])(?:\.|$)/.test(String(versionId));
  const values={
    renderDistanceChunks:Number(p.renderDistance)||8, simulationDistance:Number(p.simulationDistance)||6,
    maxFps:Number(p.maxFps)||120, graphics:p.graphics==='fancy'?'1':'0',
    fov:String(Math.max(0, Math.min(1, ((Number(p.fov)||90)-30)/80))),
    mouseSensitivity:Math.max(0,Math.min(100,Number.isFinite(Number(p.mouseSensitivity))?Number(p.mouseSensitivity):50))/100,
    gamma:Math.max(0,Math.min(100,Number.isFinite(Number(p.gamma))?Number(p.gamma):100))/100,
    attackIndicator:Math.max(0,Math.min(2,Number.isFinite(Number(p.attackIndicator))?Number(p.attackIndicator):1)),
    guiScale:Math.max(0, Math.min(4, Number(p.guiScale)||0)),
    autoJump:p.autoJump?'true':'false', bobView:p.viewBobbing===false?'false':'true',
    particles:p.particles==='all'?'0':p.particles==='minimal'?'2':'1',
    entityShadows:p.entityShadows?'true':'false', smoothLighting:p.smoothLighting?'true':'false',
    clouds:p.clouds?'true':'false', biomeBlendRadius:Number(p.biomeBlend)||0,
    mipmapLevels:Number(p.mipmapLevels)||0, entityDistanceScaling:(Number(p.entityDistance)||75)/100,
    enableVsync:p.vSync?'true':'false', fullscreen:p.fullscreen?'true':'false',
    pauseOnLostFocus:p.dynamicFps?'true':'false', reducedDebugInfo:p.reducedDebugInfo?'true':'false'
  };
  if (legacy) {
    // Older Minecraft releases use different option keys; only write settings they understand.
    const legacyValues = { renderDistance: Math.max(2, Math.min(16, Number(p.renderDistance)||8)), fov: String(Math.max(0, Math.min(1, ((Number(p.fov)||90)-30)/80))), mouseSensitivity: Math.max(0,Math.min(100,Number.isFinite(Number(p.mouseSensitivity))?Number(p.mouseSensitivity):50))/100, gamma: Math.max(0,Math.min(100,Number.isFinite(Number(p.gamma))?Number(p.gamma):100))/100, attackIndicator: Math.max(0,Math.min(2,Number.isFinite(Number(p.attackIndicator))?Number(p.attackIndicator):1)), guiScale: Math.max(0, Math.min(4, Number(p.guiScale)||0)), autoJump: p.autoJump?'true':'false', bobView: p.viewBobbing===false?'false':'true', maxFps: Math.max(30, Math.min(260, Number(p.maxFps)||120)), fancyGraphics: p.graphics==='fancy'?'true':'false', particles: p.particles==='all'?'0':p.particles==='minimal'?'2':'1', entityShadows: p.entityShadows?'true':'false', smoothLighting: p.smoothLighting?'true':'false', clouds: p.clouds?'true':'false', mipmapLevels: 0, enableVsync: p.vSync?'true':'false', fullscreen: p.fullscreen?'true':'false' };
    writeOptionLines(legacyValues);
  } else { writeOptionLines(values); }
}
async function getFabricLoaderVersion(gameVersion) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(gameVersion)}`, { signal: controller.signal, headers: modrinthHeaders });
    if (!response.ok) return null;
    const entries = await response.json();
    const stable = Array.isArray(entries) ? (entries.find(x => x?.loader?.stable) || entries[0]) : null;
    return stable?.loader?.version || null;
  } catch { return null; }
  finally { clearTimeout(timer); }
}

async function getLoaderBuild(loader, gameVersion) {
  const timeout = async url => {
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, { signal: controller.signal, headers: { 'Accept': 'application/json', 'User-Agent': 'TELLYClient/1.0.9 (desktop launcher)' } });
      if (!response.ok) {
        // Keep the API's short response body: it explains 400/404 errors much better than status alone.
        const body = (await response.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 240);
        const error = new Error(`${loader} metadata request failed (${response.status})${body ? `: ${body}` : ''}.`);
        error.status = response.status;
        throw error;
      }
      return await response.json();
    } finally { clearTimeout(timer); }
  };
  if (loader === 'fabric') {
    const normalizedVersion = String(gameVersion || '').trim();
    if (!/^(?:1\.\d+(?:\.\d+)?|\d{2}\.\d+(?:\.\d+)?)(?:[-+][A-Za-z0-9._-]+)?$/.test(normalizedVersion)) {
      throw new Error(`Invalid Minecraft version ID for Fabric: ${normalizedVersion || '(empty)'}. Select an exact version from Mojang's version catalogue.`);
    }
    // Request loader builds directly. The separate /versions/game catalogue call was
    // redundant and caused a second metadata dependency before the actual loader lookup.
    const rows = await timeout(`https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(normalizedVersion)}`);
    if (!Array.isArray(rows) || rows.length === 0) throw new Error(`Fabric returned no loader builds for Minecraft ${normalizedVersion}.`);
    const row = rows.find(entry => entry?.loader?.stable) || rows[0];
    if (!row?.loader?.version) throw new Error(`Fabric returned malformed loader metadata for Minecraft ${normalizedVersion}.`);
    return row.loader.version;
  }
  if (loader === 'quilt') {
    const rows=await timeout(`https://meta.quiltmc.org/v3/versions/loader/${encodeURIComponent(gameVersion)}`);
    if (!Array.isArray(rows) || rows.length === 0) throw new Error(`Quilt is not available for Minecraft ${gameVersion}.`);
    const row=rows.find(x=>x?.loader?.stable)||rows[0];
    if(!row?.loader?.version) throw new Error(`Quilt is not available for Minecraft ${gameVersion}.`);
    return row.loader.version;
  }
  if (loader === 'forge') {
    const data=await timeout('https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json');
    const promotions=data?.promos||{}; const build=promotions[`${gameVersion}-recommended`]||promotions[`${gameVersion}-latest`];
    if(!build) throw new Error(`Forge has no recommended/latest build for Minecraft ${gameVersion}.`);
    // Forge 1.8.9 uses the legacy Maven coordinate with the Minecraft version suffix.
    return gameVersion === '1.8.9' ? `${gameVersion}-${build}-${gameVersion}` : `${gameVersion}-${build}`;
  }
  if (loader === 'neoforge') {
    const rows=await timeout('https://maven.neoforged.net/api/maven/versions/releases/net/neoforged/neoforge');
    const target=String(gameVersion).match(/^1\.(\d+)(?:\.(\d+))?/); if(!target) throw new Error('NeoForge supports modern Minecraft releases only.');
    const mcMinor=Number(target[1]), mcPatch=Number(target[2]||0);
    const compatible=(Array.isArray(rows)?rows:rows?.versions||[]).filter(v=>{
      const m=String(v).match(/^(\d+)\.(\d+)\./); if(!m)return false;
      const major=Number(m[1]),minor=Number(m[2]);
      return (mcMinor>=21 && major===mcMinor) || (mcMinor===20 && mcPatch>=2 && major===20 && minor>=2);
    });
    if(!compatible.length) throw new Error(`NeoForge is not available for Minecraft ${gameVersion}.`);
    compatible.sort((a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true})); return compatible.at(-1);
  }
  return null;
}

async function getLoaderBuildWithRetry(loader, gameVersion) {
  let lastError = null;
  for (let attempt = 1; attempt <= MAX_DOWNLOAD_ATTEMPTS; attempt++) {
    try { return await getLoaderBuild(loader, gameVersion); }
    catch (error) {
      lastError = error;
      if (!isRetryableDownloadFailure(error)) throw error;
      if (attempt >= MAX_DOWNLOAD_ATTEMPTS) break;
      send('game:phase', { label: `Checking ${loader} metadata · retry ${attempt + 1}/${MAX_DOWNLOAD_ATTEMPTS}`, percent: 2, reset: true });
      send('game:log', `${loader} metadata could not be retrieved. Retrying (${attempt + 1}/${MAX_DOWNLOAD_ATTEMPTS}).`);
      appendLaunchLog(`${loader} metadata attempt ${attempt} failed: ${getErrorText(error)}`);
      await delay(Math.min(10000, 1000 + (attempt - 1) * 1000));
    }
  }
  const finalError = new Error(`${loader} metadata download failed after ${MAX_DOWNLOAD_ATTEMPTS} attempts. Last error: ${getErrorText(lastError)}`);
  finalError.code = 'DOWNLOAD_RETRIES_EXHAUSTED';
  throw finalError;
}

const TELLY_CLIENT_SUPPORTED_VERSION = '1.8.9';
const TELLY_CLIENT_JAR = 'tellycraft-1.8.9.jar';
// Retained only for the dormant legacy Fabric-source helper; the TELLY 1.8.9 launch path never calls it.
const TELLY_CLIENT_VERSION = '1.0.9';
const TELLY_VIAFABRICPLUS_VERSION_ID = '9aI7gGPn';
const TELLY_FULL_CLIENT_VERSIONS = new Set([TELLY_CLIENT_SUPPORTED_VERSION]);
// TELLY's native 1.8.9 profile uses Minecraft Forge and Java 8.

function copyBundledDirectory(source, destination) {
  ensureDir(destination);
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) copyBundledDirectory(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

function findJava21() {
  const candidates = [];
  const add = value => {
    if (!value || typeof value !== 'string') return;
    let resolved = value.trim().replace(/^"|"$/g, '').replace(/javaw?\.exe$/i, match => match.toLowerCase() === 'javaw.exe' ? 'java.exe' : 'java.exe');
    if (!resolved) return;
    if (!path.isAbsolute(resolved)) return;
    candidates.push(path.resolve(resolved));
  };
  add(state.javaPath);
  if (process.env.JAVA_HOME) add(path.join(process.env.JAVA_HOME, 'bin', 'java.exe'));
  if (process.platform === 'win32') {
    // Search PATH for javac as well as java. A JRE-only PATH entry is not enough to build TELLY.
    const whereJava = spawnSync('where.exe', ['java.exe'], { encoding: 'utf8', windowsHide: true, timeout: 10000 });
    if (whereJava.status === 0) String(whereJava.stdout || '').split(/\r?\n/).forEach(add);
    const whereJavac = spawnSync('where.exe', ['javac.exe'], { encoding: 'utf8', windowsHide: true, timeout: 10000 });
    if (whereJavac.status === 0) {
      for (const compiler of String(whereJavac.stdout || '').split(/\r?\n/)) {
        if (compiler.trim()) add(path.join(path.dirname(compiler.trim()), 'java.exe'));
      }
    }
    const roots = [
      process.env.ProgramFiles,
      process.env['ProgramFiles(x86)'],
      process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs'),
      process.env.USERPROFILE && path.join(process.env.USERPROFILE, '.jdks'),
      process.env.USERPROFILE && path.join(process.env.USERPROFILE, '.gradle', 'jdks')
    ].filter(Boolean);
    for (const base of roots) {
      for (const vendor of ['Java', 'Eclipse Adoptium', 'Microsoft', 'Amazon Corretto', 'Zulu', 'BellSoft']) {
        const folder = path.join(base, vendor);
        try {
          for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
            if (entry.isDirectory()) add(path.join(folder, entry.name, 'bin', 'java.exe'));
          }
        } catch {}
      }
    }
    // Read common JavaSoft / Adoptium registry install locations without assuming a fixed drive.
    for (const key of [
      'HKLM\\SOFTWARE\\JavaSoft\\JDK',
      'HKLM\\SOFTWARE\\Eclipse Adoptium\\JDK',
      'HKLM\\SOFTWARE\\WOW6432Node\\JavaSoft\\JDK',
      'HKCU\\SOFTWARE\\JavaSoft\\JDK'
    ]) {
      const reg = spawnSync('reg.exe', ['query', key, '/s'], { encoding: 'utf8', windowsHide: true, timeout: 10000 });
      if (reg.status === 0) {
        for (const line of String(reg.stdout || '').split(/\r?\n/)) {
          const match = line.match(/JavaHome\s+REG_SZ\s+(.+)$/i);
          if (match) add(path.join(match[1].trim(), 'bin', 'java.exe'));
        }
      }
    }
  }
  const checked = new Set();
  for (const candidate of candidates) {
    if (checked.has(candidate) || !fs.existsSync(candidate)) continue;
    checked.add(candidate);
    try {
      const result = spawnSync(candidate, ['-version'], { encoding: 'utf8', windowsHide: true, timeout: 10000 });
      const output = `${result.stdout || ''}\n${result.stderr || ''}`;
      const match = output.match(/(?:version\s+"|openjdk\s+)(\d+)/i);
      const bin = path.dirname(candidate);
      if (result.status === 0 && match && Number(match[1]) >= 21
          && fs.existsSync(path.join(bin, 'javac.exe'))
          && fs.existsSync(path.join(bin, 'jar.exe'))) return candidate;
    } catch {}
  }
  return null;
}

function findJava21InTree(root, maxDepth = 5) {
  if (!root || !fs.existsSync(root)) return null;
  const queue = [{ dir: root, depth: 0 }];
  while (queue.length) {
    const current = queue.shift();
    let entries = [];
    try { entries = fs.readdirSync(current.dir, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      const full = path.join(current.dir, entry.name);
      if (entry.isFile() && /^java\.exe$/i.test(entry.name) && /[\\/]bin[\\/]java\.exe$/i.test(full)) {
        const major = readJavaMajor(full);
        if (major && major >= 21 && fs.existsSync(path.join(path.dirname(full), 'javac.exe')) && fs.existsSync(path.join(path.dirname(full), 'jar.exe'))) return full;
      } else if (entry.isDirectory() && current.depth < maxDepth) {
        queue.push({ dir: full, depth: current.depth + 1 });
      }
    }
  }
  return null;
}

async function ensureJava21() {
  const systemJava = findJava21();
  if (systemJava) {
    state.javaPath = systemJava; writeState();
    send('game:log', `Using installed 64-bit Java ${readJavaMajor(systemJava)} JDK: ${systemJava}`);
    return systemJava;
  }
  const runtimeRoot = path.join(dataDir(), 'runtimes', 'temurin-21');
  const cachedJava = findJava21InTree(runtimeRoot);
  if (cachedJava) {
    state.javaPath = cachedJava; writeState();
    send('game:log', `Using TELLY-managed Eclipse Temurin Java ${readJavaMajor(cachedJava)} JDK: ${cachedJava}`);
    return cachedJava;
  }
  if (process.platform !== 'win32' || process.arch !== 'x64') {
    throw new Error('TELLY needs a 64-bit Java 21+ JDK (including javac.exe and jar.exe). Choose a full JDK, not a JRE, in TELLY Settings.');
  }

  // Prefer the Windows package manager if it is available. This avoids the Adoptium
  // REST endpoint that timed out for some networks (UND_ERR_CONNECT_TIMEOUT).
  const winget = spawnSync('where.exe', ['winget.exe'], { encoding: 'utf8', windowsHide: true, timeout: 10000 });
  if (winget.status === 0) {
    send('game:phase', { label: 'Checking Windows package sources for Java 21', percent: 4, reset: true });
    send('game:log', 'No local JDK 21 was found. Trying the Windows package manager before downloading the JDK directly.');
    try {
      await runLoggedProcess('winget.exe', [
        'install', '--id', 'EclipseAdoptium.Temurin.21.JDK', '--exact', '--silent',
        '--accept-package-agreements', '--accept-source-agreements', '--disable-interactivity', '--source', 'winget'
      ], { cwd: os.tmpdir() }, 'Java 21 package manager');
      const installedJava = findJava21();
      if (installedJava) {
        state.javaPath = installedJava; writeState();
        send('game:log', `Java 21 JDK installed and verified by Windows package manager: ${installedJava}`);
        return installedJava;
      }
      send('game:log', 'Windows package manager completed but no valid JDK was discovered. Trying verified direct downloads.');
    } catch (error) {
      send('game:log', `Windows package manager could not install Java 21: ${getErrorText(error)}. Trying verified direct downloads.`);
      appendLaunchLog(`winget Java 21 fallback failed: ${getErrorText(error)}`);
    }
  } else {
    send('game:log', 'winget is not available. Trying verified JDK download mirrors.');
  }

  const archive = path.join(runtimeRoot, 'temurin-21-jdk.zip');
  const archiveTmp = `${archive}.download`;
  const checksumTmp = `${archive}.sha256.download`;
  const unpackDir = path.join(runtimeRoot, 'unpacked');
  const asset = 'OpenJDK21U-jdk_x64_windows_hotspot_21.0.23.1_2.zip';
  const tag = 'jdk-21.0.23.1%2B2';
  const officialBase = `https://github.com/adoptium/temurin21-binaries/releases/download/${tag}`;
  const mirrorPath = 'adoptium/21/jdk/x64/windows';
  const sources = [
    `${officialBase}/${asset}`,
    `https://mirrors.nju.edu.cn/${mirrorPath}/${asset}`,
    `https://mirrors.lzu.edu.cn/${mirrorPath}/${asset}`
  ];
  const checksumSources = [
    `${officialBase}/${asset}.sha256.txt`,
    `https://mirrors.nju.edu.cn/${mirrorPath}/${asset}.sha256.txt`,
    `https://mirrors.lzu.edu.cn/${mirrorPath}/${asset}.sha256.txt`
  ];
  send('game:phase', { label: 'Preparing verified Java 21 JDK', percent: 4, reset: true });
  send('game:log', 'The Adoptium API timed out on this network. TELLY is switching to fixed official Temurin 21.0.23.1+2 release files and university mirrors; every archive is checked against the published SHA-256 before extraction.');
  ensureDir(runtimeRoot);
  const checksumUrls = checksumSources;
  let expected = '';
  for (const checksumUrl of checksumUrls) {
    try {
      const request = typeof electronNet?.fetch === 'function' ? electronNet.fetch.bind(electronNet) : fetch;
      const response = await request(checksumUrl, { headers: { 'User-Agent': 'TELLYClient/1.0.9' }, signal: AbortSignal.timeout(30000) });
      if (!response.ok) continue;
      const body = await response.text();
      const match = body.match(/\b[a-f0-9]{64}\b/i);
      if (match) { expected = match[0].toLowerCase(); break; }
    } catch (error) { appendLaunchLog(`Java checksum source unavailable ${checksumUrl}: ${getErrorText(error)}`); }
  }
  if (!expected) throw new Error('Could not retrieve the publisher SHA-256 for Java 21. TELLY will not install an unverified runtime.');
  let javaDownloaded = false;
  for (const source of sources) {
    try {
      await downloadFileWithProgress(source, archive, 'Downloading Java 21 JDK', expected);
      javaDownloaded = true; break;
    } catch (error) { send('game:log', `Java source unavailable; trying next mirror. ${getErrorText(error)}`); }
  }
  if (!javaDownloaded) throw new Error('All verified Java 21 sources failed. Check your connection or install a 64-bit Java 21 JDK manually in TELLY Settings.');
  ensureDir(unpackDir);
  const { execFileSync } = require('child_process');
  execFileSync('powershell.exe', ['-NoProfile','-ExecutionPolicy','Bypass','-Command', `Expand-Archive -LiteralPath '${archive.replace(/'/g,"''")}' -DestinationPath '${unpackDir.replace(/'/g,"''")}' -Force`], { windowsHide:true, timeout:180000 });
  send('game:log', 'Verified Java 21 JDK archive extracted.');
  const javaExecutable = findJava21InTree(unpackDir);
  if (!javaExecutable) throw new Error('The verified Java 21 archive was extracted, but java.exe, javac.exe or jar.exe could not be validated.');
  state.javaPath = javaExecutable; writeState();
  try { fs.rmSync(archive, { force: true }); } catch {}
  try { fs.rmSync(archiveTmp, { force: true }); } catch {}
  try { fs.rmSync(checksumTmp, { force: true }); } catch {}
  send('game:log', `TELLY-managed Java ${readJavaMajor(javaExecutable)} JDK installed and verified: ${javaExecutable}`);
  return javaExecutable;
}

function runLoggedProcess(command, args, options, logLabel) {
  return new Promise((resolve, reject) => {
    let outputTail = '';
    let pending = '';
    let child;
    try {
      child = spawn(command, args, { windowsHide: true, ...options });
    } catch (error) {
      reject(error);
      return;
    }
    const consume = chunk => {
      pending += String(chunk);
      const lines = pending.split(/\r?\n/);
      pending = lines.pop() || '';
      for (const line of lines) {
        const clean = line.trim();
        if (!clean) continue;
        outputTail = `${outputTail}\n${clean}`.slice(-5000);
        send('game:log', `${logLabel}: ${clean}`);
      }
    };
    child.stdout?.on('data', consume);
    child.stderr?.on('data', consume);
    child.once('error', reject);
    child.once('close', code => {
      if (pending.trim()) send('game:log', `${logLabel}: ${pending.trim()}`);
      if (code === 0) resolve();
      else reject(new Error(`${logLabel} failed with exit code ${code}.${outputTail ? `\n${outputTail}` : ''}`));
    });
  });
}

async function buildTellyClientArtifact() {
  if (process.platform !== 'win32') throw new Error('Automatic TELLY client preparation currently supports the Windows launcher only.');
  const bundledSource = path.join(__dirname, 'client-source');
  if (!fs.existsSync(path.join(bundledSource, 'build.gradle'))) {
    throw new Error('The TELLY client source package is missing from this launcher build. Reinstall the complete TELLY package.');
  }
  const buildRoot = path.join(dataDir(), 'telly-client-build');
  const sourceVersionFile = path.join(bundledSource, 'VERSION');
  const bundledVersion = fs.existsSync(sourceVersionFile) ? fs.readFileSync(sourceVersionFile, 'utf8').trim().split(/\r?\n/)[0] : TELLY_CLIENT_VERSION;
  const installedVersionFile = path.join(dataDir(), 'telly-client-source-version.txt');
  const installedVersion = fs.existsSync(installedVersionFile) ? fs.readFileSync(installedVersionFile, 'utf8').trim() : '';
  if (installedVersion !== bundledVersion || !fs.existsSync(path.join(buildRoot, 'build.gradle'))) {
    if (fs.existsSync(buildRoot)) fs.rmSync(buildRoot, { recursive: true, force: true });
    copyBundledDirectory(bundledSource, buildRoot);
    fs.writeFileSync(installedVersionFile, bundledVersion, 'utf8');
  }

  const javaExecutable = await ensureJava21();
  const gradleVersion = '8.12.1';
  const gradleBase = path.join(dataDir(), 'gradle');
  const gradleFolder = path.join(gradleBase, `gradle-${gradleVersion}`);
  const gradleBat = path.join(gradleFolder, 'bin', 'gradle.bat');
  if (!fs.existsSync(gradleBat)) {
    send('game:phase', { label: 'Preparing TELLY build tools · first run', percent: 5 });
    send('game:log', 'TELLY is downloading Gradle 8.12.1 for the in-game client. This is a one-time setup.');
    const gradleSha256 = '8d97a97984f6cbd2b85fe4c60a743440a347544bf18818048e611f5288d46c94';
    ensureDir(gradleBase);
    const gradleZip = path.join(gradleBase, `gradle-${gradleVersion}-bin.zip`);
    let validGradle = false;
    if (fs.existsSync(gradleZip)) {
      const existingHash = crypto.createHash('sha256').update(fs.readFileSync(gradleZip)).digest('hex');
      validGradle = existingHash === gradleSha256;
      if (!validGradle) fs.rmSync(gradleZip, { force: true });
    }
    if (!validGradle) {
      const gradleSources = [
        `https://downloads.gradle.org/distributions/gradle-${gradleVersion}-bin.zip`,
        `https://services.gradle.org/distributions/gradle-${gradleVersion}-bin.zip`
      ];
      let downloaded = false;
      for (const source of gradleSources) {
        try { await downloadFileWithProgress(source, gradleZip, `Downloading Gradle ${gradleVersion}`, gradleSha256); downloaded = true; break; }
        catch (error) { send('game:log', `Gradle source failed; trying fallback. ${getErrorText(error)}`); }
      }
      if (!downloaded) throw new Error('Gradle download failed from all configured sources. Check internet access and retry.');
    }
    const { execFileSync } = require('child_process');
    execFileSync('powershell.exe', ['-NoProfile','-ExecutionPolicy','Bypass','-Command', `Expand-Archive -LiteralPath '${gradleZip.replace(/'/g,"''")}' -DestinationPath '${gradleBase.replace(/'/g,"''")}' -Force`], { windowsHide:true, timeout:180000 });
  }
  if (!fs.existsSync(gradleBat)) throw new Error('Gradle was not installed correctly. Restart TELLY and try again.');

  send('game:phase', { label: 'Building TELLY PvP client modules', percent: 8 });
  send('game:log', 'Compiling the built-in TELLY client for its currently packaged target, Minecraft 1.21.1. The first build downloads Minecraft and Fabric dependencies.');
  const resolvedJavaExecutable = path.resolve(javaExecutable);
  const javaBinDir = path.dirname(resolvedJavaExecutable);
  const javaHome = path.basename(javaBinDir).toLowerCase() === 'bin' ? path.dirname(javaBinDir) : '';
  const env = { ...process.env };
  if (javaHome && fs.existsSync(path.join(javaHome, 'bin', 'java.exe'))) env.JAVA_HOME = javaHome;
  else delete env.JAVA_HOME; // Let Gradle use the validated java.exe found above, not an invalid relative JAVA_HOME.
  const gradleBatForPowerShell = gradleBat.replace(/'/g, "''");
  let buildCompleted = false;
  let lastBuildError = null;
  for (let attempt = 1; attempt <= MAX_DOWNLOAD_ATTEMPTS; attempt++) {
    const buildCommand = `& '${gradleBatForPowerShell}' --no-daemon --refresh-dependencies clean build; exit $LASTEXITCODE`;
    try {
      await runLoggedProcess('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', buildCommand], { cwd: buildRoot, env }, `TELLY build ${attempt}/${MAX_DOWNLOAD_ATTEMPTS}`);
      buildCompleted = true;
      break;
    } catch (error) {
      lastBuildError = error;
      if (!isRetryableDownloadFailure(error)) throw error;
      if (attempt >= MAX_DOWNLOAD_ATTEMPTS) break;
      send('game:phase', { label: `TELLY dependency download failed · retry ${attempt + 1}/${MAX_DOWNLOAD_ATTEMPTS}`, percent: 8, reset: true });
      send('game:log', `A Gradle dependency download failed. Gradle will refresh dependencies and retry (${attempt + 1}/${MAX_DOWNLOAD_ATTEMPTS}).`);
      appendLaunchLog(`TELLY Gradle build attempt ${attempt} failed: ${getErrorText(error)}`);
      await delay(Math.min(10000, 1000 + (attempt - 1) * 1000));
    }
  }
  if (!buildCompleted) {
    const finalError = new Error(`TELLY could not download all build dependencies after ${MAX_DOWNLOAD_ATTEMPTS} attempts. Last error: ${getErrorText(lastBuildError)}. Log: ${tellyLaunchLog()}`);
    finalError.code = 'DOWNLOAD_RETRIES_EXHAUSTED';
    throw finalError;
  }

  const artifact = path.join(buildRoot, 'build', 'libs', TELLY_CLIENT_JAR);
  if (!fs.existsSync(artifact) || fs.statSync(artifact).size < 10000) {
    throw new Error(`Build finished but ${TELLY_CLIENT_JAR} was not created. Check the TELLY launch log.`);
  }
  const jarTool = path.join(path.dirname(resolvedJavaExecutable), 'jar.exe');
  if (!fs.existsSync(jarTool)) throw new Error('The selected Java 21 JDK is missing jar.exe; install a full JDK, not a JRE.');
  const listing = spawnSync(jarTool, ['tf', artifact], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
  if (listing.status !== 0) throw new Error(`The compiled TELLY JAR could not be read by the JDK archive tool. ${String(listing.stderr || listing.stdout || '').slice(-1200)}`);
  const jarEntries = new Set(String(listing.stdout || '').split(/\r?\n/).map(value => value.trim()));
  for (const requiredEntry of ['fabric.mod.json', 'ir/tellycraft/client/TellyClient.class', 'ir/tellycraft/client/TellyHud.class', 'ir/tellycraft/client/TellyMenuScreen.class']) {
    if (!jarEntries.has(requiredEntry)) throw new Error(`The compiled TELLY JAR is incomplete: missing ${requiredEntry}. The launcher will not start plain Minecraft as a substitute.`);
  }
  return artifact;
}

function isValidJarFile(file, minimumBytes = 2048) {
  try {
    const stat = fs.statSync(file);
    if (!stat.isFile() || stat.size < minimumBytes || stat.size > 300 * 1024 * 1024) return false;
    const fd = fs.openSync(file, 'r');
    const signature = Buffer.alloc(4);
    const read = fs.readSync(fd, signature, 0, 4, 0);
    fs.closeSync(fd);
    return read === 4 && signature[0] === 0x50 && signature[1] === 0x4b;
  } catch { return false; }
}

function resolveBundledTellyForgeJar() {
  const candidates = [
    app.isPackaged && process.resourcesPath
      ? path.join(process.resourcesPath, 'telly', TELLY_CLIENT_JAR)
      : '',
    path.join(__dirname, 'resources', TELLY_CLIENT_JAR)
  ].filter(Boolean);
  return candidates.find(candidate => fs.existsSync(candidate)) || null;
}

async function installTellyForgeClient(gameVersion) {
  if (gameVersion !== '1.8.9') throw new Error(`The bundled TELLY Forge core does not support Minecraft ${gameVersion}.`);
  const source = resolveBundledTellyForgeJar();
  if (!source) throw new Error('The native TELLY 1.8.9 client package is missing. Reinstall the official TELLY build; no Fabric or Gradle download is needed.');
  if (!isValidJarFile(source, 100000)) throw new Error('The bundled TELLY 1.8.9 client archive is missing, incomplete, or invalid.');
  const bytes = fs.readFileSync(source);
  if (bytes.indexOf(Buffer.from('com/tellycraft/TellyCraft.class')) < 0) {
    throw new Error('The bundled JAR does not contain the TELLY 1.8.9 entrypoint.');
  }

  const targetDir = ensureDir(modsDir());
  const manifestPath = path.join(gameRoot(), 'telly-managed-mods.json');
  let previous = { gameVersion: '', files: [] };
  try {
    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    previous = Array.isArray(parsed)
      ? { gameVersion: '', files: parsed }
      : { gameVersion: String(parsed.gameVersion || ''), files: Array.isArray(parsed.files) ? parsed.files : [] };
  } catch {}
  const previousFiles = previous.files.map(file => path.basename(String(file)));
  const destination = path.join(targetDir, TELLY_CLIENT_JAR);
  if (previous.gameVersion === gameVersion && previousFiles.includes(TELLY_CLIENT_JAR)
      && isValidJarFile(destination, 100000)) {
    return { installed: [TELLY_CLIENT_JAR], skipped: [], cached: true };
  }

  const stageDir = fs.mkdtempSync(path.join(gameRoot(), 'telly-forge-stage-'));
  try {
    const stagedJar = path.join(stageDir, TELLY_CLIENT_JAR);
    fs.copyFileSync(source, stagedJar);
    if (!isValidJarFile(stagedJar, 100000)) throw new Error('The staged TELLY 1.8.9 JAR failed validation.');
    fs.copyFileSync(stagedJar, destination);
    if (!isValidJarFile(destination, 100000)) throw new Error('The installed TELLY 1.8.9 JAR failed validation.');

    // Remove only files tracked by the previous TELLY install; leave user-installed mods untouched.
    for (const oldFile of previousFiles) {
      if (oldFile === TELLY_CLIENT_JAR) continue;
      try { fs.rmSync(path.join(targetDir, oldFile), { force: true }); } catch {}
    }
    fs.writeFileSync(manifestPath, JSON.stringify({
      gameVersion,
      loader: 'forge',
      files: [TELLY_CLIENT_JAR]
    }, null, 2));
    send('game:log', 'Native TELLY 1.8.9 Forge client installed from the bundled, prebuilt JAR. No Fabric API or Gradle build was required.');
    return { installed: [TELLY_CLIENT_JAR], skipped: [], cached: false };
  } finally {
    try { fs.rmSync(stageDir, { recursive: true, force: true }); } catch {}
  }
}

async function installTellyPerformanceMods(gameVersion, options = {}) {
  if (gameVersion === '1.8.9') return installTellyForgeClient(gameVersion);
  const targetDir = ensureDir(modsDir());
  const manifestPath = path.join(gameRoot(), 'telly-managed-mods.json');
  let previous = { gameVersion: '', files: [] };
  try {
    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    previous = Array.isArray(parsed)
      ? { gameVersion: '', files: parsed }
      : { gameVersion: String(parsed.gameVersion || ''), files: Array.isArray(parsed.files) ? parsed.files : [] };
  } catch {}
  const previousFiles = previous.files.map(file => path.basename(String(file)));
  const needsTellyClient = gameVersion === TELLY_CLIENT_SUPPORTED_VERSION;
  const needsViaFabricPlus = options.includeViaFabricPlus === true;
  const cachedClientPresent = !needsTellyClient || previousFiles.includes(TELLY_CLIENT_JAR);
  const cachedFabricApiPresent = previousFiles.some(file => /^fabric-api.*\.jar$/i.test(file));
  const cachedViaFabricPlusPresent = !needsViaFabricPlus || previousFiles.some(file => /^viafabricplus-3\.4\.9\.jar$/i.test(file));
  if (previous.gameVersion === gameVersion && previousFiles.length && cachedClientPresent && cachedFabricApiPresent && cachedViaFabricPlusPresent
      && previousFiles.every(file => isValidJarFile(path.join(targetDir, file), file === TELLY_CLIENT_JAR ? 10000 : 2048))) {
    return { installed: previousFiles, skipped: [], cached: true };
  }

  // Do not remove the previous working mod set until every required download is complete.
  const tellyClientArtifact = needsTellyClient ? await buildTellyClientArtifact() : null;
  if (!needsTellyClient) send('game:log', `The in-game TELLY PvP core is not packaged for Minecraft ${gameVersion} yet; installing only compatible Fabric components.`);

  // Keep the required runtime lean. Extra optimisation mods are user-installed from the
  // launcher catalog so a version mismatch cannot prevent the TELLY core from starting.
  const projects = [{ projectId: 'P7dR8mSH', label: 'Fabric API', required: true }];
  if (needsViaFabricPlus) projects.push({ projectId: 'rIC2XJV4', versionId: TELLY_VIAFABRICPLUS_VERSION_ID, label: 'ViaFabricPlus 3.4.9 (1.8.9 server protocol bridge)', required: true });
  const stageDir = fs.mkdtempSync(path.join(gameRoot(), 'telly-stage-'));
  const installed = [];
  const skipped = [];
  try {
    for (const project of projects) {
      const { projectId, versionId: pinnedVersionId, label, required } = project;
      try {
        let entry;
        if (pinnedVersionId) {
          entry = await fetchWithDownloadRetry(
            `https://api.modrinth.com/v2/version/${encodeURIComponent(pinnedVersionId)}`,
            { headers: modrinthHeaders }, `${label} metadata`, response => response.json()
          );
          if (!Array.isArray(entry?.game_versions) || !entry.game_versions.includes(gameVersion) || !Array.isArray(entry?.loaders) || !entry.loaders.includes('fabric')) {
            throw new Error(`${label} is not marked compatible with Minecraft ${gameVersion} + Fabric.`);
          }
        } else {
          const params = new URLSearchParams({ game_versions: JSON.stringify([gameVersion]), loaders: JSON.stringify(['fabric']) });
          const versions = await fetchWithDownloadRetry(
            `https://api.modrinth.com/v2/project/${projectId}/version?${params}`,
            { headers: modrinthHeaders }, `${label} metadata`, response => response.json()
          );
          entry = (versions || []).find(v => v.version_type === 'release') || (versions || [])[0];
        }
        const file = entry?.files?.find(f => f.primary) || entry?.files?.[0];
        if (!file?.url || !file.url.startsWith('https://cdn.modrinth.com/')) {
          throw new Error(`No compatible ${label} file is published for Minecraft ${gameVersion}.`);
        }
        const bytes = await fetchWithDownloadRetry(
          file.url, { headers: modrinthHeaders }, `${label} file`, async response => {
            const downloaded = Buffer.from(await response.arrayBuffer());
            if (downloaded.length < 2048 || downloaded.length > 80 * 1024 * 1024 || downloaded[0] !== 0x50 || downloaded[1] !== 0x4b) {
              throw new Error(`${label} download is incomplete or is not a valid JAR archive.`);
            }
            const expectedHash = file.hashes?.sha512 || file.hashes?.sha1;
            if (expectedHash) {
              const algorithm = file.hashes?.sha512 ? 'sha512' : 'sha1';
              const actualHash = crypto.createHash(algorithm).update(downloaded).digest('hex').toLowerCase();
              if (actualHash !== String(expectedHash).toLowerCase()) throw new Error(`${label} checksum verification failed; the downloaded JAR was rejected.`);
            }
            return downloaded;
          }
        );
        const filename = path.basename(file.filename || `${projectId}.jar`).replace(/[^a-zA-Z0-9._-]/g, '_');
        fs.writeFileSync(path.join(stageDir, filename), bytes);
        installed.push(filename);
        send('game:log', `TELLY component downloaded and verified: ${label}`);
      } catch (error) {
        if (required) throw new Error(`Required component ${label} could not be installed: ${error.message}`);
        skipped.push(label);
        send('game:log', `Optional TELLY component skipped: ${label} · ${error.message}`);
      }
    }

    if (!installed.includes('fabric-api.jar') && !installed.some(name => /^fabric-api.*\.jar$/i.test(name))) {
      throw new Error(`Fabric API was not downloaded for Minecraft ${gameVersion}. The TELLY Fabric client cannot start without it.`);
    }
    if (tellyClientArtifact) {
      if (!isValidJarFile(tellyClientArtifact, 10000)) throw new Error('The built TELLY client JAR failed its archive validation.');
      fs.copyFileSync(tellyClientArtifact, path.join(stageDir, TELLY_CLIENT_JAR));
      installed.push(TELLY_CLIENT_JAR);
    }

    // Copy fully downloaded files into the game mods folder first, then prune old TELLY-managed files.
    for (const filename of installed) {
      const source = path.join(stageDir, filename);
      const destination = path.join(targetDir, filename);
      fs.copyFileSync(source, destination);
      if (!isValidJarFile(destination, filename === TELLY_CLIENT_JAR ? 10000 : 2048)) {
        throw new Error(`The installed ${filename} file did not pass verification.`);
      }
    }
    const keep = new Set(installed);
    for (const oldFile of previousFiles) {
      if (keep.has(oldFile)) continue;
      try { fs.rmSync(path.join(targetDir, oldFile), { force: true }); } catch {}
    }
    fs.writeFileSync(manifestPath, JSON.stringify({ gameVersion, legacyProtocol: needsViaFabricPlus ? '1.8.9' : null, files: installed }, null, 2));
    if (tellyClientArtifact) send('game:log', 'TELLY in-game PvP client installed and verified.');
    if (needsViaFabricPlus) send('game:log', 'ViaFabricPlus installed. In Minecraft Multiplayer, open ViaFabricPlus and select protocol 1.8.9, or set 1.8.9 on the specific server entry.');
    return { installed, skipped, cached: false };
  } finally {
    try { fs.rmSync(stageDir, { recursive: true, force: true }); } catch {}
  }
}

function requiredJavaMajor(versionId){
  const match=String(versionId).match(/^1\.(\d+)(?:\.(\d+))?/);
  if(!match)return null;
  const minor=Number(match[1]),patch=Number(match[2]||0);
  if(minor>=21)return 21;
  if(minor===20)return patch>=5?21:17;
  if(minor>=18)return 17;
  if(minor===17)return 16;
  return 8;
}
function readJavaMajor(executable){
  if(!executable||!fs.existsSync(executable))return null;
  try{
    const result=spawnSync(executable,['-version'],{encoding:'utf8',timeout:5000,windowsHide:true});
    const output=`${result.stderr||''}\n${result.stdout||''}`;
    const match=output.match(/version\s+"?(1\.)?(\d+)(?:[._+\-][\w.\-]+)?"?/i);
    if(!match)return null;
    return Number(match[2]);
  }catch{return null;}
}
function safeStringify(value){try{return JSON.stringify(value);}catch{return String(value);}}
function summarizeMinecraftLog(logText){
  const lines=String(logText||'').split(/\r?\n/).filter(Boolean);
  const hits=lines.filter(line=>/\b(fatal|exception|error|failed|unsupported|requires Java|could not|missing|invalid)\b/i.test(line));
  return hits.slice(-12).join('\n');
}
ipcMain.handle('game:launch', async (_e, request = {}) => {
  const launchStartedAt = Date.now();
  if (gameProcess || launchInProgress) throw new Error('Minecraft is already launching or running.');
  launchInProgress = true;
  try {
  const account = state.accounts.find(a => a.id === state.activeAccountId);
  if (!account) throw new Error('Add or select a Minecraft account before launching.');
  const selectedVersionId = String(request.version || state.selectedVersion || '').trim();
  if (!selectedVersionId) throw new Error('Select a version in Versions first.');
  const launchType = String(request.type || state.versionType || 'release');
  const isTelly = launchType === 'telly';
  const isLegacyServerCompatibility = false;
  // The selected TELLY version is the actual Minecraft runtime, not a protocol-translation alias.
  const versionId = selectedVersionId;
  if (isTelly && !TELLY_FULL_CLIENT_VERSIONS.has(versionId)) {
    throw new Error(`The native TELLY core is built for Minecraft 1.8.9. Select TELLY 1.8.9 in the version list.`);
  }
  if (isTelly) {
    send('game:log', 'Preparing native Minecraft 1.8.9 with Forge and the bundled TELLY client.');
    send('game:phase', { label: 'Preparing TELLY 1.8.9 · Forge runtime', percent: 1, reset: true });
  }

  const { Launcher, CrackAuth, MicrosoftAuth } = await import('eml-lib');
  let launchAccount;
  if (account.type === 'microsoft') {
    const secrets = readSecrets();
    launchAccount = secrets[`account:${account.id}`];
    if (!launchAccount) throw new Error('The Microsoft session is missing. Remove and add this account again.');
    const auth = new MicrosoftAuth(mainWindow);
    try {
      const valid = await auth.validate(launchAccount);
      if (!valid) {
        launchAccount = await auth.refresh(launchAccount);
        secrets[`account:${account.id}`] = launchAccount;
        writeSecrets(secrets);
      }
    } catch (error) {
      throw new Error(`Microsoft session could not be refreshed. Remove and add the account again. ${error.message}`);
    }
  } else {
    launchAccount = new CrackAuth().auth(account.name);
  }

  try { applyResourcePacks(); applyPerformanceOptions(versionId); applySelectedGameLanguage(); }
  catch (error) { send('game:log', `Game option warning: ${error.message}`); }

  let loader = { loader: 'vanilla' };
  const savedLoader = String(request.loader || state.modLoader || 'vanilla').toLowerCase();
  const requestedLoader = isTelly ? 'forge' : savedLoader;
  if (!['vanilla','fabric','forge','neoforge','quilt'].includes(requestedLoader)) throw new Error('Unsupported mod loader selected.');
  if (isTelly) send('game:log', 'TELLY native 1.8.9 selected: Minecraft 1.8.9 + Forge + bundled TELLY JAR.');
  if (requestedLoader !== 'vanilla') {
    send('game:phase', { label: `Preparing ${requestedLoader} loader`, percent: 2 });
    try {
      const loaderVersion = await getLoaderBuildWithRetry(requestedLoader, versionId);
      loader = { loader: requestedLoader, version: loaderVersion };
      send('game:log', `${requestedLoader} loader ${loaderVersion} selected for Minecraft ${versionId}. The launcher engine will install missing loader/game files during this launch.`);
      if (isTelly && requestedLoader === 'forge' && loader.loader === 'forge') {
        const result = await installTellyPerformanceMods(versionId);
        send('game:log', `TELLY Forge client: ${result.installed.length} bundled component(s) ready${result.cached ? ' (cached)' : ''}.`);
      }
    } catch (error) {
      const errorText = String(error?.message || '');
      appendLaunchLog(`LOADER PREPARATION FAILED for ${versionId}: ${errorText}`);
      if (isTelly) throw new Error(`TELLY could not prepare the required Forge runtime for Minecraft ${versionId}. It has stopped instead of opening unmodified Vanilla Minecraft. Details: ${errorText}`);
      throw error;
    }
  }

  // Avoid stale Java paths and excessive heap sizes causing an immediate JVM exit.
  let java = { install: 'auto' };
  const requiredMajor = requiredJavaMajor(versionId);
  if (state.javaPath) {
    const configuredJava = String(state.javaPath).trim().replace(/^"|"$/g, '').replace(/javaw\.exe$/i, 'java.exe');
    if (fs.existsSync(configuredJava) && /java\.exe$/i.test(configuredJava)) {
      const detectedMajor = readJavaMajor(configuredJava);
      if (!detectedMajor || (requiredMajor && detectedMajor !== requiredMajor)) {
        appendLaunchLog(`Configured Java could not be verified or is incompatible (detected=${detectedMajor || 'unknown'}, expected=${requiredMajor || 'automatic'}); using EML-managed Java instead.`);
        send('game:log', `The saved Java path could not be verified for Minecraft ${versionId}; TELLY will select a compatible Java runtime automatically.`);
      } else {
        java = { install: 'manual', absolutePath: configuredJava };
      }
    } else {
      appendLaunchLog(`Saved Java path is missing or invalid; falling back to EML-managed Java: ${state.javaPath}`);
      state.javaPath = '';
      writeState();
    }
  }
  appendLaunchLog(`Java compatibility target: ${requiredMajor || 'EML automatic'}; configured=${state.javaPath || 'auto'}`);
  const totalRamGB = os.totalmem() / (1024 ** 3);
  const freeRamGB = os.freemem() / (1024 ** 3);
  const safeMaxGB = Math.max(2, Math.min(Math.floor(totalRamGB - 2), Math.floor(freeRamGB - 1) || 2));
  const requestedMaxGB = Math.max(2, Number(state.memoryMax) || 4);
  const maxRamGB = Math.min(requestedMaxGB, safeMaxGB);
  const minRamGB = Math.min(Math.max(2, Number(state.memoryMin) || 2), maxRamGB);
  const minRam = minRamGB * 1024;
  const maxRam = maxRamGB * 1024;
  appendLaunchLog(`Launch request: selectedVersion=${selectedVersionId}; runtimeVersion=${versionId}; type=${launchType}; legacyProtocol=none; account=${account.name}; root=${gameRoot()}; java=${java.install}; RAM=${minRamGB}-${maxRamGB}GB; system=${totalRamGB.toFixed(1)}GB total/${freeRamGB.toFixed(1)}GB free`);
  const launcherConfig = {
    root: 'telly',
    account: launchAccount,
    minecraft: { version: versionId, loader },
    java,
    memory: { min: minRam, max: maxRam },
    storage: 'shared',
    cleaning: { enabled: false, ignored: ['options.txt', 'saves/', 'resourcepacks/', 'screenshots/', 'shaderpacks/', 'mods/', 'logs/', 'crash-reports/'] }
  };

  const gameStorage = ensureDir(gameRoot());
  appendLaunchLog(`EML game root resolved to ${gameStorage}`);
  send('game:log', `Game storage: ${gameStorage}`);

  for (let attempt = 1; attempt <= MAX_DOWNLOAD_ATTEMPTS; attempt++) {
    let aggregateDownloadProgress = 0;
    let launchEventReceived = false;
    const attemptDownloadErrors = [];
    const launcher = new Launcher(launcherConfig);
    gameProcess = launcher;
    send('game:phase', { label: attempt === 1 ? 'Checking installed game files' : `Retrying download · attempt ${attempt}/${MAX_DOWNLOAD_ATTEMPTS}`, percent: 0, reset: true });
    send('game:log', attempt === 1
      ? `Preparing ${versionId} for ${account.name}. TELLY checks the shared game folder and downloads missing files.`
      : `Starting clean download check, attempt ${attempt}/${MAX_DOWNLOAD_ATTEMPTS}.`);
    appendLaunchLog(`EML launch attempt ${attempt}/${MAX_DOWNLOAD_ATTEMPTS}: version=${versionId}; loader=${loader.loader}`);

    launcher.on('launch_debug', line => { appendLaunchLog(`[EML attempt ${attempt}] ${line}`); send('game:log', String(line)); });
    launcher.on('launch_data', line => { appendLaunchLog(`[GAME] ${line}`); send('game:log', String(line)); });
    launcher.on('launch_compute_download', () => {
      send('game:phase', { label: 'Checking local files', percent: aggregateDownloadProgress });
      send('game:log', 'Checking existing assets and libraries before downloading…');
    });
    launcher.on('launch_check_java', () => send('game:phase', { label: 'Checking Java runtime', percent: 98 }));
    launcher.on('launch_copy_assets', () => send('game:phase', { label: 'Preparing assets', percent: 98 }));
    launcher.on('launch_extract_natives', () => send('game:phase', { label: 'Preparing native libraries', percent: 99 }));
    launcher.on('launch_install_loader', info => {
      send('game:phase', { label: `Installing ${info?.type || 'game'} components`, percent: 96 });
      send('game:log', `Preparing ${info?.type || 'Vanilla'} for ${versionId}…`);
    });
    launcher.on('launch_download', info => {
      const totalFiles = Number(info?.total?.amount) || 0;
      const downloadedFiles = Number(info?.downloaded?.amount) || 0;
      const totalBytes = Number(info?.total?.size) || 0;
      const downloadedBytes = Number(info?.downloaded?.size) || 0;
      let ratio = totalFiles > 0 ? downloadedFiles / totalFiles : (totalBytes > 0 ? downloadedBytes / totalBytes : 0);
      ratio = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
      aggregateDownloadProgress = Math.max(aggregateDownloadProgress, Math.min(93, ratio * 93));
      const now = Date.now();
      const speed = launcher._tellyLastAt ? Math.max(0, downloadedBytes - (launcher._tellyLastBytes || 0)) / Math.max(.001, (now - launcher._tellyLastAt) / 1000) : (Number(info?.speed) || 0);
      launcher._tellyLastBytes = downloadedBytes; launcher._tellyLastAt = now;
      const downloadedLabel = totalFiles > 0 ? `${downloadedFiles}/${totalFiles} files` : `${formatBytes(downloadedBytes)} / ${totalBytes ? formatBytes(totalBytes) : 'size unknown'}`;
      send('game:download-status', { type: 'Minecraft game files', filename: downloadedLabel, percent: ratio * 100, downloadedBytes, totalBytes, speedBytesPerSecond: speed, overall: true });
      send('game:phase', { label: `Downloading game files · ${downloadedLabel} · ${formatBytes(speed)}/s`, percent: aggregateDownloadProgress });
    });
    let lastTransferBytes = 0; let lastTransferAt = Date.now();
    launcher.on('download_progress', info => {
      const total = Number(info?.total?.size) || 0;
      const downloaded = Number(info?.downloaded?.size) || 0;
      const filePercent = total > 0 ? Math.max(0, Math.min(100, downloaded / total * 100)) : 0;
      const now = Date.now();
      const speed = Number(info?.speed) || Math.max(0, downloaded - lastTransferBytes) / Math.max(.001, (now - lastTransferAt) / 1000);
      lastTransferBytes = downloaded; lastTransferAt = now;
      const allTotal = Number(info?.total?.size) || total;
      send('game:download-status', { type: String(info?.type || 'game'), filename: String(info?.filename || ''), percent: filePercent, downloadedBytes: downloaded, totalBytes: total, speedBytesPerSecond: speed, overall: false });
    });
    launcher.on('download_end', info => send('game:log', `Download group complete: ${Number(info?.amount) || 0} files.`));
    launcher.on('download_error', info => {
      const failure = {
        filename: String(info?.filename || ''),
        type: String(info?.type || 'unknown'),
        message: String(info?.message || 'Download failed')
      };
      const detail = `${failure.filename || 'Unknown file'} (${failure.type}): ${failure.message}`;
      attemptDownloadErrors.push(failure);
      appendLaunchLog(`DOWNLOAD ERROR attempt ${attempt}: ${detail}`);
      send('game:log', `Download failed: ${detail}`);
    });
    launcher.on('patch_error', info => {
      const failure = {
        filename: String(info?.filename || ''),
        type: 'patch',
        message: String(info?.message || 'File patch failed')
      };
      const detail = `${failure.filename || 'Unknown file'}: ${failure.message}`;
      attemptDownloadErrors.push(failure);
      appendLaunchLog(`PATCH ERROR attempt ${attempt}: ${detail}`);
      send('game:log', `File preparation failed: ${detail}`);
    });
    launcher.on('java_info', info => { appendLaunchLog(`Java runtime: ${JSON.stringify(info || {})}`); send('game:log', `Java ${info?.version || ''} (${info?.arch || ''})`); });
    launcher.on('launch_launch', info => {
      launchEventReceived = true;
      launchInProgress = false;
      send('game:phase', { label: 'Launching Minecraft', percent: 100 });
      send('game:started', { version: versionId, username: account.name, loader: info?.loader || loader.loader });
    });
    let crashEventReceived = false;
    launcher.on('launch_crash', info => {
      crashEventReceived = true;
      appendLaunchLog(`CRASH EVENT: ${safeStringify(info || {})}`);
      const logFile = findLatestGameLog(info?.crashData || info);
      const tail = logFile ? tailText(logFile, 9000) : '';
      if (tail) appendLaunchLog(`LATEST.LOG TAIL (${logFile}):\n${tail}`);
      const summary = info?.crashData?.message || info?.crashData?.error || info?.message || summarizeMinecraftLog(tail);
      const message = `Minecraft exited with code ${info?.exitCode ?? info?.code ?? 'unknown'}.${summary ? `\n${summary}` : ''} Game folder: ${gameStorage}. Logs: ${logFile || tellyLaunchLog()}`;
      send('game:error', message);
    });
    launcher.on('launch_close', code => {
      appendLaunchLog(`Minecraft process closed with exit code ${code}`);
      gameProcess = null;
      launchInProgress = false;
      setTimeout(() => {
        const logFile = findLatestGameLog({});
        const tail = logFile ? tailText(logFile, 12000) : '';
        if (tail) appendLaunchLog(`LATEST.LOG AFTER CLOSE (${logFile}):\n${tail}`);
        if (Number(code) !== 0) {
          if (!crashEventReceived) {
            const summary = summarizeMinecraftLog(tail);
            send('game:error', `Minecraft exited with code ${code}.${summary ? `\n\n${summary}` : ''}\nGame folder: ${gameStorage}\nMinecraft log: ${logFile || 'not found'}\nTELLY log: ${tellyLaunchLog()}`);
          }
          return;
        }
        send('game:closed', code);
      }, 500);
    });

    try {
      await launcher.launch();
      if (launchEventReceived) {
        launchInProgress = false;
        appendLaunchLog(`Minecraft launch event received successfully on attempt ${attempt}; any earlier file errors were recovered by the launcher engine.`);
        return { started: true, attempts: attempt };
      }
      if (attemptDownloadErrors.length) {
        const eventDetails = attemptDownloadErrors.slice(-5).map(item => `${item.filename || 'Unknown file'} (${item.type}): ${item.message}`).join('\n');
        const downloadError = new Error(eventDetails);
        downloadError.code = 'DOWNLOAD_ERROR';
        throw downloadError;
      }
      launchInProgress = false;
      appendLaunchLog(`EML launch() completed without a process-start event on attempt ${attempt}.`);
      throw new Error('The launcher finished preparing Minecraft but did not report that the game process started. Check the diagnostic logs.');
    } catch (error) {
      // Once EML has spawned Minecraft, never start a second copy automatically.
      if (launchEventReceived) {
        launchInProgress = false;
        appendLaunchLog(`EML reported a post-spawn warning after Minecraft had already started on attempt ${attempt}: ${getErrorText(error)}`);
        send('game:log', `The game process was already started. A late launcher warning was recorded: ${getErrorText(error)}`);
        return { started: true, attempts: attempt, warning: getErrorText(error) };
      }
      gameProcess = null;
      const eventDetails = attemptDownloadErrors.slice(-5).map(item => `${item.filename || 'Unknown file'} (${item.type}): ${item.message}`).join('\n');
      const details = attemptDownloadErrors.length
        ? `${getErrorText(error)}\nDownload event details:\n${eventDetails}`
        : getErrorText(error);
      const retryable = attemptDownloadErrors.length > 0 || isRetryableDownloadFailure(error);
      appendLaunchLog(`LAUNCH ATTEMPT ${attempt} FAILED (${retryable ? 'retryable download failure' : 'non-retryable'}): ${details}`);
      if (!retryable) throw error;
      if (attempt >= MAX_DOWNLOAD_ATTEMPTS) {
        const finalError = new Error(`TELLY could not download or verify the required Minecraft files after ${MAX_DOWNLOAD_ATTEMPTS} attempts. Check your internet connection, available disk space and Windows security software, then try again.\nLast error: ${details}\nFull log: ${tellyLaunchLog()}`);
        finalError.code = 'DOWNLOAD_RETRIES_EXHAUSTED';
        throw finalError;
      }
      const removedNamed = removeFailedDownloadFiles(gameStorage, attemptDownloadErrors);
      const removedPartial = removePartialDownloadFiles(gameStorage);
      const removed = removedNamed + removedPartial;
      send('game:phase', { label: `Download interrupted · retrying ${attempt + 1}/${MAX_DOWNLOAD_ATTEMPTS}`, percent: 0, reset: true });
      send('game:log', `A download did not complete. TELLY removed ${removedNamed} failed file(s) and ${removedPartial} temporary partial file(s), then will download the missing files again (${attempt + 1}/${MAX_DOWNLOAD_ATTEMPTS}).`);
      appendLaunchLog(`Prepared retry ${attempt + 1}; removed ${removedNamed} named failed file(s) and ${removedPartial} temporary partial file(s).`);
      await delay(Math.min(10000, 1000 + (attempt - 1) * 1000));
    }
  }
  throw new Error(`TELLY download did not complete after ${MAX_DOWNLOAD_ATTEMPTS} attempts. Full log: ${tellyLaunchLog()}`);
  } catch (error) {
    gameProcess = null;
    launchInProgress = false;
    const detail = error?.stack || error?.message || String(error);
    const logCandidate = findLatestGameLog({});
    const logIsFromThisAttempt = !!logCandidate && (() => { try { return fs.statSync(logCandidate).mtimeMs >= launchStartedAt - 1500; } catch { return false; } })();
    const latestLog = logIsFromThisAttempt ? logCandidate : null;
    const minecraftTail = latestLog ? tailText(latestLog, 12000) : '';
    if (logCandidate && !latestLog) appendLaunchLog(`Ignored stale Minecraft log from an earlier session (not modified during this launch): ${logCandidate}`);
    appendLaunchLog(`LAUNCH HANDLER ERROR: ${detail}`);
    if (minecraftTail) appendLaunchLog(`LATEST MINECRAFT LOG (${latestLog}):\n${minecraftTail}`);
    send('game:log', `[ERROR] ${detail}`);
    send('game:error', `${error?.message || String(error)}${minecraftTail ? `\n\nLast Minecraft log lines:\n${minecraftTail.slice(-7000)}` : ''}\n\nMinecraft log: ${latestLog || 'not found'}\nTELLY log: ${tellyLaunchLog()}`);
    throw error;
  }
});
ipcMain.handle('game:stop', () => {
  if (!gameProcess) return true;
  throw new Error('Close the Minecraft game window to stop the session.');
});

function registerTellyHotkeys(){
  globalShortcut.unregisterAll();
  const mapping=state.hotkeys||{};
  const register=(accelerator,kind)=>{
    const key=String(accelerator||'').trim();
    if(!key)return false;
    try{return globalShortcut.register(key,async()=>{
      if(!obsClient||!obsConnected){send('shortcut:notice',`OBS is not connected; ${kind} hotkey ignored.`);return;}
      try{if(kind==='record'){const status=await obsClient.call('GetRecordStatus');await obsClient.call(status.outputActive?'StopRecord':'StartRecord');}
      else{const status=await obsClient.call('GetStreamStatus');await obsClient.call(status.outputActive?'StopStream':'StartStream');}}
      catch(error){send('shortcut:notice',`OBS hotkey error: ${error.message}`);}
    });}catch{return false;}
  };
  const recordOk=register(mapping.record,'record');
  const streamOk=register(mapping.stream,'stream');
  send('shortcut:status',{record:recordOk,stream:streamOk});
  return {record:recordOk,stream:streamOk};
}
ipcMain.handle('shortcuts:register',(_e,hotkeys={})=>{
  const clean={record:String(hotkeys.record||'F9').slice(0,40),stream:String(hotkeys.stream||'F10').slice(0,40)};
  state.hotkeys=clean;writeState();return registerTellyHotkeys();
});

function ensureObsClient(){
  if(!obsClient){const {OBSWebSocket}=require('obs-websocket-js');obsClient=new OBSWebSocket();obsClient.on('ConnectionClosed',()=>{obsConnected=false;send('obs:connection',false);});}
  return obsClient;
}
ipcMain.handle('obs:connect',async(_e,config={})=>{
  const host=String(config.host||state.obs.host||'127.0.0.1').trim();const port=Math.max(1,Math.min(65535,Number(config.port)||4455));
  const password=String(config.password || getSecret('obsPassword'));
  const obs=ensureObsClient();
  try{
    await obs.connect(`ws://${host}:${port}`,password||undefined,{rpcVersion:1});obsConnected=true;
    state.obs.host=host;state.obs.port=port;writeState();if(config.password) setSecret('obsPassword',password);
    const version=await obs.call('GetVersion');send('obs:connection',true);
    return {connected:true,obsVersion:version.obsVersion||'OBS',rpcVersion:version.negotiatedRpcVersion};
  }catch(error){obsConnected=false;send('obs:connection',false);throw new Error(`OBS connection failed: ${error.message}`);}
});
ipcMain.handle('obs:disconnect',async()=>{if(obsClient&&obsConnected)await obsClient.disconnect();obsConnected=false;return true;});
ipcMain.handle('obs:record',async(_e,action)=>{
  if(!obsClient||!obsConnected)throw new Error('Connect to OBS first.');
  if(action==='start')await obsClient.call('StartRecord');else await obsClient.call('StopRecord');
  return await obsClient.call('GetRecordStatus');
});
ipcMain.handle('obs:stream',async(_e,config={})=>{
  if(!obsClient||!obsConnected)throw new Error('Connect to OBS first.');
  if(config.action==='configure'){
    const server=String(config.server||'').trim(),key=String(config.key||'');if(!server||!key)throw new Error('Enter the RTMP server URL and stream key.');
    await obsClient.call('SetStreamServiceSettings',{streamServiceType:'rtmp_custom',streamServiceSettings:{server,key,use_auth:false}});
    setSecret('obsStreamKey',key);state.obs.serverUrl=server;writeState();return {configured:true};
  }
  if(config.action==='start')await obsClient.call('StartStream');else await obsClient.call('StopStream');
  return await obsClient.call('GetStreamStatus');
});
ipcMain.handle('obs:status',async()=>{
  if(!obsClient||!obsConnected)throw new Error('Connect to OBS first.');
  const [record,stream,sceneList,inputList,recordDir,video]=await Promise.all([
    obsClient.call('GetRecordStatus'),obsClient.call('GetStreamStatus'),obsClient.call('GetSceneList'),obsClient.call('GetInputList'),obsClient.call('GetRecordDirectory'),obsClient.call('GetVideoSettings')
  ]);
  const inputs=await Promise.all((inputList.inputs||[]).map(async input=>{
    let inputMuted=false,inputVolumeMul=1,inputVolumeDb=0;
    try{const muted=await obsClient.call('GetInputMute',{inputName:input.inputName});inputMuted=!!muted.inputMuted;}catch{}
    try{const volume=await obsClient.call('GetInputVolume',{inputName:input.inputName});inputVolumeMul=Number(volume.inputVolumeMul)||1;inputVolumeDb=Number(volume.inputVolumeDb)||0;}catch{}
    return {...input,inputMuted,inputVolumeMul,inputVolumeDb};
  }));
  return {record,stream,scenes:sceneList.scenes||[],currentScene:sceneList.currentProgramSceneName||'',inputs,recordDirectory:recordDir.recordDirectory,video};
});
ipcMain.handle('obs:set-record-dir',async(_e,folder)=>{if(!obsClient||!obsConnected)throw new Error('Connect to OBS first.');await obsClient.call('SetRecordDirectory',{recordDirectory:folder});state.obs.recordPath=folder;writeState();return true;});
ipcMain.handle('obs:set-video',async(_e,settings)=>{if(!obsClient||!obsConnected)throw new Error('Connect to OBS first.');const clean={baseWidth:Number(settings.baseWidth)||1920,baseHeight:Number(settings.baseHeight)||1080,outputWidth:Number(settings.outputWidth)||1920,outputHeight:Number(settings.outputHeight)||1080,fpsNumerator:Number(settings.fpsNumerator)||60,fpsDenominator:Number(settings.fpsDenominator)||1};await obsClient.call('SetVideoSettings',clean);state.obs.width=clean.outputWidth;state.obs.height=clean.outputHeight;state.obs.fps=clean.fpsNumerator;writeState();return true;});
ipcMain.handle('obs:set-bitrate',async(_e,bitrate)=>{
  if(!obsClient||!obsConnected)throw new Error('Connect to OBS first.');
  const targetBitrate=Math.max(1000,Math.min(50000,Number(bitrate)||6000));
  const list=await obsClient.call('GetOutputList');
  const outputs=list.outputs||[];
  const candidates=outputs.filter(o=>/stream/i.test(String(o.outputName||''))||/stream/i.test(String(o.outputKind||'')));
  let applied=false;
  for(const output of candidates){
    try{
      const current=await obsClient.call('GetOutputSettings',{outputName:output.outputName});
      const settings={...(current.outputSettings||{}),bitrate:targetBitrate};
      await obsClient.call('SetOutputSettings',{outputName:output.outputName,outputSettings:settings});
      applied=true;break;
    }catch{}
  }
  state.obs.bitrate=targetBitrate;writeState();
  return {saved:true,applied,bitrate:targetBitrate};
});
ipcMain.handle('obs:mute',async(_e,config)=>{if(!obsClient||!obsConnected)throw new Error('Connect to OBS first.');await obsClient.call('SetInputMute',{inputName:config.name,inputMuted:!!config.muted});return true;});
ipcMain.handle('obs:volume',async(_e,config)=>{if(!obsClient||!obsConnected)throw new Error('Connect to OBS first.');const inputVolumeMul=Math.max(0,Math.min(2,Number(config.volume)||0));await obsClient.call('SetInputVolume',{inputName:config.name,inputVolumeMul});return {name:config.name,inputVolumeMul};});
ipcMain.handle('obs:set-scene',async(_e,name)=>{if(!obsClient||!obsConnected)throw new Error('Connect to OBS first.');await obsClient.call('SetCurrentProgramScene',{sceneName:name});return true;});
ipcMain.handle('logs:read', () => {
  const minecraftLog = findLatestGameLog({});
  return {
    launcherLog: tailText(tellyLaunchLog(), 180000),
    minecraftLog: minecraftLog ? tailText(minecraftLog, 180000) : '',
    launcherPath: tellyLaunchLog(),
    minecraftPath: minecraftLog || '',
    directory: ensureDir(gameLogDir())
  };
});
ipcMain.handle('logs:export', async () => {
  const minecraftLog = findLatestGameLog({});
  const content = [
    '===== TELLY LAUNCHER LOG =====',
    `Path: ${tellyLaunchLog()}`,
    tailText(tellyLaunchLog(), 180000),
    '',
    '===== MINECRAFT latest.log =====',
    `Path: ${minecraftLog || 'not found'}`,
    minecraftLog ? tailText(minecraftLog, 180000) : 'No Minecraft latest.log was found.'
  ].join('\r\n');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Export TELLY diagnostic logs',
    defaultPath: path.join(app.getPath('downloads'), `TELLY-logs-${stamp}.txt`),
    filters: [{ name: 'Text log', extensions: ['txt'] }]
  });
  if (result.canceled || !result.filePath) return { canceled: true };
  fs.writeFileSync(result.filePath, content, 'utf8');
  return { canceled: false, filePath: result.filePath };
});
ipcMain.handle('logs:open-folder', async () => {
  ensureDir(gameLogDir());
  const error = await shell.openPath(gameLogDir());
  if (error) throw new Error(error);
  return true;
});
ipcMain.handle('clipboard:write',(_e,value)=>{clipboard.writeText(String(value||''));return true;});
ipcMain.handle('app:open-url',async(_e,url)=>{if(typeof url==='string'&&/^https:\/\//i.test(url))await shell.openExternal(url);});
