'use strict';

var colors = require('./colors');

// Prompts for different modes
var prompts = {
  main: colors.prompt('kira') + colors.bold('>'),
  chat: colors.chat('chat') + colors.bold('>>'),
  ssh: colors.ssh('ssh') + colors.bold('>>'),
  config: colors.config('config') + colors.bold('>>')
};

function getPrompt(mode) {
  return prompts[mode] || prompts.main;
}

// Banner displayed on startup
function showBanner() {
  console.log('');
  console.log(colors.heading('  Kira CLI') + colors.dim(' v1.0.0'));
  console.log(colors.dim('  A modern CLI tool with AI chat and SSH capabilities'));
  console.log(colors.dim('  Type /help for available commands'));
  console.log('');
}

// Format help text
function formatHelp(commands) {
  var output = '\n';
  for (var i = 0; i < commands.length; i++) {
    var cmd = commands[i];
    var paddedCmd = padRight(cmd.command, 20);
    console.log(colors.bold(paddedCmd) + colors.dim(cmd.description));
  }
  console.log('');
}

function padRight(str, len) {
  while (str.length < len) {
    str += ' ';
  }
  return str;
}

// Global help
function showGlobalHelp() {
  console.log('\n' + colors.heading('  Available Commands:'));
  formatHelp([
    { command: '/chat', description: 'Enter AI chat mode' },
    { command: '/ssh-<name>', description: 'Quick SSH connect to remote server' },
    { command: '/config', description: 'Enter configuration mode' },
    { command: '/help', description: 'Show this help message' },
    { command: '/exit', description: 'Exit the application' },
    { command: '/quit', description: 'Exit the application' }
  ]);
}

// Chat mode help
function showChatHelp() {
  console.log('\n' + colors.heading('  Chat Mode Commands:'));
  formatHelp([
    { command: '/model <name>', description: 'Switch AI model' },
    { command: '/preset <name>', description: 'Use a preset prompt' },
    { command: '/list', description: 'List available models' },
    { command: '/clear', description: 'Clear conversation history' },
    { command: '/config', description: 'Switch to config mode' },
    { command: '/ssh', description: 'Switch to SSH mode' },
    { command: '/ssh-<name>', description: 'Connect to SSH host' },
    { command: '/help', description: 'Show this help message' },
    { command: '/exit', description: 'Exit chat mode' },
    { command: '/quit', description: 'Exit chat mode' }
  ]);
  console.log(colors.dim('  Any other text will be sent to the AI model.'));
  console.log('');
}

// SSH mode help
function showSshHelp() {
  console.log('\n' + colors.heading('  SSH Mode Commands:'));
  formatHelp([
    { command: '/list', description: 'List configured SSH hosts' },
    { command: '/ssh-<name>', description: 'Connect to SSH host' },
    { command: '/disconnect', description: 'Disconnect from current server' },
    { command: '/chat', description: 'Switch to chat mode' },
    { command: '/config', description: 'Switch to config mode' },
    { command: '/help', description: 'Show this help message' },
    { command: '/exit', description: 'Exit SSH mode' },
    { command: '/quit', description: 'Exit SSH mode' }
  ]);
  console.log(colors.dim('  Any other text will be sent to the remote server.'));
  console.log('');
}

// Config mode help
function showConfigHelp() {
  console.log('\n' + colors.heading('  Config Mode Commands:'));
  formatHelp([
    { command: '/model add', description: 'Add a new AI model' },
    { command: '/model list', description: 'List all AI models' },
    { command: '/model remove <name>', description: 'Remove an AI model' },
    { command: '/model edit <name>', description: 'Edit an AI model' },
    { command: '/model default <name>', description: 'Set default AI model' },
    { command: '/ssh add', description: 'Add a new SSH host' },
    { command: '/ssh list', description: 'List all SSH hosts' },
    { command: '/ssh remove <name>', description: 'Remove an SSH host' },
    { command: '/ssh edit <name>', description: 'Edit an SSH host' },
    { command: '/chat', description: 'Switch to chat mode' },
    { command: '/ssh', description: 'Switch to SSH mode' },
    { command: '/ssh-<name>', description: 'Connect to SSH host' },
    { command: '/help', description: 'Show this help message' },
    { command: '/exit', description: 'Exit config mode' },
    { command: '/quit', description: 'Exit config mode' }
  ]);
}

// Welcome message for first-time users
function showFirstRun() {
  console.log('\n' + colors.heading('  Welcome to Kira CLI!'));
  console.log(colors.info('  It looks like this is your first time running kira.'));
  console.log(colors.info('  You need to configure an AI model before using chat mode.'));
  console.log('');
  console.log(colors.bold('  Quick start:') + '\n');
  console.log('  ' + colors.chat('1.') + ' Type /config to enter configuration mode');
  console.log('  ' + colors.chat('2.') + ' Type /model add to add your first AI model');
  console.log('  ' + colors.chat('3.') + ' Type /chat to start chatting with AI');
  console.log('');
  console.log(colors.dim('  You can also configure SSH hosts in config mode.'));
  console.log('');
}

module.exports = {
  prompts: prompts,
  getPrompt: getPrompt,
  showBanner: showBanner,
  showGlobalHelp: showGlobalHelp,
  showChatHelp: showChatHelp,
  showSshHelp: showSshHelp,
  showConfigHelp: showConfigHelp,
  showFirstRun: showFirstRun
};
