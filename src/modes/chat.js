'use strict';

var readline = require('readline');
var path = require('path');
var config = require('../core/config');
var ai = require('../core/ai');
var prompt = require('../ui/prompt');
var colors = require('../ui/colors');
var mainApp = null;

var conversationHistory = [];
var currentModel = null;
var isWaiting = false;
var rl = null;

// Load presets
function loadPresets() {
  var presetsPath = path.join(__dirname, '..', '..', 'assets', 'presets.json');
  try {
    var fs = require('fs');
    var content = fs.readFileSync(presetsPath, 'utf8');
    var data = JSON.parse(content);
    return data.presets || [];
  } catch (e) {
    return [];
  }
}

function startChatMode(showHelp, callback) {
  // Store reference to main app for mode switching
  // Get default model
  currentModel = config.getDefaultModel();

  if (!currentModel) {
    console.log(colors.error('  No AI models configured. Please add a model first.'));
    console.log(colors.dim('  Run /config and then /model add to configure.'));
    console.log('');
    if (callback) callback();
    return;
  }

  conversationHistory = [];
  console.log(colors.chat('  Entered chat mode.'));
  console.log(colors.dim('  Model: ') + colors.bold(currentModel.name) + colors.dim(' (' + (currentModel.modelName || 'default') + ')'));
  console.log(colors.dim('  API: ') + currentModel.url);
  console.log(colors.dim('  Type /help for available commands.'));
  console.log('');
  
  // Show help on switch if requested
  if (showHelp) {
    prompt.showChatHelp();
  }

  rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: prompt.prompts.chat + ' ',
    terminal: true
  });

  rl.on('line', function(line) {
    var input = line.trim();

    if (isWaiting) {
      console.log(colors.dim('  Please wait for the current response...'));
      rl.prompt();
      return;
    }

    if (!input) {
      rl.prompt();
      return;
    }

    handleChatInput(input, function() {
      rl.prompt();
    });
  });

  rl.on('close', function() {
    console.log('');
    if (callback) callback();
  });

  rl.prompt();
}

function handleChatInput(input, callback) {
  // Check for commands
  if (input.charAt(0) === '/') {
    handleChatCommand(input, callback);
    return;
  }

  // Send message to AI
  sendMessageToAI(input, callback);
}

function handleChatCommand(input, callback) {
  var parts = input.split(' ');
  var cmd = parts[0].toLowerCase();

  switch (cmd) {
    case '/help':
      prompt.showChatHelp();
      break;

    case '/exit':
    case '/quit':
      rl.close();
      if (callback) callback();
      return;

    case '/clear':
      conversationHistory = [];
      console.log(colors.success('  Conversation history cleared.'));
      console.log('');
      break;

    case '/list':
      listModels();
      break;

    case '/model':
      if (parts.length < 2) {
        console.log(colors.error('  Usage: /model <name>'));
        console.log(colors.dim('  Use /list to see available models.'));
        console.log('');
      } else {
        switchModel(parts[1]);
      }
      break;

    case '/preset':
      if (parts.length < 2) {
        console.log(colors.error('  Usage: /preset <name>'));
        listPresets();
      } else {
        usePreset(parts[1]);
      }
      break;

    case '/config':
      if (mainApp) {
        mainApp.switchToConfig();
        rl.close();  // Close after mainApp starts transition
      } else {
        console.log(colors.error('  Cannot switch modes. Please exit and run /config.'));
        console.log('');
        if (callback) callback();
      }
      return;

    case '/ssh':
      if (mainApp) {
        mainApp.switchToSsh();
        rl.close();  // Close after mainApp starts transition
      } else {
        console.log(colors.error('  Cannot switch modes. Please exit and run /ssh.'));
        console.log('');
        if (callback) callback();
      }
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

        if (mainApp) {
          mainApp.switchToSshHost(hostConfig);
          rl.close();  // Close after mainApp starts transition
        } else {
          console.log(colors.error('  Cannot switch modes. Please exit and use /ssh-' + hostName));
          console.log('');
          if (callback) callback();
        }
        return;
      }

      console.log(colors.error('  Unknown command: ' + cmd));
      console.log(colors.dim('  Type /help for available commands.'));
      console.log('');
      break;
  }

  if (callback) callback();
}

function sendMessageToAI(message, callback) {
  // Add user message to history
  conversationHistory.push({ role: 'user', content: message });

  isWaiting = true;
  console.log(colors.dim('  Thinking...'));

  var messages = conversationHistory.slice();

  ai.streamChat(
    currentModel,
    messages,
    function(chunk) {
      // First chunk - clear the "Thinking..." line
      if (conversationHistory.length > 0 && conversationHistory[conversationHistory.length - 1].role === 'user') {
        process.stdout.write('\r\x1b[K' + prompt.prompts.chat + ' ');
      }
      process.stdout.write(chunk);
    },
    function(fullResponse) {
      // If we got a full response (non-streaming mode)
      if (typeof fullResponse === 'string') {
        console.log('\n' + fullResponse);
        conversationHistory.push({ role: 'assistant', content: fullResponse });
      }
      console.log('');
      isWaiting = false;
      if (callback) callback();
    },
    function(error) {
      console.log('\n' + colors.error('  Error: ' + error));
      console.log('');
      isWaiting = false;
      if (callback) callback();
    }
  );
}

function listModels() {
  var models = config.listModels();
  if (models.models.length === 0) {
    console.log(colors.dim('  No models configured.'));
    console.log('');
    return;
  }

  console.log(colors.heading('  Available Models:'));
  for (var i = 0; i < models.models.length; i++) {
    var m = models.models[i];
    var marker = m.name === currentModel.name ? ' (current)' : '';
    if (m.name === models.defaultModel) {
      marker += ' (default)';
    }
    console.log(colors.chat('  - ') + colors.bold(m.name) + colors.dim(marker));
    console.log(colors.dim('    URL: ') + m.url);
    console.log(colors.dim('    Model: ') + (m.modelName || 'default'));
  }
  console.log('');
}

function switchModel(name) {
  var model = config.getModel(name);
  if (!model) {
    console.log(colors.error('  Model not found: ' + name));
    console.log(colors.dim('  Use /list to see available models.'));
    console.log('');
    return;
  }

  currentModel = model;
  conversationHistory = [];
  console.log(colors.success('  Switched to model: ') + colors.bold(name));
  console.log(colors.dim('  Conversation history cleared.'));
  console.log('');
}

function listPresets() {
  var presets = loadPresets();
  if (presets.length === 0) {
    console.log(colors.dim('  No presets available.'));
    console.log('');
    return;
  }

  console.log(colors.heading('  Available Presets:'));
  for (var i = 0; i < presets.length; i++) {
    var p = presets[i];
    console.log(colors.chat('  - ') + colors.bold(p.name) + colors.dim(': ' + p.description));
  }
  console.log('');
}

function usePreset(name) {
  var presets = loadPresets();
  var found = null;
  for (var i = 0; i < presets.length; i++) {
    if (presets[i].name === name) {
      found = presets[i];
      break;
    }
  }

  if (!found) {
    console.log(colors.error('  Preset not found: ' + name));
    console.log(colors.dim('  Use /preset with no args to see available presets.'));
    console.log('');
    return;
  }

  // Set system message
  conversationHistory = [];
  conversationHistory.push({ role: 'system', content: found.prompt });

  console.log(colors.success('  Preset loaded: ') + colors.bold(found.name));
  console.log(colors.dim('  ' + found.description));
  console.log('');
}

module.exports = {
  startChatMode: startChatMode,
  setMainApp: function(app) {
    mainApp = app;
  }
};
