/**
 * The application language, as the SAPUI5 bootstrap of the allocation manager decides it
 * (allocation_manager_reference/webapp/index.html: `data-sap-ui-language="de"`): the `sap-language` or
 * `sap-ui-language` URL parameter (`?sap-language=FR`, as the Fiori launchpad and SAP GUI links pass it) wins,
 * otherwise the bootstrap's German.
 */
export const defaultAppLanguage = 'de'

/** SAP's one-letter logon languages (T002) that links still carry, e.g. `sap-language=D`. */
const sapLanguageKeys: Readonly<Record<string, string>> = { D: 'de', E: 'en', F: 'fr', I: 'it' }

export function resolveAppLanguage(search: string, available: readonly string[]): string {
  const params = new URLSearchParams(search)
  const requested = (params.get('sap-language') ?? params.get('sap-ui-language') ?? '').trim()
  if (!requested)
    return defaultAppLanguage
  const tag = sapLanguageKeys[requested.toUpperCase()] ?? requested.replaceAll('_', '-').toLowerCase()
  const exact = available.find(language => language.toLowerCase() === tag)
  const base = available.find(language => language.toLowerCase() === tag.split('-')[0])
  return exact ?? base ?? defaultAppLanguage
}
