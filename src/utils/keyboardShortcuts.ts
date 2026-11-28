export type ShortcutAction =
  | 'focus-quick-add'
  | 'focus-search'
  | 'toggle-focus'
  | 'open-help'
  | 'close-or-blur'
  | null;

export interface ShortcutEventInput {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  isComposing?: boolean;
  targetTagName?: string;
  targetIsContentEditable?: boolean;
}

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

export function isEditableTarget(
  targetTagName?: string,
  targetIsContentEditable?: boolean,
): boolean {
  if (targetIsContentEditable) return true;
  if (!targetTagName) return false;
  return EDITABLE_TAGS.has(targetTagName.toUpperCase());
}

export function resolveShortcutAction(
  event: ShortcutEventInput,
  isModalOpen: boolean,
): ShortcutAction {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
    return null;
  }

  if (event.key === 'Escape') {
    return 'close-or-blur';
  }

  if (isModalOpen) {
    return null;
  }

  if (isEditableTarget(event.targetTagName, event.targetIsContentEditable)) {
    return null;
  }

  if (event.key.toLowerCase() === 'n' && !event.shiftKey) {
    return 'focus-quick-add';
  }

  if (event.key.toLowerCase() === 'f' && !event.shiftKey) {
    return 'toggle-focus';
  }

  if (event.key === '/') {
    return 'focus-search';
  }

  if (event.key === '?') {
    return 'open-help';
  }

  return null;
}
