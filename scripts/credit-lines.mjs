// SPDX-FileCopyrightText: © 2026 Edwin RodMen <https://github.com/VibezZzCoder>
// SPDX-License-Identifier: LicenseRef-HopakTrainer
// Hopak Trainer, created by Edwin RodMen. YouTube: https://www.youtube.com/@EdwinRodMen
// Source: https://github.com/VibezZzCoder/hopak-trainer
// Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. See LICENSE.
// The credits as the build scripts read them: credits.json, and the notice lines that head every built page.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const credits = () => JSON.parse(readFileSync(path.join(ROOT, 'credits.json'), 'utf8'));

export const TAG = 'SPDX-File' + 'CopyrightText:', END = 'See ' + 'LICENSE.';
/** The lines every source file starts with, and every built page and script carries at its top. */
export function headerLines(c) {
  return [
    `${TAG} © ${c.year} ${c.author} <${c.github}>`,
    `SPDX-License-Identifier: LicenseRef-${c.app.replace(/[^A-Za-z0-9]+/g, '')}`,
    `${c.app}, created by ${c.author}. YouTube: ${c.youtube}`,
    `Source: ${c.repo}`,
    `Free to use and share unchanged with the credits intact; no selling, rebranding or reuse. ${END}`,
  ];
}
