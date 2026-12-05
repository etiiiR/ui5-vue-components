<script lang="ts">
import type { Ui5FlexBoxProps, Ui5FlexBoxPublicApi } from './ui5FlexBox'
import type { Ui5VBoxPublicApi } from './ui5VBox'
import { defineComponent, h, shallowRef } from 'vue'
import Ui5FlexBox from './Ui5FlexBox.vue'
import { ui5VBoxMetadata } from './ui5VBoxMetadata'

export default defineComponent({
  name: 'Ui5VBox',
  inheritAttrs: false,
  props: {
    ...Ui5FlexBox.props,
    direction: { ...Ui5FlexBox.props.direction, default: 'Column' },
  },
  setup(props, { attrs, slots, expose }) {
    const flexBoxApi = shallowRef<Ui5FlexBoxPublicApi | null>(null)
    const methods = [
      'addStyleClass',
      'removeStyleClass',
      'toggleStyleClass',
      'hasStyleClass',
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
    ]
    const inheritedMethods = new Set(ui5VBoxMetadata.getAllPublicMethods())
    const api = new Proxy(Object.fromEntries(methods.map(name => [name, () => undefined])), {
      // Expose every member the FlexBox base API provides, not only the listed ones.
      has(target, key) {
        return key in target || (typeof key === 'string' && inheritedMethods.has(key))
      },
      get(_target, key) {
        if (key === 'getMetadata')
          return () => ui5VBoxMetadata
        if (key === 'isA')
          return (name: string | string[]) => ui5VBoxMetadata.isA(name)
        if (key === 'toString')
          return () => `Element sap.m.VBox#${flexBoxApi.value?.getId() ?? ''}`

        const member = flexBoxApi.value?.[key as keyof Ui5FlexBoxPublicApi]
        if (typeof member !== 'function')
          return member
        return (...args: unknown[]) => {
          const result = (member as (...values: unknown[]) => unknown).apply(flexBoxApi.value, args)
          return result === flexBoxApi.value ? api : result
        }
      },
    }) as unknown as Ui5VBoxPublicApi

    expose(api)
    const flexBoxProps = props as unknown as Ui5FlexBoxProps
    return () => h(Ui5FlexBox, {
      ...props,
      ...attrs,
      direction: flexBoxProps.direction ?? 'Column',
      gap: flexBoxProps.gap,
      rowGap: flexBoxProps.rowGap,
      columnGap: flexBoxProps.columnGap,
      ref: flexBoxApi,
    }, slots)
  },
})
</script>
