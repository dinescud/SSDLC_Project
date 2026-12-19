#!/usr/bin/env node
// Harness item: pinned dependencies.
// Fails if any dependency in package.json is not an exact version, if the
// lockfile is missing or out of sync, or if a GitHub Action is referenced by
// tag instead of a full commit SHA, or a container image without a digest.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const problems = [];
const exact = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
  for (const [name, spec] of Object.entries(pkg[field] ?? {})) {
    if (!exact.test(spec)) problems.push(`${field}.${name} = "${spec}" is not an exact version`);
  }
}

if (!existsSync('package-lock.json')) {
  problems.push('package-lock.json is missing');
} else {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const root = lock.packages?.[''] ?? {};
  for (const field of ['dependencies', 'devDependencies']) {
    for (const [name, spec] of Object.entries(pkg[field] ?? {})) {
      if (root[field]?.[name] !== spec) problems.push(`package-lock.json is out of sync for ${name}`);
    }
  }
  for (const [path, meta] of Object.entries(lock.packages ?? {})) {
    if (path && !meta.link && (!meta.integrity || !meta.resolved)) {
      problems.push(`${path} has no resolved URL or integrity hash in the lockfile`);
    }
  }
}

const usesRe = /^\s*-?\s*uses:\s*([^\s#]+)/;
const imageRe = /^\s*image:\s*([^\s#]+)/;
function scanYaml(dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) scanYaml(p);
    else if (/\.ya?ml$/.test(entry.name)) {
      readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
        const img = line.match(imageRe);
        if (img && !/@sha256:[0-9a-f]{64}$/.test(img[1])) problems.push(`${p}:${i + 1} container image "${img[1]}" is not pinned to a sha256 digest`);
        const m = line.match(usesRe);
        if (!m || m[1].startsWith('./') || m[1].startsWith('docker://')) return;
        if (!/@[0-9a-f]{40}$/.test(m[1])) problems.push(`${p}:${i + 1} action "${m[1]}" is not pinned to a commit SHA`);
      });
    }
  }
}
scanYaml('.github');

if (problems.length) {
  console.error('Pinned-dependency check failed:\n  - ' + problems.join('\n  - '));
  process.exit(1);
}
console.log('Pinned-dependency check passed: all npm deps exact, lockfile has integrity hashes, all actions SHA-pinned, all images digest-pinned.');
