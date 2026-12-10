'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { categoryFor, planMoves, applyPlan, undo } = require('../src/organizer');

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'download-organizer-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('categoryFor maps known extensions and falls back to Other', () => {
  assert.equal(categoryFor('photo.JPG'), 'Images');
  assert.equal(categoryFor('report.pdf'), 'Documents');
  assert.equal(categoryFor('song.mp3'), 'Audio');
  assert.equal(categoryFor('mystery.xyz'), 'Other');
  assert.equal(categoryFor('noextension'), 'Other');
});

test('planMoves skips hidden files and subdirectories', (t) => {
  const dir = tempDir(t);
  fs.writeFileSync(path.join(dir, 'a.png'), 'x');
  fs.writeFileSync(path.join(dir, '.hidden.txt'), 'x');
  fs.mkdirSync(path.join(dir, 'Subfolder'));
  const plan = planMoves(dir);
  assert.equal(plan.length, 1);
  assert.equal(plan[0].category, 'Images');
});

test('apply then undo restores original layout', (t) => {
  const dir = tempDir(t);
  fs.writeFileSync(path.join(dir, 'notes.txt'), 'hello');
  fs.writeFileSync(path.join(dir, 'clip.mp4'), 'video');
  const { moves } = applyPlan(dir, planMoves(dir));
  assert.equal(moves.length, 2);
  assert.ok(fs.existsSync(path.join(dir, 'Documents', 'notes.txt')));
  assert.ok(fs.existsSync(path.join(dir, 'Videos', 'clip.mp4')));
  const restored = undo(dir);
  assert.equal(restored.length, 2);
  assert.ok(fs.existsSync(path.join(dir, 'notes.txt')));
  assert.ok(fs.existsSync(path.join(dir, 'clip.mp4')));
});

test('name collisions never overwrite existing files', (t) => {
  const dir = tempDir(t);
  fs.mkdirSync(path.join(dir, 'Documents'));
  fs.writeFileSync(path.join(dir, 'Documents', 'notes.txt'), 'old');
  fs.writeFileSync(path.join(dir, 'notes.txt'), 'new');
  applyPlan(dir, planMoves(dir));
  assert.equal(fs.readFileSync(path.join(dir, 'Documents', 'notes.txt'), 'utf8'), 'old');
  assert.equal(fs.readFileSync(path.join(dir, 'Documents', 'notes (1).txt'), 'utf8'), 'new');
});

test('undo without journal throws a clear error', (t) => {
  const dir = tempDir(t);
  assert.throws(() => undo(dir), /nothing to undo/);
});
