'use strict';

var readline = require('readline');
var config = require('../core/config');
var sshClient = require('../core/ssh-client');
var prompt = require('../ui/prompt');
var colors = require('../ui/colors');
var mainApp = null;

var currentConn = null;
var currentStream = null;
var currentHost = null;
var rl = null;
var pendingHost = null;

function startSshMode(showHelp, callback) {
  startSshModeWithHost(null, showHelp, callback);
}

function startSshModeWithHost(hostConfig, showHelp, callback) {
  pendingHost = hostConfig;
  var hosts = config.listSshHosts();

  if (hosts.length === 0 && !pendingHost) {
    console.log(colors.error('  No SSH hosts configured. Please add one first.'));
    console.log(colors.dim('  Run /config and then /ssh add to configure.'));
    console.log('');
    if (callback) callback();
    return;
  }

  console.log(colors.ssh('  Entered SSH mode.'));
  console.log(colors.dim('  Type /help for available commands.'));
  console.log(colors.dim('  Type /list to see configured hosts.'));
  console.log(colors.dim('  Type /ssh-<name> to connect to a host.'));
  console.log('');
  
  // Show help on switch if requested
  if (showHelp) {
    prompt.showSshHelp();
  }

  rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: prompt.prompts.ssh + ' ',
    terminal: true
  });

  // If we have a pending host, try to connect immediately
  if (pendingHost) {
    connectToHost(pendingHost, function() {
      rl.prompt();
    });
  }

  rl.on('line', function(line) {
    var input = line.trim();

    if (!input) {
      rl.prompt();
      return;
    }

    handleSshInput(input, function() {
      rl.prompt();
    });
  });

  rl.on('close', function() {
    disconnect();
    console.log('');
    if (callback) callback();
  });

  rl.prompt();
}

function handleSshInput(input, callback) {
  // If connected, send input to remote
  if (currentConn && currentStream) {
    if (input.charAt(0) === '/') {
      handleSshCommand(input, callback);
      return;
    }

    currentStream.write(input + '\n');
    return;
  }

  // Not connected, handle commands
  if (input.charAt(0) === '/') {
    if (input.indexOf('/ssh-') === 0) {
      // Quick connect command
      var name = input.substring(5);
      quickConnect(name, callback);
      return;
    }
    handleSshCommand(input, callback);
    return;
  }

  console.log(colors.error('  Not connected to any server.'));
  console.log(colors.dim('  Use /ssh-<name> to connect or /list to see hosts.'));
  console.log('');
  if (callback) callback();
}

function handleSshCommand(input, callback) {
  var parts = input.split(' ');
  var cmd = parts[0].toLowerCase();

  switch (cmd) {
    case '/help':
      prompt.showSshHelp();
      break;

    case '/exit':
    case '/quit':
      disconnect();
      rl.close();
      if (callback) callback();
      return;

    case '/list':
      listHosts();
      break;

    case '/disconnect':
      disconnect();
      break;

    case '/chat':
      disconnect();
      if (mainApp) {
        mainApp.switchToChat();
        rl.close();  // Close after mainApp starts transition
      } else {
        console.log(colors.error('  Cannot switch modes. Please exit and run /chat.'));
        console.log('');
        if (callback) callback();
      }
      return;

    case '/config':
      disconnect();
      if (mainApp) {
        mainApp.switchToConfig();
        rl.close();  // Close after mainApp starts transition
      } else {
        console.log(colors.error('  Cannot switch modes. Please exit and run /config.'));
        console.log('');
        if (callback) callback();
      }
      return;

    default:
      console.log(colors.error('  Unknown command: ' + cmd));
      console.log(colors.dim('  Type /help for available commands.'));
      console.log('');
      break;
  }

  if (callback) callback();
}

function quickConnect(name, callback) {
  if (!name) {
    console.log(colors.error('  Usage: /ssh-<hostname>'));
    console.log(colors.dim('  Example: /ssh-prod'));
    console.log('');
    if (callback) callback();
    return;
  }

  var hostConfig = config.getSshHost(name);
  if (!hostConfig) {
    console.log(colors.error('  SSH host not found: ' + name));
    console.log(colors.dim('  Use /list to see configured hosts.'));
    console.log('');
    if (callback) callback();
    return;
  }

  connectToHost(hostConfig, callback);
}

function connectToHost(hostConfig, callback) {
  console.log(colors.ssh('  Connecting to ') + colors.bold(hostConfig.name) + colors.ssh(' (') + hostConfig.host + ')...');

  currentConn = sshClient.connect(
    hostConfig,
    function(conn) {
      console.log(colors.success('  Connected successfully!'));
      console.log(colors.dim('  Type commands to interact with the remote server.'));
      console.log(colors.dim('  Type /disconnect to disconnect.'));
      console.log('');

      currentHost = hostConfig;

      // Start shell
      currentStream = sshClient.startShell(
        conn,
        function(data) {
          process.stdout.write(data);
        },
        function() {
          console.log(colors.dim('\n  Connection closed.'));
          console.log('');
          currentConn = null;
          currentStream = null;
          currentHost = null;
          if (rl) rl.prompt();
        }
      );

      // Set up stream error handler
      if (currentStream && currentStream.stderr) {
        currentStream.stderr.on('data', function(data) {
          process.stdout.write(data.toString('utf8'));
        });
      }

      if (callback) callback();
    },
    function(data) {
      process.stdout.write(data);
    },
    function() {
      console.log(colors.dim('  Connection closed.'));
      currentConn = null;
      currentStream = null;
      currentHost = null;
      if (callback) callback();
    },
    function(error) {
      console.log(colors.error('  ' + error));
      console.log('');
      currentConn = null;
      if (callback) callback();
    }
  );
}

function disconnect() {
  if (currentStream) {
    currentStream.end();
    currentStream = null;
  }
  if (currentConn) {
    currentConn.end();
    currentConn = null;
  }
  currentHost = null;
}

function listHosts() {
  var hosts = config.listSshHosts();
  if (hosts.length === 0) {
    console.log(colors.dim('  No SSH hosts configured.'));
    console.log('');
    return;
  }

  console.log(colors.heading('  Configured SSH Hosts:'));
  for (var i = 0; i < hosts.length; i++) {
    var h = hosts[i];
    var connected = currentHost && currentHost.name === h.name ? ' (connected)' : '';
    console.log(colors.ssh('  - ') + colors.bold(h.name) + connected);
    console.log(colors.dim('    Host: ') + h.host + ':' + (h.port || 22));
    console.log(colors.dim('    User: ') + h.username);
  }
  console.log('');
}

module.exports = {
  startSshMode: startSshMode,
  startSshModeWithHost: startSshModeWithHost,
  setMainApp: function(app) {
    mainApp = app;
  }
};
