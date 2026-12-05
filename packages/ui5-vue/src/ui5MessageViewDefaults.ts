import type { Ui5MessageViewProps } from './ui5MessageView'

/** Default sap.m.MessageView description callback of OpenUI5 1.153.0 (Apache-2.0). */
export const defaultMessageViewDescriptionHandler: NonNullable<Ui5MessageViewProps['asyncDescriptionHandler']> = ({ item, promise }) => {
  const url = item.getLongtextUrl?.() ?? item.longtextUrl
  if (!url)
    return
  void fetch(url).then(async (response) => {
    if (!response.ok)
      throw new Error(`Failed to load message description: ${response.status}`)
    const description = await response.text()
    if (item.setDescription)
      item.setDescription(description)
    else
      item.description = description
    promise.resolve()
  }).catch(promise.reject)
}
