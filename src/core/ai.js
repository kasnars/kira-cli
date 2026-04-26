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

  // Debug: show request info
  console.log(colors.dim('  Requesting: ' + endpoint));
  console.log(colors.dim('  Model ID: ' + modelName));

  var parsed = parseUrl(endpoint);
  
  // Ensure path includes query string if present
  var requestPath = parsed.path || '/';
  
  // Auto-complete common API paths if only base URL is provided
  if (requestPath === '/' || requestPath === '/v1' || requestPath === '/v1/' || requestPath === '/api' || requestPath === '/api/') {
    requestPath = '/v1/chat/completions';
    console.log(colors.dim('  Auto-completing path to: ' + requestPath));
  }
  
  if (parsed.search) {
    requestPath = parsed.pathname + parsed.search;
  }

  console.log(colors.dim('  Host: ' + parsed.hostname + ' | Path: ' + requestPath));

  var postData = JSON.stringify({
    model: modelName,
    messages: messages,
    stream: isStream
  });

  var options = {
    hostname: parsed.hostname,
    port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
    path: requestPath,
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
      var fullResponse = ''; // Accumulate full response for debugging

      res.on('data', function(chunk) {
        buffer += chunk.toString();
        
        // Debug: show raw chunk
        // console.log(colors.dim('  Raw chunk: ' + chunk.toString().substring(0, 100)));

        var lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer
        
        for (var i = 0; i < lines.length; i++) {
          var line = lines[i].trim();
          if (line === '' || line === 'data: [DONE]') {
            continue;
          }

          // Handle both 'data: {...}' and '[DONE]' formats
          if (line.indexOf('data: ') === 0) {
            line = line.slice(6);
          } else if (line === '[DONE]') {
            continue;
          }

          try {
            var data = JSON.parse(line);
            var content = '';
            
            // Support different response formats (OpenAI and DeepSeek)
            if (data.choices && data.choices[0]) {
              if (data.choices[0].delta && data.choices[0].delta.content) {
                content = data.choices[0].delta.content;
              } else if (data.choices[0].text) {
                // Some APIs use 'text' instead of 'delta'
                content = data.choices[0].text;
              }
            }
            
            if (content) {
              fullResponse += content;
              onChunk(content);
            }
          } catch (e) {
            // Debug: show parse error
            console.log(colors.error('  Parse error for line: ' + line.substring(0, 50)));
          }
        }
      });

      res.on('end', function() {
        // Debug: show full response
        if (!fullResponse) {
          console.log(colors.error('  No content received! Buffer: ' + buffer));
        }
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
