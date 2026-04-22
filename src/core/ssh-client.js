'use strict';

var Client = require('ssh2').Client;
var fs = require('fs');
var colors = require('../ui/colors');

// Create SSH connection
function connect(hostConfig, onConnect, onData, onEnd, onError) {
  var conn = new Client();

  var connConfig = {
    host: hostConfig.host,
    port: hostConfig.port || 22,
    username: hostConfig.username
  };

  // Set up authentication
  if (hostConfig.password) {
    connConfig.password = hostConfig.password;
  } else if (hostConfig.privateKey) {
    try {
      // Check if it's a file path or key content
      if (fs.existsSync(hostConfig.privateKey)) {
        connConfig.privateKey = fs.readFileSync(hostConfig.privateKey);
      } else {
        connConfig.privateKey = hostConfig.privateKey;
      }

      if (hostConfig.passphrase) {
        connConfig.passphrase = hostConfig.passphrase;
      }
    } catch (e) {
      onError('Failed to load private key: ' + e.message);
      return null;
    }
  } else {
    onError('No authentication method configured. Please set password or privateKey.');
    return null;
  }

  conn.on('ready', function() {
    onConnect(conn);
  });

  conn.on('error', function(err) {
    onError('SSH Error: ' + err.message);
  });

  conn.connect(connConfig);

  return conn;
}

// Start interactive shell session
function startShell(conn, onData, onEnd) {
  conn.shell(function(err, stream) {
    if (err) {
      onData(colors.error('Failed to start shell: ' + err.message) + '\n');
      return;
    }

    stream.on('data', function(data) {
      onData(data.toString('utf8'));
    });

    stream.on('close', function() {
      if (onEnd) onEnd();
    });

    stream.stderr.on('data', function(data) {
      onData(data.toString('utf8'));
    });

    // Return stream for writing
    return stream;
  });
}

// Execute a single command
function exec(conn, command, callback) {
  conn.exec(command, function(err, stream) {
    if (err) {
      callback(err);
      return;
    }

    var output = '';
    stream.on('data', function(data) {
      output += data.toString('utf8');
    });

    stream.stderr.on('data', function(data) {
      output += data.toString('utf8');
    });

    stream.on('close', function(code) {
      callback(null, output, code);
    });
  });
}

module.exports = {
  connect: connect,
  startShell: startShell,
  exec: exec
};
