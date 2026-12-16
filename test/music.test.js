import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { clampVolume, gainFor, DEFAULT_VOLUME, MUSIC_MAX_GAIN } from '../src/ui/music.js';

describe('music volume', () => {
  test('clampVolume keeps 0-100 and rounds', () => {
    assert.equal(clampVolume(-5), 0);
    assert.equal(clampVolume(150), 100);
    assert.equal(clampVolume('42.4'), 42);
  });

  test('clampVolume falls back to the default for junk', () => {
    assert.equal(clampVolume('abc'), DEFAULT_VOLUME);
    assert.equal(clampVolume(undefined), DEFAULT_VOLUME);
  });

  test('gainFor scales the slider onto MUSIC_MAX_GAIN', () => {
    assert.equal(gainFor(0), 0);
    assert.equal(gainFor(100), MUSIC_MAX_GAIN);
    assert.ok(gainFor(50) < gainFor(80));
  });
});
