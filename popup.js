document.addEventListener('DOMContentLoaded', function() {
  const scenarioSelect = document.getElementById('scenarioSelect');
  const proxyToggle = document.getElementById('proxyToggle');
  const manageButton = document.getElementById('manageButton');
  const toast = document.getElementById('toast');
  const statusIndicator = document.getElementById('statusIndicator');
  const statusText = document.getElementById('statusText');

  // Display toast message
  function showToast(message = 'Settings saved', isError = false) {
    toast.textContent = message;
    toast.classList.toggle('error', isError);
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2000);
  }

  // Update status UI
  function updateStatusUI(enabled, isDefault) {
    if (enabled) {
      statusIndicator.className = 'status-indicator active';
      statusText.textContent = 'Proxy Enabled';
    } else {
      statusIndicator.className = 'status-indicator inactive';
      statusText.textContent = isDefault ? 'Direct Connection' : 'Proxy Disabled';
    }
    
    // Disable toggle if in default mode (direct connection)
    if (isDefault) {
      proxyToggle.disabled = true;
      statusIndicator.className = 'status-indicator inactive';
      statusText.textContent = 'Direct Connection';
    } else {
      proxyToggle.disabled = false;
    }
  }

  // Load all scenarios
  function loadScenarios() {
    chrome.storage.local.get(['scenarios', 'currentScenario'], function(result) {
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

      // Clear and refill dropdown menu
      scenarioSelect.innerHTML = '';
      Object.entries(scenarios).forEach(([id, scenario]) => {
        const option = document.createElement('option');
        option.value = id;
        option.textContent = scenario.name;
        scenarioSelect.appendChild(option);
      });

      // Set currently selected scenario
      scenarioSelect.value = currentScenario;

      // Set proxy toggle state
      const currentConfig = scenarios[currentScenario];
      proxyToggle.checked = currentConfig.proxyEnabled;
      
      updateStatusUI(currentConfig.proxyEnabled, currentConfig.isDefault);

      // Sync current config to background.js
      chrome.runtime.sendMessage({
        type: 'updateProxy',
        config: currentConfig
      });

      // Save updated config (ensure configuration integrity)
      chrome.storage.local.set({ scenarios, currentScenario });
    });
  }

  // Listen for scenario selection changes
  scenarioSelect.addEventListener('change', function() {
    const id = scenarioSelect.value;
    
    chrome.storage.local.get(['scenarios'], function(result) {
      const scenarios = result.scenarios || {};
      const config = scenarios[id];
      
      // Update proxy settings
      chrome.runtime.sendMessage({
        type: 'updateProxy',
        config: config
      });

      // Update proxy toggle state
      proxyToggle.checked = config.proxyEnabled;
      updateStatusUI(config.proxyEnabled, config.isDefault);

      // Save currently selected scenario
      chrome.storage.local.set({ currentScenario: id }, function() {
        showToast('Scenario switched');
      });
    });
  });

  // Listen for proxy toggle changes
  proxyToggle.addEventListener('change', function() {
    const id = scenarioSelect.value;
    
    chrome.storage.local.get(['scenarios'], function(result) {
      const scenarios = result.scenarios || {};
      const config = scenarios[id];
      
      if (config) {
        // Update proxy status
        config.proxyEnabled = proxyToggle.checked;
        scenarios[id] = config;
        
        updateStatusUI(config.proxyEnabled, config.isDefault);

        // Save updated config
        chrome.storage.local.set({ scenarios }, function() {
          // Update proxy settings
          chrome.runtime.sendMessage({
            type: 'updateProxy',
            config: config
          });

          showToast(config.proxyEnabled ? 'Proxy enabled' : 'Proxy disabled');
        });
      }
    });
  });

  // Open management page
  manageButton.addEventListener('click', function() {
    chrome.tabs.create({
      url: 'manage.html'
    });
  });

  // Initial load
  loadScenarios();
});
