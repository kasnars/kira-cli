'use strict';

var readline = require('readline');
var inquirer = require('inquirer');
var config = require('../core/config');
var prompt = require('../ui/prompt');
var colors = require('../ui/colors');

var rl = null;

function startConfigMode(callback) {
  console.log(colors.config('  Entered configuration mode.'));
  console.log(colors.dim('  Type /help for available commands.'));
  console.log('');

  rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: prompt.prompts.config + ' ',
    terminal: true
  });

  rl.on('line', function(line) {
    var input = line.trim();

    if (!input) {
      rl.prompt();
      return;
    }

    handleConfigInput(input, function() {
      rl.prompt();
    });
  });

  rl.on('close', function() {
    console.log('');
    if (callback) callback();
  });

  rl.prompt();
}

function handleConfigInput(input, callback) {
  if (input.charAt(0) !== '/') {
    console.log(colors.error('  Unknown command. Type /help for available commands.'));
    console.log('');
    if (callback) callback();
    return;
  }

  var parts = input.split(' ');
  var cmd = parts[0].toLowerCase();

  // Route to appropriate handler
  if (cmd === '/model') {
    handleModelCommand(parts, callback);
  } else if (cmd === '/ssh') {
    handleSshCommand(parts, callback);
  } else if (cmd === '/help') {
    prompt.showConfigHelp();
    if (callback) callback();
  } else if (cmd === '/exit' || cmd === '/quit') {
    rl.close();
    if (callback) callback();
    return;
  } else {
    console.log(colors.error('  Unknown command: ' + cmd));
    console.log(colors.dim('  Type /help for available commands.'));
    console.log('');
    if (callback) callback();
  }
}

function handleModelCommand(parts, callback) {
  if (parts.length < 2) {
    console.log(colors.error('  Usage: /model <action>'));
    console.log(colors.dim('  Actions: add, list, remove, default'));
    console.log('');
    if (callback) callback();
    return;
  }

  var action = parts[1].toLowerCase();

  switch (action) {
    case 'add':
      addModel(callback);
      break;
    case 'list':
      listModels(callback);
      break;
    case 'remove':
      if (parts.length < 3) {
        console.log(colors.error('  Usage: /model remove <name>'));
        console.log('');
        if (callback) callback();
        return;
      }
      removeModel(parts[2], callback);
      break;
    case 'default':
      if (parts.length < 3) {
        console.log(colors.error('  Usage: /model default <name>'));
        console.log('');
        if (callback) callback();
        return;
      }
      setDefaultModel(parts[2], callback);
      break;
    default:
      console.log(colors.error('  Unknown action: ' + action));
      console.log(colors.dim('  Actions: add, list, remove, default'));
      console.log('');
      if (callback) callback();
      break;
  }
}

function handleSshCommand(parts, callback) {
  if (parts.length < 2) {
    console.log(colors.error('  Usage: /ssh <action>'));
    console.log(colors.dim('  Actions: add, list, remove'));
    console.log('');
    if (callback) callback();
    return;
  }

  var action = parts[1].toLowerCase();

  switch (action) {
    case 'add':
      addSshHost(callback);
      break;
    case 'list':
      listSshHosts(callback);
      break;
    case 'remove':
      if (parts.length < 3) {
        console.log(colors.error('  Usage: /ssh remove <name>'));
        console.log('');
        if (callback) callback();
        return;
      }
      removeSshHost(parts[2], callback);
      break;
    default:
      console.log(colors.error('  Unknown action: ' + action));
      console.log(colors.dim('  Actions: add, list, remove'));
      console.log('');
      if (callback) callback();
      break;
  }
}

// Model management functions
function addModel(callback) {
  inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: 'Model name:',
      validate: function(value) {
        return value.length > 0 ? true : 'Name is required';
      }
    },
    {
      type: 'input',
      name: 'url',
      message: 'API URL (e.g., https://api.openai.com/v1/chat/completions):',
      validate: function(value) {
        return value.length > 0 ? true : 'URL is required';
      }
    },
    {
      type: 'input',
      name: 'apiKey',
      message: 'API Key:',
      validate: function(value) {
        return value.length > 0 ? true : 'API Key is required';
      }
    },
    {
      type: 'input',
      name: 'modelName',
      message: 'Model identifier (e.g., gpt-4, gpt-3.5-turbo):',
      default: 'gpt-3.5-turbo'
    }
  ]).then(function(answers) {
    var modelData = {
      name: answers.name,
      url: answers.url,
      apiKey: answers.apiKey,
      modelName: answers.modelName
    };

    var result = config.addModel(modelData);

    if (result.success) {
      if (result.updated) {
        console.log(colors.success('  Model updated: ' + answers.name));
      } else {
        console.log(colors.success('  Model added: ' + answers.name));
      }
    } else {
      console.log(colors.error('  Failed to add model: ' + result.error));
    }
    console.log('');
    if (callback) callback();
  }).catch(function(err) {
    console.log(colors.error('  ' + err.message));
    console.log('');
    if (callback) callback();
  });
}

function listModels(callback) {
  var models = config.listModels();

  if (models.models.length === 0) {
    console.log(colors.dim('  No models configured.'));
    console.log('');
    if (callback) callback();
    return;
  }

  console.log(colors.heading('  Configured Models:'));
  for (var i = 0; i < models.models.length; i++) {
    var m = models.models[i];
    var isDefault = m.name === models.defaultModel;
    var marker = isDefault ? colors.success(' (default)') : '';
    console.log(colors.config('  - ') + colors.bold(m.name) + marker);
    console.log(colors.dim('    URL: ') + m.url);
    console.log(colors.dim('    Model: ') + (m.modelName || 'default'));
    console.log(colors.dim('    API Key: ') + maskApiKey(m.apiKey));
  }
  console.log('');

  if (callback) callback();
}

function removeModel(name, callback) {
  var result = config.removeModel(name);

  if (result.success) {
    console.log(colors.success('  Model removed: ' + name));
  } else {
    console.log(colors.error('  ' + result.error));
  }
  console.log('');

  if (callback) callback();
}

function setDefaultModel(name, callback) {
  var model = config.getModel(name);
  if (!model) {
    console.log(colors.error('  Model not found: ' + name));
    console.log(colors.dim('  Use /model list to see available models.'));
    console.log('');
    if (callback) callback();
    return;
  }

  var globalConfig = config.loadConfig();
  globalConfig.defaultModel = name;
  config.saveConfig(globalConfig);

  var models = config.loadModels();
  models.defaultModel = name;
  config.saveModels(models);

  console.log(colors.success('  Default model set to: ' + name));
  console.log('');

  if (callback) callback();
}

// SSH host management functions
function addSshHost(callback) {
  inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: 'Host name (for quick access):',
      validate: function(value) {
        return value.length > 0 ? true : 'Name is required';
      }
    },
    {
      type: 'input',
      name: 'host',
      message: 'Hostname or IP:',
      validate: function(value) {
        return value.length > 0 ? true : 'Host is required';
      }
    },
    {
      type: 'input',
      name: 'port',
      message: 'Port:',
      default: '22'
    },
    {
      type: 'input',
      name: 'username',
      message: 'Username:',
      validate: function(value) {
        return value.length > 0 ? true : 'Username is required';
      }
    },
    {
      type: 'list',
      name: 'authType',
      message: 'Authentication method:',
      choices: ['Password', 'Private Key']
    },
    {
      type: 'password',
      name: 'password',
      message: 'Password:',
      when: function(answers) {
        return answers.authType === 'Password';
      }
    },
    {
      type: 'input',
      name: 'privateKey',
      message: 'Private key path or content:',
      when: function(answers) {
        return answers.authType === 'Private Key';
      }
    },
    {
      type: 'password',
      name: 'passphrase',
      message: 'Passphrase (optional):',
      when: function(answers) {
        return answers.authType === 'Private Key';
      }
    }
  ]).then(function(answers) {
    var hostData = {
      name: answers.name,
      host: answers.host,
      port: parseInt(answers.port, 10) || 22,
      username: answers.username
    };

    if (answers.authType === 'Password') {
      hostData.password = answers.password;
    } else {
      hostData.privateKey = answers.privateKey;
      if (answers.passphrase) {
        hostData.passphrase = answers.passphrase;
      }
    }

    var result = config.addSshHost(hostData);

    if (result.success) {
      if (result.updated) {
        console.log(colors.success('  SSH host updated: ' + answers.name));
      } else {
        console.log(colors.success('  SSH host added: ' + answers.name));
        console.log(colors.dim('  Connect with: /ssh-' + answers.name));
      }
    } else {
      console.log(colors.error('  Failed to add SSH host: ' + result.error));
    }
    console.log('');
    if (callback) callback();
  }).catch(function(err) {
    console.log(colors.error('  ' + err.message));
    console.log('');
    if (callback) callback();
  });
}

function listSshHosts(callback) {
  var hosts = config.listSshHosts();

  if (hosts.length === 0) {
    console.log(colors.dim('  No SSH hosts configured.'));
    console.log('');
    if (callback) callback();
    return;
  }

  console.log(colors.heading('  Configured SSH Hosts:'));
  for (var i = 0; i < hosts.length; i++) {
    var h = hosts[i];
    console.log(colors.config('  - ') + colors.bold(h.name));
    console.log(colors.dim('    Host: ') + h.host + ':' + h.port);
    console.log(colors.dim('    User: ') + h.username);
    console.log(colors.dim('    Auth: ') + (h.password ? 'Password' : 'Private Key'));
    console.log(colors.dim('    Connect: ') + '/ssh-' + h.name);
  }
  console.log('');

  if (callback) callback();
}

function removeSshHost(name, callback) {
  var result = config.removeSshHost(name);

  if (result.success) {
    console.log(colors.success('  SSH host removed: ' + name));
  } else {
    console.log(colors.error('  ' + result.error));
  }
  console.log('');

  if (callback) callback();
}

function maskApiKey(key) {
  if (key.length <= 8) {
    return '****';
  }
  return key.substring(0, 4) + '****' + key.substring(key.length - 4);
}

module.exports = {
  startConfigMode: startConfigMode
};
