import type { Ui5InputBaseIconHandle, Ui5InputBaseProps, Ui5InputBasePublicApi } from './ui5InputBase'
import { createMetadata, ui5InputBaseMetadata } from './ui5InputBaseMetadata'

/** Vue props for SAPUI5's ComboBoxTextField base control. */
type Ui5ComboBoxTextFieldRendererProp = 'type' | 'list' | 'autocomplete' | 'maxLength' | 'nativeReadonly' | 'nativeStep' | 'containerRole' | 'inputRole' | 'inputAriaHaspopup' | 'inputAriaAutocomplete' | 'inputAriaExpanded' | 'inputAriaControls' | 'inputAriaActiveDescendant' | 'inputAutocorrect' | 'inputAutocapitalize'

export interface Ui5ComboBoxTextFieldProps extends Omit<Ui5InputBaseProps, Ui5ComboBoxTextFieldRendererProp> {
  maxWidth?: string
  showButton?: boolean
  inputAriaControls?: string
  inputAriaActiveDescendant?: string
}

type Ui5ComboBoxTextFieldAccessibilityInfo = Omit<ReturnType<Ui5InputBasePublicApi['getAccessibilityInfo']>, 'role'> & { role?: string | undefined }

export type Ui5ComboBoxTextFieldProperty = 'maxWidth' | 'showButton'

export interface Ui5ComboBoxTextFieldPublicApi extends Omit<Ui5InputBasePublicApi, 'getAccessibilityInfo'> {
  getAccessibilityInfo: () => Ui5ComboBoxTextFieldAccessibilityInfo
  getMaxWidth: () => string
  setMaxWidth: (value: string) => Ui5ComboBoxTextFieldPublicApi
  getShowButton: () => boolean
  setShowButton: (value: boolean) => Ui5ComboBoxTextFieldPublicApi
  getArrowIcon: () => Ui5InputBaseIconHandle
  /** Backward-compatible alias for getArrowIcon. */
  getIcon: () => Ui5InputBaseIconHandle
  toggleIconPressedStyle: (state?: boolean) => Ui5ComboBoxTextFieldPublicApi
  getOpenArea: () => HTMLElement | null
  getDomRefForValueStateMessage: () => HTMLElement | null
  onsapenter: (event?: KeyboardEvent) => void
}

/** SAPUI5 1.153.0 metadata for sap.m.ComboBoxTextField, inheriting InputBase. */
export const ui5ComboBoxTextFieldMetadata = createMetadata(
  'sap.m.ComboBoxTextField',
  'sap.m',
  ui5InputBaseMetadata,
  {
    maxWidth: { name: 'maxWidth', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
    showButton: { name: 'showButton', type: 'boolean', defaultValue: true, group: 'Appearance', since: '1.38' },
  },
  {},
  {},
  {},
  {},
  [
    'getArrowIcon',
    'getIcon',
    'toggleIconPressedStyle',
    'getOpenArea',
    'getValue',
    'getDomRefForValueStateMessage',
    'getAccessibilityInfo',
    'onsapenter',
  ],
  { stereotype: 'control' },
)
