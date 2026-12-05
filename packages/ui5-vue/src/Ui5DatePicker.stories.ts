import type { Meta, StoryObj } from '@storybook/vue3'
import type { Ui5DatePickerPublicApi } from './ui5DatePicker'
import { h, onMounted, ref } from 'vue'
import Ui5DatePicker from './Ui5DatePicker.vue'

const meta = {
  title: 'sap.m/DatePicker',
  component: Ui5DatePicker,
  args: { id: 'delivery-date', locale: 'en-US', displayFormat: 'medium', ariaLabel: 'Delivery date' },
  render: args => ({
    components: { Ui5DatePicker },
    setup() {
      const value = ref('2026-04-15')
      return { args, value }
    },
    template: '<ui5-date-picker v-bind="args" v-model="value" />',
  }),
} satisfies Meta<typeof Ui5DatePicker>

export default meta
type Story = StoryObj<typeof meta>

export const Standard: Story = {}

export const WithBounds: Story = { args: { minDate: '2026-04-01', maxDate: '2026-04-30' } }

export const HighZoom: Story = {
  args: {
    locale: 'de-DE',
    displayFormat: 'dd.MM.yyyy',
    width: '20rem',
    modelValue: '2026-04-15',
    minDate: '2026-04-01',
    maxDate: '2026-04-30',
  },
}

export const InitialFocusedDate: Story = {
  args: {
    modelValue: '',
    width: '20rem',
    minDate: new Date(2026, 3, 20),
    maxDate: new Date(2026, 3, 30),
  },
  render: args => ({
    setup() {
      const picker = ref<Ui5DatePickerPublicApi>()
      onMounted(() => picker.value?.setInitialFocusedDateValue(new Date(2026, 3, 15)))
      return () => h(Ui5DatePicker, {
        ...args,
        ref: picker,
        minDate: new Date(2026, 3, 20),
        maxDate: new Date(2026, 3, 30),
      })
    },
  }),
}

export const Compact: Story = {
  decorators: [() => ({ template: '<div class="sapUiSizeCompact"><story /></div>' })],
}

export const Disabled: Story = {
  args: {
    id: 'date-picker-disabled-visual',
    enabled: false,
    modelValue: '2026-04-15',
    locale: 'de-DE',
    displayFormat: 'dd.MM.yyyy',
    width: '20rem',
  },
}

export const Busy: Story = { args: { busy: true, busyIndicatorDelay: 0 } }

export const Blocked: Story = { args: { blocked: true } }

export const GermanLongFormat: Story = {
  args: { locale: 'de-DE', displayFormat: 'long', ariaLabel: 'Lieferdatum' },
}

export const BackendValueFormat: Story = {
  args: { locale: 'de-DE', displayFormat: 'dd.MM.yyyy', valueFormat: 'yyyyMMdd', modelValue: '20260415', width: '20rem', ariaLabel: 'Lieferdatum' },
  render: args => ({
    components: { Ui5DatePicker },
    setup: () => ({ args }),
    template: '<ui5-date-picker v-bind="args" />',
  }),
}

export const HiddenInput: Story = {
  args: { hideInput: true, ariaLabel: undefined },
  render: args => ({
    components: { Ui5DatePicker },
    setup() {
      const picker = ref<InstanceType<typeof Ui5DatePicker> | null>(null)
      return { args, picker, value: ref('2026-04-15') }
    },
    template: '<div><button type="button" aria-haspopup="dialog" aria-label="Open date picker" @click="picker?.openBy($event.currentTarget)">Choose date</button><ui5-date-picker ref="picker" v-bind="args" v-model="value" /></div>',
  }),
}

export const ShowFooter: Story = { args: { showFooter: true } }

export const TodayButton: Story = {
  args: {
    showCurrentDateButton: true,
    width: '20rem',
    locale: 'de-DE',
    displayFormat: 'dd.MM.yyyy',
  },
  render: args => ({
    components: { Ui5DatePicker },
    setup() {
      const value = ref('2026-04-15')
      const specialDates = [
        { startDate: new Date(2026, 3, 17), type: 'Type03' as const, tooltip: 'Release' },
        { startDate: new Date(2026, 3, 21), endDate: new Date(2026, 3, 23), type: 'Type04' as const, color: '#e9730c', ariaHasPopup: 'Dialog' as const },
      ]
      return { args, value, specialDates }
    },
    template: '<ui5-date-picker v-bind="args" v-model="value" :special-dates="specialDates" />',
  }),
}

export const SpecialDates: Story = {
  args: {
    width: '20rem',
    locale: 'de-DE',
    displayFormat: 'dd.MM.yyyy',
    showCurrentDateButton: true,
  },
  render: args => ({
    setup() {
      const picker = ref<Ui5DatePickerPublicApi>()
      onMounted(() => {
        picker.value?.addSpecialDate({ startDate: new Date(2026, 3, 17), type: 'Type03', tooltip: 'Release' })
        picker.value?.addSpecialDate({ startDate: new Date(2026, 3, 21), endDate: new Date(2026, 3, 23), type: 'Type04', color: '#e9730c', ariaHasPopup: 'Dialog' })
      })
      return () => h(Ui5DatePicker, { ...args, modelValue: '2026-04-15', ref: picker })
    },
  }),
}

export const WarningState: Story = {
  args: {
    id: 'date-picker-warning-visual',
    locale: 'en-US',
    displayFormat: 'medium',
    valueState: 'Warning',
    valueStateText: 'Review this date before delivery.',
    modelValue: '2026-04-15',
    width: '20rem',
  },
  render: args => ({
    setup() {
      const picker = ref<Ui5DatePickerPublicApi>()
      onMounted(() => {
        if (typeof window !== 'undefined')
          (window as Window & { __ui5DatePickerApi?: Ui5DatePickerPublicApi }).__ui5DatePickerApi = picker.value
      })
      return () => h('div', { style: { padding: '16px' } }, [h(Ui5DatePicker, { ...args, width: '20rem', ref: picker })])
    },
  }),
}

export const ISOWeekNumbering: Story = {
  args: {
    locale: 'de-DE',
    displayFormat: 'dd.MM.yyyy',
    calendarWeekNumbering: 'ISO_8601',
    showCurrentDateButton: true,
    width: '20rem',
  },
  render: args => ({
    components: { Ui5DatePicker },
    setup() {
      const value = ref('2026-04-15')
      const specialDates = [
        { startDate: new Date(2026, 3, 17), type: 'Type03' as const, tooltip: 'Release' },
        { startDate: new Date(2026, 3, 21), endDate: new Date(2026, 3, 23), type: 'Type04' as const, color: '#e9730c', ariaHasPopup: 'Dialog' as const },
      ]
      return { args, value, specialDates }
    },
    template: '<ui5-date-picker v-bind="args" v-model="value" :special-dates="specialDates" />',
  }),
}

export const SecondaryCalendar: Story = {
  args: {
    locale: 'de-DE',
    displayFormat: 'dd.MM.yyyy',
    secondaryCalendarType: 'Islamic',
    showCurrentDateButton: true,
    width: '20rem',
  },
  render: args => ({
    components: { Ui5DatePicker },
    setup() {
      const value = ref('2026-04-15')
      const specialDates = [
        { startDate: new Date(2026, 3, 17), type: 'Type03' as const, tooltip: 'Release' },
        { startDate: new Date(2026, 3, 21), endDate: new Date(2026, 3, 23), type: 'Type04' as const, color: '#e9730c', ariaHasPopup: 'Dialog' as const },
      ]
      return { args, value, specialDates }
    },
    template: '<ui5-date-picker v-bind="args" v-model="value" :special-dates="specialDates" />',
  }),
}
