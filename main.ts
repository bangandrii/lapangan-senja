import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  type DossierCaps
} from './vendor/makefun-game.ts';

const __dir = import.meta.dirname;
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Helper that walks the output tree and lists every dossier refusal on its own
function walkAndCheckOutput(outputDir: string): void {
  const gameDir = path.join(outputDir, 'game');
  const shotsDir = path.join(outputDir, 'screenshots');

  // Check game/ directory
  try {
    const stat = fs.lstatSync(gameDir);
    if (!stat.isDirectory()) {
      console.error('Refusal: game/ is not a directory');
    }
  } catch {
    console.error('Refusal: game/ missing or cannot be read');
  }

  // Check game/index.html
  const indexPath = path.join(gameDir, 'index.html');
  try {
    const stat = fs.lstatSync(indexPath);
    if (!stat.isFile()) {
      console.error('Refusal: game/index.html is not a file');
    } else if (stat.size > 1024 * 1024) {
      console.error(`Refusal: game/index.html is over 1 MiB (${stat.size} bytes)`);
    }
  } catch {
    console.error('Refusal: game/index.html missing');
  }

  // Walk game/ tree for path length, symlinks, count, bytes
  if (fs.existsSync(gameDir)) {
    let fileCount = 0;
    let totalBytes = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const currentDir = rel === '' ? gameDir : path.join(gameDir, rel);
      let entries;
      try {
        entries = fs.readdirSync(currentDir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        fileCount++;
        const entryRel = rel === '' ? entry.name : path.join(rel, entry.name);
        if (Buffer.byteLength(entryRel, 'utf8') > 1000) {
          console.error(`Refusal: game/${entryRel} path exceeds 1000 bytes`);
        }
        const fullPath = path.join(currentDir, entry.name);
        const st = fs.lstatSync(fullPath);
        if (st.isSymbolicLink() || st.isBlockDevice() || st.isCharDevice() || st.isFIFO() || st.isSocket()) {
          console.error(`Refusal: game/${entryRel} is a symbolic link or special file`);
        } else if (st.isDirectory()) {
          stack.push(entryRel);
        } else if (st.isFile()) {
          totalBytes += st.size;
        }
      }
    }
    if (fileCount > 993) {
      console.error(`Refusal: game/ has more than 993 files and directories (${fileCount})`);
    }
    if (totalBytes > 50331648) {
      console.error(`Refusal: game/ files exceed 48 MiB in total (${totalBytes} bytes)`);
    }
  }

  // Check screenshots/
  try {
    const shotStat = fs.lstatSync(shotsDir);
    if (!shotStat.isDirectory()) {
      console.error('Refusal: screenshots/ is not a directory');
    } else {
      const shots = fs.readdirSync(shotsDir, { withFileTypes: true })
        .filter((e) => e.isFile() && !e.name.startsWith('.'))
        .map((e) => e.name);
      if (shots.length === 0) {
        console.error('Refusal: screenshots/ holds no image');
      } else if (shots.length > 4) {
        console.error(`Refusal: screenshots/ holds more than 4 images (${shots.length})`);
      }
      for (const name of shots) {
        if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
          console.error(`Refusal: screenshot name "${name}" is invalid (must be letters, digits, . _ -, 1-128 chars, not starting with . or -)`);
        }
        const shotPath = path.join(shotsDir, name);
        const st = fs.lstatSync(shotPath);
        if (st.size > 262144) {
          console.error(`Refusal: screenshot ${name} is over 256 KiB (${st.size} bytes)`);
        }
        const buf = fs.readFileSync(shotPath);
        const isPng = buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
        const isJpg = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
        if (!isPng && !isJpg) {
          console.error(`Refusal: screenshot ${name} first bytes are neither PNG nor JPEG`);
        }
      }
    }
  } catch {
    console.error('Refusal: screenshots/ missing');
  }
}

function main() {
  fs.mkdirSync(outDir, { recursive: true });

  const gameSrc = path.join(__dir, 'game');
  const gameDest = path.join(outDir, 'game');
  if (fs.existsSync(gameSrc)) {
    fs.cpSync(gameSrc, gameDest, { recursive: true, force: true });
  }

  const shotsSrc = path.join(__dir, 'screenshots');
  const shotsDest = path.join(outDir, 'screenshots');
  fs.mkdirSync(shotsDest, { recursive: true });
  if (fs.existsSync(shotsSrc)) {
    fs.cpSync(shotsSrc, shotsDest, { recursive: true, force: true });
  }

  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  };

  try {
    const dossierBytes = buildDossier(outDir, caps);
    const dossierPath = path.join(outDir, 'dossier.json');
    fs.writeFileSync(dossierPath, dossierBytes);
    console.log(`Dossier written successfully to ${dossierPath}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`DossierRefusal: ${err.message}`);
      if (err.limit) {
        console.error(`Limit exceeded: ${err.limit}`);
      }
      walkAndCheckOutput(outDir);
      process.exit(1);
    }
    throw err;
  }
}

main();
