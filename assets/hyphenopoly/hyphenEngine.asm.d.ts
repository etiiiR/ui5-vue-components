export function asmHyphenEngine(
  globals: { Uint8Array: Uint8ArrayConstructor, Uint16Array: Uint16ArrayConstructor, Int32Array: Int32ArrayConstructor, Math: Math },
  offsets: Record<string, number>,
  buffer: ArrayBuffer,
): { convert: () => number, hyphenate: (leftmin: number, rightmin: number) => number }
