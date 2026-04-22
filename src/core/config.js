'use strict';

var fs = require('fs');
var path = require('path');
var os = require('os');

var CONFIG_DIR = null;
var CONFIG_FILE = 'config.json';
var MODELS_FILE = 'models.json';
var SSH_HOSTS_FILE = 'ssh-hosts.json';

function getConfigDir() {
  if (!CONFIG_DIR) {
    var home = os.homedir();
    CONFIG_DIR = path.join(home, '.kira');
  }
  return CONFIG_DIR;
}

function ensureConfigDir() {
  var dir = getConfigDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function loadJSON(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  try {
    var content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (e) {
    return null;
  }
}

function saveJSON(filePath, data) {
  ensureConfigDir();
  var dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function getFilePath(filename) {
  return path.join(getConfigDir(), filename);
}

// Global config
function loadConfig() {
  var filePath = getFilePath(CONFIG_FILE);
  return loadJSON(filePath) || { defaultModel: null, version: '1.0.0' };
}

function saveConfig(config) {
  var filePath = getFilePath(CONFIG_FILE);
  saveJSON(filePath, config);
}

// Models management
function loadModels() {
  var filePath = getFilePath(MODELS_FILE);
  return loadJSON(filePath) || { models: [], defaultModel: null };
}

function saveModels(data) {
  var filePath = getFilePath(MODELS_FILE);
  saveJSON(filePath, data);
}

function addModel(modelData) {
  var models = loadModels();
  if (!models.models) {
    models.models = [];
  }

  // Check if model already exists
  for (var i = 0; i < models.models.length; i++) {
    if (models.models[i].name === modelData.name) {
      models.models[i] = modelData;
      saveModels(models);
      return { success: true, updated: true };
    }
  }

  models.models.push(modelData);

  // Set as default if it's the first model
  if (models.models.length === 1 && !models.defaultModel) {
    models.defaultModel = modelData.name;
    var config = loadConfig();
    config.defaultModel = modelData.name;
    saveConfig(config);
  }

  saveModels(models);
  return { success: true, updated: false };
}

function removeModel(name) {
  var models = loadModels();
  if (!models.models) {
    return { success: false, error: 'No models found' };
  }

  var found = false;
  var newModels = [];
  for (var i = 0; i < models.models.length; i++) {
    if (models.models[i].name !== name) {
      newModels.push(models.models[i]);
    } else {
      found = true;
    }
  }

  if (!found) {
    return { success: false, error: 'Model not found: ' + name };
  }

  models.models = newModels;

  // Update default if removed model was default
  if (models.defaultModel === name) {
    models.defaultModel = newModels.length > 0 ? newModels[0].name : null;
    var config = loadConfig();
    config.defaultModel = models.defaultModel;
    saveConfig(config);
  }

  saveModels(models);
  return { success: true };
}

function listModels() {
  var models = loadModels();
  return {
    models: models.models || [],
    defaultModel: models.defaultModel
  };
}

function getModel(name) {
  var models = loadModels();
  if (!models.models) {
    return null;
  }
  for (var i = 0; i < models.models.length; i++) {
    if (models.models[i].name === name) {
      return models.models[i];
    }
  }
  return null;
}

function getDefaultModel() {
  var models = loadModels();
  if (models.defaultModel) {
    return getModel(models.defaultModel);
  }
  return null;
}

// SSH hosts management
function loadSshHosts() {
  var filePath = getFilePath(SSH_HOSTS_FILE);
  return loadJSON(filePath) || { hosts: [] };
}

function saveSshHosts(data) {
  var filePath = getFilePath(SSH_HOSTS_FILE);
  saveJSON(filePath, data);
}

function addSshHost(hostData) {
  var hosts = loadSshHosts();
  if (!hosts.hosts) {
    hosts.hosts = [];
  }

  // Check if host already exists
  for (var i = 0; i < hosts.hosts.length; i++) {
    if (hosts.hosts[i].name === hostData.name) {
      hosts.hosts[i] = hostData;
      saveSshHosts(hosts);
      return { success: true, updated: true };
    }
  }

  hosts.hosts.push(hostData);
  saveSshHosts(hosts);
  return { success: true, updated: false };
}

function removeSshHost(name) {
  var hosts = loadSshHosts();
  if (!hosts.hosts) {
    return { success: false, error: 'No SSH hosts found' };
  }

  var found = false;
  var newHosts = [];
  for (var i = 0; i < hosts.hosts.length; i++) {
    if (hosts.hosts[i].name !== name) {
      newHosts.push(hosts.hosts[i]);
    } else {
      found = true;
    }
  }

  if (!found) {
    return { success: false, error: 'SSH host not found: ' + name };
  }

  hosts.hosts = newHosts;
  saveSshHosts(hosts);
  return { success: true };
}

function listSshHosts() {
  var hosts = loadSshHosts();
  return hosts.hosts || [];
}

function getSshHost(name) {
  var hosts = loadSshHosts();
  if (!hosts.hosts) {
    return null;
  }
  for (var i = 0; i < hosts.hosts.length; i++) {
    if (hosts.hosts[i].name === name) {
      return hosts.hosts[i];
    }
  }
  return null;
}

module.exports = {
  getConfigDir: getConfigDir,
  loadConfig: loadConfig,
  saveConfig: saveConfig,
  loadModels: loadModels,
  saveModels: saveModels,
  addModel: addModel,
  removeModel: removeModel,
  listModels: listModels,
  getModel: getModel,
  getDefaultModel: getDefaultModel,
  loadSshHosts: loadSshHosts,
  saveSshHosts: saveSshHosts,
  addSshHost: addSshHost,
  removeSshHost: removeSshHost,
  listSshHosts: listSshHosts,
  getSshHost: getSshHost
};
