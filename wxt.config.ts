import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifestVersion: 3,
  manifest: {
    name: 'Tab Search',
    description: 'Search and manage browser tabs',
    // activeTab gives access to the current page only when the shortcut is pressed.
    // storage remembers the choice between Vim and standard keys.
    permissions: ['tabs', 'activeTab', 'scripting', 'storage'],
    // The overlay loads its styles from inside the page. WXT adds this entry
    // itself only for content scripts that list the sites they run on.
    web_accessible_resources: [
      { resources: ['content-scripts/tab-search.css'], matches: ['<all_urls>'] },
    ],
    icons: { 48: 'icon.svg' },
    action: {
      default_title: 'Tab Search',
      default_icon: 'icon.svg',
    },
    browser_specific_settings: {
      gecko: {
        id: '{c08a3fe7-5b66-45e9-82c7-57d534162bbd}',
        // action.openPopup() needs a click before this version.
        strict_min_version: '149.0',
        data_collection_permissions: { required: ['none'] },
      },
    },
    commands: {
      'toggle-tab-search': {
        suggested_key: {
          default: 'Ctrl+Space',
          mac: 'MacCtrl+Space'
        },
        description: 'Toggle Tab Search',
      },
    },
  },
  srcDir: 'src',
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
