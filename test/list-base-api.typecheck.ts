import type { Ui5ListBaseProps, Ui5ListBasePublicApi, Ui5ListSwipeDirection } from '../packages/ui5-vue/src/index'

const supportedSwipeDirection: Ui5ListSwipeDirection = 'BeginToEnd'
const validListProps: Ui5ListBaseProps = { swipeDirection: 'RightToLeft' }

// @ts-expect-error SAP's enum rejects values outside sap.m.SwipeDirection.
const invalidSwipeDirection: Ui5ListSwipeDirection = 'Diagonal'

export function swipeDirectionApiIsEnumTyped(api: Ui5ListBasePublicApi) {
  // @ts-expect-error The public setter accepts only the SAP enum values.
  api.setSwipeDirection('Diagonal')
  return api.setSwipeDirection(supportedSwipeDirection).getSwipeDirection() satisfies Ui5ListSwipeDirection
}

void validListProps
void invalidSwipeDirection
