import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import './style.css'
import App from './App.vue'
import router from './router/index.js'

// The outline-only look (roadmap Revision 49, slice 7 of the runbook merge):
// plain and bare. One accent (teal), neutral surfaces that match the page, and
// 1px borders from one token (Vuetify's border-color / border-opacity, read in
// style.css as --ms-border). Nothing is raised: the defaults below make cards
// outlined, buttons text, and every bar, menu, sheet, dialog and snackbar flat.
// Two themes; the app follows the system setting ('system'). Contrast (WCAG AA)
// is recorded in Revision 49.
const dark = {
  dark: true,
  colors: {
    background: '#171b24',
    surface: '#171b24',
    'surface-bright': '#1f2430',
    'surface-light': '#222835',
    'surface-variant': '#262c38',
    'on-surface-variant': '#e6e8ec',
    primary: '#5cbdaa',
    'primary-darken-1': '#4a9e8e',
    secondary: '#8ea6bd',
    'secondary-darken-1': '#7690a8',
    error: '#e8848f',
    info: '#7fa9dc',
    success: '#5cbdaa',
    warning: '#d4a76a',
    'on-background': '#e6e8ec',
    'on-surface': '#e6e8ec',
    'on-primary': '#10141b',
    'on-secondary': '#10141b',
    'on-error': '#10141b',
    'on-info': '#10141b',
    'on-success': '#10141b',
    'on-warning': '#10141b',
  },
  variables: {
    'border-color': '#e6e8ec',
    'border-opacity': 0.24,
    'medium-emphasis-opacity': 0.7,
  },
}

const light = {
  dark: false,
  colors: {
    background: '#ffffff',
    surface: '#ffffff',
    'surface-bright': '#ffffff',
    'surface-light': '#f3f4f6',
    'surface-variant': '#2b2f36',
    'on-surface-variant': '#f1f2f4',
    primary: '#0d7564',
    'primary-darken-1': '#0a5f51',
    secondary: '#4f6378',
    'secondary-darken-1': '#3f5063',
    error: '#b3261e',
    info: '#2f66a8',
    success: '#0d7564',
    warning: '#8a5a00',
    'on-background': '#1d2129',
    'on-surface': '#1d2129',
    'on-primary': '#ffffff',
    'on-secondary': '#ffffff',
    'on-error': '#ffffff',
    'on-info': '#ffffff',
    'on-success': '#ffffff',
    'on-warning': '#ffffff',
  },
  variables: {
    'border-color': '#1d2129',
    'border-opacity': 0.2,
    // Vuetify's 0.60 gives 4.3:1 on white; 0.68 gives 5.5:1 (AA).
    'medium-emphasis-opacity': 0.68,
  },
}

const flat = { elevation: 0 }
const field = { variant: 'outlined' }

const vuetify = createVuetify({
  theme: {
    defaultTheme: 'system',
    themes: { light, dark },
  },
  defaults: {
    VCard: { variant: 'outlined', elevation: 0 },
    // Text by default; the one primary action on a screen sets variant="flat".
    VBtn: { variant: 'text', elevation: 0 },
    VAppBar: { flat: true, elevation: 0 },
    VToolbar: { flat: true, elevation: 0 },
    VNavigationDrawer: flat,
    VSheet: flat,
    VList: flat,
    VSnackbar: { elevation: 0, color: 'surface' },
    VChip: { variant: 'outlined' },
    VTextField: field,
    VTextarea: field,
    VSelect: field,
    VCombobox: field,
    VAutocomplete: field,
    VFileInput: field,
    VProgressLinear: { color: 'primary' },
  },
})

const app = createApp(App)
app.use(createPinia())
app.use(vuetify)
app.use(router)
app.mount('#app')
