'use strict';

/**
 * Download folder organizer core logic (Abdullah Tools).
 * Pure planning + journaled apply/undo so every move can be reversed.
 */

const fs = require('node:fs');
const path = require('node:path');

const CATEGORIES = {
  Images: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.heic'],
  Documents: ['.pdf', '.doc', '.docx', '.txt', '.md', '.rtf', '.odt', '.xls', '.xlsx', '.ppt', '.pptx', '.csv'],
  Videos: ['.mp4', '.mkv', '.mov', '.avi', '.webm'],
  Audio: ['.mp3', '.wav', '.flac', '.ogg', '.m4a'],
  Archives: ['.zip', '.rar', '.7z', '.tar', '.gz'],
  Installers: ['.exe', '.msi', '.dmg', '.pkg', '.deb', '.appimage'],
  Code: ['.js', '.ts', '.py', '.java', '.html', '.css', '.json'],
};

const JOURNAL_NAME = '.download-organizer-journal.json';

function categoryFor(fileName, categories = CATEGORIES) {
  const ext = path.extname(fileName).toLowerCase();
  for (const [category, extensions] of Object.entries(categories)) {
    if (extensions.includes(ext)) return category;
  }
  return 'Other';
}

/** Pick a destination path that does not overwrite an existing file. */
function uniqueDestination(destPath, taken = new Set()) {
  if (!fs.existsSync(destPath) && !taken.has(destPath)) return destPath;
  const dir = path.dirname(destPath);
  const ext = path.extname(destPath);
  const base = path.basename(destPath, ext);
  for (let i = 1; ; i += 1) {
    const candidate = path.join(dir, `${base} (${i})${ext}`);
    if (!fs.existsSync(candidate) && !taken.has(candidate)) return candidate;
  }
}

/**
 * Build a move plan for the top-level files of `dir`.
 * Hidden files, subdirectories, and the journal itself are skipped.
 * Returns [{ from, to, category }] without touching the disk.
 */
function planMoves(dir, categories = CATEGORIES) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const taken = new Set();
  const plan = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (entry.name.startsWith('.')) continue;
    const category = categoryFor(entry.name, categories);
    const dest = uniqueDestination(path.join(dir, category, entry.name), taken);
    taken.add(dest);
    plan.push({ from: path.join(dir, entry.name), to: dest, category });
  }
  return plan.sort((a, b) => a.from.localeCompare(b.from));
}

/** Execute a plan and write a journal so the run can be undone. */
function applyPlan(dir, plan) {
  const moves = [];
  for (const move of plan) {
    fs.mkdirSync(path.dirname(move.to), { recursive: true });
    const dest = uniqueDestination(move.to);
    fs.renameSync(move.from, dest);
    moves.push({ from: move.from, to: dest, category: move.category });
  }
  const journalPath = path.join(dir, JOURNAL_NAME);
  fs.writeFileSync(journalPath, JSON.stringify({ createdAt: new Date().toISOString(), moves }, null, 2));
  return { moves, journalPath };
}

/** Reverse the most recent journaled run. Returns the restored moves. */
function undo(dir) {
  const journalPath = path.join(dir, JOURNAL_NAME);
  if (!fs.existsSync(journalPath)) {
    throw new Error(`No organizer journal found in ${dir}; nothing to undo.`);
  }
  const journal = JSON.parse(fs.readFileSync(journalPath, 'utf8'));
  const restored = [];
  for (const move of [...journal.moves].reverse()) {
    if (!fs.existsSync(move.to)) continue;
    const dest = uniqueDestination(move.from);
    fs.renameSync(move.to, dest);
    restored.push({ from: move.to, to: dest });
  }
  fs.unlinkSync(journalPath);
  return restored;
}

module.exports = { CATEGORIES, JOURNAL_NAME, categoryFor, uniqueDestination, planMoves, applyPlan, undo };
