import test from 'node:test';
import assert from 'node:assert/strict';
import { isEditableTarget, resolveShortcutAction } from './keyboardShortcuts';

const BASE_EVENT = {
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  isComposing: false,
  targetTagName: 'BODY',
  targetIsContentEditable: false,
};

test('isEditableTarget detects form controls and contentEditable elements', () => {
  assert.equal(isEditableTarget('INPUT', false), true);
  assert.equal(isEditableTarget('textarea', false), true);
  assert.equal(isEditableTarget('SELECT', false), true);
  assert.equal(isEditableTarget('DIV', true), true);
  assert.equal(isEditableTarget('BUTTON', false), false);
  assert.equal(isEditableTarget('BODY', false), false);
});

test('resolveShortcutAction triggers n, /, and ? when outside editable elements', () => {
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: 'n' }, false),
    'focus-quick-add',
  );
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: '/' }, false),
    'focus-search',
  );
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: '?', shiftKey: true }, false),
    'open-help',
  );
});

test('resolveShortcutAction ignores modified keys, IME composition, and editable targets', () => {
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: 'n', ctrlKey: true }, false),
    null,
  );
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: '/', metaKey: true }, false),
    null,
  );
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: 'n', altKey: true }, false),
    null,
  );
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: 'n', isComposing: true }, false),
    null,
  );
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: 'n', targetTagName: 'INPUT' }, false),
    null,
  );
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: '/', targetTagName: 'TEXTAREA' }, false),
    null,
  );
});

test('resolveShortcutAction blocks navigation shortcuts when modal is open but allows Escape', () => {
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: 'n' }, true),
    null,
  );
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: '/' }, true),
    null,
  );
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: 'Escape' }, true),
    'close-or-blur',
  );
  assert.equal(
    resolveShortcutAction({ ...BASE_EVENT, key: 'Escape', targetTagName: 'INPUT' }, false),
    'close-or-blur',
  );
});
