import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const outputDirectory = join(root, 'native', '.build');
const output = join(outputDirectory, 'archive-helper');
await mkdir(outputDirectory, { recursive: true });

const compiler = process.env.CC || 'cc';
const args = ['-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
  join(root, 'native', 'archive-helper.c'), '-lz', '-o', output];
const status = await new Promise((resolve, reject) => {
  const child = spawn(compiler, args, { stdio: 'inherit' });
  child.once('error', reject); child.once('exit', resolve);
});
if (status !== 0) throw new Error(`native archive helper build failed (${status})`);

const reviewOutput = join(outputDirectory, 'review-publish-helper');
const reviewArgs = ['-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
  join(root, 'native', 'review-publish-helper.c'), '-o', reviewOutput];
const reviewStatus = await new Promise((resolve, reject) => {
  const child = spawn(compiler, reviewArgs, { stdio: 'inherit' });
  child.once('error', reject); child.once('exit', resolve);
});
if (reviewStatus !== 0) throw new Error(`native review publisher build failed (${reviewStatus})`);

const swiftOutput = join(outputDirectory, 'macos-capture-helper');
const swiftArgs = ['-O', '-whole-module-optimization', join(root, 'native', 'macos-capture-helper.swift'), '-o', swiftOutput];
const swiftStatus = await new Promise((resolve, reject) => {
  const child = spawn('/usr/bin/swiftc', swiftArgs, { stdio: 'inherit' });
  child.once('error', reject); child.once('exit', resolve);
});
if (swiftStatus !== 0) throw new Error(`native macOS capture helper build failed (${swiftStatus})`);
