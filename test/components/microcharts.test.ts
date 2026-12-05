import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Ui5AreaMicroChart from '../../packages/ui5-vue/src/Ui5AreaMicroChart.vue'
import Ui5BulletMicroChart from '../../packages/ui5-vue/src/Ui5BulletMicroChart.vue'
import Ui5ColumnMicroChart from '../../packages/ui5-vue/src/Ui5ColumnMicroChart.vue'
import Ui5ComparisonMicroChart from '../../packages/ui5-vue/src/Ui5ComparisonMicroChart.vue'
import Ui5DeltaMicroChart from '../../packages/ui5-vue/src/Ui5DeltaMicroChart.vue'
import Ui5HarveyBallMicroChart from '../../packages/ui5-vue/src/Ui5HarveyBallMicroChart.vue'
import Ui5InteractiveBarChart from '../../packages/ui5-vue/src/Ui5InteractiveBarChart.vue'
import Ui5InteractiveDonutChart from '../../packages/ui5-vue/src/Ui5InteractiveDonutChart.vue'
import Ui5InteractiveLineChart from '../../packages/ui5-vue/src/Ui5InteractiveLineChart.vue'
import Ui5LineMicroChart from '../../packages/ui5-vue/src/Ui5LineMicroChart.vue'
import Ui5RadialMicroChart from '../../packages/ui5-vue/src/Ui5RadialMicroChart.vue'
import Ui5StackedBarMicroChart from '../../packages/ui5-vue/src/Ui5StackedBarMicroChart.vue'

it.each([
  ['area', () => mount(Ui5AreaMicroChart, { props: {
    ariaLabel: 'Load',
    chart: { points: [{ x: 1, y: -2 }, { x: 3, y: 8 }], color: 'Good' },
    target: { title: 'Target', points: [{ x: 1, y: 5 }, { x: 3, y: 5 }] },
  } }), 'Target'],
  ['bullet', () => mount(Ui5BulletMicroChart, { props: {
    ariaLabel: 'Output',
    actual: { value: 12, color: 'Good' },
    thresholds: [{ value: 8, color: 'Critical' }],
    forecastValue: 16,
    targetValue: 20,
    targetValueLabel: '20 target',
  } }), '20 target'],
  ['column', () => mount(Ui5ColumnMicroChart, { props: {
    columns: [{ value: -12, label: 'West', color: 'Error' }, { value: 5, label: 'East', color: 'Good' }, { value: null }],
  } }), 'West: -12'],
  ['comparison', () => mount(Ui5ComparisonMicroChart, { props: {
    data: [{ value: -12, title: 'West', color: 'Error' }, { value: 15, title: 'East', color: 'Good' }],
    scale: ' kg',
  } }), 'East: 15 kg'],
  ['delta', () => mount(Ui5DeltaMicroChart, { props: {
    value1: 0,
    title1: 'Actual',
    value2: 3,
    title2: 'Plan',
    deltaDisplayValue: '3 fewer',
  } }), '3 fewer'],
  ['line', () => mount(Ui5LineMicroChart, { props: {
    points: [{ x: 1, y: 4 }, { x: 2, y: 5 }, { x: 3, y: null }, { x: 4, y: 3 }, { x: 5, y: 6 }],
    threshold: 4,
    showThresholdValue: true,
    thresholdDisplayValue: '4 ms limit',
    color: 'Information',
  } }), '4 ms limit'],
  ['stacked-bar', () => mount(Ui5StackedBarMicroChart, { props: {
    bars: [{ value: 2, label: 'Open', valueColor: 'Critical' }, { value: 8, label: 'Completed', valueColor: 'Good' }],
    maxValue: 20,
  } }), 'Completed: 8'],
])('renders the %s chart with semantic marks and an accessible value summary', (name, createWrapper, summary) => {
  const wrapper = createWrapper()
  try {
    expect(wrapper.attributes('data-chart')).toBe(name)
    expect(wrapper.attributes('role')).toBe('img')
    expect(wrapper.attributes('aria-label')).toContain(summary)
    expect(wrapper.html()).toContain('var(--sap')
    expect(wrapper.get('svg').element.namespaceURI).toBe('http://www.w3.org/2000/svg')
    expect(wrapper.findAll('svg path, svg rect, svg line, svg circle').length).toBeGreaterThan(1)
    expect(wrapper.html()).not.toMatch(/(?:NaN|Infinity)/)
  }
  finally {
    wrapper.unmount()
  }
})

it('keeps gaps in line data and scales mixed-direction columns from one zero baseline', () => {
  const line = mount(Ui5LineMicroChart, { props: {
    showThresholdLine: false,
    points: [{ x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: null }, { x: 4, y: 4 }, { x: 5, y: 5 }],
  } })
  const columns = mount(Ui5ColumnMicroChart, { props: {
    columns: [{ value: -20 }, { value: 10 }, { value: null }, { value: 30 }],
  } })
  try {
    expect(line.findAll('path')).toHaveLength(2)
    expect(line.find('line').exists()).toBe(false)
    const zeroY = Number(columns.get('line').attributes('y1'))
    const bars = columns.findAll('rect')
    expect(bars).toHaveLength(3)
    expect(Number(bars[0]?.attributes('y'))).toBeCloseTo(zeroY)
    expect(Number(bars[1]?.attributes('y'))).toBeLessThan(zeroY)
    expect(Number(bars[2]?.attributes('height'))).toBeGreaterThan(Number(bars[1]?.attributes('height')))
  }
  finally {
    line.unmount()
    columns.unmount()
  }
})

it('renders a compact no-data state and hides it when requested', async () => {
  const wrapper = mount(Ui5ColumnMicroChart, { props: { ariaLabel: 'Orders', columns: [{ value: null }, { value: Number.NaN }] } })
  try {
    expect(wrapper.attributes('aria-label')).toBe('Orders. No data')
    expect(wrapper.find('svg').exists()).toBe(false)
    await wrapper.setProps({ hideOnNoData: true })
    expect(wrapper.find('[data-chart]').exists()).toBe(false)
    await wrapper.setProps({ columns: [{ value: 0 }] })
    expect(wrapper.attributes('aria-label')).toBe('Orders. 0')
  }
  finally {
    wrapper.unmount()
  }
})

it('switches stacked bars between percentage and fixed-scale modes and preserves explicit zeros', async () => {
  const wrapper = mount(Ui5StackedBarMicroChart, { props: {
    maxValue: 5,
    bars: [{ label: 'Open', value: 3 }, { label: 'Cleared', value: 9 }, { label: 'Blocked', value: 0 }],
  } })
  try {
    expect(wrapper.attributes('aria-label')).toContain('Open: 25%')
    expect(Number(wrapper.findAll('rect').at(-1)?.attributes('width'))).toBeGreaterThan(0)
    await wrapper.setProps({ maxValue: 24, displayZeroValue: false })
    expect(wrapper.attributes('aria-label')).toBe('Open: 3. Cleared: 9')
    expect(wrapper.findAll('rect')).toHaveLength(3)
    expect(Number(wrapper.findAll('rect').at(-1)?.attributes('width'))).toBeCloseTo(87)
  }
  finally {
    wrapper.unmount()
  }
})

it('renders Harvey Ball fractions and a radial status with labels and an optional press action', async () => {
  const press = vi.fn()
  const radial = mount(Ui5RadialMicroChart, { props: { fraction: 3, total: 4, ariaLabel: 'Progress', onPress: press, valueColor: 'Good' } })
  const harvey = mount(Ui5HarveyBallMicroChart, { props: {
    total: 40,
    totalLabel: '40 sites',
    items: [{ fraction: 10, fractionLabel: '10 in review', color: 'Critical' }, { fraction: 20, fractionLabel: '20 ready', color: 'Good' }],
  } })
  try {
    expect(radial.attributes('aria-label')).toBe('Progress. 75%')
    expect(radial.get('button').text()).toContain('75%')
    expect(radial.findAll('path')).toHaveLength(2)
    await radial.get('button').trigger('click')
    expect(press).toHaveBeenCalledTimes(1)
    await radial.setProps({ percentage: 0, showPercentageSymbol: false })
    expect(radial.attributes('aria-label')).toBe('Progress. 0')
    expect(radial.findAll('path')).toHaveLength(1)
    expect(harvey.text()).toContain('40 sites')
    expect(harvey.attributes('aria-label')).toContain('10 in review')
    expect(harvey.findAll('circle')).toHaveLength(2)
    expect(harvey.findAll('path')).toHaveLength(2)
  }
  finally {
    radial.unmount()
    harvey.unmount()
  }
})

it('moves bar focus with the keyboard and emits the selected bar and keys', async () => {
  const bars = [{ key: 'in', value: 4, label: 'Inbound', selected: true }, { key: 'out', value: -2, label: 'Outbound', displayedValue: '2 shipped' }, { key: 'hidden', value: 5 }]
  const wrapper = mount(Ui5InteractiveBarChart, { attachTo: document.body, props: { bars, displayedBars: 2, ariaLabel: 'Inventory' } })
  try {
    const items = wrapper.findAll('button[data-key]')
    expect(items).toHaveLength(2)
    const first = items[0]!
    const second = items[1]!
    expect(first.attributes('aria-pressed')).toBe('true')
    expect(second.attributes('aria-label')).toBe('Outbound, 2 shipped')
    const firstButton = first.element as HTMLButtonElement
    firstButton.focus()
    await first.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(second.element)
    expect(second.attributes('tabindex')).toBe('0')
    await second.trigger('keydown', { key: ' ' })
    expect(second.attributes('aria-pressed')).toBe('true')
    expect(wrapper.emitted('update:selectedKeys')).toEqual([[['in', 'out']]])
    expect(wrapper.emitted('selectionChanged')?.[0]?.[0]).toMatchObject({ bar: bars[1], selected: true, selectedBars: [bars[0], bars[1]] })
    await second.trigger('keydown', { key: 'Enter' })
    expect(second.attributes('aria-pressed')).toBe('false')
  }
  finally {
    wrapper.unmount()
  }
})

it('selects a donut segment from the ring and supports controlled selection', async () => {
  const segments = [{ key: 'ready', label: 'Ready', value: 8 }, { key: 'held', label: 'On hold', value: 2 }]
  const wrapper = mount(Ui5InteractiveDonutChart, { props: { segments, selectedKeys: [] } })
  try {
    await wrapper.get('[data-mark="held"] path').trigger('click')
    expect(wrapper.emitted('selectionChanged')?.[0]?.[0]).toMatchObject({ segment: segments[1], selectedSegments: [segments[1]], selected: true })
    expect(wrapper.get('button[data-key="held"]').attributes('aria-pressed')).toBe('false')
    await wrapper.setProps({ selectedKeys: ['held'] })
    expect(wrapper.get('button[data-key="held"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[data-mark="held"]').classes()).toContain('is-selected')
  }
  finally {
    wrapper.unmount()
  }
})

it('labels interactive line points, renders continuation points, and suspends selection on error', async () => {
  const points = [{ key: 'mon', value: 5, label: 'Mon', secondaryLabel: 'Week 10' }, { key: 'tue', value: 12, label: 'Tue' }]
  const wrapper = mount(Ui5InteractiveLineChart, { props: { points, precedingPoint: 9, succeedingPoint: 14 } })
  try {
    expect(wrapper.get('button[data-key="mon"]').attributes('aria-label')).toBe('Mon, Week 10, 5')
    expect(wrapper.findAll('svg line[stroke-dasharray]')).toHaveLength(2)
    await wrapper.get('[data-mark="tue"] circle:last-child').trigger('click')
    expect(wrapper.emitted('selectionChanged')?.[0]?.[0]).toMatchObject({ point: points[1], selectedPoints: [points[1]], selected: true })
    await wrapper.setProps({ showError: true, errorMessageTitle: 'Unavailable', errorMessage: 'Try again' })
    expect(wrapper.attributes('aria-label')).toBe('Unavailable. Try again')
    expect(wrapper.find('button[data-key]').exists()).toBe(false)
  }
  finally {
    wrapper.unmount()
  }
})
