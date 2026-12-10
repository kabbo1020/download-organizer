# Download Organizer

**By Abdullah Tools** — turn a messy Downloads folder into tidy category
folders in seconds, safely. It is a dry run by default, never
overwrites an existing file, and every applied run can be undone.

No dependencies: just Node.js 18 or newer.

## Features

- Sorts loose files into `Images`, `Documents`, `Videos`, `Audio`,
  `Archives`, `Installers`, `Code`, and `Other`
- Dry-run preview before anything moves
- Name collisions get a ` (1)`, ` (2)` suffix instead of overwriting
- Hidden files and subfolders are left untouched
- `--undo` restores the exact previous layout from a journal file

## Setup

```bash
git clone https://github.com/kabbo1020/download-organizer.git
cd download-organizer
```

No `npm install` needed — there are zero dependencies.

## Usage

```bash
# Preview what would move in your Downloads folder (nothing changes)
node bin/organize.js ~/Downloads

# Actually organize it
node bin/organize.js ~/Downloads --apply

# Changed your mind? Put everything back
node bin/organize.js ~/Downloads --undo
```

Example preview:

```text
photo.jpg  ->  Images/photo.jpg
report.pdf  ->  Documents/report.pdf
song.mp3  ->  Audio/song.mp3

Dry run: 3 file(s) would move. Add --apply to do it.
```

## Use as a library

```js
const { planMoves, applyPlan, undo } = require('./src/organizer');

const plan = planMoves('/path/to/Downloads');
applyPlan('/path/to/Downloads', plan);
undo('/path/to/Downloads');
```

Custom categories can be passed as the second argument to `planMoves`.

## Tests

```bash
npm test
```

## License

MIT — see [LICENSE](LICENSE).
