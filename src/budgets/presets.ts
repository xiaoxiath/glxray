import { MB } from '../format.js';
import type {
  BudgetPreset,
  NetworkProfile,
  NetworkProfileName,
  PresetName,
} from '../types.js';

export const NETWORK_PROFILES: Record<NetworkProfileName, NetworkProfile> = {
  '4g-typical': {
    name: '4g-typical',
    label: '4G Typical (10 Mbps / 150ms RTT)',
    bandwidthBps: 10_000_000,
    rttMs: 150,
  },
  'fast-4g': {
    name: 'fast-4g',
    label: 'Fast 4G (25 Mbps / 60ms RTT)',
    bandwidthBps: 25_000_000,
    rttMs: 60,
  },
  'slow-4g': {
    name: 'slow-4g',
    label: 'Slow 4G (1.6 Mbps / 300ms RTT)',
    bandwidthBps: 1_600_000,
    rttMs: 300,
  },
  wifi: {
    name: 'wifi',
    label: 'Wi-Fi (50 Mbps / 30ms RTT)',
    bandwidthBps: 50_000_000,
    rttMs: 30,
  },
};

export const BUDGET_PRESETS: Record<PresetName, BudgetPreset> = {
  'mobile-ios': {
    name: 'mobile-ios',
    label: 'Mobile iOS Safari / WKWebView (Heuristic)',
    description:
      'Community safety heuristic (not an official Apple spec; iOS Jetsam limits total unified process memory).',
    isHeuristic: true,
    scopeNote:
      'For multi-level or lazy-loaded apps, configure scenes + entryScene in glxray.config.json so budgets evaluate active scene memory instead of the entire dist/ directory.',
    thresholds: {
      transferWarnBytes: 8 * MB,
      transferFailBytes: 15 * MB,
      vramWarnBytes: 180 * MB,
      vramFailBytes: 256 * MB,
      maxTextureDimension: 2048,
    },
  },
  'youtube-playables': {
    name: 'youtube-playables',
    label: 'YouTube Playables',
    description:
      'YouTube Playables certification limits (<30 MiB initial load to gameReady, <=30 MB single file, <=250 MB total bundle).',
    isHeuristic: false,
    sourceUrl: 'https://developers.google.com/youtube/gaming/playables/certification/requirements_stability',
    scopeNote:
      'YouTube measures initial bundle size until gameReady; configure entryScene in glxray.config.json if your build includes lazy-loaded levels.',
    thresholds: {
      transferWarnBytes: 15 * MB,
      transferFailBytes: 30 * MB,
      vramWarnBytes: 200 * MB,
      vramFailBytes: 300 * MB,
      diskFailBytes: 250 * MB,
      maxSingleFileBytes: 30 * MB,
      maxTextureDimension: 2048,
    },
  },
  'crazygames-mobile': {
    name: 'crazygames-mobile',
    label: 'CrazyGames Mobile Homepage',
    description:
      'CrazyGames technical requirements (<=20 MB mobile homepage initial download, <=250 MB total bundle, <=1,500 files).',
    isHeuristic: false,
    sourceUrl: 'https://docs.crazygames.com/requirements/technical/',
    scopeNote:
      'Applies to initial download; configure entryScene in glxray.config.json for streamed/lazy levels.',
    thresholds: {
      transferWarnBytes: 15 * MB,
      transferFailBytes: 20 * MB,
      vramWarnBytes: 200 * MB,
      vramFailBytes: 300 * MB,
      diskFailBytes: 250 * MB,
      maxFiles: 1500,
      maxTextureDimension: 2048,
    },
  },
  poki: {
    name: 'poki',
    label: 'Poki Web Games (Advisory)',
    description:
      'Poki loading best-practice targets (~5-8 MB initial payload for fast time-to-play; VRAM limits are heuristic).',
    isHeuristic: true,
    sourceUrl: 'https://sdk.poki.com/technical-requirements.html',
    scopeNote:
      'Configure entryScene in glxray.config.json if non-initial levels are loaded lazily.',
    thresholds: {
      transferWarnBytes: 5 * MB,
      transferFailBytes: 8 * MB,
      vramWarnBytes: 180 * MB,
      vramFailBytes: 256 * MB,
      maxTextureDimension: 2048,
      maxTransferBaselineMs: 8000,
    },
  },
  'playable-ad': {
    name: 'playable-ad',
    label: 'HTML5 Playable Ad (Heuristic)',
    description:
      'Typical ad-network payload ceiling (<=5 MB, <=128 MB static VRAM heuristic, <=1024px textures).',
    isHeuristic: true,
    scopeNote: 'Playable ads normally ship all assets upfront in one bundle.',
    thresholds: {
      transferWarnBytes: 2 * MB,
      transferFailBytes: 5 * MB,
      vramWarnBytes: 64 * MB,
      vramFailBytes: 128 * MB,
      maxTextureDimension: 1024,
    },
  },
};

export function isValidPreset(value: string): value is PresetName {
  return value in BUDGET_PRESETS;
}

export function isValidNetworkProfile(value: string): value is NetworkProfileName {
  return value in NETWORK_PROFILES;
}
