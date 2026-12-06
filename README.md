# @ui5-vue/components

[![CI](https://github.com/etiiiR/ui5-vue-components/actions/workflows/ci.yml/badge.svg)](https://github.com/etiiiR/ui5-vue-components/actions/workflows/ci.yml)
[![Storybook](https://github.com/etiiiR/ui5-vue-components/actions/workflows/storybook.yml/badge.svg)](https://github.com/etiiiR/ui5-vue-components/actions/workflows/storybook.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Vue 3.5+](https://img.shields.io/badge/vue-3.5%2B-42b883.svg)](https://vuejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](https://www.typescriptlang.org)
[![Status: 0.1 preview](https://img.shields.io/badge/status-0.1%20preview-orange.svg)](#installation)

**Vue 3 components that follow the UI5 control API.** Bring Fiori-style screens to a modern Vue stack with `<script setup>`, TypeScript and Vite, styled with the OpenUI5 Horizon themes.

| Horizon                                                                                            | Horizon Dark                                                            |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| ![Form controls, a JSON table and an OData table in the Horizon theme](docs/images/demo-light.png) | ![The same screen in the Horizon Dark theme](docs/images/demo-dark.png) |

<sub>The screen above is the quick-start app below, with the bottom table loaded live from the CAP demo service in `cap/`.</sub>

## Features

- **326 Vue components** with UI5 names, properties, events and defaults: inputs, selects, date and time pickers, grid and responsive tables, dialogs, popovers, wizards, ShellBar, DynamicPage and Flexible Column Layout.
- **Fiori floorplans** as components: `Ui5FioriListReport`, `Ui5FioriObjectPage`, `Ui5FioriAnalyticalListPage`, plus SmartFilterBar and ValueHelpDialog-style controls.
- **Data binding** to a reactive JSON model or to OData V2/V4 through [`@ui5-vue/odata`](https://github.com/etiiiR/ui5-vue-odata).
- **Themes:** Horizon Light, Dark, High Contrast Black and White, switchable at runtime or following the operating system.
- **18 languages** with right-to-left support.
- **Typed:** declarations generated from the sources. Tested with 5,000+ unit tests and pixel comparisons.

## How it fits together

![Architecture: your Vue app uses components, which use odata and core; odata talks to an OData service over HTTP](docs/images/architecture.svg)

| Package               | Repository                                               | What it contains                                             |
| --------------------- | -------------------------------------------------------- | ------------------------------------------------------------ |
| `@ui5-vue/core`       | [ui5-vue-core](https://github.com/etiiiR/ui5-vue-core)   | JSON model, simple types, locale and message bundles         |
| `@ui5-vue/odata`      | [ui5-vue-odata](https://github.com/etiiiR/ui5-vue-odata) | OData V2 and V4 models: batch, ETags, drafts, CSRF, messages |
| `@ui5-vue/components` | this repository                                          | The `Ui5*` components, themes, Storybook and demo service    |

## Installation

The packages are not on npm yet. Until the first release, build them from source. You need Node.js 22.12 or later and pnpm 10.

```sh
git clone https://github.com/etiiiR/ui5-vue-core.git
git clone https://github.com/etiiiR/ui5-vue-odata.git
git clone https://github.com/etiiiR/ui5-vue-components.git

for repo in ui5-vue-core ui5-vue-odata ui5-vue-components; do
  (cd "$repo" && pnpm install --frozen-lockfile && pnpm build && pnpm pack --pack-destination ../packs)
done
```

Then add the three archives and the peer dependencies to your Vite app:

```sh
npm install vue vue-router ./packs/ui5-vue-core-0.1.0.tgz ./packs/ui5-vue-odata-0.1.0.tgz ./packs/ui5-vue-components-0.1.0.tgz
```

After the npm release this becomes `npm install @ui5-vue/components @ui5-vue/core @ui5-vue/odata vue vue-router`.

## Quick start

Load the theme once in your entry file:

```ts
// src/main.ts
import { applyUi5Theme } from '@ui5-vue/components'
import { createApp } from 'vue'
import App from './App.vue'
import '@ui5-vue/components/style.css'

await applyUi5Theme('sap_horizon') // or 'sap_horizon_dark', 'sap_horizon_hcb', 'sap_horizon_hcw', 'auto'
createApp(App).mount('#app')
```

Then use the components:

```vue
<script setup lang="ts">
import { createJsonModel, Ui5Button, Ui5GridTable, Ui5Input, Ui5MessageStrip, Ui5Select, Ui5TableColumn, useJsonProperty } from '@ui5-vue/components'
import { ref } from 'vue'

const products = createJsonModel({
  Products: [
    { Id: 'HT-1000', Name: 'Notebook Basic 15', Supplier: 'Very Best Screens', Price: '956.00 EUR' },
    { Id: 'HT-1002', Name: 'Ergo Keyboard', Supplier: 'Technocom', Price: '79.00 EUR' },
  ],
})
const name = useJsonProperty<string>(products, 'Name', products.getContext('/Products/0'))
const supplier = ref('Very Best Screens')
</script>

<template>
  <Ui5MessageStrip text="Your changes were saved." type="Success" show-icon />
  <Ui5Input v-model="name" aria-label="Product name" />
  <Ui5Select v-model="supplier" :items="['Very Best Screens', 'Smartcards', 'Technocom']" aria-label="Supplier" />
  <Ui5Button text="Save" type="Emphasized" />

  <Ui5GridTable :model="products" rows-path="/Products" row-key="Id">
    <Ui5TableColumn property="Name" label="Product" />
    <Ui5TableColumn property="Supplier" label="Supplier" />
    <Ui5TableColumn property="Price" label="Price" />
  </Ui5GridTable>
</template>
```

Editing the input writes straight into the model, so the table updates too.

### Load data from OData

```vue
<script setup lang="ts">
import { Ui5GridTable, Ui5TableColumn } from '@ui5-vue/components'
import { useODataList } from '@ui5-vue/odata'
import { createODataV4Model } from '@ui5-vue/odata/v4'

const model = createODataV4Model({ serviceUrl: '/odata/planning/' })
const { rows, contexts, loading, error } = useODataList(model, '/Kategorien', {
  $select: ['KategorieId', 'Bezeichnung', 'Tiefe'],
  pageSize: 20,
})
</script>

<template>
  <p v-if="error">
    {{ error.message }}
  </p>
  <Ui5GridTable v-else :rows="rows" :binding-contexts="contexts" :busy="loading" row-key="KategorieId">
    <Ui5TableColumn property="Bezeichnung" label="Category" />
    <Ui5TableColumn property="Tiefe" label="Level" />
  </Ui5GridTable>
</template>
```

## Documentation

| Topic                                                                 | Where                                                                                   |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Usage guide: binding, tables, inputs, OData, layouts                  | [docs/guide.md](docs/guide.md)                                                          |
| API reference for every component (props, events, slots, UI5 mapping) | [docs/controls](docs/controls/README.md)                                                |
| Live examples for every component                                     | `pnpm storybook`                                                                        |
| Where the themes, fonts and texts come from                           | [THIRDPARTY.md](THIRDPARTY.md) and [docs/copyright-review.md](docs/copyright-review.md) |
| Releasing, CI and the Netlify Storybook                               | [docs/releasing.md](docs/releasing.md)                                                  |

## Development

```sh
pnpm install --frozen-lockfile
pnpm storybook          # component explorer on http://localhost:6006
pnpm cap:install        # once: the local CAP OData demo service for the OData stories
pnpm typecheck && pnpm lint && pnpm test
pnpm build && pnpm check:package
```

Run `pnpm test:native-odata-browser` after `pnpm build` to check native OData V2 and V4 list and grid bindings in Chrome. The test downloads pinned OpenUI5 releases from npm, serves local OData fixtures, and checks when the legacy adapter is requested. It runs in CI. Set `UI5_BROWSER_PATH` to use a custom Chrome or Chromium executable.

Run `pnpm test:sapui5-154-pixels` to compare Horizon screenshots with SAPUI5 1.154.0 at zero pixel tolerance. Run `pnpm test:sapui5-154-behavior` to compare selected public values and events for the SAPUI5-only controls. Both commands use local Chromium and the SAPUI5 CDN. Set `UI5_BROWSER_PATH` if Chromium is installed at a custom path.

Storybook starts the CAP demo service on port 4004, or on the next free port if another process uses it. The CAP demo depends on `@sap/cds`, which SAP distributes under the SAP Developer License. It is a development tool and is not part of the published package.

In a CAP-backed V4 metadata story, choose **Local changes** to edit in browser storage and lock the active object only on Save. To try sharing, choose **Collaborative draft**, select **Edit**, and use **Invite Bob** (or **Invite Alice**). In a second tab, select the invited user and **Collaborative draft**, then choose **Refresh shared draft** to load the latest changes. The demo grants access only after an explicit invite and keeps invitations in the running CAP process.

## License

Copyright 2026 Etienne Roulet. Licensed under the [Apache License, Version 2.0](LICENSE).

The Horizon theme stylesheets, icon fonts, images, texts and sample data come from [OpenUI5](https://github.com/UI5/openui5) 1.153.0. The 72 fonts come from SAP Theming Base Content. Both are published by SAP under Apache-2.0, and keep their copyright notices. [NOTICE](NOTICE) lists every third-party component.

### Attribution

If you use this project, please consider crediting **Etienne Roulet** in your README, documentation, or app credits. You can use “UI5 Vue Components by Etienne Roulet.”

## Trademarks

This is an independent open-source project. It is not affiliated with, sponsored by, or endorsed by SAP SE. SAP, SAPUI5, OpenUI5, UI5, SAP Fiori and other SAP product names and logos are trademarks or registered trademarks of SAP SE (or an SAP affiliate company) in Germany and other countries. They are used here only to describe compatibility.
