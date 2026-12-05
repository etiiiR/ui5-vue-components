type Ui5LabelRequiredListener = () => void

const labelTargets = new Map<string, string>()
const labelsByTarget = new Map<string, Map<string, boolean>>()
const listenersByTarget = new Map<string, Set<Ui5LabelRequiredListener>>()

export function setUi5LabelRequiredAssociation(labelId: string, targetId: string | null, required: boolean) {
  const previousTargetId = labelTargets.get(labelId)
  if (previousTargetId) {
    const previousLabels = labelsByTarget.get(previousTargetId)
    previousLabels?.delete(labelId)
    if (!previousLabels?.size)
      labelsByTarget.delete(previousTargetId)
  }

  if (targetId) {
    labelTargets.set(labelId, targetId)
    const labels = labelsByTarget.get(targetId) ?? new Map<string, boolean>()
    labels.set(labelId, required)
    labelsByTarget.set(targetId, labels)
  }
  else {
    labelTargets.delete(labelId)
  }

  if (previousTargetId && previousTargetId !== targetId)
    notifyRequiredLabelChange(previousTargetId)
  if (targetId)
    notifyRequiredLabelChange(targetId)
}

export function removeUi5LabelRequiredAssociation(labelId: string) {
  const targetId = labelTargets.get(labelId)
  if (!targetId)
    return
  const labels = labelsByTarget.get(targetId)
  labels?.delete(labelId)
  if (!labels?.size)
    labelsByTarget.delete(targetId)
  labelTargets.delete(labelId)
  notifyRequiredLabelChange(targetId)
}

export function hasUi5RequiredLabel(targetId: string) {
  return [...(labelsByTarget.get(targetId)?.values() ?? [])].some(Boolean)
}

export function subscribeUi5RequiredLabelChanges(targetId: string, listener: Ui5LabelRequiredListener) {
  const listeners = listenersByTarget.get(targetId) ?? new Set<Ui5LabelRequiredListener>()
  listeners.add(listener)
  listenersByTarget.set(targetId, listeners)
  return () => {
    listeners.delete(listener)
    if (!listeners.size)
      listenersByTarget.delete(targetId)
  }
}

function notifyRequiredLabelChange(targetId: string) {
  for (const listener of listenersByTarget.get(targetId) ?? [])
    listener()
}
