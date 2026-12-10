#!/usr/bin/env node
'use strict';

/** Download Organizer CLI — dry-run by default, undoable apply. */

const fs = require('node:fs');
const path = require('node:path');
const { planMoves, applyPlan, undo } = require('../src/organizer');

function usage() {
  console.log(`Download Organizer (Abdullah Tools)

Usage:
  node bin/organize.js [folder]           Show what would move (dry run)
  node bin/organize.js [folder] --apply   Move files into category folders
  node bin/organize.js [folder] --undo    Undo the last applied run

Folder defaults to the current directory. Files are sorted into
Images, Documents, Videos, Audio, Archives, Installers, Code, Other.`);
}

function main(argv) {
  const args = argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    usage();
    return 0;
  }
  const folderArg = args.find((a) => !a.startsWith('--')) || '.';
  const dir = path.resolve(folderArg);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    console.error(`error: not a folder: ${folderArg}`);
    return 2;
  }

  if (args.includes('--undo')) {
    try {
      const restored = undo(dir);
      console.log(`Restored ${restored.length} file(s).`);
      return 0;
    } catch (err) {
      console.error(`error: ${err.message}`);
      return 2;
    }
  }

  const plan = planMoves(dir);
  if (plan.length === 0) {
    console.log('Nothing to organize — no loose files found.');
    return 0;
  }
  for (const move of plan) {
    console.log(`${path.basename(move.from)}  ->  ${move.category}/${path.basename(move.to)}`);
  }
  if (args.includes('--apply')) {
    const { moves } = applyPlan(dir, plan);
    console.log(`\nMoved ${moves.length} file(s). Run with --undo to reverse.`);
  } else {
    console.log(`\nDry run: ${plan.length} file(s) would move. Add --apply to do it.`);
  }
  return 0;
}

if (require.main === module) {
  process.exitCode = main(process.argv);
}

module.exports = { main };
