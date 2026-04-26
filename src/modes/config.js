'use strict';

var readline = require('readline');
var inquirer = require('inquirer');
var config = require('../core/config');
var prompt = require('../ui/prompt');
var colors = require('../ui/colors');
var mainApp = null;

var rl = null;

function startConfigMode(showHelp, callback) {
  console.log(colors.config('  Entered configuration mode.'));
  console.log(colors.dim('  Type /help for available commands.'));
  console.log('');
  
  if (showHelp) {
    prompt.showConfigHelp();
  }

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

  if (cmd === '/model') {
    handleModelCommand(parts, callback);
  } else if (cmd === '/ssh') {
    if (parts.length >= 2 && ['add', 'list', 'remove', 'edit'].indexOf(parts[1].toLowerCase()) >= 0) {
      handleSshCommand(parts, callback);
    } else {
      rl.close();
      if (mainApp) {
        mainApp.switchToSsh();
      } else {
        console.log(colors.error('  Cannot switch modes. Please exit and run /ssh.'));
        console.log('');
        if (callback) callback();
      }
      return;
    }
  } else if (cmd === '/help') {
    prompt.showConfigHelp();
    if (callback) callback();
  } else if (cmd === '/exit' || cmd === '/quit') {
    rl.close();
    if (callback) callback();
    return;
  } else if (cmd === '/chat') {
    if (mainApp) {
      mainApp.switchToChat();
      rl.close();  // Close after mainApp starts transition
    } else {
      console.log(colors.error('  Cannot switch modes. Please exit and run /chat.'));
      console.log('');
      if (callback) callback();
    }
    return;
  } else if (cmd.indexOf('/ssh-') === 0) {
    var hostName = input.substring(5);
    if (!hostName) {
      console.log(colors.error('  Usage: /ssh-<hostname>'));
      console.log(colors.dim('  Example: /ssh-prod'));
      console.log('');
      if (callback) callback();
      return;
    }

    var hostConfig = config.getSshHost(hostName);
    if (!hostConfig) {
      console.log(colors.error('  SSH host not found: ' + hostName));
      console.log(colors.dim('  Use /ssh list to see configured hosts.'));
      console.log('');
      if (callback) callback();
      return;
    }

    if (mainApp) {
      mainApp.switchToSshHost(hostConfig);
      rl.close();  // Close after mainApp starts transition
    } else {
      console.log(colors.error('  Cannot switch modes.'));
      console.log('');
      if (callback) callback();
    }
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
    console.log(colors.dim('  Actions: add, list, remove, edit, default'));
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
    case 'edit':
      if (parts.length < 3) {
        console.log(colors.error('  Usage: /model edit <name>'));
        console.log('');
        if (callback) callback();
        return;
      }
      editModel(parts[2], callback);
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
      console.log(colors.dim('  Actions: add, list, remove, edit, default'));
      console.log('');
      if (callback) callback();
      break;
  }
}

function handleSshCommand(parts, callback) {
  if (parts.length < 2) {
    console.log(colors.error('  Usage: /ssh <action>'));
    console.log(colors.dim('  Actions: add, list, remove, edit'));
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
    case 'edit':
      if (parts.length < 3) {
        console.log(colors.error('  Usage: /ssh edit <name>'));
        console.log('');
        if (callback) callback();
        return;
      }
      editSshHost(parts[2], callback);
      break;
    default:
      console.log(colors.error('  Unknown action: ' + action));
      console.log(colors.dim('  Actions: add, list, remove, edit'));
      console.log('');
      if (callback) callback();
      break;
  }
}

// Model management functions
function addModel(callback) {
  rl.pause();
  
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
      message: 'API URL:',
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
      message: 'Model identifier:',
      default: 'gpt-3.5-turbo'
    }
  ]).then(function(answers) {
    rl.resume();
    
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
    rl.resume();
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

function editModel(name, callback) {
  var existingModel = config.getModel(name);
  if (!existingModel) {
    console.log(colors.error('  Model not found: ' + name));
    console.log(colors.dim('  Use /model list to see available models.'));
    console.log('');
    if (callback) callback();
    return;
  }

  rl.pause();

  inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: 'Model name:',
      default: existingModel.name,
      validate: function(value) {
        return value.length > 0 ? true : 'Name is required';
      }
    },
    {
      type: 'input',
      name: 'url',
      message: 'API URL:',
      default: existingModel.url,
      validate: function(value) {
        return value.length > 0 ? true : 'URL is required';
      }
    },
    {
      type: 'input',
      name: 'apiKey',
      message: 'API Key:',
      default: existingModel.apiKey,
      validate: function(value) {
        return value.length > 0 ? true : 'API Key is required';
      }
    },
    {
      type: 'input',
      name: 'modelName',
      message: 'Model identifier:',
      default: existingModel.modelName || 'gpt-3.5-turbo'
    }
  ]).then(function(answers) {
    rl.resume();

    var modelData = {
      name: answers.name,
      url: answers.url,
      apiKey: answers.apiKey,
      modelName: answers.modelName
    };

    if (name !== answers.name) {
      config.removeModel(name);
    }

    var result = config.addModel(modelData);

    if (result.success) {
      console.log(colors.success('  Model updated: ' + answers.name));
    } else {
      console.log(colors.error('  Failed to update model: ' + result.error));
    }
    console.log('');
    if (callback) callback();
  }).catch(function(err) {
    rl.resume();
    console.log(colors.error('  ' + err.message));
    console.log('');
    if (callback) callback();
  });
}

// SSH host management functions
function addSshHost(callback) {
  rl.pause();
  
  inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: 'Host name:',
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
      message: 'Private key path:',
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
    rl.resume();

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
    rl.resume();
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

function editSshHost(name, callback) {
  var existingHost = config.getSshHost(name);
  if (!existingHost) {
    console.log(colors.error('  SSH host not found: ' + name));
    console.log(colors.dim('  Use /ssh list to see configured hosts.'));
    console.log('');
    if (callback) callback();
    return;
  }

  rl.pause();

  inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: 'Host name:',
      default: existingHost.name,
      validate: function(value) {
        return value.length > 0 ? true : 'Name is required';
      }
    },
    {
      type: 'input',
      name: 'host',
      message: 'Hostname or IP:',
      default: existingHost.host,
      validate: function(value) {
        return value.length > 0 ? true : 'Host is required';
      }
    },
    {
      type: 'input',
      name: 'port',
      message: 'Port:',
      default: existingHost.port.toString()
    },
    {
      type: 'input',
      name: 'username',
      message: 'Username:',
      default: existingHost.username,
      validate: function(value) {
        return value.length > 0 ? true : 'Username is required';
      }
    },
    {
      type: 'list',
      name: 'authType',
      message: 'Authentication method:',
      choices: ['Password', 'Private Key'],
      default: existingHost.password ? 'Password' : 'Private Key'
    },
    {
      type: 'password',
      name: 'password',
      message: 'Password:',
      default: existingHost.password || '',
      when: function(answers) {
        return answers.authType === 'Password';
      }
    },
    {
      type: 'input',
      name: 'privateKey',
      message: 'Private key path:',
      default: existingHost.privateKey || '',
      when: function(answers) {
        return answers.authType === 'Private Key';
      }
    },
    {
      type: 'password',
      name: 'passphrase',
      message: 'Passphrase (optional):',
      default: existingHost.passphrase || '',
      when: function(answers) {
        return answers.authType === 'Private Key';
      }
    }
  ]).then(function(answers) {
    rl.resume();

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

    if (name !== answers.name) {
      config.removeSshHost(name);
    }

    var result = config.addSshHost(hostData);

    if (result.success) {
      console.log(colors.success('  SSH host updated: ' + answers.name));
    } else {
      console.log(colors.error('  Failed to update SSH host: ' + result.error));
    }
    console.log('');
    if (callback) callback();
  }).catch(function(err) {
    rl.resume();
    console.log(colors.error('  ' + err.message));
    console.log('');
    if (callback) callback();
  });
}

function maskApiKey(key) {
  if (!key || key.length <= 8) {
    return '****';
  }
  return key.substring(0, 4) + '****' + key.substring(key.length - 4);
}

module.exports = {
  startConfigMode: startConfigMode,
  setMainApp: function(app) {
    mainApp = app;
  }
};