'use strict';

// A port must be a whole number from 1024 to 65535. Anything else falls back to the default instead of crashing Homebridge.
function validPort(value, fallback, name, log, who, min) {
  const lo = min || 1024;
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  if (Number.isInteger(n) && n >= lo && n <= 65535) return n;
  if (log && log.warn) log.warn('[%s] %s "%s" is not valid (use a whole number from %d to 65535) - using %d instead', who, name, value, lo, fallback);
  return fallback;
}

const dgram = require('dgram');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const PLATFORM_NAME = 'WinPCTV';
const PLUGIN_NAME = 'homebridge-winpc-tv';
const VERSION = require('./package.json').version;
// Version of agent/WinPCTV-Agent.ps1. Bump only when the Windows helper itself changes.
const AGENT_VERSION = '2.1.0';

const WHATSAPP_CHANNEL = 'https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M';

// Input identifiers. 1-3 keep the numbers used by versions 1.x.
const IN = { WINDOWS: 1, RESTART: 2, SLEEP: 3, HIBERNATE: 4, LOCK: 5, SCREEN_OFF: 6, APP_BASE: 10 };

module.exports = (api) => {
  api.registerPlatform(PLUGIN_NAME, PLATFORM_NAME, WinPCTVPlatform);
};

class WinPCTVPlatform {
  constructor(log, config, api) {
    this.log = log;
    this.config = config || {};
    this.api = api;
    if (!this.api) return;
    this.Service = api.hap.Service;
    this.Characteristic = api.hap.Characteristic;

    this.api.on('didFinishLaunching', () => {
      if (!this.config.mac || !this.config.ip) {
        this.log.warn('[%s] Missing "mac" or "ip" in config. Accessory not created.', PLATFORM_NAME);
        return;
      }
      new WinPCTVAccessory(this, this.config);
    });
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class WinPCTVAccessory {
  constructor(platform, cfg) {
    this.platform = platform;
    this.log = platform.log;
    this.api = platform.api;
    this.Service = platform.Service;
    this.Characteristic = platform.Characteristic;
    this.cfg = cfg;

    this.name = cfg.name || 'Windows PC';
    this.mac = cfg.mac;
    this.ip = cfg.ip;
    // Existing 1.x configs have Airytec credentials and no "mode": keep them working.
    this.mode = cfg.mode || (cfg.username ? 'legacy' : 'agent');

    this.broadcastAddress = cfg.broadcastAddress || '255.255.255.255';
    // Wake-on-LAN commonly uses port 7 or 9, so ports below 1024 are fine here.
    this.wolPort = validPort(cfg.wolPort, 9, 'wolPort', this.log, this.name, 1);
    this.wolRetries = cfg.wolRetries || 3;
    this.wolRetryDelayMs = cfg.wolRetryDelayMs || 400;
    this.wolMaxCycles = cfg.wolMaxCycles || 3;
    this.wolBootWaitMs = cfg.wolBootWaitMs || (this.mode === 'agent' ? 45000 : 20000);
    this.httpTimeoutMs = cfg.httpTimeoutMs || 4000;

    // Legacy (Airytec Switch Off) settings
    this.httpPort = cfg.httpPort || 8000;
    this.username = cfg.username;
    this.password = cfg.password;
    this.statusPath = cfg.statusPath || '/';
    this.shutdownPath = cfg.shutdownPath || '/?action=System.Shutdown';
    this.restartPath = cfg.restartPath || '/?action=System.Restart';
    this.sleepPath = cfg.sleepPath || '/?action=System.Standby';

    // Agent settings
    this.agentPort = validPort(cfg.agentPort, 8765, 'agentPort', this.log, this.name);
    this.listenPort = validPort(cfg.listenPort, 8766, 'listenPort', this.log, this.name);
    this.powerOffAction = cfg.powerOffAction === 'hibernate' ? 'hibernate' : 'shutdown';
    this.forceShutdown = !!cfg.forceShutdown;
    this.assumeOffAfterMs = Math.max(0, cfg.assumeOffAfterMinutes || 0) * 60000;
    this.apps = Array.isArray(cfg.apps) ? cfg.apps.filter((a) => a && a.name && a.target) : [];

    const defaultPoll = this.mode === 'agent' ? 15 : 60;
    const minPoll = this.mode === 'agent' ? 5 : 15;
    this.pollInterval = Math.max(minPoll, cfg.pollInterval || defaultPoll) * 1000;

    this.state = 'off'; // 'off' | 'awake' | 'screenoff' | 'sleep'
    this._agentVersionWarned = false;
    this._wolInProgress = false;
    this._holdUntil = 0;
    this._pendingOff = false;
    this._ignoreSleepUntil = 0;
    this._failures = 0;
    this._sleepSince = 0;
    this._volume = 0;
    this._muted = false;

    const uuid = this.api.hap.uuid.generate('homebridge-winpc-tv-' + this.mac);
    this.accessory = new this.api.platformAccessory(this.name, uuid);
    this.accessory.category = this.api.hap.Categories.TELEVISION;

    this._setupTelevisionService();
    this._setupInputSources();
    if (this.mode === 'agent' && cfg.enableSpeaker !== false) this._setupSpeaker();

    this.api.publishExternalAccessories(PLUGIN_NAME, [this.accessory]);
    this.log('[%s] Published as an external Television accessory.', this.name);
    this.log('[%s] v%s running in %s mode.', this.name, VERSION, this.mode);
    this.log('[%s] Join the "Smart Home - Apple Home Israel" WhatsApp channel: %s', this.name, WHATSAPP_CHANNEL);

    if (this.mode === 'agent') {
      this.token = this._loadToken();
      this._startReceiver();
    }

    this._refreshStatus();
    this._timer = setInterval(() => this._refreshStatus(), this.pollInterval);
  }

  // ------------------------------------------------------------------ HomeKit services

  _setupTelevisionService() {
    const C = this.Characteristic;
    const tv = this.accessory.addService(this.Service.Television, this.name, 'tv');
    tv.setCharacteristic(C.ConfiguredName, this.name);
    tv.setCharacteristic(C.SleepDiscoveryMode, C.SleepDiscoveryMode.ALWAYS_DISCOVERABLE);

    tv.getCharacteristic(C.Active)
      .onGet(() => (this.state !== 'off' ? 1 : 0))
      .onSet((value) => this._onSetActive(!!value));

    tv.getCharacteristic(C.ActiveIdentifier)
      .onGet(() => this._stateInput())
      .onSet((value) => this._onSetActiveIdentifier(value));

    tv.getCharacteristic(C.RemoteKey).onSet((value) => this._onRemoteKey(value));

    this.tvService = tv;
  }

  _setupInputSources() {
    const C = this.Characteristic;
    const inputs = [{ id: IN.WINDOWS, name: 'Windows', type: C.InputSourceType.OTHER }];
    if (this.mode === 'agent') {
      if (this.cfg.showScreenOff !== false) inputs.push({ id: IN.SCREEN_OFF, name: 'Screen off', type: C.InputSourceType.OTHER });
      inputs.push({ id: IN.SLEEP, name: 'Sleep', type: C.InputSourceType.OTHER });
      if (this.cfg.showRestart !== false) inputs.push({ id: IN.RESTART, name: 'Restart', type: C.InputSourceType.OTHER });
      if (this.cfg.showHibernate !== false) inputs.push({ id: IN.HIBERNATE, name: 'Hibernate', type: C.InputSourceType.OTHER });
      if (this.cfg.showLock !== false) inputs.push({ id: IN.LOCK, name: 'Lock', type: C.InputSourceType.OTHER });
      this.apps.forEach((a, i) => inputs.push({ id: IN.APP_BASE + i, name: a.name, type: C.InputSourceType.APPLICATION }));
    } else {
      inputs.push({ id: IN.RESTART, name: 'Restart', type: C.InputSourceType.OTHER });
      inputs.push({ id: IN.SLEEP, name: 'Sleep', type: C.InputSourceType.OTHER });
    }

    for (const inp of inputs) {
      const src = this.accessory.addService(this.Service.InputSource, inp.name, 'input' + inp.id);
      src.setCharacteristic(C.Identifier, inp.id)
        .setCharacteristic(C.ConfiguredName, inp.name)
        .setCharacteristic(C.IsConfigured, C.IsConfigured.CONFIGURED)
        .setCharacteristic(C.InputSourceType, inp.type)
        .setCharacteristic(C.CurrentVisibilityState, C.CurrentVisibilityState.SHOWN);
      this.tvService.addLinkedService(src);
    }
  }

  _setupSpeaker() {
    const C = this.Characteristic;
    const sp = this.accessory.addService(this.Service.TelevisionSpeaker, this.name + ' Speaker', 'speaker');
    sp.setCharacteristic(C.Active, C.Active.ACTIVE);
    sp.setCharacteristic(C.VolumeControlType, C.VolumeControlType.ABSOLUTE);

    sp.getCharacteristic(C.VolumeSelector).onSet(async (value) => {
      const delta = value === C.VolumeSelector.INCREMENT ? 0.02 : -0.02;
      try {
        const s = await this._agent('/cmd/volstep?delta=' + delta);
        this._cacheAudio(s);
      } catch (e) {
        this.log.warn('[%s] Volume change failed: %s', this.name, e.message);
      }
    });

    sp.getCharacteristic(C.Mute)
      .onGet(() => this._muted)
      .onSet(async (value) => {
        try {
          this._cacheAudio(await this._agent('/cmd/mute?on=' + (value ? 1 : 0)));
        } catch (e) {
          this.log.warn('[%s] Mute failed: %s', this.name, e.message);
        }
      });

    sp.getCharacteristic(C.Volume)
      .onGet(() => this._volume)
      .onSet(async (value) => {
        try {
          this._cacheAudio(await this._agent('/cmd/volume?level=' + (Number(value) / 100)));
        } catch (e) {
          this.log.warn('[%s] Volume failed: %s', this.name, e.message);
        }
      });

    this.tvService.addLinkedService(sp);
    this.speakerService = sp;
  }

  _cacheAudio(s) {
    if (!s || typeof s.volume !== 'number') return;
    if (s.volume >= 0) this._volume = Math.round(s.volume * 100);
    this._muted = !!s.muted;
    if (this.speakerService) {
      this.speakerService.updateCharacteristic(this.Characteristic.Volume, this._volume);
      this.speakerService.updateCharacteristic(this.Characteristic.Mute, this._muted);
    }
  }

  // ------------------------------------------------------------------ state handling

  _stateInput() {
    if (this.mode !== 'agent') return IN.WINDOWS;
    if (this.state === 'sleep') return IN.SLEEP;
    if (this.state === 'screenoff') return this.cfg.showScreenOff !== false ? IN.SCREEN_OFF : IN.SLEEP;
    return IN.WINDOWS;
  }

  // The PC answers (helper running) in these states.
  _reachable() {
    return this.state === 'awake' || this.state === 'screenoff';
  }

  // Helpers installed before 2.1 do not know the newer commands: ask to re-run the install command.
  _checkAgentVersion(s) {
    if (this._agentVersionWarned || !s || !s.version) return;
    if (s.version !== AGENT_VERSION) {
      this._agentVersionWarned = true;
      this.log.warn('[%s] The Windows helper on the PC is version %s, this plugin needs %s. Copy the install command from the plugin settings and run it again on the PC.', this.name, s.version, AGENT_VERSION);
    }
  }

  _publish() {
    const C = this.Characteristic;
    this.tvService.updateCharacteristic(C.Active, this.state !== 'off' ? 1 : 0);
    this.tvService.updateCharacteristic(C.ActiveIdentifier, this._stateInput());
  }

  _setState(next, why, force) {
    const changed = next !== this.state;
    if (changed) {
      const label = { off: 'OFF', awake: 'ON (awake)', screenoff: 'ON (screen off)', sleep: 'ASLEEP' }[next];
      this.log('[%s] State change detected: PC is now %s.%s', this.name, label, why ? ' (' + why + ')' : '');
      this.state = next;
      this._failures = 0;
      if (next === 'sleep') this._sleepSince = Date.now();
    }
    if (changed || force) this._publish();
  }

  _revertInput() {
    setTimeout(() => this.tvService.updateCharacteristic(this.Characteristic.ActiveIdentifier, this._stateInput()), 3000);
  }

  // ------------------------------------------------------------------ HomeKit handlers

  _onSetActive(on) {
    if (on) {
      this._pendingOff = false; // a new ON request cancels a waiting "wake, then turn off"
      if (this.state !== 'off') return;
      this.log('[%s] Turn ON requested.', this.name);
      this._powerOn().catch((e) => this.log.warn('[%s] Power on failed: %s', this.name, e.message));
    } else {
      if (this._wolInProgress) {
        // Still waking a PC that was off (state is "off" until it answers): remember the request
        // and turn the PC off as soon as it is awake, so a wake by mistake can be undone.
        this._pendingOff = true;
        this.log('[%s] Turn OFF requested while the PC is still waking: it will be turned off once it is awake.', this.name);
        return;
      }
      if (this.state === 'off') return;
      this.log('[%s] Turn OFF requested.', this.name);
      this._powerOff().catch((e) => this.log.warn('[%s] Power off failed: %s', this.name, e.message));
    }
  }

  async _onSetActiveIdentifier(value) {
    if (this.mode === 'legacy') return this._legacyInput(value);

    if (value === IN.WINDOWS) {
      this._pendingOff = false;
      if (this.state !== 'awake') {
        this.log('[%s] "Windows" input selected: waking the PC.', this.name);
        this._powerOn().catch((e) => this.log.warn('[%s] Wake failed: %s', this.name, e.message));
      }
      return;
    }
    if (value === IN.SCREEN_OFF) {
      if (this.state === 'awake') {
        this.log('[%s] Screen off requested via input selection.', this.name);
        try {
          await this._agent('/cmd/screenoff');
          this._holdUntil = Date.now() + 8000;
          this._setState('screenoff', 'screen off command');
        } catch (e) {
          this.log.warn('[%s] Screen off failed: %s%s', this.name, e.message,
            /HTTP 404/.test(e.message) ? ' (the helper on the PC is older than 2.1: run the install command again)' : '');
          this._revertInput();
        }
      } else if (this.state !== 'screenoff') {
        this._revertInput();
      }
      return;
    }
    if (value === IN.SLEEP) {
      if (this._reachable()) {
        this.log('[%s] Sleep requested via input selection.', this.name);
        try {
          await this._agent('/cmd/sleep');
          this._holdUntil = Date.now() + 20000;
          this._setState('sleep', 'sleep command');
        } catch (e) {
          this.log.warn('[%s] Sleep request failed: %s', this.name, e.message);
          this._revertInput();
        }
      } else if (this.state === 'off') {
        this._revertInput();
      }
      return;
    }

    // Everything else is a one-shot command: only when the PC answers.
    if (!this._reachable()) {
      this.log.warn('[%s] The PC is not awake, ignoring input %s.', this.name, value);
      this._revertInput();
      return;
    }
    try {
      if (value === IN.RESTART) {
        this.log('[%s] Restart requested via input selection.', this.name);
        await this._agent('/cmd/restart' + (this.forceShutdown ? '?force=1' : ''));
      } else if (value === IN.HIBERNATE) {
        this.log('[%s] Hibernate requested via input selection.', this.name);
        await this._agent('/cmd/hibernate');
        this._afterHibernate();
        this._holdUntil = Date.now() + 20000;
        this._setState('off', 'hibernate command');
      } else if (value === IN.LOCK) {
        this.log('[%s] Lock requested via input selection.', this.name);
        await this._agent('/cmd/lock');
      } else if (value >= IN.APP_BASE && this.apps[value - IN.APP_BASE]) {
        const app = this.apps[value - IN.APP_BASE];
        this.log('[%s] Launching "%s".', this.name, app.name);
        if (this.state === 'screenoff') {
          await this._agent('/cmd/wake').catch(() => {});
          this._setState('awake', 'app launch');
        }
        await this._agent('/cmd/launch?id=' + (value - IN.APP_BASE));
      }
    } catch (e) {
      this.log.warn('[%s] Command failed: %s', this.name, e.message);
    }
    this._revertInput();
  }

  async _legacyInput(value) {
    if (this.state === 'off') return;
    if (value === IN.RESTART) {
      this.log('[%s] Restart requested via input selection.', this.name);
      this._httpRequest(this.restartPath).catch((e) => this.log.warn('[%s] Restart request failed: %s', this.name, e.message));
      this._revertInput();
    } else if (value === IN.SLEEP) {
      this.log('[%s] Sleep requested via input selection.', this.name);
      this._httpRequest(this.sleepPath).catch((e) => this.log.warn('[%s] Sleep request failed: %s', this.name, e.message));
      this._revertInput();
    }
  }

  async _onRemoteKey(value) {
    if (this.mode !== 'agent' || this.state !== 'awake') return;
    const R = this.Characteristic.RemoteKey;
    const map = {
      [R.REWIND]: 'prev', [R.FAST_FORWARD]: 'next', [R.NEXT_TRACK]: 'next', [R.PREVIOUS_TRACK]: 'prev',
      [R.ARROW_UP]: 'up', [R.ARROW_DOWN]: 'down', [R.ARROW_LEFT]: 'left', [R.ARROW_RIGHT]: 'right',
      [R.SELECT]: 'enter', [R.BACK]: 'back', [R.EXIT]: 'escape', [R.PLAY_PAUSE]: 'playpause',
      [R.INFORMATION]: 'space'
    };
    const key = map[value];
    if (!key) return;
    try {
      await this._agent('/cmd/key?name=' + key);
    } catch (e) {
      this.log.warn('[%s] Remote key failed: %s', this.name, e.message);
    }
  }

  // ------------------------------------------------------------------ power on / off

  // Probe returns an object when the PC (agent or Airytec) answers, otherwise null.
  async _probe(timeout) {
    try {
      if (this.mode === 'agent') return await this._agent('/state', 'GET', timeout || 2500);
      await this._checkStatus();
      return { display: true };
    } catch (e) {
      return null;
    }
  }

  async _waitForPc(ms) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const s = await this._probe(2000);
      if (s) return s;
      await sleep(2000);
    }
    return null;
  }

  async _powerOn() {
    if (this._wolInProgress) return;
    this._wolInProgress = true;
    let woke = false;
    try {
      let s = await this._probe();
      if (!s) {
        for (let cycle = 1; cycle <= this.wolMaxCycles && !s; cycle++) {
          this.log('[%s] Wake attempt %d/%d (Wake-on-LAN).', this.name, cycle, this.wolMaxCycles);
          await this._sendMagicPackets();
          s = await this._waitForPc(this.wolBootWaitMs);
        }
      }
      if (!s) {
        this.log.warn('[%s] Gave up waking PC.', this.name);
        this._setState('off', 'wake failed', true);
        return;
      }
      if (this.mode === 'agent') {
        this._cacheAudio(s);
        this._checkAgentVersion(s);
        if (s.display === false || this.state === 'sleep' || this.state === 'screenoff') {
          try {
            this._cacheAudio(await this._agent('/cmd/wake'));
          } catch (e) {
            this.log.warn('[%s] Could not wake the display: %s', this.name, e.message);
          }
        }
      }
      this._setState('awake', 'wake', true);
      woke = true;
    } catch (e) {
      this.log.warn('[%s] Wake failed: %s', this.name, e.message);
      this._setState('off', 'wake error', true);
    } finally {
      this._wolInProgress = false;
    }
    // "Wake, then turn off" only right after this wake succeeded. On any failure it is
    // dropped, so a later, unrelated wake never switches the PC off by surprise.
    const turnOff = woke && this._pendingOff;
    this._pendingOff = false;
    if (turnOff) await this._powerOff();
  }

  async _powerOff() {
    if (this.state === 'off') return;
    if (this.state === 'sleep' && this.mode === 'agent') {
      // A sleeping PC cannot receive the command: wake it first, then switch it off.
      this.log('[%s] PC is asleep: waking it first, then turning it off.', this.name);
      this._pendingOff = true;
      return this._powerOn();
    }

    this._holdUntil = Date.now() + 75000;
    try {
      if (this.mode === 'agent') {
        const action = this.powerOffAction;
        const q = action === 'shutdown' && this.forceShutdown ? '?force=1' : '';
        await this._agent('/cmd/' + action + q);
        if (action === 'hibernate') {
          this._afterHibernate();
          this._setState('off', 'hibernate command');
          return;
        }
      } else {
        // Airytec drops the connection while the PC goes down; a timeout here is normal.
        await this._httpRequest(this.shutdownPath).catch(() => {});
      }
    } catch (e) {
      this._holdUntil = 0;
      this.log.warn('[%s] Shutdown request failed: %s', this.name, e.message);
      this._setState('awake', 'shutdown failed', true);
      return;
    }
    await this._verifyOff();
  }

  // After a shutdown request, make sure the PC really went down (12 checks, 5s apart).
  async _verifyOff() {
    let misses = 0;
    for (let i = 0; i < 12; i++) {
      await sleep(5000);
      if (this.state === 'off') { this._holdUntil = 0; return; } // 'shutdown' event arrived
      const s = await this._probe(2500);
      misses = s ? 0 : misses + 1;
      if (misses >= 2) {
        this._holdUntil = 0;
        this._setState('off', 'shutdown verified', true);
        return;
      }
    }
    this._holdUntil = 0;
    this.log.warn('[%s] PC is still up after the shutdown request (an app may be blocking it).', this.name);
    this._setState('awake', 'still running', true);
  }

  async _sendMagicPackets() {
    for (let i = 0; i < this.wolRetries; i++) {
      await this._sendMagicPacket();
      if (i < this.wolRetries - 1) await sleep(this.wolRetryDelayMs);
    }
  }

  _sendMagicPacket() {
    return new Promise((resolve, reject) => {
      const hex = String(this.mac).replace(/[^0-9a-fA-F]/g, '');
      if (hex.length !== 12) return reject(new Error('Invalid MAC address: ' + this.mac));
      const macBuf = Buffer.from(hex, 'hex');
      const packet = Buffer.alloc(102, 0xff);
      for (let i = 0; i < 16; i++) macBuf.copy(packet, 6 + i * 6);
      const sock = dgram.createSocket('udp4');
      sock.once('error', (err) => { try { sock.close(); } catch (e) { /* ignore */ } reject(err); });
      sock.bind(() => {
        sock.setBroadcast(true);
        sock.send(packet, 0, packet.length, this.wolPort, this.broadcastAddress, (err) => {
          try { sock.close(); } catch (e) { /* ignore */ }
          if (err) reject(err); else resolve();
        });
      });
    });
  }

  // ------------------------------------------------------------------ polling

  async _refreshStatus(force) {
    if (this._wolInProgress) return;
    if (!force && Date.now() < this._holdUntil) return;

    const s = await this._probe(this.mode === 'agent' ? 3000 : undefined);
    if (s) {
      this._failures = 0;
      if (this.mode === 'agent') {
        this._cacheAudio(s);
        this._checkAgentVersion(s);
        // The helper answered, so Windows is not asleep: a dark display means "screen off".
        this._setState(s.display === false ? 'screenoff' : 'awake', s.display === false ? 'screen off' : 'agent answered');
      } else {
        this._setState('awake');
      }
      return;
    }

    this._failures++;
    if (this.mode === 'legacy') {
      this._setState('off');
    } else if (this.state === 'screenoff') {
      // The screen was off and now the PC stopped answering: Windows most likely went to sleep.
      this._setState('sleep', 'no answer while screen off');
    } else if (this.state === 'sleep') {
      // A sleeping PC does not answer. Keep "asleep" until a power event says otherwise.
      if (this.assumeOffAfterMs && Date.now() - this._sleepSince > this.assumeOffAfterMs) {
        this._setState('off', 'asleep for too long');
      }
    } else if (this._failures >= 2) {
      this._setState('off', 'no answer');
    }
  }

  // ------------------------------------------------------------------ HTTP: legacy Airytec

  _httpRequest(pathAndQuery) {
    return new Promise((resolve, reject) => {
      const headers = {};
      if (this.username) {
        headers.Authorization = 'Basic ' + Buffer.from(this.username + ':' + (this.password || '')).toString('base64');
      }
      const req = http.request({
        host: this.ip, port: this.httpPort, path: pathAndQuery, method: 'GET', headers, timeout: this.httpTimeoutMs
      }, (res) => {
        res.resume();
        res.on('end', () => resolve(res.statusCode));
      });
      req.on('timeout', () => req.destroy(new Error('timeout')));
      req.on('error', reject);
      req.end();
    });
  }

  async _checkStatus() {
    const code = await this._httpRequest(this.statusPath);
    if (code >= 500) throw new Error('HTTP ' + code);
    return code;
  }

  // ------------------------------------------------------------------ HTTP: agent

  _agent(pathAndQuery, method, timeout) {
    return new Promise((resolve, reject) => {
      const req = http.request({
        host: this.ip,
        port: this.agentPort,
        path: pathAndQuery,
        method: method || 'POST',
        headers: { 'X-Token': this.token },
        timeout: timeout || this.httpTimeoutMs
      }, (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { data += c; });
        res.on('end', () => {
          if (res.statusCode !== 200) return reject(new Error('agent HTTP ' + res.statusCode));
          try { resolve(JSON.parse(data)); } catch (e) { reject(new Error('bad agent reply')); }
        });
      });
      req.on('timeout', () => req.destroy(new Error('timeout')));
      req.on('error', reject);
      req.end();
    });
  }

  // ------------------------------------------------------------------ HTTP: receiver for the Windows agent

  _loadToken() {
    if (this.cfg.agentToken) return String(this.cfg.agentToken);
    const file = path.join(this.api.user.persistPath(), 'homebridge-winpc-tv-token.json');
    try {
      const t = JSON.parse(fs.readFileSync(file, 'utf8')).token;
      if (t) return t;
    } catch (e) { /* first run */ }
    const token = crypto.randomBytes(12).toString('hex');
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify({ token }), { mode: 0o600 });
    } catch (e) {
      this.log.warn('[%s] Could not save the agent token (%s). Set "agentToken" in the config to keep it stable.', this.name, e.message);
    }
    return token;
  }

  _hostIp() {
    if (this.cfg.hostIp) return this.cfg.hostIp;
    const prefix = String(this.ip).split('.').slice(0, 3).join('.') + '.';
    let first = null;
    for (const list of Object.values(os.networkInterfaces())) {
      for (const a of list || []) {
        if (a.family !== 'IPv4' || a.internal) continue;
        if (a.address.startsWith(prefix)) return a.address;
        if (!first) first = a.address;
      }
    }
    return first || '127.0.0.1';
  }

  _saveInstallInfo(hostIp) {
    const file = path.join(this.api.user.persistPath(), 'homebridge-winpc-tv-install.json');
    try {
      fs.writeFileSync(file, JSON.stringify({ hostIp, listenPort: this.listenPort, mode: this.mode }), { mode: 0o600 });
    } catch (e) {
      this.log.warn('[%s] Could not save the install details for the settings screen (%s).', this.name, e.message);
    }
  }

  _keyOk(given) {
    const a = Buffer.from(String(given || ''));
    const b = Buffer.from(this.token);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  _startReceiver() {
    this.server = http.createServer((req, res) => {
      const send = (code, body, type) => {
        res.writeHead(code, { 'Content-Type': type || 'application/json' });
        res.end(body);
      };
      let url;
      try { url = new URL(req.url, 'http://localhost'); } catch (e) { return send(400, '{"ok":false}'); }
      if (!this._keyOk(url.searchParams.get('key'))) return send(403, '{"ok":false,"error":"forbidden"}');

      if (req.method === 'POST' && url.pathname === '/event') {
        let body = '';
        req.on('data', (c) => { body += c; if (body.length > 4096) req.destroy(); });
        req.on('end', () => {
          try {
            const ev = JSON.parse(body).event;
            this._onEvent(String(ev));
            send(200, '{"ok":true}');
          } catch (e) {
            send(400, '{"ok":false}');
          }
        });
        return;
      }
      if (req.method === 'GET' && url.pathname === '/agent.ps1') {
        try {
          return send(200, fs.readFileSync(path.join(__dirname, 'agent', 'WinPCTV-Agent.ps1')), 'text/plain; charset=utf-8');
        } catch (e) {
          return send(500, '{"ok":false}');
        }
      }
      if (req.method === 'GET' && (url.pathname === '/install.ps1' || url.pathname === '/uninstall.ps1')) {
        let ip = String(req.socket.localAddress || '').replace(/^::ffff:/, '');
        if (!/^\d+\.\d+\.\d+\.\d+$/.test(ip)) ip = this._hostIp();
        const script = url.pathname === '/install.ps1' ? this._installScript(ip) : this._uninstallScript();
        return send(200, script, 'text/plain; charset=utf-8');
      }
      return send(404, '{"ok":false}');
    });
    this.server.on('error', (e) => this.log.error('[%s] Event receiver failed on port %d: %s', this.name, this.listenPort, e.message));
    try {
      this.server.listen(this.listenPort, '0.0.0.0', () => {
        // The install command holds the secret key, so it is never written to the log.
        // The settings screen reads this file and shows the command there.
        this._saveInstallInfo(this._hostIp());
        this.log('[%s] Windows helper: copy the install command from Homebridge UI > Plugins > Homebridge WinPC TV > Settings, then run it on the PC in an Administrator PowerShell.', this.name);
      });
    } catch (e) {
      this.log.error('[%s] Could not start the event receiver on port %d: %s', this.name, this.listenPort, e.message);
    }
  }

  // Ignore the "sleep" event that Windows sends on its way into hibernation.
  _afterHibernate() {
    this._ignoreSleepUntil = Date.now() + 120000;
  }

  _onEvent(ev) {
    this.log.debug('[%s] Event from the Windows agent: %s', this.name, ev);
    switch (ev) {
      case 'sleep':
        // Windows also reports "suspend" while it hibernates: that PC is off, not asleep.
        if (this.state === 'off' && Date.now() < this._ignoreSleepUntil) break;
        if (this.state !== 'sleep') this._holdUntil = 0;
        this._setState('sleep', 'event: sleep');
        break;
      case 'display-off':
        // Windows often turns the screen off on its way to sleep: never step back from "asleep".
        if (this.state === 'sleep' || this.state === 'off') break;
        this._setState('screenoff', 'event: display-off');
        break;
      case 'display-on':
        this._setState('awake', 'event: display-on');
        break;
      case 'shutdown':
      case 'hibernate':
        this._holdUntil = 0;
        if (ev === 'hibernate') this._afterHibernate();
        this._setState('off', 'event: ' + ev);
        break;
      case 'resume':
        this._ignoreSleepUntil = 0;
        this._refreshStatus(true).catch(() => {});
        break;
      case 'hello':
        this._refreshStatus(true).catch(() => {});
        break;
      default:
        break;
    }
  }

  // ------------------------------------------------------------------ Windows scripts served to the PC

  _installScript(piIp) {
    const q = (s) => String(s).replace(/'/g, "''");
    const agentConfig = JSON.stringify({
      port: this.agentPort,
      token: this.token,
      pluginUrl: 'http://' + piIp + ':' + this.listenPort,
      apps: this.apps.map((a) => ({ target: a.target }))
    });
    return [
      "$ErrorActionPreference = 'Stop'",
      "$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)",
      "if (-not $isAdmin) { Write-Host 'Please open PowerShell as Administrator (right-click, Run as administrator) and run the command again.' -ForegroundColor Red; return }",
      "$taskName = 'HomebridgeWinPCTV'",
      "$dir = Join-Path $env:ProgramData 'HomebridgeWinPCTV'",
      "$base = 'http://" + q(piIp) + ':' + this.listenPort + "'",
      "$key = '" + q(this.token) + "'",
      "$port = " + Number(this.agentPort),
      "New-Item -ItemType Directory -Force -Path $dir | Out-Null",
      "Write-Host 'Stopping any previous agent...'",
      "Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue",
      "Get-CimInstance Win32_Process -Filter \"Name='powershell.exe'\" | Where-Object { $_.CommandLine -like '*HomebridgeWinPCTV*agent.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }",
      "Write-Host 'Downloading the agent...'",
      "Invoke-WebRequest -UseBasicParsing -Uri ($base + '/agent.ps1?key=' + $key) -OutFile (Join-Path $dir 'agent.ps1')",
      "$config = @'",
      agentConfig,
      "'@",
      "[System.IO.File]::WriteAllText((Join-Path $dir 'config.json'), $config, (New-Object System.Text.UTF8Encoding($false)))",
      "Write-Host 'Opening the firewall for the local network...'",
      "Get-NetFirewallRule -DisplayName 'Homebridge WinPC TV' -ErrorAction SilentlyContinue | Remove-NetFirewallRule",
      "New-NetFirewallRule -DisplayName 'Homebridge WinPC TV' -Direction Inbound -Action Allow -Protocol TCP -LocalPort $port -RemoteAddress LocalSubnet -Profile Any | Out-Null",
      "Write-Host 'Creating the startup task...'",
      "$user = $env:USERDOMAIN + '\\' + $env:USERNAME",
      "$arg = '-STA -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \"' + (Join-Path $dir 'agent.ps1') + '\"'",
      "$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $arg",
      "$trigger = New-ScheduledTaskTrigger -AtLogOn -User $user",
      "$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Highest",
      "$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1)",
      "Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null",
      "Start-ScheduledTask -TaskName $taskName",
      "Write-Host 'Starting the agent (takes a few seconds)...'",
      "$ok = $false",
      "for ($i = 0; $i -lt 15; $i++) { Start-Sleep -Seconds 2; try { $r = Invoke-RestMethod -UseBasicParsing -Uri ('http://127.0.0.1:' + $port + '/state?key=' + $key) -TimeoutSec 3; if ($r.ok) { $ok = $true; break } } catch { } }",
      "if ($ok) { Write-Host 'Done! The agent is running. Check Apple Home.' -ForegroundColor Green } else { Write-Host ('The agent did not answer. See ' + (Join-Path $dir 'agent.log')) -ForegroundColor Yellow }",
      ''
    ].join('\r\n');
  }

  _uninstallScript() {
    return [
      "$ErrorActionPreference = 'SilentlyContinue'",
      "Stop-ScheduledTask -TaskName 'HomebridgeWinPCTV'",
      "Unregister-ScheduledTask -TaskName 'HomebridgeWinPCTV' -Confirm:$false",
      "Get-CimInstance Win32_Process -Filter \"Name='powershell.exe'\" | Where-Object { $_.CommandLine -like '*HomebridgeWinPCTV*agent.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }",
      "Get-NetFirewallRule -DisplayName 'Homebridge WinPC TV' | Remove-NetFirewallRule",
      "Remove-Item -Recurse -Force (Join-Path $env:ProgramData 'HomebridgeWinPCTV')",
      "Write-Host 'The Homebridge WinPC TV agent was removed.' -ForegroundColor Green",
      ''
    ].join('\r\n');
  }
}
