import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { defineWebExtConfig } from 'wxt';

// A dev-only profile that is deliberately absent from Firefox's profiles.ini
// and has no `toolkit.profiles.storeID`, so dev runs never register themselves
// as throwaway profiles in the real profile group.
export default defineWebExtConfig({
  firefoxProfile: resolve(homedir(), '.firefox-dev/tab-search'),
  keepProfileChanges: true,
  firefoxPref: {
    'intl.locale.requested': 'en-US',
    'browser.profiles.enabled': false,
  },
});
