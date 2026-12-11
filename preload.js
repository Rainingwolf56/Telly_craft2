const { contextBridge, ipcRenderer } = require('electron');

const ALLOWED_EVENTS = new Set([
  'game:log','game:phase','game:download-status','game:started','game:closed','game:error',
  'obs:connection','shortcut:status','shortcut:notice'
]);

contextBridge.exposeInMainWorld('telly', {
  getState: () => ipcRenderer.invoke('state:get'),
  patchState: patch => ipcRenderer.invoke('state:patch', patch),
  addOfflineAccount: username => ipcRenderer.invoke('account:add-offline', username),
  addMicrosoftAccount: () => ipcRenderer.invoke('account:add-microsoft'),
  activateAccount: id => ipcRenderer.invoke('account:activate', id),
  removeAccount: id => ipcRenderer.invoke('account:remove', id),
  importSkin: () => ipcRenderer.invoke('files:import-skin'),
  getSkinPreview: id => ipcRenderer.invoke('files:skin-preview', id),
  removeSkin: id => ipcRenderer.invoke('files:remove-skin', id),
  getDefaultSkin: variant => ipcRenderer.invoke('skin:default', variant),
  getSystemInfo: () => ipcRenderer.invoke('system:info'),
  importResourcePack: () => ipcRenderer.invoke('files:import-resource-pack'),
  openFolder: folder => ipcRenderer.invoke('files:open-folder', folder),
  chooseFolder: () => ipcRenderer.invoke('files:choose-folder'),
  chooseJava: () => ipcRenderer.invoke('files:choose-java'),
  listVersions: () => ipcRenderer.invoke('versions:list'),
  listInstalledVersions: () => ipcRenderer.invoke('versions:installed'),
  removeInstalledVersion: id => ipcRenderer.invoke('versions:remove', id),
  launchGame: options => ipcRenderer.invoke('game:launch', options),
  stopGame: () => ipcRenderer.invoke('game:stop'),
  readLaunchLogs: () => ipcRenderer.invoke('logs:read'),
  exportLaunchLogs: () => ipcRenderer.invoke('logs:export'),
  openLaunchLogFolder: () => ipcRenderer.invoke('logs:open-folder'),
  pingServer: address => ipcRenderer.invoke('server:ping', address),
  searchResourcePacks: query => ipcRenderer.invoke('catalog:search-resourcepacks', query),
  downloadResourcePack: id => ipcRenderer.invoke('catalog:download-resourcepack', id),
  searchMods: query => ipcRenderer.invoke('catalog:search-mods', query),
  downloadMod: id => ipcRenderer.invoke('catalog:download-mod', id),
  listMods: () => ipcRenderer.invoke('mods:list'),
  toggleMod: name => ipcRenderer.invoke('mods:toggle', name),
  removeMod: name => ipcRenderer.invoke('mods:remove', name),
  exportProfile: profile => ipcRenderer.invoke('profile:export', profile),
  importProfile: () => ipcRenderer.invoke('profile:import'),
  obsConnect: config => ipcRenderer.invoke('obs:connect', config),
  obsDisconnect: () => ipcRenderer.invoke('obs:disconnect'),
  obsRecord: action => ipcRenderer.invoke('obs:record', action),
  obsStream: config => ipcRenderer.invoke('obs:stream', config),
  obsStatus: () => ipcRenderer.invoke('obs:status'),
  obsSetRecordDir: folder => ipcRenderer.invoke('obs:set-record-dir', folder),
  obsSetVideo: settings => ipcRenderer.invoke('obs:set-video', settings),
  obsSetBitrate: bitrate => ipcRenderer.invoke('obs:set-bitrate', bitrate),
  obsMute: config => ipcRenderer.invoke('obs:mute', config),
  obsVolume: config => ipcRenderer.invoke('obs:volume', config),
  obsSetScene: name => ipcRenderer.invoke('obs:set-scene', name),
  registerShortcuts: hotkeys => ipcRenderer.invoke('shortcuts:register', hotkeys),
  copyText: value => ipcRenderer.invoke('clipboard:write', value),
  openUrl: url => ipcRenderer.invoke('app:open-url', url),
  on: (channel, callback) => {
    if (!ALLOWED_EVENTS.has(channel) || typeof callback !== 'function') return;
    ipcRenderer.on(channel, (_event, data) => callback(data));
  }
});
