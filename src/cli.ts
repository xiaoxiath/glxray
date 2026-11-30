import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  analyzeDirectory,
  isValidNetworkProfile,
  isValidPreset,
  loadCompareReport,
  loadConfig,
  renderCompactJson,
  renderFullJson,
  renderHtmlReport,
  renderMarkdownReport,
  renderTerminalReport,
  TOOL_VERSION,
} from './index.js';
import type { NetworkProfileName, PresetName } from './types.js';

const HELP_TEXT = `
glxray v${TOOL_VERSION} — Static X-ray for WebGL, Three.js & Web Game builds

Usage:
  glxray [dir] [options]
  glxray skill                  Print bundled AI Coding Agent SKILL.md

Options:
  -p, --preset <name>           Budget preset: mobile-ios (default), youtube-playables,
                                crazygames-mobile, poki, playable-ad
  -n, --network <profile>       Network baseline: 4g-typical (default), fast-4g, slow-4g, wifi
  -c, --config <path>           Path to glxray.config.json
      --source-root <dir>       Map dist/ paths back to source dir (e.g. public) in commands
      --compare <report.json>   Compare against a previous full JSON report (for PR diffs)
      --json                    Print compact structured JSON to stdout (AI/CI)
      --out <file.json>         Write full machine-readable JSON report to disk
      --html <file.html>        Write self-contained offline HTML dual-view Treemap report
      --markdown <file.md>      Write GitHub PR Markdown report to disk
      --top <n>                 Max prescriptions/offenders shown (default: 8)
      --no-color                Disable ANSI colors
  -v, --version                 Show version
  -h, --help                    Show help

Exit codes:
  0  All hard budgets passed (warnings allowed)
  1  One or more fail-level budgets or regression gates exceeded
  2  Invalid CLI arguments or target I/O error
`.trim();

async function printBundledSkill(): Promise<void> {
  const here = dirname(fileURLToPath(import.meta.url));
  const skillPath = resolve(here, '../skills/glxray/SKILL.md');
  const content = await readFile(skillPath, 'utf8');
  process.stdout.write(content);
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);

  if (argv[0] === 'skill') {
    await printBundledSkill();
    process.exit(0);
  }

  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        preset: { type: 'string', short: 'p' },
        network: { type: 'string', short: 'n' },
        config: { type: 'string', short: 'c' },
        'source-root': { type: 'string' },
        compare: { type: 'string' },
        json: { type: 'boolean', default: false },
        out: { type: 'string' },
        html: { type: 'string' },
        markdown: { type: 'string' },
        top: { type: 'string' },
        'no-color': { type: 'boolean', default: false },
        version: { type: 'boolean', short: 'v', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
  } catch (err) {
    process.stderr.write(`glxray: ${err instanceof Error ? err.message : String(err)}\n`);
    process.stderr.write(`Run "glxray --help" for usage.\n`);
    process.exit(2);
  }

  const { values, positionals } = parsed;

  if (values['no-color']) {
    process.env.NO_COLOR = '1';
  }
  if (values.version) {
    process.stdout.write(`${TOOL_VERSION}\n`);
    process.exit(0);
  }
  if (values.help) {
    process.stdout.write(`${HELP_TEXT}\n`);
    process.exit(0);
  }

  const targetDir = positionals[0] ?? './dist';

  let preset: PresetName | undefined;
  if (values.preset) {
    if (!isValidPreset(values.preset)) {
      process.stderr.write(
        `glxray: unknown preset "${values.preset}". Expected one of: mobile-ios, youtube-playables, crazygames-mobile, poki, playable-ad\n`,
      );
      process.exit(2);
    }
    preset = values.preset;
  }

  let network: NetworkProfileName | undefined;
  if (values.network) {
    if (!isValidNetworkProfile(values.network)) {
      process.stderr.write(
        `glxray: unknown network profile "${values.network}". Expected one of: 4g-typical, fast-4g, slow-4g, wifi\n`,
      );
      process.exit(2);
    }
    network = values.network;
  }

  const top = values.top ? Number(values.top) : values.json ? 5 : 8;
  if (!Number.isInteger(top) || top < 1 || top > 100) {
    process.stderr.write(`glxray: --top must be an integer between 1 and 100\n`);
    process.exit(2);
  }

  try {
    const config = await loadConfig(values.config);
    const compareReport = values.compare ? await loadCompareReport(values.compare) : undefined;

    const report = await analyzeDirectory({
      targetDir,
      preset,
      network,
      sourceRoot: values['source-root'],
      config,
      compareReport,
      top,
    });

    if (values.out) {
      await writeFile(resolve(values.out), renderFullJson(report), 'utf8');
    }
    if (values.html) {
      await writeFile(resolve(values.html), renderHtmlReport(report), 'utf8');
    }
    if (values.markdown) {
      await writeFile(resolve(values.markdown), renderMarkdownReport(report, top), 'utf8');
    }

    if (values.json) {
      process.stdout.write(`${renderCompactJson(report, top)}\n`);
    } else {
      process.stdout.write(renderTerminalReport(report, top));
      if (values.html) {
        process.stdout.write(`  HTML report written to: ${resolve(values.html)}\n`);
      }
      if (values.out) {
        process.stdout.write(`  Full JSON report written to: ${resolve(values.out)}\n`);
      }
    }

    process.exit(report.exitCode);
  } catch (err) {
    process.stderr.write(`glxray error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(2);
  }
}

void main();
