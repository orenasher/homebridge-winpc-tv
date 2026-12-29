'use strict';
// Settings screen server: the settings page itself is in public/index.html.
// It hands the page the Windows helper install command, which holds the secret key
// and therefore is never written to the Homebridge log.
const fs = require('fs');
const path = require('path');
const { HomebridgePluginUiServer, RequestError } = require('@homebridge/plugin-ui-utils');

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; }
}

class UiServer extends HomebridgePluginUiServer {
  constructor() {
    super();
    this.onRequest('/install-command', () => this.installCommand());
    this.ready();
  }

  installCommand() {
    const persist = path.join(this.homebridgeStoragePath, 'persist');
    const info = readJson(path.join(persist, 'homebridge-winpc-tv-install.json'));
    const config = readJson(this.homebridgeConfigPath) || {};
    const platform = (config.platforms || []).find((p) => p && p.platform === 'WinPCTV') || {};
    let token = platform.agentToken ? String(platform.agentToken) : null;
    if (!token) {
      const t = readJson(path.join(persist, 'homebridge-winpc-tv-token.json'));
      token = t && t.token;
    }
    if (!info || !token) {
      throw new RequestError('not-ready', { status: 404 });
    }
    const base = 'http://' + info.hostIp + ':' + info.listenPort;
    const key = encodeURIComponent(token);
    return {
      install: 'irm "' + base + '/install.ps1?key=' + key + '" | iex',
      uninstall: 'irm "' + base + '/uninstall.ps1?key=' + key + '" | iex'
    };
  }
}

(() => new UiServer())();
