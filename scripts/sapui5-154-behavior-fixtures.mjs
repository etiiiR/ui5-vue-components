export const sapBehaviorFixture = `
  window.renderBehaviorFixture = () => new Promise((resolve, reject) => {
    sap.ui.require([
      'sap/suite/ui/commons/Timeline', 'sap/suite/ui/commons/TimelineItem',
      'sap/suite/ui/commons/MicroProcessFlow', 'sap/suite/ui/commons/MicroProcessFlowItem',
      'sap/suite/ui/commons/ProcessFlow', 'sap/suite/ui/commons/ProcessFlowNode',
      'sap/suite/ui/commons/networkgraph/Graph', 'sap/suite/ui/commons/networkgraph/Node',
      'sap/gantt/simple/GanttChartWithTable', 'sap/ndc/BarcodeScannerButton',
      'sap/ui/richtexteditor/RichTextEditor', 'sap/viz/ui5/controls/VizFrame',
      'sap/viz/ui5/controls/common/feeds/FeedItem',
    ], (Timeline, TimelineItem, MicroProcessFlow, MicroProcessFlowItem, ProcessFlow, ProcessFlowNode,
      Graph, Node, Gantt, BarcodeScannerButton, RichTextEditor, VizFrame, FeedItem) => {
      try {
        const timeline = new Timeline({ sortOldestFirst: true, content: [
          new TimelineItem({ title: 'Requested', dateTime: new Date('2026-12-01T12:00:00Z') }),
          new TimelineItem({ title: 'Dispatched', dateTime: new Date('2026-12-02T12:00:00Z') }),
        ] })
        const steps = new MicroProcessFlow({ content: [new MicroProcessFlowItem({ key: 'checked', state: 'Success' })] })
        const step = steps.getContent()[0]
        let pressedStep
        step.attachPress(event => { pressedStep = event.getParameter('item').getKey() })
        step.firePress({ item: step })

        const flow = new ProcessFlow({ nodes: [
          new ProcessFlowNode({ nodeId: 'a', laneId: 'start', children: ['b'] }),
          new ProcessFlowNode({ nodeId: 'b', laneId: 'end' }),
        ] })
        const graph = new Graph({ nodes: [new Node({ key: 'source', selected: true }), new Node({ key: 'target' })] })
        const gantt = new Gantt({ shapeSelectionMode: 'Multiple' })
        const barcode = new BarcodeScannerButton()
        let scanned
        barcode.attachScanSuccess(event => {
          const { text, format, cancelled } = event.getParameters()
          scanned = { text, format, cancelled }
        })
        barcode.fireScanSuccess({ text: '0123456789012', format: '', cancelled: false })

        const rich = new RichTextEditor()
        rich.setValue('<p><strong>Hello</strong></p>')
        const chart = new VizFrame({ vizType: 'pie', feeds: [new FeedItem({ uid: 'size', type: 'Measure', values: ['Orders'] })] })
        const selected = graph.getNodes().filter(node => node.getSelected()).map(node => node.getKey())
        const timelineTitles = timeline.getContent().map(item => item.getTitle())
        resolve({
          timeline: timeline.getSortOldestFirst() ? timelineTitles : timelineTitles.reverse(),
          microProcessFlow: pressedStep,
          processFlow: { from: flow.getNodes()[0].getNodeId(), to: flow.getNodes()[0].getChildren()[0] },
          networkGraph: selected,
          gantt: gantt.getShapeSelectionMode(),
          barcode: scanned,
          richText: rich.getValue(),
          vizFrame: { type: chart.getVizType(), measure: chart.getFeeds()[0].getValues()[0] },
        })
        for (const control of [timeline, steps, flow, graph, gantt, barcode, rich, chart])
          control.destroy()
      } catch (error) {
        reject(error)
      }
    }, reject)
  })
`

export const vueBehaviorFixture = `
  import { createApp, h, nextTick } from 'vue'
  import Ui5Timeline from '/packages/ui5-vue/src/Ui5Timeline.vue'
  import Ui5MicroProcessFlow from '/packages/ui5-vue/src/Ui5MicroProcessFlow.vue'
  import Ui5MicroProcessFlowItem from '/packages/ui5-vue/src/Ui5MicroProcessFlowItem.vue'
  import Ui5ProcessFlow from '/packages/ui5-vue/src/Ui5ProcessFlow.vue'
  import Ui5NetworkGraph from '/packages/ui5-vue/src/Ui5NetworkGraph.vue'
  import Ui5GanttChartWithTable from '/packages/ui5-vue/src/Ui5GanttChartWithTable.vue'
  import Ui5BarcodeScannerButton from '/packages/ui5-vue/src/Ui5BarcodeScannerButton.vue'
  import Ui5RichTextEditor from '/packages/ui5-vue/src/Ui5RichTextEditor.vue'
  import Ui5VizFrame from '/packages/ui5-vue/src/Ui5VizFrame.vue'

  window.renderBehaviorFixture = async () => {
    const results = {}
    const controls = {}
    const get = key => document.getElementById(key)
    const fixture = (key, Component, props, slots) => h('div', { id: key }, [
      h(Component, { ...props, ref: value => { controls[key] = value } }, slots),
    ])
    const app = createApp({ render: () => [
      fixture('timeline', Ui5Timeline, { sortOldestFirst: true, data: [
        { title: 'Dispatched', dateTime: new Date('2026-12-02T12:00:00Z') },
        { title: 'Requested', dateTime: new Date('2026-12-01T12:00:00Z') },
      ] }),
      fixture('microProcessFlow', Ui5MicroProcessFlow, {}, () => h(Ui5MicroProcessFlowItem, {
        itemKey: 'checked', state: 'Success', onPress: event => { results.microProcessFlow = event.getParameter('item').itemKey },
      })),
      fixture('processFlow', Ui5ProcessFlow, { nodes: [
        { nodeId: 'a', laneId: 'start', title: 'Request', children: ['b'] },
        { nodeId: 'b', laneId: 'end', title: 'Send' },
      ], onNodePress: node => { results.processFlow = { from: node.nodeId, to: node.children[0] } } }),
      fixture('networkGraph', Ui5NetworkGraph, { nodes: [{ key: 'source', title: 'Source', selected: true }, { key: 'target', title: 'Target' }] }),
      fixture('gantt', Ui5GanttChartWithTable, { shapeSelectionMode: 'Multiple', rows: [{ id: 'row', title: 'Tasks', shapes: [
        { id: 'a', title: 'A', startTime: '2026-12-01', endTime: '2026-12-02' },
        { id: 'b', title: 'B', startTime: '2026-12-02', endTime: '2026-12-03' },
      ] }] }),
      fixture('barcode', Ui5BarcodeScannerButton, { onScanSuccess: result => { results.barcode = result } }),
      fixture('richText', Ui5RichTextEditor, { editable: false, value: '<p><strong>Hello</strong></p>' }),
      fixture('vizFrame', Ui5VizFrame, { vizType: 'pie', feeds: [{ uid: 'size', type: 'Measure', values: ['Orders'] }] }),
    ] })
    app.mount('#mount')
    try {
      await nextTick()
      results.timeline = [...get('timeline').querySelectorAll('.ui5-timeline-entry__title')].map(item => item.textContent.trim())
      get('microProcessFlow').querySelector('button').click()
      get('processFlow').querySelector('.ui5-flow-diagram__node').click()
      results.networkGraph = controls.networkGraph.getSelectedItems().map(node => node.key)
      const [first, second] = get('gantt').querySelectorAll('.ui5-gantt__shape')
      first.click()
      second.dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }))
      results.gantt = controls.gantt.getSelectedShapeIds().length === 2 ? 'Multiple' : 'Single'

      Object.defineProperty(window, 'BarcodeDetector', { value: undefined, configurable: true })
      await controls.barcode.scan()
      await nextTick()
      const input = get('barcode').querySelector('input')
      input.value = '0123456789012'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      get('barcode').querySelector('form').requestSubmit()
      results.richText = controls.richText.getValue()
      results.vizFrame = { type: controls.vizFrame.getVizType(), measure: controls.vizFrame.getFeeds()[0].values[0] }
      return results
    } finally {
      app.unmount()
    }
  }
`
