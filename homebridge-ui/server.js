'use strict';
// Settings screen server: the settings page itself is in public/index.html
const { HomebridgePluginUiServer } = require('@homebridge/plugin-ui-utils');

class UiServer extends HomebridgePluginUiServer {
  constructor() {
    super();
    this.ready();
  }
}

(() => new UiServer())();
