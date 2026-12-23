/** Apple keyboards label the backwards delete key “delete” and send Backspace; menus show ⌘ instead of Ctrl. */
export const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** 'Ctrl+S' → '⌘S' on Apple devices, unchanged elsewhere. */
export const keyLabel = (keys: string) => IS_MAC
  ? keys.replaceAll('Ctrl+Shift+', '⇧⌘').replaceAll('Ctrl+', '⌘').replaceAll('Ctrl', '⌘').replaceAll('Delete', '⌫')
  : keys;
