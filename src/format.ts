import type { NetworkProfile } from './types.js';

export const MB = 1024 * 1024;
export const KB = 1024;

export function formatBytes(bytes: number): string {
  const abs = Math.abs(bytes);
  const sign = bytes < 0 ? '-' : '';
  if (abs >= MB) return `${sign}${(abs / MB).toFixed(abs >= 100 * MB ? 1 : 2)} MB`;
  if (abs >= KB) return `${sign}${(abs / KB).toFixed(abs >= 100 * KB ? 0 : 1)} KB`;
  return `${sign}${Math.round(abs)} B`;
}

export function formatDeltaBytes(delta: number): string {
  if (delta === 0) return '0 B';
  const prefix = delta > 0 ? '+' : '';
  return `${prefix}${formatBytes(delta)}`;
}

export function formatMs(ms: number): string {
  const abs = Math.abs(ms);
  const sign = ms < 0 ? '-' : '';
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}s`;
  return `${sign}${Math.round(abs)}ms`;
}

export function formatDeltaMs(ms: number): string {
  if (ms === 0) return '0ms';
  return `${ms > 0 ? '+' : ''}${formatMs(ms)}`;
}

/**
 * Pure network transfer baseline (bytes over effective throughput + single RTT).
 * Explicitly excludes JS/Wasm parsing, HTTP/2 concurrency variance, and GPU shader compilation.
 */
export function calcTransferBaselineMs(bytes: number, profile: NetworkProfile): number {
  if (bytes <= 0) return 0;
  const transferSec = (bytes * 8) / profile.bandwidthBps;
  return Math.ceil(transferSec * 1000) + profile.rttMs;
}

export function calcTransferDeltaMs(savedBytes: number, profile: NetworkProfile): number {
  if (savedBytes <= 0) return 0;
  return Math.round(((savedBytes * 8) / profile.bandwidthBps) * 1000);
}
