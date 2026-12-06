import { createApp, h } from 'vue'
import { Ui5GridTable, Ui5ListBase } from '/dist/index.js'

async function initialize() {
  const core = window.sap.ui.getCore?.()
  if (core) {
    await new Promise(resolve => core.attachInit(resolve))
  }
  else {
    const Core = await new Promise((resolve, reject) => window.sap.ui.require(['sap/ui/core/Core'], resolve, reject))
    await Core.ready()
  }

  const modelClasses = {
    v2: 'sap/ui/model/odata/v2/ODataModel',
    v4: 'sap/ui/model/odata/v4/ODataModel',
  }
  const [V2, V4] = await new Promise((resolve, reject) => {
    window.sap.ui.require(Object.values(modelClasses), (...models) => resolve(models), reject)
  })

  const state = window.nativeODataTest = {
    runtimeVersion: window.sap.ui.version,
    classes: [V2.getMetadata().getName(), V4.getMetadata().getName()],
    bindings: [],
    bind(versionOverride) {
      if (versionOverride)
        window.sap.ui.version = versionOverride
      state.versionAtBind = window.sap.ui.version

      for (const [protocol, Model] of [['v2', V2], ['v4', V4]]) {
        for (const [control, Component] of [['list', Ui5ListBase], ['grid', Ui5GridTable]]) {
          const serviceUrl = `/services/${protocol}/${control}/`
          const model = protocol === 'v2'
            ? new Model(serviceUrl, { useBatch: false, tokenHandling: false, defaultCountMode: 'Inline' })
            : new Model({ serviceUrl, synchronizationMode: 'None', groupId: '$direct' })
          const element = document.body.appendChild(document.createElement('div'))
          const app = createApp({ render: () => h(Component, { ref: 'control' }) })
          const api = app.mount(element).$refs.control
          api.setModel(model)
          if (control === 'list')
            api.bindItems({ path: '/Products', template: {} })
          else
            api.bindAggregation('rows', '/Products')
          state.bindings.push({ protocol, control, api })
        }
      }
    },
    read() {
      return state.bindings.map(({ protocol, control, api }) => ({
        protocol,
        control,
        rows: control === 'list'
          ? api.getItems().map(item => item.Name)
          : api.getDataRows().map(row => row.Name).filter(Boolean),
      }))
    },
  }
}

void initialize().catch((error) => {
  window.nativeODataTestError = error.stack ?? String(error)
})
