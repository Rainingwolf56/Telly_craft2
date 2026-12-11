'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const exists = relative => fs.existsSync(path.join(root, relative));

const main = read('main.js');
const renderer = read('renderer.js');
const packageJson = JSON.parse(read('package.json'));
const gradle = read('client-source/gradle.properties');
const fabricMod = JSON.parse(read('client-source/src/main/resources/fabric.mod.json'));
const config = read('client-source/src/main/java/ir/tellycraft/client/TellyConfig.java');
const menu = read('client-source/src/main/java/ir/tellycraft/client/TellyMenuScreen.java');
const client = read('client-source/src/main/java/ir/tellycraft/client/TellyClient.java');
const hud = read('client-source/src/main/java/ir/tellycraft/client/TellyHud.java');
const aimTrainer = read('client-source/src/main/java/ir/tellycraft/client/TellyAimTrainerScreen.java');
const analytics = read('client-source/src/main/java/ir/tellycraft/client/TellyAnalyticsScreen.java');

assert.equal(packageJson.version, '1.0.9', 'package.json must be version 1.0.9');
assert.equal(fs.readFileSync(path.join(root, 'VERSION'), 'utf8').trim(), '1.0.9');
assert.equal(fs.readFileSync(path.join(root, 'client-source/VERSION'), 'utf8').trim(), '1.0.9');
assert.match(main, /const TELLY_CLIENT_SUPPORTED_VERSION\s*=\s*'1\.21\.1'/, 'native TELLY core must remain explicitly pinned to 1.21.1');
assert.match(gradle, /minecraft_version=1\.21\.1/, 'Gradle Minecraft target mismatch');
assert.match(gradle, /mod_version=1\.0\.9/, 'Gradle mod version mismatch');
assert.equal(fabricMod.depends.minecraft, '~1.21.1', 'fabric.mod.json Minecraft dependency mismatch');

// Online and cached Mojang manifests must be filtered to supported stable releases.
assert.match(main, /v\.type\s*===\s*'release'/, 'main process must accept only official releases');
assert.match(main, /compareMinecraftReleaseIds\(v\.id,\s*'1\.8'\)\s*>=\s*0/, 'main process must exclude releases older than 1.8');
assert.match(renderer, /version\.type\s*!==\s*'release'/, 'renderer must reject non-release entries');
assert.match(renderer, /compareMinecraftVersions\(version\.id,\s*'1\.8'\)\s*>=\s*0/, 'renderer must reject releases older than 1.8');
assert.match(renderer, /Only official stable Java releases from 1\.8 onward are shown/, 'version picker policy text missing');
const catalogStart = renderer.indexOf('function bundledVersionCatalog()');
const catalogEnd = renderer.indexOf('function isSupportedStableRelease', catalogStart);
assert.ok(catalogStart >= 0 && catalogEnd > catalogStart, 'offline stable catalogue is missing');
const fallback = renderer.slice(catalogStart, catalogEnd);
const fallbackIds = [...fallback.matchAll(/\['(\d+(?:\.\d+){1,2})','\d{4}-\d{2}-\d{2}'\]/g)].map(match => match[1]);
assert.ok(fallbackIds.length >= 60, 'offline fallback should include a useful historical range');
assert.ok(fallbackIds.every(id => /^\d+(?:\.\d+){1,2}$/.test(id)), 'offline fallback contains a non-release identifier');
assert.ok(fallbackIds.every(id => { const parts = id.split('.').map(Number); const major = parts[0] || 0; const minor = parts[1] || 0; return major > 1 || (major === 1 && minor >= 8); }), 'offline fallback must start at Minecraft 1.8 or newer');

// Right Shift must be the sole TELLY control-center shortcut.
assert.match(client, /GLFW\.GLFW_KEY_RIGHT_SHIFT/, 'Right Shift must be registered as the menu key');
assert.match(menu, /GLFW\.GLFW_KEY_RIGHT_SHIFT/, 'Right Shift must close the control center');
assert.doesNotMatch(client + menu + read('client-source/src/main/java/ir/tellycraft/client/TellyHudEditorScreen.java'), /GLFW\.GLFW_KEY_LEFT_SHIFT/, 'Left Shift must not be assigned as a TELLY menu shortcut');

// Every displayed module in the menu must exist in the persisted module registry.
const menuKeys = [...menu.matchAll(/new Module\("([A-Za-z0-9]+)"/g)].map(match => match[1]);
const configKeys = new Set([...config.matchAll(/MODULES\.put\("([A-Za-z0-9]+)"/g)].map(match => match[1]));
const missing = [...new Set(menuKeys)].filter(key => !configKeys.has(key));
assert.deepEqual(missing, [], `menu modules missing persistent config keys: ${missing.join(', ')}`);
const javaSources = fs.readdirSync(path.join(root, 'client-source/src/main/java/ir/tellycraft/client'), { withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name.endsWith('.java'))
  .map(entry => fs.readFileSync(path.join(root, 'client-source/src/main/java/ir/tellycraft/client', entry.name), 'utf8'))
  .join('\n') + fs.readFileSync(path.join(root, 'client-source/src/main/java/ir/tellycraft/client/mixin/InGameHudMixin.java'), 'utf8');
const unimplemented = [...configKeys].filter(key => !javaSources.includes(`enabled(\"${key}\")`) && !javaSources.includes(`toggle(\"${key}\")`) && !javaSources.includes(`set(\"${key}\"`));
assert.deepEqual(unimplemented, [], `registered modules without a code reference: ${unimplemented.join(', ')}`);
assert.match(menu, /open-aim-trainer[\s\S]*new TellyAimTrainerScreen/, 'Aim Trainer menu card must open the trainer screen');
assert.match(menu, /open-session-analytics[\s\S]*new TellyAnalyticsScreen/, 'Analytics menu card must open the analytics screen');
assert.match(menu, /crosshair-size[\s\S]*cycleCrosshairSize/, 'Crosshair size setting action missing');
assert.match(menu, /crosshair-gap[\s\S]*cycleCrosshairGap/, 'Crosshair gap setting action missing');
assert.match(menu, /crosshair-color[\s\S]*cycleCrosshairColor/, 'Crosshair color setting action missing');
assert.match(config, /crosshair\.size/);
assert.match(config, /crosshair\.gap/);
assert.match(config, /crosshair\.color/);
assert.match(hud, /TellyConfig\.crosshairSize\(\)/);
assert.match(hud, /TellyConfig\.crosshairGap\(\)/);
assert.match(hud, /TellyConfig\.crosshairColor\(\)/);

// Skin Studio and new local in-game utility screens must be present and connected.
assert.match(renderer, /skin-walk-toggle/, 'Skin Studio walk toggle missing');
assert.match(renderer, /new window\.skinview3d\.WalkingAnimation\(\)/, 'Skin Studio must use skinview3d walking animation');
assert.match(renderer, /skinViewer\.animation=skinWalkActive\?new window\.skinview3d\.WalkingAnimation\(\):null/, 'Skin walk animation must support stop/reset');
assert.match(aimTrainer, /ROUND_MS\s*=\s*30_000L/, 'Aim Trainer must have a finite 30-second round');
assert.match(aimTrainer, /accuracy\(\)/, 'Aim Trainer accuracy metric missing');
assert.match(analytics, /ATTACK ATTEMPTS/, 'Session Analytics panel missing local attack stats');
assert.match(menu, /Cinematic Mode/);
assert.match(hud, /TellyConfig\.enabled\("cinematicMode"\)/, 'Cinematic Mode must hide TELLY overlays');

// Intentionally excluded roadmap items must not have been added as complete modules.
assert.doesNotMatch(menu, /Keybind Studio|Tournament|TELLY Showcase/);

console.log('TELLY Client 1.0.9 source checks passed.');
console.log(`- ${new Set(menuKeys).size} unique menu module keys are registered for persistent toggling.`);
console.log('- Official stable release filtering is enforced in the main process and renderer (Minecraft 1.8+).');
console.log('- Right Shift is the only TELLY control-center shortcut.');
console.log('- Crosshair Lab, Skin Walk Animation, Aim Trainer, Session Analytics and Cinematic Mode are wired into source.');
console.log('- Native Fabric core target remains Minecraft 1.21.1; no cross-version core support is claimed.');
