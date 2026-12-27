import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveMobileTabTransitionDirection,
  clampSheetDragOffset,
  shouldDismissSheetSwipe,
  computeBackdropOpacityFromDrag,
} from './mobileTransitions';

test('resolveMobileTabTransitionDirection handles forward, backward, same-tab, and invalid indices', () => {
  assert.equal(resolveMobileTabTransitionDirection(0, 1), 'forward');
  assert.equal(resolveMobileTabTransitionDirection(1, 5), 'forward');
  assert.equal(resolveMobileTabTransitionDirection(4, 2), 'backward');
  assert.equal(resolveMobileTabTransitionDirection(3, 0), 'backward');
  assert.equal(resolveMobileTabTransitionDirection(2, 2), 'none');
  assert.equal(resolveMobileTabTransitionDirection(-1, 2), 'none');
  assert.equal(resolveMobileTabTransitionDirection(2, -1), 'none');
});

test('clampSheetDragOffset tracks downward drag 1:1 and applies rubber-band clamp upward', () => {
  assert.equal(clampSheetDragOffset(0), 0);
  assert.equal(clampSheetDragOffset(64.4), 64);
  assert.equal(clampSheetDragOffset(120), 120);
  assert.equal(clampSheetDragOffset(-20), -4);
  assert.equal(clampSheetDragOffset(-150), -16);
});

test('shouldDismissSheetSwipe dismisses on sufficient drag distance or quick downward flick', () => {
  assert.equal(shouldDismissSheetSwipe(0, 0), false);
  assert.equal(shouldDismissSheetSwipe(-10, 0), false);
  assert.equal(shouldDismissSheetSwipe(45, 0.12), false);
  assert.equal(shouldDismissSheetSwipe(90, 0.1), true);
  assert.equal(shouldDismissSheetSwipe(32, 0.65), true);
  assert.equal(shouldDismissSheetSwipe(10, 0.9), false);
});

test('computeBackdropOpacityFromDrag smoothly fades backdrop during drag within bounds', () => {
  assert.equal(computeBackdropOpacityFromDrag(0), 1);
  assert.equal(computeBackdropOpacityFromDrag(-12), 1);
  const mid = computeBackdropOpacityFromDrag(170, 340);
  assert.equal(mid, 0.5);
  assert.equal(computeBackdropOpacityFromDrag(500, 340), 0.22);
});
