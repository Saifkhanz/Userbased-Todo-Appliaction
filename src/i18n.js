import { ref } from 'vue'
import { translate } from './messages.mjs'
import en from './locales/en.json'
import hi from './locales/hi.json'

function savedLanguage() {
  try {
    return localStorage.getItem('language') === 'hi' ? 'hi' : 'en'
  } catch {
    return 'en'
  }
}

const catalogs = { en, hi }
export const locale = ref(savedLanguage())
export const t = (key, values) => translate(catalogs, locale.value, key, values)

document.documentElement.lang = locale.value

export function setLanguage(language) {
  if (!Object.hasOwn(catalogs, language)) return
  locale.value = language
  document.documentElement.lang = language
  try {
    localStorage.setItem('language', language)
  } catch {
    // Keep the current language even when browser storage is unavailable.
  }
}
