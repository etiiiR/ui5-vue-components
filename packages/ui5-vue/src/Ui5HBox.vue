<script lang="ts">
import type { Ui5FlexBoxProps, Ui5FlexBoxPublicApi } from './ui5FlexBox'
import type { Ui5HBoxPublicApi } from './ui5HBox'
import { defineComponent, h, shallowRef } from 'vue'
import Ui5FlexBox from './Ui5FlexBox.vue'
import { ui5HBoxMetadata } from './ui5HBoxMetadata'

export default defineComponent({
  name: 'Ui5HBox',
  inheritAttrs: false,
  props: {
    ...Ui5FlexBox.props,
    direction: { ...Ui5FlexBox.props.direction, default: 'Row' },
  },
  setup(props, { attrs, slots, expose }) {
    const flexBoxApi = shallowRef<Ui5FlexBoxPublicApi | null>(null)
    const methods: Array<keyof Ui5FlexBoxPublicApi> = [
      'getId',
      'getDomRef',
      'getVisible',
      'setVisible',
      'getMetadata',
      'isA',
      'getModel',
      'setModel',
      'hasModel',
      'getOwnModels',
      'getBindingContext',
      'setBindingContext',
      'getBindingContextPath',
      'getAccessibilityInfo',
      'toString',
      'getProperty',
      'setProperty',
      'getHeight',
      'setHeight',
      'getWidth',
      'setWidth',
      'getDisplayInline',
      'setDisplayInline',
      'getDirection',
      'setDirection',
      'getFitContainer',
      'setFitContainer',
      'getRenderType',
      'setRenderType',
      'getJustifyContent',
      'setJustifyContent',
      'getAlignItems',
      'setAlignItems',
      'getWrap',
      'setWrap',
      'getAlignContent',
      'setAlignContent',
      'getBackgroundDesign',
      'setBackgroundDesign',
      'getGap',
      'setGap',
      'getRowGap',
      'setRowGap',
      'getColumnGap',
      'setColumnGap',
      'getTooltip',
      'setTooltip',
      'getFieldGroupIds',
      'setFieldGroupIds',
      'checkFieldGroupIds',
      'triggerValidateFieldGroup',
      'attachValidateFieldGroup',
      'detachValidateFieldGroup',
      'fireValidateFieldGroup',
      'getItems',
      'indexOfItem',
      'addItem',
      'insertItem',
      'removeItem',
      'removeAllItems',
      'destroyItems',
      'addStyleClass',
      'removeStyleClass',
      'hasStyleClass',
      'toggleStyleClass',
    ]
    const inheritedMethods = new Set(ui5HBoxMetadata.getAllPublicMethods())
    const api = new Proxy(Object.fromEntries(methods.map(name => [name, () => undefined])), {
      // Expose every member the FlexBox base API provides, not only the listed ones.
      has(target, key) {
        return key in target || (typeof key === 'string' && inheritedMethods.has(key))
      },
      get(_target, key) {
        if (key === 'getMetadata')
          return () => ui5HBoxMetadata
        if (key === 'isA')
          return (name: string | string[]) => ui5HBoxMetadata.isA(name)
        if (key === 'toString')
          return () => `Element sap.m.HBox#${flexBoxApi.value?.getId() ?? ''}`

        const member = flexBoxApi.value?.[key as keyof Ui5FlexBoxPublicApi]
        if (typeof member !== 'function')
          return member
        return (...args: unknown[]) => {
          const result = (member as (...values: unknown[]) => unknown).apply(flexBoxApi.value, args)
          return result === flexBoxApi.value ? api : result
        }
      },
    }) as unknown as Ui5HBoxPublicApi

    expose(api)
    const flexBoxProps = props as unknown as Ui5FlexBoxProps
    return () => h(Ui5FlexBox, {
      ...props,
      ...attrs,
      direction: flexBoxProps.direction ?? 'Row',
      gap: flexBoxProps.gap,
      rowGap: flexBoxProps.rowGap,
      columnGap: flexBoxProps.columnGap,
      ref: flexBoxApi,
    }, slots)
  },
})
</script>
