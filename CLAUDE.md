# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SwitchProxy is a Chrome extension (Manifest V3) for managing proxy settings with multiple scenarios and domain-based rules.

## Commands

**Load/Reload Extension:**
1. Open `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked" and select this directory
4. After changes, click "Reload" on the extension card

## Architecture

```
┌──────────────────┐     chrome.storage.local     ┌──────────────────┐
│   popup.js       │ ◄──────────────────────────► │   manage.js      │
│   (user input)   │      scenarios data          │   (config editor)│
└────────┬─────────┘                              └────────┬─────────┘
         │ sendMessage(type: "updateProxy")               │
         └────────────────────────────────────────────────►┌──────────────────┐
                                                          │  background.js   │
                                                          │  (proxy API)     │
                                                          └──────────────────┘
```

**Data Flow:**
- `popup.js` loads scenarios from storage, sends `updateProxy` messages to background
- `manage.js` creates/edits scenarios, saves to `chrome.storage.local`
- `background.js` listens for messages, calls `chrome.proxy.settings.set()`

**Storage Schema:**
```javascript
{
  scenarios: { [id]: { name, proxyEnabled, proxyHost, proxyPort, rules: [{pattern, action}] } },
  currentScenario: "id"
}
```

## Key Files

- `manifest.json` - Extension configuration with `proxy`, `storage`, `tabs` permissions
- `popup.js` - Quick switch UI, loads scenarios from storage
- `manage.js` - Full configuration editor for scenarios and rules
- `background.js` - Service worker that actually applies proxy settings via Chrome API

## Pattern Notes

- Domain rules use `bypassList` for "direct" actions (bypasses proxy)
- Proxy mode: `fixed_servers` when enabled, `system` when disabled
- Rules support wildcard patterns (`*.example.com`)
