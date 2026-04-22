'use strict';

var https = require('https');
var url = require('url');
var colors = require('../ui/colors');

// Parse URL to get components
function parseUrl(urlString) {
  return url.parse(urlString);
}

// Make HTTP POST request to AI API
function makeRequest(modelConfig, messages, onChunk, onComplete, onError) {
  var endpoint = modelConfig.url;
  var apiKey = modelConfig.apiKey;
  var modelName = modelConfig.modelName || 'gpt-3.5-turbo';
  var isStream = modelConfig.stream !== false;

  var parsed = parseUrl(endpoint);
  var path = parsed.path;

  var postData = JSON.stringify({
    model: modelName,
    messages: messages,
    stream: isStream
  });

  var options = {
    hostname: parsed.hostname,
    port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
    path: path,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey,
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  var req = https.request(options, function(res) {
    var statusCode = res.statusCode;

    if (statusCode !== 200) {
      var errorData = '';
      res.on('data', function(chunk) {
        errorData += chunk;
      });
      res.on('end', function() {
        try {
          var errJson = JSON.parse(errorData);
          var errMsg = errJson.error && errJson.error.message ? errJson.error.message : errorData;
          onError('API Error ' + statusCode + ': ' + errMsg);
        } catch (e) {
          onError('API Error ' + statusCode + ': ' + errorData);
        }
      });
      return;
    }

    if (isStream) {
      // Handle streaming response
      var buffer = '';

      res.on('data', function(chunk) {
        buffer += chunk.toString();

        var lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        for (var i = 0; i < lines.length; i++) {
          var line = lines[i].trim();
          if (line === '' || line === 'data: [DONE]') {
            continue;
          }

          if (line.indexOf('data: ') === 0) {
            line = line.slice(6); // Remove 'data: ' prefix
          }

          try {
            var data = JSON.parse(line);
            var content = '';
            if (data.choices && data.choices[0] && data.choices[0].delta) {
              content = data.choices[0].delta.content || '';
            }
            if (content) {
              onChunk(content);
            }
          } catch (e) {
            // Skip malformed JSON
          }
        }
      });

      res.on('end', function() {
        onComplete();
      });
    } else {
      // Handle non-streaming response
      var data = '';
      res.on('data', function(chunk) {
        data += chunk;
      });

      res.on('end', function() {
        try {
          var json = JSON.parse(data);
          if (json.choices && json.choices[0] && json.choices[0].message) {
            onComplete(json.choices[0].message.content);
          } else {
            onError('Invalid response format');
          }
        } catch (e) {
          onError('Failed to parse response: ' + data);
        }
      });
    }
  });

  req.on('error', function(e) {
    onError('Request error: ' + e.message);
  });

  req.setTimeout(60000, function() {
    req.destroy();
    onError('Request timeout');
  });

  req.write(postData);
  req.end();
}

// Chat with AI (non-streaming, returns full response)
function chat(modelConfig, messages, callback) {
  makeRequest(
    modelConfig,
    messages,
    function(chunk) {
      // No-op for streaming in non-streaming mode
    },
    function(response) {
      callback(null, response);
    },
    function(error) {
      callback(error);
    }
  );
}

// Stream chat with AI (calls onChunk for each token)
function streamChat(modelConfig, messages, onChunk, onComplete, onError) {
  makeRequest(
    modelConfig,
    messages,
    onChunk,
    onComplete,
    onError
  );
}

module.exports = {
  chat: chat,
  streamChat: streamChat
};
