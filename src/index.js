'use strict';

var readline = require('readline');
var config = require('./core/config');
var chatMode = require('./modes/chat');
var sshMode = require('./modes/ssh');
var configMode = require('./modes/config');
var prompt = require('./ui/prompt');
var colors = require('./ui/colors');

var rl = null;
var shouldExit = true;
var currentMode = 'main';
var hasStarted = false;

function start() {
  // Show banner only on first start
  if (!hasStarted) {
    prompt.showBanner();
    hasStarted = true;
  }

  currentMode = 'main';
  console.log(colors.dim('  Type /help for available commands.'));
  console.log('');

  // Set mainApp reference for mode switching
  chatMode.setMainApp(module.exports);
  sshMode.setMainApp(module.exports);
  configMode.setMainApp(module.exports);

  // Check if first run
  var models = config.listModels();
  if (models.models.length === 0) {
    prompt.showFirstRun();
  }

  // Create readline interface
  rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: prompt.prompts.main + ' ',
    terminal: true
  });

  rl.on('line', function(line) {
    var input = line.trim();

    if (!input) {
      rl.prompt();
      return;
    }

    handleInput(input, function() {
      rl.prompt();
    });
  });

  rl.on('close', function() {
    if (shouldExit) {
      console.log(colors.dim('  Goodbye!'));
      console.log('');
      process.exit(0);
    }
  });

  rl.prompt();
}

function handleInput(input, callback) {
  // Check for commands
  if (input.charAt(0) === '/') {
    handleCommand(input, callback);
    return;
  }

  console.log(colors.dim('  Unknown command. Type /help for available commands.'));
  console.log('');
  if (callback) callback();
}

function handleCommand(input, callback) {
  var parts = input.split(' ');
  var cmd = parts[0].toLowerCase();

  switch (cmd) {
    case '/help':
      prompt.showGlobalHelp();
      break;

    case '/exit':
    case '/quit':
      rl.close();
      if (callback) callback();
      return;

    case '/chat':
      switchToChat();
      return;

    case '/config':
      switchToConfig();
      return;

    case '/ssh':
      switchToSsh();
      return;

    default:
      // Check for SSH quick connect
      if (cmd.indexOf('/ssh-') === 0) {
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
          console.log(colors.dim('  Use /config to configure SSH hosts.'));
          console.log('');
          if (callback) callback();
          return;
        }

        rl.close();
        shouldExit = false;
        sshMode.startSshModeWithHost(hostConfig, function() {
          shouldExit = true;
          start();
        });
        return;
      }

      console.log(colors.error('  Unknown command: ' + cmd));
      console.log(colors.dim('  Type /help for available commands.'));
      console.log('');
      break;
  }

  if (callback) callback();
}

// Mode switching functions - can be called from other modes
function switchToChat() {
  shouldExit = false;  // Set before closing to prevent exit
  if (rl) {
    rl.close();
  }
  chatMode.startChatMode(true, function() {
    shouldExit = true;
    start();
  });
}

function switchToConfig() {
  shouldExit = false;  // Set before closing to prevent exit
  if (rl) {
    rl.close();
  }
  configMode.startConfigMode(true, function() {
    shouldExit = true;
    start();
  });
}

function switchToSsh() {
  shouldExit = false;  // Set before closing to prevent exit
  if (rl) {
    rl.close();
  }
  sshMode.startSshMode(true, function() {
    shouldExit = true;
    start();
  });
}

function switchToSshHost(hostConfig) {
  shouldExit = false;  // Set before closing to prevent exit
  if (rl) {
    rl.close();
  }
  sshMode.startSshModeWithHost(hostConfig, true, function() {
    shouldExit = true;
    start();
  });
}

module.exports = {
  start: start,
  switchToChat: switchToChat,
  switchToConfig: switchToConfig,
  switchToSsh: switchToSsh,
  switchToSshHost: switchToSshHost
};
