import type { Ui5DatePickerPublicApi } from '../packages/ui5-vue/src/ui5DatePicker'

declare const datePicker: Ui5DatePickerPublicApi

datePicker.getProperty('value')
datePicker.getAggregation('specialDates')
datePicker.getBindingContextPath()
datePicker.addEventDelegate({ onAfterRendering: () => undefined })
datePicker.fireEvent('validateFieldGroup', true)

datePicker.attachFormatError(event => event.getParameter('property'))
datePicker.detachFormatError(() => undefined)
datePicker.fireFormatError({ property: 'value' })

datePicker.attachModelContextChange(event => event.getParameter('modelName'))
datePicker.detachModelContextChange(() => undefined)
datePicker.fireModelContextChange({ modelName: 'default' })

datePicker.attachParseError(event => event.getParameter('newValue'))
datePicker.detachParseError(() => undefined)
datePicker.fireParseError({ newValue: 'invalid' })

datePicker.attachValidateFieldGroup(event => event.getParameter('fieldGroupIds'))
datePicker.detachValidateFieldGroup(() => undefined)
datePicker.fireValidateFieldGroup({ fieldGroupIds: ['billing'] })

datePicker.openBy(document.body)
// @ts-expect-error OpenUI5 1.153 requires a positioning element for openBy.
datePicker.openBy()

datePicker.attachValidationError(event => event.getParameter('property'))
datePicker.detachValidationError(() => undefined)
datePicker.fireValidationError({ property: 'value' })

datePicker.attachValidationSuccess(event => event.getParameter('property'))
datePicker.detachValidationSuccess(() => undefined)
datePicker.fireValidationSuccess({ property: 'value' })
