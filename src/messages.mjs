// Catalogs contain plain text with named placeholders. Vue escapes the result
// when rendering. Replacements are literal, even for user-entered task text.
export function translate(catalogs, language, key, values = {}) {
  const catalog = Object.hasOwn(catalogs, language) ? catalogs[language] : catalogs.en
  const message = Object.hasOwn(catalog, key) ? catalog[key] : catalogs.en[key]
  if (typeof message !== 'string') return key
  return message.replace(/\{(\w+)\}/g, (token, name) =>
    Object.hasOwn(values, name) ? String(values[name]) : token
  )
}
