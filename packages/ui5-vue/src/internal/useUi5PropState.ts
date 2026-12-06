import { reactive, watch } from 'vue'

/** Keep Vue prop updates and imperative UI5 setters independent for each property. */
export function syncUi5PropChanges<Props extends object>(props: Props, state: object) {
  watch(() => ({ ...props }), (next, previous) => applyUi5PropChanges(next, previous, state))
}

/** Copy each changed prop, optionally using its normalized value. */
export function applyUi5PropChanges(next: object, previous: object, state: object, normalized = next) {
  for (const key of Object.keys(next)) {
    if (!Object.is(Reflect.get(next, key), Reflect.get(previous, key)))
      Reflect.set(state, key, Reflect.get(normalized, key))
  }
}

type WritableProps<Props> = { -readonly [Key in keyof Props]: Props[Key] }

/** Create local state for controls whose reference API can write their Vue props. */
export function useUi5PropState<Props extends object>(props: Props) {
  const state = reactive({ ...props } as WritableProps<Props>)
  syncUi5PropChanges(props, state)
  return state
}
