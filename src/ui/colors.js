'use strict';

// ANSI color codes for terminal output
// Compatible with Node.js 12+
var colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  underline: '\x1b[4m',

  // Foreground colors
  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',

  // Bright colors
  brightBlack: '\x1b[90m',
  brightRed: '\x1b[91m',
  brightGreen: '\x1b[92m',
  brightYellow: '\x1b[93m',
  brightBlue: '\x1b[94m',
  brightMagenta: '\x1b[95m',
  brightCyan: '\x1b[96m',
  brightWhite: '\x1b[97m'
};

function wrap(color, text) {
  return colors[color] + text + colors.reset;
}

// Themed helper functions
function chat(text) {
  return wrap('brightBlue', text);
}

function ssh(text) {
  return wrap('brightGreen', text);
}

function config(text) {
  return wrap('brightYellow', text);
}

function error(text) {
  return wrap('brightRed', text);
}

function success(text) {
  return wrap('brightGreen', text);
}

function info(text) {
  return wrap('brightCyan', text);
}

function dim(text) {
  return wrap('dim', text);
}

function bold(text) {
  return wrap('bold', text);
}

function heading(text) {
  return colors.bold + wrap('brightCyan', text) + colors.reset;
}

function prompt(text) {
  return colors.bold + wrap('brightMagenta', text) + colors.reset;
}

module.exports = {
  colors: colors,
  wrap: wrap,
  chat: chat,
  ssh: ssh,
  config: config,
  error: error,
  success: success,
  info: info,
  dim: dim,
  bold: bold,
  heading: heading,
  prompt: prompt
};
