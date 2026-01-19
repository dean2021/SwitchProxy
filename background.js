let currentConfig = null;

// Convert wildcard patterns to proxy bypass match patterns
function convertToBypassPattern(pattern) {
  // Remove http:// or https:// prefix
  pattern = pattern.replace(/^https?:\/\//, '');
  
  // Return directly if IP address range
  if (pattern.match(/^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/)) {
    return pattern;
  }

  // If pattern starts with *., convert to Chrome proxy API format
  if (pattern.startsWith('*.')) {
    return pattern;  // Chrome proxy API supports *.example.com format directly
  }

  // If pattern contains wildcards elsewhere, special handling needed
  if (pattern.includes('*')) {
    // Keep wildcards unchanged, Chrome proxy API supports simple wildcard matching
    return pattern;
  }

  // Return directly if regular domain
  return pattern;
}

// Proxy configuration update function
function updateProxySettings(config) {
  currentConfig = config;
  console.log('Updating proxy settings:', config);

  if (!config.proxyEnabled) {
    console.log('Proxy disabled, using system settings');
    chrome.proxy.settings.set({
      value: { mode: 'system' },
      scope: 'regular'
    }, function() {
      if (chrome.runtime.lastError) {
        console.error('Error setting proxy to system:', chrome.runtime.lastError);
      }
    });
    return;
  }

  // If no proxy server configured, use system settings
  if (!config.proxyHost || !config.proxyPort) {
    console.log('No proxy host/port configured, using system settings');
    chrome.proxy.settings.set({
      value: { mode: 'system' },
      scope: 'regular'
    }, function() {
      if (chrome.runtime.lastError) {
        console.error('Error setting proxy to system:', chrome.runtime.lastError);
      }
    });
    return;
  }

  // Process rules
  const rules = config.rules || [];
  const bypassList = [];
  
  // Add direct connection rules to bypass list
  rules.forEach(rule => {
    if (rule.action === 'direct') {
      const pattern = convertToBypassPattern(rule.pattern);
      console.log('Adding bypass pattern:', pattern, 'for original pattern:', rule.pattern);
      bypassList.push(pattern);
    }
  });

  // Configure proxy server
  const proxyConfig = {
    mode: "fixed_servers",
    rules: {
      singleProxy: {
        scheme: "http",
        host: config.proxyHost,
        port: parseInt(config.proxyPort)
      },
      bypassList: bypassList
    }
  };

  console.log('Setting proxy configuration:', proxyConfig);

  chrome.proxy.settings.set({
    value: proxyConfig,
    scope: 'regular'
  }, function() {
    if (chrome.runtime.lastError) {
      console.error('Error setting proxy configuration:', chrome.runtime.lastError);
    } else {
      console.log('Proxy configuration set successfully');
    }
  });
}

// Handle proxy errors
chrome.proxy.onProxyError.addListener(function(details) {
  console.error('Proxy error:', details);
});

// Listen for messages from popup.js
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'updateProxy') {
    console.log('Received updateProxy message:', message);
    updateProxySettings(message.config);
  }
});

// Load current scenario settings on initialization
chrome.storage.local.get(['scenarios', 'currentScenario'], function(result) {
  console.log('Loading initial proxy settings');
  const scenarios = result.scenarios || {
    direct: { 
      name: 'Direct Connection', 
      proxyEnabled: false,
      proxyHost: '',
      proxyPort: '',
      isDefault: true,
      rules: []
    }
  };
  const currentScenario = result.currentScenario || 'direct';
  
  console.log('Initial scenario:', scenarios[currentScenario]);
  updateProxySettings(scenarios[currentScenario]);
});