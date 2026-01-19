document.addEventListener('DOMContentLoaded', function() {
  const scenariosList = document.getElementById('scenariosList');
  const sidebarScenariosList = document.getElementById('sidebarScenariosList');
  const addScenarioButton = document.getElementById('addScenarioButton');
  const sidebarAddButton = document.getElementById('sidebarAddButton');
  const toast = document.getElementById('toast');
  const confirmDialog = document.getElementById('confirmDialog');
  const confirmDeleteButton = document.getElementById('confirmDelete');
  
  let scenarioToDelete = null;
  let currentScenarioId = null;

  // Clear all error messages
  function clearErrors() {
    document.querySelectorAll('.error-message').forEach(el => {
      el.textContent = '';
      el.style.display = 'none';
    });
  }

  // Show error message
  function showError(field, message) {
    const errorElement = document.querySelector(`.error-message[data-for="${field}"]`);
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.style.display = 'block';
    }
  }

  // Show toast notification
  function showToast(message, isError = false) {
    toast.textContent = message;
    toast.classList.toggle('error', isError);
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2000);
  }

  // Show confirmation dialog
  window.showConfirmDialog = function(scenarioId) {
    scenarioToDelete = scenarioId;
    confirmDialog.classList.add('show');
  }

  // Close confirmation dialog
  window.closeConfirmDialog = function() {
    confirmDialog.classList.remove('show');
    scenarioToDelete = null;
  }

  // Validate scenario configuration
  function validateScenario(name, proxyHost, proxyPort) {
    const errors = [];
    
    if (!name.trim()) {
      errors.push('Scenario name cannot be empty');
    }

    if (!proxyHost.trim()) {
      errors.push('Proxy server address cannot be empty');
    }
    if (!proxyPort) {
      errors.push('Port cannot be empty');
    } else {
      const port = parseInt(proxyPort);
      if (isNaN(port) || port < 1 || port > 65535) {
        errors.push('Port must be a number between 1-65535');
      }
    }

    return errors;
  }

  // Validate rule
  function validateRule(pattern) {
    if (!pattern.trim()) {
      return 'Rule cannot be empty';
    }
    
    // Validate domain format
    if (pattern.includes('://')) {
      return 'Please do not include protocol (http:// or https://)';
    }
    
    return null;
  }

  // Add new rule
  function addRule(scenarioElement) {
    const rulesList = scenarioElement.querySelector('.rules-list');
    const newRuleIndex = rulesList.children.length;
    
    const ruleItem = document.createElement('div');
    ruleItem.className = 'rule-item';
    ruleItem.dataset.index = newRuleIndex;
    
    ruleItem.innerHTML = `
      <div class="rule-content">
        <input type="text" class="rule-pattern" placeholder="Enter domain or IP, wildcards * supported">
        <select class="rule-action">
          <option value="direct">Direct</option>
          <option value="proxy">Proxy</option>
        </select>
      </div>
      <button class="delete-rule-button" title="Delete rule">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
      </button>
    `;

    // Bind delete rule event
    ruleItem.querySelector('.delete-rule-button').addEventListener('click', function() {
      ruleItem.remove();
    });

    rulesList.appendChild(ruleItem);
  }

  // Get rules list
  function getRules(scenarioElement) {
    const rules = [];
    scenarioElement.querySelectorAll('.rule-item').forEach(ruleItem => {
      const pattern = ruleItem.querySelector('.rule-pattern').value.trim();
      const action = ruleItem.querySelector('.rule-action').value;
      
      // Validate rule
      const error = validateRule(pattern);
      if (!error && pattern) {
        rules.push({ pattern, action });
      }
    });
    return rules;
  }

  // Update sidebar scenarios list
  function updateSidebarScenarios(scenarios) {
    const nonDefaultScenarios = Object.entries(scenarios).filter(([_, config]) => !config.isDefault);
    
    // Check if DOM update is needed
    const currentItems = Array.from(sidebarScenariosList.children);
    const needsUpdate = currentItems.length !== nonDefaultScenarios.length ||
      currentItems.some((item, index) => {
        const scenario = nonDefaultScenarios[index];
        return !scenario || item.dataset.scenarioId !== scenario[0] || 
               item.querySelector('.sidebar-scenario-content').textContent.trim() !== scenario[1].name;
      });
    
    if (!needsUpdate) {
      // Only update active state
      currentItems.forEach(item => {
        item.classList.toggle('active', item.dataset.scenarioId === currentScenarioId);
      });
      return;
    }
    
    sidebarScenariosList.innerHTML = nonDefaultScenarios.map(([id, scenario]) => `
      <div class="sidebar-scenario-item ${id === currentScenarioId ? 'active' : ''}" data-scenario-id="${id}">
        <div class="sidebar-scenario-content" data-scenario-id="${id}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
            <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
            <line x1="6" y1="6" x2="6.01" y2="6"></line>
            <line x1="6" y1="18" x2="6.01" y2="18"></line>
          </svg>
          ${scenario.name}
        </div>
        <button class="sidebar-delete-button" title="Delete scenario" data-scenario-id="${id}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    `).join('');

    // Bind click events to entire scenario item (except delete button)
    sidebarScenariosList.querySelectorAll('.sidebar-scenario-item').forEach(item => {
      item.addEventListener('click', (e) => {
        // Don't handle switching if delete button or its child elements are clicked
        if (e.target.closest('.sidebar-delete-button')) {
          return;
        }
        
        e.preventDefault();
        const id = item.dataset.scenarioId;
        if (id === currentScenarioId) return; // Avoid repeatedly switching to the same scenario
        
        // Immediately update UI state
        document.querySelectorAll('.sidebar-scenario-item').forEach(el => {
          el.classList.toggle('active', el.dataset.scenarioId === id);
        });
        
        currentScenarioId = id;
        renderCurrentScenario(scenarios[id]);
      });
    });

    // Bind delete button events
    sidebarScenariosList.querySelectorAll('.sidebar-delete-button').forEach(button => {
      button.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = button.dataset.scenarioId;
        showConfirmDialog(id);
      });
    });
  }

  // Render currently selected scenario
  function renderCurrentScenario(currentScenario) {
    if (!currentScenario || currentScenario.isDefault) {
      return;
    }

    const scenariosList = document.getElementById('scenariosList');
    scenariosList.innerHTML = '';
    const scenarioElement = document.createElement('div');
    scenarioElement.className = 'scenario-item';
    
    // Use DocumentFragment for better performance
    const fragment = document.createDocumentFragment();
    scenarioElement.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">Basic Settings</div>
        </div>
        <div class="form-group">
          <label>Scenario Name</label>
          <input type="text" class="scenario-name" value="${currentScenario.name}" placeholder="Scenario name">
          <div class="error-message" data-for="name"></div>
        </div>
        <div class="form-group">
          <label>Proxy Server</label>
          <div class="proxy-inputs">
            <input type="text" class="proxy-host" value="${currentScenario.proxyHost || ''}" placeholder="Host (e.g. 127.0.0.1)">
            <input type="number" class="proxy-port" value="${currentScenario.proxyPort || ''}" placeholder="Port (e.g. 7890)" min="1" max="65535">
          </div>
          <div class="error-message" data-for="host"></div>
          <div class="error-message" data-for="port"></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">Rule Management</div>
          <button class="secondary-btn add-rule-button">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Add Rule
          </button>
        </div>
        <div class="rules-list">
          ${(currentScenario.rules || []).map((rule, index) => `
            <div class="rule-item" data-index="${index}">
              <div class="rule-content">
                <input type="text" class="rule-pattern" value="${rule.pattern}" placeholder="Enter domain or IP, wildcards * supported">
                <select class="rule-action">
                  <option value="direct" ${rule.action === 'direct' ? 'selected' : ''}>Direct</option>
                  <option value="proxy" ${rule.action === 'proxy' ? 'selected' : ''}>Proxy</option>
                </select>
              </div>
              <button class="delete-rule-button" title="Delete rule">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
              </button>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="action-bar">
        <button class="delete-button" data-scenario-id="${currentScenarioId}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
          Delete
        </button>
        <button class="save-button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
            <polyline points="17 21 17 13 7 13 7 21"></polyline>
            <polyline points="7 3 7 8 15 8"></polyline>
          </svg>
          Save Changes
        </button>
      </div>
    `;

    fragment.appendChild(scenarioElement);
    
    // Bind events
    if (!currentScenario.isDefault) {
      const saveButton = scenarioElement.querySelector('.save-button');
      const nameInput = scenarioElement.querySelector('.scenario-name');
      const proxyHost = scenarioElement.querySelector('.proxy-host');
      const proxyPort = scenarioElement.querySelector('.proxy-port');
      const deleteButton = scenarioElement.querySelector('.delete-button');
      const addRuleButton = scenarioElement.querySelector('.add-rule-button');

      addRuleButton.addEventListener('click', () => {
        addRule(scenarioElement);
      });

      saveButton.addEventListener('click', () => {
        clearErrors();
        const name = nameInput.value;
        const host = proxyHost.value;
        const port = proxyPort.value;

        const errors = validateScenario(name, host, port);
        
        if (errors.length > 0) {
          errors.forEach(error => {
            if (error.includes('name')) showError('name', error);
            if (error.includes('address')) showError('host', error);
            if (error.includes('Port')) showError('port', error);
          });
          showToast('Please check your input', true);
          return;
        }

        const rules = getRules(scenarioElement);

        updateScenario(currentScenarioId, {
          name,
          proxyEnabled: false,
          proxyHost: host,
          proxyPort: port,
          rules
        });
      });

      deleteButton.addEventListener('click', function() {
        showConfirmDialog(currentScenarioId);
      });

      scenarioElement.querySelectorAll('.delete-rule-button').forEach(button => {
        button.addEventListener('click', function() {
          this.closest('.rule-item').remove();
        });
      });
    }

    scenariosList.appendChild(fragment);
  }

  // Load all scenarios
  function loadScenarios() {
    chrome.storage.local.get(['scenarios'], function(result) {
      const scenarios = result.scenarios || {};
      const nonDefaultScenarios = Object.entries(scenarios).filter(([_, config]) => !config.isDefault);
      
      if (nonDefaultScenarios.length === 0) {
        const scenariosList = document.getElementById('scenariosList');
        scenariosList.innerHTML = `
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
              <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
              <line x1="6" y1="6" x2="6.01" y2="6"></line>
              <line x1="6" y1="18" x2="6.01" y2="18"></line>
            </svg>
            <h3>No scenarios yet</h3>
            <p>Click the "New Scenario" button to create your first scenario</p>
          </div>
        `;
        // Reset current selected ID if no scenarios
        currentScenarioId = null;
        updateSidebarScenarios(scenarios);
        return;
      }

      // If no ID is currently selected or the selected ID doesn't exist, select the first one by default
      if (!currentScenarioId || !scenarios[currentScenarioId]) {
        currentScenarioId = nonDefaultScenarios[0][0];
      }
      
      updateSidebarScenarios(scenarios);
      renderCurrentScenario(scenarios[currentScenarioId]);
    });
  }

  // Update scenario
  function updateScenario(id, config) {
    chrome.storage.local.get(['scenarios'], function(result) {
      const scenarios = result.scenarios || {};
      // Maintain original proxyEnabled state
      const oldConfig = scenarios[id] || {};
      scenarios[id] = {
        ...config,
        proxyEnabled: oldConfig.proxyEnabled !== undefined ? oldConfig.proxyEnabled : false
      };
      
      // Apply config immediately if it's the currently selected scenario
      chrome.storage.local.get(['currentScenario'], function(result) {
        const currentScenario = result.currentScenario;
        if (currentScenario === id) {
          chrome.runtime.sendMessage({
            type: 'updateProxy',
            config: scenarios[id]
          });
        }
        
        // Save config
        chrome.storage.local.set({ scenarios }, function() {
          showToast('Settings saved');
          loadScenarios();
        });
      });
    });
  }

  // Delete scenario
  confirmDeleteButton.addEventListener('click', function() {
    if (!scenarioToDelete) return;

    chrome.storage.local.get(['scenarios', 'currentScenario'], function(result) {
      const scenarios = result.scenarios || {};
      const currentScenario = result.currentScenario;

      // If deleting the currently used scenario, switch to direct connection mode
      if (scenarioToDelete === currentScenario) {
        chrome.storage.local.set({ currentScenario: 'direct' });
        chrome.runtime.sendMessage({
          type: 'updateProxy',
          config: scenarios.direct
        });
      }

      delete scenarios[scenarioToDelete];
      
      chrome.storage.local.set({ scenarios }, function() {
        closeConfirmDialog();
        showToast('Scenario deleted');
        // Reset current selected ID and let loadScenarios reselect
        currentScenarioId = null;
        loadScenarios();
      });
    });
  });

  // Add new scenario
  function addScenario() {
    const id = 'scenario_' + Date.now();
    const newScenario = {
      name: 'New Scenario',
      proxyEnabled: false,
      proxyHost: '',
      proxyPort: '',
      rules: [],
      isDefault: false
    };

    chrome.storage.local.get(['scenarios'], function(result) {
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
      scenarios[id] = newScenario;
      
      chrome.storage.local.set({ scenarios }, function() {
        currentScenarioId = id; // Set newly created scenario as currently selected
        showToast('New scenario created');
        loadScenarios();
      });
    });
  }

  // Bind add button events
  if (addScenarioButton) addScenarioButton.addEventListener('click', addScenario);
  if (sidebarAddButton) sidebarAddButton.addEventListener('click', addScenario);

  // Initial load
  loadScenarios();

  // Click overlay to close dialog
  confirmDialog.addEventListener('click', function(e) {
    if (e.target === confirmDialog) {
      closeConfirmDialog();
    }
  });
}); 
