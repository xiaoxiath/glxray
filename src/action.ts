import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  analyzeDirectory,
  isValidNetworkProfile,
  isValidPreset,
  loadCompareReport,
  loadConfig,
  renderFullJson,
  renderHtmlReport,
  renderMarkdownReport,
  renderTerminalReport,
  STICKY_COMMENT_MARKER,
} from './index.js';
import type { NetworkProfileName, PresetName } from './types.js';

function getInput(name: string, fallback = ''): string {
  const key = `INPUT_${name.replace(/ /g, '_').toUpperCase()}`;
  return (process.env[key] ?? fallback).trim();
}

async function setOutput(name: string, value: string): Promise<void> {
  const outFile = process.env.GITHUB_OUTPUT;
  if (!outFile) return;
  await appendFile(outFile, `${name}=${value}\n`, 'utf8');
}

async function getPullRequestNumber(): Promise<number | null> {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath) return null;
  try {
    const raw = await readFile(eventPath, 'utf8');
    const payload = JSON.parse(raw) as {
      pull_request?: { number?: number };
      number?: number;
    };
    const pr = payload.pull_request?.number ?? payload.number;
    return typeof pr === 'number' ? pr : null;
  } catch {
    return null;
  }
}

async function upsertStickyPrComment(body: string, token: string): Promise<void> {
  const repo = process.env.GITHUB_REPOSITORY;
  const prNumber = await getPullRequestNumber();
  if (!repo || !prNumber) return;

  const apiBase = process.env.GITHUB_API_URL || 'https://api.github.com';
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'glxray-action',
  };

  const listUrl = `${apiBase}/repos/${repo}/issues/${prNumber}/comments?per_page=100`;
  const listRes = await fetch(listUrl, { headers });
  if (!listRes.ok) {
    throw new Error(`GitHub list comments failed (${listRes.status}): ${await listRes.text()}`);
  }
  const comments = (await listRes.json()) as { id: number; body?: string }[];
  const existing = comments.find((c) => c.body?.includes(STICKY_COMMENT_MARKER));

  if (existing) {
    const patchUrl = `${apiBase}/repos/${repo}/issues/comments/${existing.id}`;
    const patchRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ body }),
    });
    if (!patchRes.ok) {
      throw new Error(`GitHub update comment failed (${patchRes.status}): ${await patchRes.text()}`);
    }
  } else {
    const postUrl = `${apiBase}/repos/${repo}/issues/${prNumber}/comments`;
    const postRes = await fetch(postUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ body }),
    });
    if (!postRes.ok) {
      throw new Error(`GitHub create comment failed (${postRes.status}): ${await postRes.text()}`);
    }
  }
}

async function run(): Promise<void> {
  const targetDir = getInput('dir', './dist');
  const presetRaw = getInput('preset', 'mobile-ios');
  const networkRaw = getInput('network', '4g-typical');
  const configPath = getInput('config');
  const comparePath = getInput('compare');
  const jsonOut = getInput('json-out');
  const htmlOut = getInput('html-out');
  const failOnBudget = getInput('fail-on-budget', 'false') === 'true';
  const commentOnPr = getInput('comment', 'true') !== 'false';
  const githubToken = getInput('github-token') || process.env.GITHUB_TOKEN || '';

  const preset: PresetName = isValidPreset(presetRaw) ? presetRaw : 'mobile-ios';
  const network: NetworkProfileName = isValidNetworkProfile(networkRaw)
    ? networkRaw
    : '4g-typical';

  const config = await loadConfig(configPath || undefined);
  const compareReport = comparePath ? await loadCompareReport(comparePath) : undefined;

  const report = await analyzeDirectory({
    targetDir,
    preset,
    network,
    config,
    compareReport,
  });

  process.stdout.write(renderTerminalReport(report));

  if (jsonOut) {
    await writeFile(resolve(jsonOut), renderFullJson(report), 'utf8');
  }
  if (htmlOut) {
    await writeFile(resolve(htmlOut), renderHtmlReport(report), 'utf8');
  }

  const markdown = renderMarkdownReport(report);

  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`, 'utf8');
  }

  // Always publish outputs before attempting PR comment (fork PR tokens are read-only)
  await setOutput('status', report.status);
  await setOutput('brotli-bytes', String(report.totals.brotliBytes));
  await setOutput('vram-bytes', String(report.totals.estVramBytes));
  await setOutput('transfer-baseline-ms', String(report.totals.estTransferBaselineMs));

  if (commentOnPr && githubToken) {
    try {
      await upsertStickyPrComment(markdown, githubToken);
    } catch (err) {
      process.stderr.write(
        `::warning::glxray could not post PR comment (common on read-only fork PR tokens): ${
          err instanceof Error ? err.message : String(err)
        }\n`,
      );
    }
  }

  if (failOnBudget && report.exitCode !== 0) {
    process.stderr.write(`::error::glxray budget gate failed (status=${report.status})\n`);
    process.exit(1);
  }
}

run().catch((err) => {
  process.stderr.write(`::error::glxray action error: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(2);
});
