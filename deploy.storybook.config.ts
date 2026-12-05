// BSP deploy config for Storybook. Reuses SAP target from env; only app name differs.
import process from 'node:process'

const config = {
  target: {
    url: process.env.ODATA_BASE_URL ?? '',
    client: process.env.ODATA_CLIENT ?? '',
    language: process.env.ODATA_LANGUAGE ?? 'DE',
    username: process.env.ODATA_USERNAME ?? '',
    password: process.env.ODATA_PASSWORD ?? '',
    ignoreTLS: process.env.SAP_DEPLOY_STRICT_TLS !== 'true',
  },
  app: {
    name: process.env.BSP_STORYBOOK_NAME ?? '',
    description: process.env.BSP_STORYBOOK_DESCRIPTION ?? 'UI5 for Vue – Storybook',
    title: process.env.BSP_STORYBOOK_TITLE ?? 'UI5 Vue Storybook',
    semanticObject: process.env.BSP_STORYBOOK_SEMANTIC_OBJECT ?? 'UI5VueSB',
    package: process.env.BSP_PACKAGE ?? '$TMP',
    transport: process.env.BSP_TRANSPORT ?? '',
  },
  build: {
    outputDir: 'storybook-static',
    buildFirst: true,
  },
}

export default config
