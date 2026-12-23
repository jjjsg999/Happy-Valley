import test from 'node:test';
import assert from 'node:assert/strict';
import { photoPair, margin, PHOTO_GAP, PHOTO_SPEED } from '../../src/shared/photo.js';

const o = (i, time) => ({ i, time });
test('a photo when the first two are within 0.05 s, or two people are', () => {
  assert.deepEqual(photoPair([o(1, 60), o(2, 60.04), o(3, 61)], []), [o(1, 60), o(2, 60.04)]);
  assert.equal(photoPair([o(1, 60), o(2, 60.2), o(3, 60.21)], [1]), null);
  assert.deepEqual(photoPair([o(1, 60), o(2, 60.2), o(3, 60.4), o(4, 60.43)], [3, 4]), [o(3, 60.4), o(4, 60.43)]);
  assert.deepEqual(photoPair([o(1, 60), o(2, 61), o(3, 62), o(4, 62.02)], [3, 1, 4]), [o(3, 62), o(4, 62.02)]);
  assert.equal(photoPair([o(1, 0), o(2, 0)], [1, 2]), null, 'horses that never finished');
});
test('the margin in words', () => assert.deepEqual([0.002, 0.012, 0.025, PHOTO_GAP].map(margin), ['nose', 'shortHead', 'head', 'neck']));
test('every margin is under three metres', () => assert.ok(PHOTO_GAP * PHOTO_SPEED < 3));
