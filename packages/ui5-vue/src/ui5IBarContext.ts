import type { ComputedRef, InjectionKey, PropType } from 'vue'
import { computed, defineComponent, provide } from 'vue'

/**
 * Context a parent (e.g. sap.m.Page) applies to the sap.m.IBar it renders,
 * like PageRenderer#renderBarControl: `_applyContextClassFor(context)` plus
 * `addStyleClass(styleClass)` and, for the footer, a fallback `ariaLabelledBy`.
 */
export interface Ui5IBarParentContext {
  /** IBar context; omitted when the parent only styles the toolbar (e.g. sap.m.Panel header/info toolbar). */
  context?: 'header' | 'subheader' | 'footer'
  /** Toolbar#setDesign(design, true): the design used while the toolbar's own design is Auto. */
  autoDesign?: 'Transparent' | 'Info' | 'Solid'
  /** Style classes added before the context classes (Page#_getAnyHeader adds sapMPageHeader first). */
  leadingClasses?: string[]
  styleClasses: string[]
  ariaLabelledBy?: string
}

export const ui5IBarContextKey: InjectionKey<ComputedRef<Ui5IBarParentContext | null> | null> = Symbol('ui5IBarContext')

/** Provides the IBar context to the bar rendered in its default slot. */
export const Ui5IBarContextProvider = defineComponent({
  name: 'Ui5IBarContextProvider',
  props: {
    value: { type: Object as PropType<Ui5IBarParentContext>, required: true },
  },
  setup(props, { slots }) {
    provide(ui5IBarContextKey, computed(() => props.value))
    return () => slots.default?.()
  },
})
