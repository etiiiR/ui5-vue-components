export interface Ui5BarcodeScannerButtonProps {
  dialogTitle?: string
  disabled?: boolean
  disableBarcodeInputDialog?: boolean
  facingMode?: 'user' | 'environment' | 'left' | 'right'
  frameRate?: number
  keepCameraScan?: boolean
  preferFrontCamera?: boolean
  provideFallback?: boolean
  width?: string
  zoom?: number
}

export interface Ui5BarcodeResult {
  text: string
  format: string
  cancelled: boolean
}

export interface Ui5BrowserBarcodeDetector {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue: string, format: string }[]>
}
