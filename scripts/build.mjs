import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const manifestsDir = path.join(rootDir, 'manifests');
const distDir = path.join(rootDir, 'dist');

const TARGETS = ['chrome', 'firefox'];

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.name === '.DS_Store' || entry.name.startsWith('._')) {
      continue;
    }
    const srcPath = path.join(from, entry.name);
    const dstPath = path.join(to, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, dstPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function validateManifestFiles(manifest, outDir, target) {
  const pathsToCheck = [];

  if (manifest.icons) {
    pathsToCheck.push(...Object.values(manifest.icons));
  }
  if (manifest.action?.default_popup) {
    pathsToCheck.push(manifest.action.default_popup);
  }
  if (manifest.action?.default_icon) {
    pathsToCheck.push(...Object.values(manifest.action.default_icon));
  }
  if (manifest.background?.service_worker) {
    pathsToCheck.push(manifest.background.service_worker);
  }
  if (Array.isArray(manifest.background?.scripts)) {
    pathsToCheck.push(...manifest.background.scripts);
  }
  for (const res of manifest.declarative_net_request?.rule_resources ?? []) {
    pathsToCheck.push(res.path);
  }
  for (const cs of manifest.content_scripts ?? []) {
    pathsToCheck.push(...(cs.js ?? []), ...(cs.css ?? []));
  }

  for (const relPath of pathsToCheck) {
    const fullPath = path.join(outDir, relPath);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`[${target}] Missing manifest-referenced file: ${relPath}`);
    }
  }
}

function buildTarget(target, shouldPackage) {
  const baseManifest = readJson(path.join(manifestsDir, 'manifest.base.json'));
  const targetManifest = readJson(path.join(manifestsDir, `manifest.${target}.json`));
  const mergedManifest = { ...baseManifest, ...targetManifest };

  const outDir = path.join(distDir, target);
  fs.rmSync(outDir, { recursive: true, force: true });
  copyDir(srcDir, outDir);

  fs.writeFileSync(
    path.join(outDir, 'manifest.json'),
    JSON.stringify(mergedManifest, null, 2) + '\n',
    'utf8',
  );

  validateManifestFiles(mergedManifest, outDir, target);

  if (shouldPackage) {
    const ext = target === 'firefox' ? 'xpi' : 'zip';
    const archivePath = path.join(distDir, `boring-wiki-${target}.${ext}`);
    fs.rmSync(archivePath, { force: true });
    execFileSync('zip', ['-r', '-q', archivePath, '.', '-x', '*.DS_Store', '-x', '__MACOSX/*'], { cwd: outDir });
    console.log(`Packaged ${path.relative(rootDir, archivePath)}`);
  }

  console.log(`Built dist/${target}/`);
}

export function buildAll({ shouldPackage = false } = {}) {
  fs.mkdirSync(distDir, { recursive: true });
  for (const target of TARGETS) {
    buildTarget(target, shouldPackage);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const shouldPackage = process.argv.includes('--package');
  buildAll({ shouldPackage });
}
