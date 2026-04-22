'use strict';

// Utility functions for kira-cli

function padString(str, length) {
  str = String(str);
  while (str.length < length) {
    str += ' ';
  }
  return str;
}

function isValidUrl(urlString) {
  try {
    var url = require('url');
    var parsed = url.parse(urlString);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (e) {
    return false;
  }
}

function sanitizeName(name) {
  // Allow only alphanumeric, hyphens, and underscores
  return name.replace(/[^a-zA-Z0-9\-_]/g, '');
}

function truncateString(str, maxLength) {
  if (str.length <= maxLength) {
    return str;
  }
  return str.substring(0, maxLength - 3) + '...';
}

function formatUptime(seconds) {
  var days = Math.floor(seconds / 86400);
  var hours = Math.floor((seconds % 86400) / 3600);
  var minutes = Math.floor((seconds % 3600) / 60);

  var parts = [];
  if (days > 0) {
    parts.push(days + 'd');
  }
  if (hours > 0) {
    parts.push(hours + 'h');
  }
  if (minutes > 0) {
    parts.push(minutes + 'm');
  }

  return parts.join(' ');
}

module.exports = {
  padString: padString,
  isValidUrl: isValidUrl,
  sanitizeName: sanitizeName,
  truncateString: truncateString,
  formatUptime: formatUptime
};
