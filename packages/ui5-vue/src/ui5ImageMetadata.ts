import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.Image metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5ImageMetadata = createMetadata(
  'sap.m.Image',
  'sap.m',
  ui5ControlMetadata,
  {
    src: { name: 'src', type: 'sap.ui.core.URI', defaultValue: null, group: 'Data' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Appearance' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Appearance' },
    decorative: { name: 'decorative', type: 'boolean', defaultValue: true, group: 'Accessibility' },
    alt: { name: 'alt', type: 'string', defaultValue: null, group: 'Accessibility' },
    useMap: { name: 'useMap', type: 'string', defaultValue: null, group: 'Misc' },
    densityAware: { name: 'densityAware', type: 'boolean', defaultValue: false, group: 'Misc' },
    activeSrc: { name: 'activeSrc', type: 'sap.ui.core.URI', defaultValue: '', group: 'Data' },
    mode: { name: 'mode', type: 'sap.m.ImageMode', defaultValue: 'Image', group: 'Misc' },
    backgroundSize: { name: 'backgroundSize', type: 'string', defaultValue: 'cover', group: 'Appearance' },
    backgroundPosition: { name: 'backgroundPosition', type: 'string', defaultValue: 'initial', group: 'Appearance' },
    backgroundRepeat: { name: 'backgroundRepeat', type: 'string', defaultValue: 'no-repeat', group: 'Appearance' },
    lazyLoading: { name: 'lazyLoading', type: 'boolean', defaultValue: false },
    ariaHasPopup: { name: 'ariaHasPopup', type: 'sap.ui.core.aria.HasPopup', defaultValue: 'None', group: 'Accessibility' },
  },
  { detailBox: { name: 'detailBox', type: 'sap.m.LightBox', multiple: false, bindable: true } },
  {
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
    ariaDetails: { name: 'ariaDetails', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDetails', since: '1.79.0' },
  },
  {
    tap: { name: 'tap', type: 'sap.m.Image.TapEvent', deprecatedSince: '1.107.0' },
    press: { name: 'press', type: 'sap.m.Image.PressEvent' },
    load: { name: 'load', type: 'sap.m.Image.LoadEvent', since: '1.36.2' },
    error: { name: 'error', type: 'sap.m.Image.ErrorEvent', since: '1.36.2' },
  },
  {},
  ['focus', 'getAccessibilityInfo', 'getFocusDomRef', 'getFormDoNotAdjustWidth'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent'] },
)
