var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/picocolors/picocolors.js
var require_picocolors = __commonJS({
  "node_modules/picocolors/picocolors.js"(exports, module) {
    var p = process || {};
    var argv = p.argv || [];
    var env = p.env || {};
    var isColorSupported = !(!!env.NO_COLOR || argv.includes("--no-color")) && (!!env.FORCE_COLOR || argv.includes("--color") || p.platform === "win32" || (p.stdout || {}).isTTY && env.TERM !== "dumb" || !!env.CI);
    var formatter = (open, close, replace = open) => (input) => {
      let string = "" + input, index = string.indexOf(close, open.length);
      return ~index ? open + replaceClose(string, close, replace, index) + close : open + string + close;
    };
    var replaceClose = (string, close, replace, index) => {
      let result = "", cursor = 0;
      do {
        result += string.substring(cursor, index) + replace;
        cursor = index + close.length;
        index = string.indexOf(close, cursor);
      } while (~index);
      return result + string.substring(cursor);
    };
    var createColors = (enabled = isColorSupported) => {
      let f = enabled ? formatter : () => String;
      return {
        isColorSupported: enabled,
        reset: f("\x1B[0m", "\x1B[0m"),
        bold: f("\x1B[1m", "\x1B[22m", "\x1B[22m\x1B[1m"),
        dim: f("\x1B[2m", "\x1B[22m", "\x1B[22m\x1B[2m"),
        italic: f("\x1B[3m", "\x1B[23m"),
        underline: f("\x1B[4m", "\x1B[24m"),
        inverse: f("\x1B[7m", "\x1B[27m"),
        hidden: f("\x1B[8m", "\x1B[28m"),
        strikethrough: f("\x1B[9m", "\x1B[29m"),
        black: f("\x1B[30m", "\x1B[39m"),
        red: f("\x1B[31m", "\x1B[39m"),
        green: f("\x1B[32m", "\x1B[39m"),
        yellow: f("\x1B[33m", "\x1B[39m"),
        blue: f("\x1B[34m", "\x1B[39m"),
        magenta: f("\x1B[35m", "\x1B[39m"),
        cyan: f("\x1B[36m", "\x1B[39m"),
        white: f("\x1B[37m", "\x1B[39m"),
        gray: f("\x1B[90m", "\x1B[39m"),
        bgBlack: f("\x1B[40m", "\x1B[49m"),
        bgRed: f("\x1B[41m", "\x1B[49m"),
        bgGreen: f("\x1B[42m", "\x1B[49m"),
        bgYellow: f("\x1B[43m", "\x1B[49m"),
        bgBlue: f("\x1B[44m", "\x1B[49m"),
        bgMagenta: f("\x1B[45m", "\x1B[49m"),
        bgCyan: f("\x1B[46m", "\x1B[49m"),
        bgWhite: f("\x1B[47m", "\x1B[49m"),
        blackBright: f("\x1B[90m", "\x1B[39m"),
        redBright: f("\x1B[91m", "\x1B[39m"),
        greenBright: f("\x1B[92m", "\x1B[39m"),
        yellowBright: f("\x1B[93m", "\x1B[39m"),
        blueBright: f("\x1B[94m", "\x1B[39m"),
        magentaBright: f("\x1B[95m", "\x1B[39m"),
        cyanBright: f("\x1B[96m", "\x1B[39m"),
        whiteBright: f("\x1B[97m", "\x1B[39m"),
        bgBlackBright: f("\x1B[100m", "\x1B[49m"),
        bgRedBright: f("\x1B[101m", "\x1B[49m"),
        bgGreenBright: f("\x1B[102m", "\x1B[49m"),
        bgYellowBright: f("\x1B[103m", "\x1B[49m"),
        bgBlueBright: f("\x1B[104m", "\x1B[49m"),
        bgMagentaBright: f("\x1B[105m", "\x1B[49m"),
        bgCyanBright: f("\x1B[106m", "\x1B[49m"),
        bgWhiteBright: f("\x1B[107m", "\x1B[49m")
      };
    };
    module.exports = createColors();
    module.exports.createColors = createColors;
  }
});

// src/action.ts
import { appendFile, readFile as readFile3, writeFile } from "node:fs/promises";
import { resolve as resolve3 } from "node:path";

// src/index.ts
import { readFile as readFile2 } from "node:fs/promises";
import { resolve as resolve2 } from "node:path";

// src/format.ts
var MB = 1024 * 1024;
var KB = 1024;
function formatBytes(bytes) {
  const abs = Math.abs(bytes);
  const sign = bytes < 0 ? "-" : "";
  if (abs >= MB) return `${sign}${(abs / MB).toFixed(abs >= 100 * MB ? 1 : 2)} MB`;
  if (abs >= KB) return `${sign}${(abs / KB).toFixed(abs >= 100 * KB ? 0 : 1)} KB`;
  return `${sign}${Math.round(abs)} B`;
}
function formatDeltaBytes(delta) {
  if (delta === 0) return "0 B";
  const prefix = delta > 0 ? "+" : "";
  return `${prefix}${formatBytes(delta)}`;
}
function formatMs(ms) {
  const abs = Math.abs(ms);
  const sign = ms < 0 ? "-" : "";
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(1)}s`;
  return `${sign}${Math.round(abs)}ms`;
}
function formatDeltaMs(ms) {
  if (ms === 0) return "0ms";
  return `${ms > 0 ? "+" : ""}${formatMs(ms)}`;
}
function calcTransferBaselineMs(bytes, profile) {
  if (bytes <= 0) return 0;
  const transferSec = bytes * 8 / profile.bandwidthBps;
  return Math.ceil(transferSec * 1e3) + profile.rttMs;
}
function calcTransferDeltaMs(savedBytes, profile) {
  if (savedBytes <= 0) return 0;
  return Math.round(savedBytes * 8 / profile.bandwidthBps * 1e3);
}

// src/budgets/presets.ts
var NETWORK_PROFILES = {
  "4g-typical": {
    name: "4g-typical",
    label: "4G Typical (10 Mbps / 150ms RTT)",
    bandwidthBps: 1e7,
    rttMs: 150
  },
  "fast-4g": {
    name: "fast-4g",
    label: "Fast 4G (25 Mbps / 60ms RTT)",
    bandwidthBps: 25e6,
    rttMs: 60
  },
  "slow-4g": {
    name: "slow-4g",
    label: "Slow 4G (1.6 Mbps / 300ms RTT)",
    bandwidthBps: 16e5,
    rttMs: 300
  },
  wifi: {
    name: "wifi",
    label: "Wi-Fi (50 Mbps / 30ms RTT)",
    bandwidthBps: 5e7,
    rttMs: 30
  }
};
var BUDGET_PRESETS = {
  "mobile-ios": {
    name: "mobile-ios",
    label: "Mobile iOS Safari / WKWebView (Heuristic)",
    description: "Community safety heuristic (not an official Apple spec; iOS Jetsam limits total unified process memory).",
    isHeuristic: true,
    scopeNote: "For multi-level or lazy-loaded apps, configure scenes + entryScene in glxray.config.json so budgets evaluate active scene memory instead of the entire dist/ directory.",
    thresholds: {
      transferWarnBytes: 8 * MB,
      transferFailBytes: 15 * MB,
      vramWarnBytes: 180 * MB,
      vramFailBytes: 256 * MB,
      maxTextureDimension: 2048
    }
  },
  "youtube-playables": {
    name: "youtube-playables",
    label: "YouTube Playables",
    description: "YouTube Playables certification limits (<30 MiB initial load to gameReady, <=30 MB single file, <=250 MB total bundle).",
    isHeuristic: false,
    sourceUrl: "https://developers.google.com/youtube/gaming/playables/certification/requirements_stability",
    scopeNote: "YouTube measures initial bundle size until gameReady; configure entryScene in glxray.config.json if your build includes lazy-loaded levels.",
    thresholds: {
      transferWarnBytes: 15 * MB,
      transferFailBytes: 30 * MB,
      vramWarnBytes: 200 * MB,
      vramFailBytes: 300 * MB,
      diskFailBytes: 250 * MB,
      maxSingleFileBytes: 30 * MB,
      maxTextureDimension: 2048
    }
  },
  "crazygames-mobile": {
    name: "crazygames-mobile",
    label: "CrazyGames Mobile Homepage",
    description: "CrazyGames technical requirements (<=20 MB mobile homepage initial download, <=250 MB total bundle, <=1,500 files).",
    isHeuristic: false,
    sourceUrl: "https://docs.crazygames.com/requirements/technical/",
    scopeNote: "Applies to initial download; configure entryScene in glxray.config.json for streamed/lazy levels.",
    thresholds: {
      transferWarnBytes: 15 * MB,
      transferFailBytes: 20 * MB,
      vramWarnBytes: 200 * MB,
      vramFailBytes: 300 * MB,
      diskFailBytes: 250 * MB,
      maxFiles: 1500,
      maxTextureDimension: 2048
    }
  },
  poki: {
    name: "poki",
    label: "Poki Web Games (Advisory)",
    description: "Poki loading best-practice targets (~5-8 MB initial payload for fast time-to-play; VRAM limits are heuristic).",
    isHeuristic: true,
    sourceUrl: "https://sdk.poki.com/technical-requirements.html",
    scopeNote: "Configure entryScene in glxray.config.json if non-initial levels are loaded lazily.",
    thresholds: {
      transferWarnBytes: 5 * MB,
      transferFailBytes: 8 * MB,
      vramWarnBytes: 180 * MB,
      vramFailBytes: 256 * MB,
      maxTextureDimension: 2048,
      maxTransferBaselineMs: 8e3
    }
  },
  "playable-ad": {
    name: "playable-ad",
    label: "HTML5 Playable Ad (Heuristic)",
    description: "Typical ad-network payload ceiling (<=5 MB, <=128 MB static VRAM heuristic, <=1024px textures).",
    isHeuristic: true,
    scopeNote: "Playable ads normally ship all assets upfront in one bundle.",
    thresholds: {
      transferWarnBytes: 2 * MB,
      transferFailBytes: 5 * MB,
      vramWarnBytes: 64 * MB,
      vramFailBytes: 128 * MB,
      maxTextureDimension: 1024
    }
  }
};
function isValidPreset(value) {
  return value in BUDGET_PRESETS;
}
function isValidNetworkProfile(value) {
  return value in NETWORK_PROFILES;
}

// src/budgets/evaluate.ts
function checkLimit(metric, label, actual, unit, warnLimit, failLimit, scope, detail) {
  let status = "pass";
  if (failLimit !== void 0 && actual > failLimit) {
    status = "fail";
  } else if (warnLimit !== void 0 && actual > warnLimit) {
    status = "warn";
  }
  return {
    metric,
    label,
    actual,
    warnLimit,
    failLimit,
    unit,
    status,
    scope,
    detail
  };
}
function evaluateBudgets(totals, presetName, config, diff, entryScene) {
  const preset = BUDGET_PRESETS[presetName];
  const t = {
    ...preset.thresholds,
    ...config?.budgets ?? {}
  };
  const scope = entryScene ? `scene:${entryScene.name}` : "full-directory";
  const transferActual = entryScene ? entryScene.brotliBytes : totals.brotliBytes;
  const vramActual = entryScene ? entryScene.estVramBytes : totals.estVramBytes;
  const budgets = [];
  if (t.transferWarnBytes !== void 0 || t.transferFailBytes !== void 0) {
    budgets.push(
      checkLimit(
        "brotliTransfer",
        "Brotli Transfer",
        transferActual,
        "bytes",
        t.transferWarnBytes,
        t.transferFailBytes,
        scope,
        !entryScene && totals.files > 10 ? "Measured across full directory (configure scenes/entryScene for lazy-loaded games)" : void 0
      )
    );
  }
  if (t.vramWarnBytes !== void 0 || t.vramFailBytes !== void 0) {
    budgets.push(
      checkLimit(
        "estVram",
        "Est. Static Asset VRAM",
        vramActual,
        "bytes",
        t.vramWarnBytes,
        t.vramFailBytes,
        scope,
        vramActual > (t.vramFailBytes ?? Infinity) ? `Static texture/geometry VRAM exceeds ${preset.isHeuristic ? "heuristic " : ""}budget (excludes runtime RenderTargets/FBOs)` : void 0
      )
    );
  }
  if (t.diskFailBytes !== void 0) {
    budgets.push(
      checkLimit(
        "diskSize",
        "Total Disk Size",
        totals.diskBytes,
        "bytes",
        void 0,
        t.diskFailBytes,
        "full-directory"
      )
    );
  }
  if (t.maxSingleFileBytes !== void 0) {
    budgets.push(
      checkLimit(
        "maxSingleFile",
        "Largest Single File",
        totals.maxSingleFileBytes,
        "bytes",
        void 0,
        t.maxSingleFileBytes,
        "full-directory"
      )
    );
  }
  if (t.maxFiles !== void 0) {
    budgets.push(
      checkLimit(
        "fileCount",
        "Total File Count",
        totals.files,
        "count",
        void 0,
        t.maxFiles,
        "full-directory"
      )
    );
  }
  if (t.maxTextureDimension !== void 0 && totals.maxTextureDimension > 0) {
    budgets.push(
      checkLimit(
        "maxTextureDimension",
        "Max Texture Dimension",
        totals.maxTextureDimension,
        "px",
        t.maxTextureDimension,
        void 0,
        "full-directory",
        totals.maxTextureDimension > t.maxTextureDimension ? `Textures above ${t.maxTextureDimension}px risk slow upload & OOM on mobile` : void 0
      )
    );
  }
  if (t.maxTransferBaselineMs !== void 0) {
    budgets.push(
      checkLimit(
        "transferBaselineMs",
        "Est. Transfer Baseline",
        totals.estTransferBaselineMs,
        "ms",
        void 0,
        t.maxTransferBaselineMs,
        scope
      )
    );
  }
  const hasRegressionGate = config?.maxTransferRegressionBytes !== void 0 || config?.maxVramRegressionBytes !== void 0;
  if (hasRegressionGate && !diff) {
    budgets.push({
      metric: "compareBaselineMissing",
      label: "PR Regression Baseline",
      actual: 0,
      unit: "count",
      status: "fail",
      scope: "pr-diff",
      detail: "Regression budget configured (maxTransferRegressionBytes / maxVramRegressionBytes), but no --compare baseline report was supplied."
    });
  }
  if (diff && config?.maxTransferRegressionBytes !== void 0) {
    budgets.push(
      checkLimit(
        "transferRegression",
        "PR Transfer Delta",
        Math.max(0, diff.brotliDeltaBytes),
        "bytes",
        void 0,
        config.maxTransferRegressionBytes,
        "pr-diff",
        diff.brotliDeltaBytes > config.maxTransferRegressionBytes ? `Transfer grew by +${formatBytes(diff.brotliDeltaBytes)} vs base` : void 0
      )
    );
  }
  if (diff && config?.maxVramRegressionBytes !== void 0) {
    budgets.push(
      checkLimit(
        "vramRegression",
        "PR VRAM Delta",
        Math.max(0, diff.vramDeltaBytes),
        "bytes",
        void 0,
        config.maxVramRegressionBytes,
        "pr-diff",
        diff.vramDeltaBytes > config.maxVramRegressionBytes ? `Est. Static Asset VRAM grew by +${formatBytes(diff.vramDeltaBytes)} vs base` : void 0
      )
    );
  }
  const hasFail = budgets.some((b) => b.status === "fail");
  const hasWarn = budgets.some((b) => b.status === "warn");
  const status = hasFail ? "fail" : hasWarn ? "warn" : "pass";
  const exitCode = hasFail ? 1 : 0;
  return { budgets, status, exitCode, budgetScope: scope };
}
function computeReportDiff(currentTotals, currentAssets, baseReport) {
  const baseByPath = new Map(baseReport.assets.map((a) => [a.path, a]));
  const currByPath = new Map(currentAssets.map((a) => [a.path, a]));
  const changes = [];
  for (const curr of currentAssets) {
    const prev = baseByPath.get(curr.path);
    if (!prev) {
      changes.push({
        path: curr.path,
        category: curr.category,
        status: "added",
        diskDeltaBytes: curr.diskBytes,
        brotliDeltaBytes: curr.brotliBytes,
        vramDeltaBytes: curr.estVramBytes,
        currentBrotliBytes: curr.brotliBytes,
        currentVramBytes: curr.estVramBytes
      });
    } else {
      const diskDelta = curr.diskBytes - prev.diskBytes;
      const brotliDelta = curr.brotliBytes - prev.brotliBytes;
      const vramDelta = curr.estVramBytes - prev.estVramBytes;
      if (diskDelta !== 0 || brotliDelta !== 0 || vramDelta !== 0) {
        changes.push({
          path: curr.path,
          category: curr.category,
          status: "changed",
          diskDeltaBytes: diskDelta,
          brotliDeltaBytes: brotliDelta,
          vramDeltaBytes: vramDelta,
          currentBrotliBytes: curr.brotliBytes,
          currentVramBytes: curr.estVramBytes
        });
      }
    }
  }
  for (const prev of baseReport.assets) {
    if (!currByPath.has(prev.path)) {
      changes.push({
        path: prev.path,
        category: prev.category,
        status: "removed",
        diskDeltaBytes: -prev.diskBytes,
        brotliDeltaBytes: -prev.brotliBytes,
        vramDeltaBytes: -prev.estVramBytes,
        currentBrotliBytes: 0,
        currentVramBytes: 0
      });
    }
  }
  changes.sort((a, b) => {
    const scoreA = Math.abs(a.vramDeltaBytes) + Math.abs(a.brotliDeltaBytes) * 4;
    const scoreB = Math.abs(b.vramDeltaBytes) + Math.abs(b.brotliDeltaBytes) * 4;
    return scoreB - scoreA;
  });
  return {
    baseGeneratedAt: baseReport.generatedAt,
    diskDeltaBytes: currentTotals.diskBytes - baseReport.totals.diskBytes,
    gzipDeltaBytes: currentTotals.gzipBytes - baseReport.totals.gzipBytes,
    brotliDeltaBytes: currentTotals.brotliBytes - baseReport.totals.brotliBytes,
    vramDeltaBytes: currentTotals.estVramBytes - baseReport.totals.estVramBytes,
    transferMsDelta: currentTotals.estTransferBaselineMs - baseReport.totals.estTransferBaselineMs,
    filesDelta: currentTotals.files - baseReport.totals.files,
    topChanges: changes.slice(0, 15)
  };
}

// src/parsers/texture.ts
import { createHash } from "node:crypto";

// node_modules/image-size/dist/esm/types/bmp.js
var BMP = {
  validate: (view) => view.is(0, "BM"),
  calculate: (view) => ({
    height: Math.abs(view.i32le(22)),
    width: view.u32le(18)
  })
};

// node_modules/image-size/dist/esm/types/ico.js
var TYPE_ICON = 1;
var SIZE_HEADER = 2 + 2 + 2;
var SIZE_IMAGE_ENTRY = 1 + 1 + 1 + 1 + 2 + 2 + 4 + 4;
function getSizeFromOffset(view, offset) {
  const value = view.u8(offset);
  return value === 0 ? 256 : value;
}
function getImageSize(view, imageIndex) {
  const offset = SIZE_HEADER + imageIndex * SIZE_IMAGE_ENTRY;
  return {
    height: getSizeFromOffset(view, offset + 1),
    width: getSizeFromOffset(view, offset)
  };
}
var ICO = {
  validate(view) {
    const reserved = view.u16le(0);
    const imageCount = view.u16le(4);
    if (reserved !== 0 || imageCount === 0)
      return false;
    const imageType = view.u16le(2);
    return imageType === TYPE_ICON;
  },
  calculate(view) {
    const nbImages = view.u16le(4);
    if (SIZE_HEADER + nbImages * SIZE_IMAGE_ENTRY > view.byteLength) {
      throw new TypeError("Invalid ICO");
    }
    const imageSize2 = getImageSize(view, 0);
    if (nbImages === 1)
      return imageSize2;
    const images = [];
    for (let imageIndex = 0; imageIndex < nbImages; imageIndex += 1) {
      images.push(getImageSize(view, imageIndex));
    }
    return {
      width: imageSize2.width,
      height: imageSize2.height,
      images
    };
  }
};

// node_modules/image-size/dist/esm/types/cur.js
var TYPE_CURSOR = 2;
var CUR = {
  validate(view) {
    const reserved = view.u16le(0);
    const imageCount = view.u16le(4);
    if (reserved !== 0 || imageCount === 0)
      return false;
    const imageType = view.u16le(2);
    return imageType === TYPE_CURSOR;
  },
  calculate: (view) => ICO.calculate(view)
};

// node_modules/image-size/dist/esm/types/dds.js
var DDS = {
  validate: (view) => view.u32le(0) === 542327876,
  calculate: (view) => ({
    height: view.u32le(12),
    width: view.u32le(16)
  })
};

// node_modules/image-size/dist/esm/types/gif.js
var GIF = {
  validate: (view) => view.is(0, "GIF8") && (view.u8(4) === 55 || view.u8(4) === 57) && view.u8(5) === 97,
  calculate: (view) => ({
    height: view.u16le(8),
    width: view.u16le(6)
  })
};

// node_modules/image-size/dist/esm/types/utils.js
var BOX_HEADER_SIZE = 8;
var fourCC = (text) => text.charCodeAt(0) << 24 | text.charCodeAt(1) << 16 | text.charCodeAt(2) << 8 | text.charCodeAt(3);
function readBox(view, offset, boxCode) {
  if (view.byteLength - offset < BOX_HEADER_SIZE)
    return void 0;
  const boxSize = view.u32be(offset);
  if (view.byteLength - offset < boxSize)
    return void 0;
  return {
    offset,
    size: boxSize,
    matches: view.u32be(offset + 4) === boxCode
  };
}
function findBox(view, boxName, startOffset) {
  const boxCode = fourCC(boxName);
  let currentOffset = startOffset;
  while (currentOffset < view.byteLength) {
    if (view.byteLength - currentOffset < 4)
      break;
    if (view.u32be(currentOffset) < BOX_HEADER_SIZE) {
      currentOffset += BOX_HEADER_SIZE;
      continue;
    }
    const box = readBox(view, currentOffset, boxCode);
    if (!box)
      break;
    if (box.matches) {
      return { name: boxName, offset: box.offset, size: box.size };
    }
    currentOffset += box.size;
  }
  return void 0;
}

// node_modules/image-size/dist/esm/types/heif.js
var brandMap = {
  avif: "avif",
  mif1: "heif",
  msf1: "heif",
  heic: "heic",
  heix: "heic",
  hevc: "heic",
  hevx: "heic"
};
var BRAND_CODES = new Map(Object.keys(brandMap).map((brand) => [fourCC(brand), brand]));
var toOrientation = (irot, imir) => {
  const rotation = irot ?? 0;
  if (imir === void 0) {
    return [1, 8, 3, 6][rotation];
  }
  if (imir === 0) {
    return [2, 5, 4, 7][rotation];
  }
  return [4, 7, 2, 5][rotation];
};
var findAssociated = (associations, byIndex) => {
  if (!byIndex)
    return void 0;
  for (const index of associations) {
    const value = byIndex.get(index);
    if (value !== void 0)
      return value;
  }
  return void 0;
};
var readPrimaryAssociations = (view, metaBox, iprpBox, ipcoBox) => {
  if (!metaBox || !iprpBox)
    return void 0;
  const pitmBox = findBox(view, "pitm", metaBox.offset + 12);
  const ipmaBox = findBox(view, "ipma", ipcoBox.offset + ipcoBox.size);
  if (!pitmBox || !ipmaBox)
    return void 0;
  if (ipmaBox.offset + ipmaBox.size > iprpBox.offset + iprpBox.size) {
    return void 0;
  }
  const itemId = view.u8(pitmBox.offset + 8) === 0 ? view.u16be(pitmBox.offset + 12) : view.u32be(pitmBox.offset + 12);
  const flags = view.u8(ipmaBox.offset + 11);
  const entries = view.u32be(ipmaBox.offset + 12);
  let offset = ipmaBox.offset + 16;
  for (let i = 0; i < entries && offset < view.byteLength; i++) {
    if (offset + 2 > view.byteLength)
      return void 0;
    const id = flags & 1 ? view.u32be(offset) : view.u16be(offset);
    offset += flags & 1 ? 4 : 2;
    if (offset + 1 > view.byteLength)
      return void 0;
    const count = view.u8(offset);
    offset += 1;
    const associations = [];
    for (let j = 0; j < count && offset < view.byteLength; j++) {
      if (flags & 1) {
        if (offset + 2 > view.byteLength)
          return void 0;
        associations.push(view.u16be(offset) & 32767);
        offset += 2;
      } else {
        associations.push(view.u8(offset) & 127);
        offset += 1;
      }
    }
    if (id === itemId)
      return associations;
  }
  return void 0;
};
var collectClapBoxes = (view, start, end) => {
  const claps = [];
  let offset = start;
  while (offset + 8 <= end) {
    const size = view.u32be(offset);
    if (size < 8 || offset + size > end)
      break;
    if (view.is(offset + 4, "clap")) {
      claps.push({ offset, size });
    }
    offset += size;
  }
  return claps;
};
var HEIF = {
  validate(view) {
    if (!view.is(4, "ftyp"))
      return false;
    const ftypBox = findBox(view, "ftyp", 0);
    if (!ftypBox)
      return false;
    return BRAND_CODES.has(view.u32be(ftypBox.offset + 8));
  },
  calculate(view) {
    const metaBox = findBox(view, "meta", 0);
    const iprpBox = metaBox && findBox(view, "iprp", metaBox.offset + 12);
    const ipcoBox = iprpBox && findBox(view, "ipco", iprpBox.offset + 8);
    if (!ipcoBox) {
      throw new TypeError("Invalid HEIF, no ipco box found");
    }
    const type = BRAND_CODES.get(view.u32be(8));
    const images = [];
    let orientation = 1;
    let offset = ipcoBox.offset + 8;
    const end = ipcoBox.offset + ipcoBox.size;
    const clapBoxes = collectClapBoxes(view, offset, end);
    let pendingIrot;
    let pendingImir;
    let irotByIndex;
    let imirByIndex;
    let propertyIndex = 1;
    while (offset + 8 <= end) {
      const size = view.u32be(offset);
      if (size < 8 || offset + size > end)
        break;
      if (view.is(offset + 4, "ispe")) {
        if (size < 20) {
          throw new TypeError("Invalid HEIF");
        }
        const rawWidth = view.u32be(offset + 12);
        const rawHeight = view.u32be(offset + 16);
        let width = rawWidth;
        const clapBox = clapBoxes.find((clap) => clap.offset >= offset);
        if (clapBox && clapBox.size >= 16) {
          const cropRight = view.u32be(clapBox.offset + 12);
          width = rawWidth - cropRight;
        }
        orientation = toOrientation(pendingIrot, pendingImir);
        images.push({ height: rawHeight, width });
        pendingIrot = void 0;
        pendingImir = void 0;
      } else if (view.is(offset + 4, "irot")) {
        const angle = view.u8(offset + 8) & 3;
        pendingIrot = angle;
        if (!irotByIndex)
          irotByIndex = /* @__PURE__ */ new Map();
        irotByIndex.set(propertyIndex, angle);
      } else if (view.is(offset + 4, "imir")) {
        const axis = view.u8(offset + 8) & 1;
        pendingImir = axis;
        if (!imirByIndex)
          imirByIndex = /* @__PURE__ */ new Map();
        imirByIndex.set(propertyIndex, axis);
      }
      propertyIndex++;
      offset += size;
    }
    const primaryAssociations = readPrimaryAssociations(view, metaBox, iprpBox, ipcoBox);
    if (primaryAssociations) {
      const irot = findAssociated(primaryAssociations, irotByIndex);
      const imir = findAssociated(primaryAssociations, imirByIndex);
      if (irot !== void 0 || imir !== void 0) {
        orientation = toOrientation(irot, imir);
      }
    }
    if (images.length === 0) {
      throw new TypeError("Invalid HEIF, no sizes found");
    }
    return {
      width: images[0].width,
      height: images[0].height,
      orientation,
      type,
      ...images.length > 1 ? { images } : {}
    };
  }
};

// node_modules/image-size/dist/esm/types/icns.js
var SIZE_HEADER2 = 4 + 4;
var FILE_LENGTH_OFFSET = 4;
var ENTRY_LENGTH_OFFSET = 4;
var ICON_TYPE_SIZE = {
  ICON: 32,
  "ICN#": 32,
  "icm#": 16,
  icm4: 16,
  icm8: 16,
  ic04: 16,
  ic05: 32,
  "ics#": 16,
  ics4: 16,
  ics8: 16,
  is32: 16,
  s8mk: 16,
  icp4: 16,
  icl4: 32,
  icl8: 32,
  il32: 32,
  l8mk: 32,
  icp5: 32,
  ic11: 32,
  "ich#": 48,
  ich4: 48,
  ich8: 48,
  ih32: 48,
  h8mk: 48,
  icp6: 64,
  ic12: 32,
  it32: 128,
  t8mk: 128,
  ic07: 128,
  ic08: 256,
  ic13: 256,
  ic09: 512,
  ic14: 512,
  ic10: 1024
};
var ICON_TYPES = new Map(Object.entries(ICON_TYPE_SIZE).map(([type, size]) => [
  fourCC(type),
  { size, type }
]));
var ICNS = {
  validate: (view) => view.is(0, "icns"),
  calculate(view) {
    const fileLength = view.u32be(FILE_LENGTH_OFFSET);
    let imageOffset = SIZE_HEADER2;
    const images = [];
    while (imageOffset < fileLength && imageOffset < view.byteLength) {
      const imageLengthOffset = imageOffset + ENTRY_LENGTH_OFFSET;
      if (imageLengthOffset + 4 > view.byteLength) {
        throw new TypeError("Invalid ICNS");
      }
      const entryLength = view.u32be(imageLengthOffset);
      if (entryLength < 8) {
        throw new TypeError("Invalid ICNS");
      }
      const icon = ICON_TYPES.get(view.u32be(imageOffset));
      if (icon === void 0) {
        throw new TypeError("Invalid ICNS, unsupported icon type");
      }
      images.push({ width: icon.size, height: icon.size, type: icon.type });
      imageOffset += entryLength;
    }
    if (images.length === 0) {
      throw new TypeError("Invalid ICNS, no sizes found");
    }
    return {
      width: images[0].width,
      height: images[0].height,
      ...images.length > 1 ? { images } : {}
    };
  }
};

// node_modules/image-size/dist/esm/types/j2c.js
var J2C = {
  validate: (view) => view.u32be(0) === 4283432785,
  calculate: (view) => ({
    height: view.u32be(12),
    width: view.u32be(8)
  })
};

// node_modules/image-size/dist/esm/types/jp2.js
var JP2 = {
  validate(view) {
    if (!view.is(4, "jP  "))
      return false;
    const ftypBox = findBox(view, "ftyp", 0);
    if (!ftypBox)
      return false;
    return view.is(ftypBox.offset + 8, "jp2 ");
  },
  calculate(view) {
    const jp2hBox = findBox(view, "jp2h", 0);
    const ihdrBox = jp2hBox && findBox(view, "ihdr", jp2hBox.offset + 8);
    if (ihdrBox) {
      return {
        height: view.u32be(ihdrBox.offset + 8),
        width: view.u32be(ihdrBox.offset + 12)
      };
    }
    throw new TypeError("Unsupported JPEG 2000 format");
  }
};

// node_modules/image-size/dist/esm/types/exif.js
var EXIF_TAG = {
  ORIENTATION: 274
};
var EXIF_TYPE = {
  BYTE: 1,
  ASCII: 2,
  SHORT: 3,
  LONG: 4,
  RATIONAL: 5
};
var readExif = (view, offset = 0, wanted = Object.values(EXIF_TAG)) => {
  const le = view.is(offset, "II");
  if (!le && !view.is(offset, "MM"))
    return void 0;
  if (offset + 8 > view.byteLength)
    return void 0;
  const ifdOffset = view.getUint32(offset + 4, le);
  if (offset + ifdOffset + 2 > view.byteLength)
    return void 0;
  const entryCount = view.getUint16(offset + ifdOffset, le);
  const firstEntry = offset + ifdOffset + 2;
  if (firstEntry + entryCount * 12 > view.byteLength)
    return void 0;
  const tags = {};
  for (let i = 0; i < entryCount; i++) {
    const entry = firstEntry + i * 12;
    const tag = view.getUint16(entry, le);
    if (!wanted.includes(tag))
      continue;
    const type = view.getUint16(entry + 2, le);
    if (type !== EXIF_TYPE.SHORT && type !== EXIF_TYPE.LONG)
      continue;
    if (view.getUint32(entry + 4, le) !== 1)
      continue;
    const read2 = type === EXIF_TYPE.SHORT ? view.getUint16(entry + 8, le) : view.getUint32(entry + 8, le);
    tags[tag] = read2;
  }
  return { byteOrder: le ? "little-endian" : "big-endian", tags };
};
var readExifOrientation = (view, offset = 0) => readExif(view, offset)?.tags[EXIF_TAG.ORIENTATION];

// node_modules/image-size/dist/esm/types/view.js
var decoder = new TextDecoder();
var View = class _View extends DataView {
  static from(input) {
    return new _View(input.buffer, input.byteOffset, input.length);
  }
  bytes() {
    return new Uint8Array(this.buffer, this.byteOffset, this.byteLength);
  }
  utf8(start = 0, end = this.byteLength) {
    const from = Math.max(0, Math.min(start, this.byteLength));
    const length = Math.max(0, Math.min(end, this.byteLength) - from);
    return decoder.decode(new DataView(this.buffer, this.byteOffset + from, length));
  }
  hex(start = 0, end = this.byteLength) {
    let out = "";
    for (let i = start; i < Math.min(end, this.byteLength); i++) {
      out += this.getUint8(i).toString(16).padStart(2, "0");
    }
    return out;
  }
  is(offset, text) {
    if (offset < 0 || offset + text.length > this.byteLength)
      return false;
    for (let i = 0; i < text.length; i++) {
      if (this.getUint8(offset + i) !== text.charCodeAt(i))
        return false;
    }
    return true;
  }
  u8(offset) {
    return this.getUint8(offset);
  }
  i16le(offset) {
    return this.getInt16(offset, true);
  }
  u16be(offset) {
    return this.getUint16(offset, false);
  }
  u16le(offset) {
    return this.getUint16(offset, true);
  }
  u24le(offset) {
    return this.getUint16(offset, true) + (this.getUint8(offset + 2) << 16);
  }
  i32le(offset) {
    return this.getInt32(offset, true);
  }
  u32be(offset) {
    return this.getUint32(offset, false);
  }
  u32le(offset) {
    return this.getUint32(offset, true);
  }
  u64be(offset) {
    return this.getBigUint64(offset, false);
  }
  u64le(offset) {
    return this.getBigUint64(offset, true);
  }
};

// node_modules/image-size/dist/esm/types/jpg.js
var EXIF_MARKER = "Exif";
var APP1_DATA_SIZE_BYTES = 2;
var EXIF_HEADER_BYTES = 6;
var BIG_ENDIAN_BYTE_ALIGN = 19789;
var LITTLE_ENDIAN_BYTE_ALIGN = 18761;
function validateExifBlock(view, blockOffset, blockLength) {
  const exifBlock = new View(view.buffer, view.byteOffset + blockOffset + APP1_DATA_SIZE_BYTES, blockLength - APP1_DATA_SIZE_BYTES);
  const byteAlign = exifBlock.u16be(EXIF_HEADER_BYTES);
  const isBigEndian = byteAlign === BIG_ENDIAN_BYTE_ALIGN;
  const isLittleEndian = byteAlign === LITTLE_ENDIAN_BYTE_ALIGN;
  if (isBigEndian || isLittleEndian) {
    return readExifOrientation(exifBlock, EXIF_HEADER_BYTES);
  }
}
var JPG = {
  validate: (view) => view.u16be(0) === 65496,
  calculate(view) {
    let offset = 4;
    let orientation;
    let next;
    while (offset < view.byteLength) {
      const blockLength = view.u16be(offset);
      if (offset + blockLength > view.byteLength) {
        throw new TypeError("Invalid JPG, exceeded buffer limits");
      }
      if (offset + blockLength + 9 > view.byteLength) {
        throw new TypeError("Invalid JPG, no size found");
      }
      if (view.u8(offset + blockLength) !== 255) {
        offset += 1;
        continue;
      }
      if (view.is(offset + 2, EXIF_MARKER)) {
        orientation = validateExifBlock(view, offset, blockLength);
      }
      next = view.u8(offset + blockLength + 1);
      if (next === 192 || next === 193 || next === 194) {
        const height = view.u16be(offset + blockLength + 5);
        const width = view.u16be(offset + blockLength + 7);
        if (!orientation) {
          return { height, width };
        }
        return {
          height,
          orientation,
          width
        };
      }
      offset += blockLength + 2;
    }
    throw new TypeError("Invalid JPG, no size found");
  }
};

// node_modules/image-size/dist/esm/utils/bit-reader.js
var BitReader = class {
  input;
  endianness;
  byteOffset = 2;
  bitOffset = 0;
  constructor(input, endianness) {
    this.input = input;
    this.endianness = endianness;
  }
  getBits(length = 1) {
    let result = 0;
    let bitsRead = 0;
    while (bitsRead < length) {
      if (this.byteOffset >= this.input.length) {
        throw new Error("Reached end of input");
      }
      const currentByte = this.input[this.byteOffset];
      const bitsLeft = 8 - this.bitOffset;
      const bitsToRead = Math.min(length - bitsRead, bitsLeft);
      if (this.endianness === "little-endian") {
        const mask = (1 << bitsToRead) - 1;
        const bits = currentByte >> this.bitOffset & mask;
        result |= bits << bitsRead;
      } else {
        const mask = (1 << bitsToRead) - 1 << 8 - this.bitOffset - bitsToRead;
        const bits = (currentByte & mask) >> 8 - this.bitOffset - bitsToRead;
        result = result << bitsToRead | bits;
      }
      bitsRead += bitsToRead;
      this.bitOffset += bitsToRead;
      if (this.bitOffset === 8) {
        this.byteOffset++;
        this.bitOffset = 0;
      }
    }
    return result;
  }
};

// node_modules/image-size/dist/esm/types/jxl-stream.js
function calculateImageDimension(reader, isSmallImage) {
  if (isSmallImage) {
    return 8 * (1 + reader.getBits(5));
  }
  const sizeClass = reader.getBits(2);
  const extraBits = [9, 13, 18, 30][sizeClass];
  return 1 + reader.getBits(extraBits);
}
function calculateImageWidth(reader, isSmallImage, widthMode, height) {
  if (isSmallImage && widthMode === 0) {
    return 8 * (1 + reader.getBits(5));
  }
  if (widthMode === 0) {
    return calculateImageDimension(reader, false);
  }
  const aspectRatios = [1, 1.2, 4 / 3, 1.5, 16 / 9, 5 / 4, 2];
  return Math.floor(height * aspectRatios[widthMode - 1]);
}
var JXLStream = {
  validate: (view) => view.u8(0) === 255 && view.u8(1) === 10,
  calculate(view) {
    const reader = new BitReader(view.bytes(), "little-endian");
    const isSmallImage = reader.getBits(1) === 1;
    const height = calculateImageDimension(reader, isSmallImage);
    const widthMode = reader.getBits(3);
    const width = calculateImageWidth(reader, isSmallImage, widthMode, height);
    return { width, height };
  }
};

// node_modules/image-size/dist/esm/types/jxl.js
function copyRange(view, start, end) {
  return new Uint8Array(view.buffer.slice(view.byteOffset + start, view.byteOffset + end));
}
function extractCodestream(view) {
  const jxlcBox = findBox(view, "jxlc", 0);
  if (jxlcBox) {
    return copyRange(view, jxlcBox.offset + 8, jxlcBox.offset + jxlcBox.size);
  }
  return extractPartialCodestream(view);
}
var CODESTREAM_PREFIX = 16;
function extractPartialCodestream(view) {
  let codestream;
  let position = 0;
  let offset = 0;
  while (offset < view.byteLength) {
    const jxlpBox = findBox(view, "jxlp", offset);
    if (!jxlpBox)
      break;
    if (jxlpBox.size < 12) {
      throw new TypeError("Invalid JXL");
    }
    codestream ??= new Uint8Array(CODESTREAM_PREFIX);
    const byteCount = Math.min(jxlpBox.size - 12, codestream.length - position);
    codestream.set(new Uint8Array(view.buffer, view.byteOffset + jxlpBox.offset + 12, byteCount), position);
    position += byteCount;
    if (position === CODESTREAM_PREFIX)
      break;
    offset = jxlpBox.offset + jxlpBox.size;
  }
  if (!codestream)
    return void 0;
  return codestream.subarray(0, position);
}
var JXL = {
  validate(view) {
    if (!view.is(4, "JXL "))
      return false;
    const ftypBox = findBox(view, "ftyp", 0);
    if (!ftypBox)
      return false;
    return view.is(ftypBox.offset + 8, "jxl ");
  },
  calculate(view) {
    const codestream = extractCodestream(view);
    if (codestream)
      return JXLStream.calculate(View.from(codestream));
    throw new TypeError("Invalid JXL");
  }
};

// node_modules/image-size/dist/esm/types/ktx.js
var KTX = {
  validate: (view) => view.is(1, "KTX 11") || view.is(1, "KTX 20"),
  calculate: (view) => {
    const type = view.u8(5) === 49 ? "ktx" : "ktx2";
    const offset = type === "ktx" ? 36 : 20;
    return {
      height: view.u32le(offset + 4),
      width: view.u32le(offset),
      type
    };
  }
};

// node_modules/image-size/dist/esm/types/png.js
var pngSignature = "PNG\r\n\n";
var pngImageHeaderChunkName = "IHDR";
var pngExifChunkName = "eXIf";
var pngFriedChunkName = "CgBI";
function findExifChunk(view) {
  let offset = 8;
  while (offset + 8 < view.byteLength) {
    const length = view.u32be(offset);
    if (view.is(offset + 4, pngExifChunkName)) {
      return offset + 8;
    }
    if (view.is(offset + 4, "IDAT") || view.is(offset + 4, "IEND")) {
      return void 0;
    }
    offset += 12 + length;
  }
  return void 0;
}
var PNG = {
  validate(view) {
    if (view.is(1, pngSignature)) {
      const validChunkName = view.is(12, pngFriedChunkName) ? view.is(28, pngImageHeaderChunkName) : view.is(12, pngImageHeaderChunkName);
      if (!validChunkName) {
        throw new TypeError("Invalid PNG");
      }
      return true;
    }
    return false;
  },
  calculate(view) {
    if (view.is(12, pngFriedChunkName)) {
      return {
        height: view.u32be(36),
        width: view.u32be(32)
      };
    }
    const exifChunkOffset = findExifChunk(view);
    const orientation = exifChunkOffset ? readExifOrientation(view, exifChunkOffset) : void 0;
    return {
      height: view.u32be(20),
      ...orientation ? { orientation } : {},
      width: view.u32be(16)
    };
  }
};

// node_modules/image-size/dist/esm/types/pnm.js
var PNMTypes = {
  P1: "pbm/ascii",
  P2: "pgm/ascii",
  P3: "ppm/ascii",
  P4: "pbm",
  P5: "pgm",
  P6: "ppm",
  P7: "pam",
  PF: "pfm"
};
var PNM_CODES = new Map(Object.entries(PNMTypes).map(([signature, type]) => [
  signature.charCodeAt(0) * 256 + signature.charCodeAt(1),
  type
]));
var signatureAt = (view) => view.byteLength < 2 ? -1 : view.u8(0) * 256 + view.u8(1);
var PAM_LINE_LIMIT = 16;
var isWhitespace = (byte) => byte === 32 || byte === 9 || byte === 10 || byte === 13;
var isEndOfLine = (byte) => byte === 10 || byte === 13;
var handlers = {
  default: (view) => {
    const tokens = [];
    let token = "";
    let inComment = false;
    for (let i = 2; i < view.byteLength && tokens.length < 2; i++) {
      const byte = view.u8(i);
      if (inComment) {
        inComment = !isEndOfLine(byte);
      } else if (byte === 35) {
        inComment = true;
      } else if (isWhitespace(byte)) {
        if (token) {
          tokens.push(token);
          token = "";
        }
      } else {
        token += String.fromCharCode(byte);
      }
    }
    if (token && tokens.length < 2)
      tokens.push(token);
    if (tokens.length < 2) {
      throw new TypeError("Invalid PNM");
    }
    return {
      width: Number.parseInt(tokens[0], 10),
      height: Number.parseInt(tokens[1], 10)
    };
  },
  pam: (view) => {
    const size = {};
    let line = "";
    let skipLine = false;
    for (let i = 0; i < view.byteLength && !(size.height && size.width); i++) {
      const byte = view.u8(i);
      if (!isEndOfLine(byte)) {
        if (line.length < PAM_LINE_LIMIT) {
          line += String.fromCharCode(byte);
        } else {
          skipLine = true;
        }
        continue;
      }
      if (line && !skipLine) {
        const [key, value] = line.split(" ");
        if (key && value) {
          size[key.toLowerCase()] = Number.parseInt(value, 10);
        }
      }
      line = "";
      skipLine = false;
    }
    if (size.height && size.width) {
      return {
        height: size.height,
        width: size.width
      };
    }
    throw new TypeError("Invalid PAM");
  }
};
var PNM = {
  validate: (view) => PNM_CODES.has(signatureAt(view)),
  calculate(view) {
    const type = PNM_CODES.get(signatureAt(view));
    const handler = type && handlers[type] || handlers.default;
    return handler(view);
  }
};

// node_modules/image-size/dist/esm/types/psd.js
var PSD = {
  validate: (view) => view.is(0, "8BPS"),
  calculate: (view) => ({
    height: view.u32be(14),
    width: view.u32be(18)
  })
};

// node_modules/image-size/dist/esm/types/svg.js
var svgReg = /<svg\s([^>"']|"[^"]*"|'[^']*')*>/;
var extractorRegExps = {
  height: /\sheight=(['"])([^%]+?)\1/,
  root: svgReg,
  viewbox: /\sviewBox=(['"])(.+?)\1/i,
  width: /\swidth=(['"])([^%]+?)\1/
};
var INCH_CM = 2.54;
var units = {
  in: 96,
  cm: 96 / INCH_CM,
  em: 16,
  ex: 8,
  m: 96 / INCH_CM * 100,
  mm: 96 / INCH_CM / 10,
  pc: 96 / 72 / 12,
  pt: 96 / 72,
  px: 1
};
var unitsReg = new RegExp(`^([0-9.]+(?:e\\d+)?)(${Object.keys(units).join("|")})?$`);
function parseLength(len) {
  const m = unitsReg.exec(len);
  if (!m) {
    return void 0;
  }
  const value = Number(m[1]) * (units[m[2]] || 1);
  return Number.isFinite(value) ? Math.round(value) : void 0;
}
function parseViewbox(viewbox) {
  const bounds = viewbox.trim().split(/[\s,]+/);
  return {
    height: parseLength(bounds[3]),
    width: parseLength(bounds[2])
  };
}
function parseAttributes(root) {
  const width = root.match(extractorRegExps.width);
  const height = root.match(extractorRegExps.height);
  const viewbox = root.match(extractorRegExps.viewbox);
  return {
    height: height && parseLength(height[2]),
    viewbox: viewbox && parseViewbox(viewbox[2]),
    width: width && parseLength(width[2])
  };
}
function calculateByDimensions(attrs) {
  return {
    height: attrs.height,
    width: attrs.width
  };
}
function calculateByViewbox(attrs, viewbox) {
  const ratio = viewbox.width / viewbox.height;
  if (attrs.width) {
    return {
      height: Math.floor(attrs.width / ratio),
      width: attrs.width
    };
  }
  if (attrs.height) {
    return {
      height: attrs.height,
      width: Math.floor(attrs.height * ratio)
    };
  }
  return {
    height: viewbox.height,
    width: viewbox.width
  };
}
var SVG = {
  validate: (view) => svgReg.test(view.utf8(0, 1e3)),
  calculate(view) {
    const root = view.utf8().match(extractorRegExps.root);
    if (root) {
      const attrs = parseAttributes(root[0]);
      if (attrs.width && attrs.height) {
        return calculateByDimensions(attrs);
      }
      if (attrs.viewbox) {
        return calculateByViewbox(attrs, attrs.viewbox);
      }
    }
    throw new TypeError("Invalid SVG");
  }
};

// node_modules/image-size/dist/esm/types/tga.js
var TGA = {
  validate(view) {
    return view.u16le(0) === 0 && view.u16le(4) === 0;
  },
  calculate(view) {
    return {
      height: view.u16le(14),
      width: view.u16le(12)
    };
  }
};

// node_modules/image-size/dist/esm/types/tiff.js
var CONSTANTS = {
  TAG: {
    WIDTH: 256,
    HEIGHT: 257,
    COMPRESSION: 259,
    ORIENTATION: 274
  },
  TYPE: {
    SHORT: 3,
    LONG: 4,
    LONG8: 16
  },
  ENTRY_SIZE: {
    STANDARD: 12,
    BIG: 20
  },
  COUNT_SIZE: {
    STANDARD: 2,
    BIG: 8
  }
};
function readTagValue(view, type, offset, le) {
  switch (type) {
    case CONSTANTS.TYPE.SHORT:
      return view.getUint16(offset, le);
    case CONSTANTS.TYPE.LONG:
      return view.getUint32(offset, le);
    case CONSTANTS.TYPE.LONG8: {
      const value = Number(view.getBigUint64(offset, le));
      if (value > Number.MAX_SAFE_INTEGER) {
        throw new TypeError("Invalid Tiff. Value too large");
      }
      return value;
    }
    default:
      return 0;
  }
}
function extractTags(view, startOffset, { isBigEndian, isBigTiff }) {
  const tags = {};
  const entrySize = isBigTiff ? CONSTANTS.ENTRY_SIZE.BIG : CONSTANTS.ENTRY_SIZE.STANDARD;
  const valueOffset = isBigTiff ? 12 : 8;
  const le = !isBigEndian;
  for (let offset = startOffset; offset + entrySize < view.byteLength; offset += entrySize) {
    const code = view.getUint16(offset, le);
    const type = view.getUint16(offset + 2, le);
    const length = isBigTiff ? Number(view.getBigUint64(offset + 4, le)) : view.getUint32(offset + 4, le);
    if (code === 0)
      break;
    if (length === 1 && (type === CONSTANTS.TYPE.SHORT || type === CONSTANTS.TYPE.LONG || isBigTiff && type === CONSTANTS.TYPE.LONG8)) {
      tags[code] = readTagValue(view, type, offset + valueOffset, le);
    }
  }
  return tags;
}
function determineFormat(view) {
  const isBigEndian = view.is(0, "MM");
  const version = view.getUint16(2, !isBigEndian);
  return {
    isBigEndian,
    isBigTiff: version === 43
  };
}
function validateBigTIFFHeader(view, isBigEndian) {
  const le = !isBigEndian;
  const byteSize = view.getUint16(4, le);
  const reserved = view.getUint16(6, le);
  if (byteSize !== 8 || reserved !== 0) {
    throw new TypeError("Invalid BigTIFF header");
  }
}
var signatures = /* @__PURE__ */ new Set([
  1229531648,
  1296891946,
  1229531904,
  1296891947
]);
var TIFF = {
  validate: (view) => signatures.has(view.u32be(0)),
  calculate(view) {
    const format = determineFormat(view);
    if (format.isBigTiff) {
      validateBigTIFFHeader(view, format.isBigEndian);
    }
    const entryCountSize = format.isBigTiff ? CONSTANTS.COUNT_SIZE.BIG : CONSTANTS.COUNT_SIZE.STANDARD;
    const le = !format.isBigEndian;
    const ifdOffset = format.isBigTiff ? Number(view.getBigUint64(8, le)) : view.getUint32(4, le);
    const tags = extractTags(view, ifdOffset + entryCountSize, format);
    const info = {
      height: tags[CONSTANTS.TAG.HEIGHT],
      width: tags[CONSTANTS.TAG.WIDTH],
      type: format.isBigTiff ? "bigtiff" : "tiff"
    };
    if (tags[CONSTANTS.TAG.COMPRESSION]) {
      info.compression = tags[CONSTANTS.TAG.COMPRESSION];
    }
    if (tags[CONSTANTS.TAG.ORIENTATION]) {
      info.orientation = tags[CONSTANTS.TAG.ORIENTATION];
    }
    if (!info.width || !info.height) {
      throw new TypeError("Invalid Tiff. Missing tags");
    }
    return info;
  }
};

// node_modules/image-size/dist/esm/types/webp.js
function calculateExtended(view) {
  return {
    height: 1 + view.u24le(27),
    width: 1 + view.u24le(24)
  };
}
function calculateLossless(view) {
  return {
    height: 1 + ((view.u8(24) & 15) << 10 | view.u8(23) << 2 | (view.u8(22) & 192) >> 6),
    width: 1 + ((view.u8(22) & 63) << 8 | view.u8(21))
  };
}
function calculateLossy(view) {
  return {
    height: view.i16le(28) & 16383,
    width: view.i16le(26) & 16383
  };
}
var WEBP = {
  validate(view) {
    return view.is(0, "RIFF") && view.is(8, "WEBP") && view.is(12, "VP8");
  },
  calculate(view) {
    if (view.is(12, "VP8X")) {
      const extendedHeader = view.u8(20);
      const validStart = (extendedHeader & 192) === 0;
      const validEnd = (extendedHeader & 1) === 0;
      if (validStart && validEnd) {
        return calculateExtended(view);
      }
      throw new TypeError("Invalid WebP");
    }
    if (view.is(12, "VP8 ") && view.u8(20) !== 47) {
      return calculateLossy(view);
    }
    const signature = view.u8(23) !== 157 || view.u8(24) !== 1 || view.u8(25) !== 42;
    if (view.is(12, "VP8L") && signature) {
      return calculateLossless(view);
    }
    throw new TypeError("Invalid WebP");
  }
};

// node_modules/image-size/dist/esm/types/index.js
var typeHandlers = /* @__PURE__ */ new Map([
  ["bmp", BMP],
  ["cur", CUR],
  ["dds", DDS],
  ["gif", GIF],
  ["heif", HEIF],
  ["icns", ICNS],
  ["ico", ICO],
  ["j2c", J2C],
  ["jp2", JP2],
  ["jpg", JPG],
  ["jxl", JXL],
  ["jxl-stream", JXLStream],
  ["ktx", KTX],
  ["png", PNG],
  ["pnm", PNM],
  ["psd", PSD],
  ["svg", SVG],
  ["tga", TGA],
  ["tiff", TIFF],
  ["webp", WEBP]
]);
var types = Array.from(typeHandlers.keys());

// node_modules/image-size/dist/esm/detector.js
var firstBytes = /* @__PURE__ */ new Map([
  [0, ["cur", "heif", "ico", "jp2", "jxl", "tga"]],
  [56, ["psd"]],
  [60, ["svg"]],
  [66, ["bmp"]],
  [68, ["dds"]],
  [71, ["gif"]],
  [73, ["tiff"]],
  [77, ["tiff"]],
  [80, ["pnm"]],
  [82, ["webp"]],
  [105, ["icns"]],
  [137, ["png"]],
  [171, ["ktx"]],
  [255, ["j2c", "jpg", "jxl-stream"]]
]);
function detector(view) {
  const byte = view.byteLength > 0 ? view.u8(0) : -1;
  const candidates = firstBytes.get(byte);
  const predicate = (type) => {
    try {
      return !!typeHandlers.get(type)?.validate(view);
    } catch (err) {
      if (err instanceof RangeError)
        return false;
      throw err;
    }
  };
  return candidates?.find(predicate) || types.find(predicate);
}

// node_modules/image-size/dist/esm/lookup.js
var globalOptions = {
  disabledTypes: []
};
function imageSize(input) {
  const view = View.from(input);
  const type = detector(view);
  if (typeof type !== "undefined") {
    if (globalOptions.disabledTypes.indexOf(type) > -1) {
      throw new TypeError(`disabled file type: ${type}`);
    }
    let size;
    try {
      size = typeHandlers.get(type)?.calculate(view);
    } catch (err) {
      if (!(err instanceof RangeError))
        throw err;
      throw new TypeError(`Invalid ${type}, input is truncated`);
    }
    if (size !== void 0) {
      size.type = size.type ?? type;
      if (size.images && size.images.length > 1) {
        const largestImage = size.images.reduce((largest, current) => {
          return current.width * current.height > largest.width * largest.height ? current : largest;
        }, size.images[0]);
        size.width = largestImage.width;
        size.height = largestImage.height;
      }
      return size;
    }
  }
  throw new TypeError(`unsupported file type: ${type}`);
}

// node_modules/ktx-parse/dist/index.mjs
function createDefaultContainer() {
  return {
    vkFormat: 0,
    typeSize: 1,
    pixelWidth: 0,
    pixelHeight: 0,
    pixelDepth: 0,
    layerCount: 0,
    faceCount: 1,
    levelCount: 0,
    supercompressionScheme: 0,
    levels: [],
    dataFormatDescriptor: [{
      vendorId: 0,
      descriptorType: 0,
      versionNumber: 2,
      colorModel: 0,
      colorPrimaries: 1,
      transferFunction: 2,
      flags: 0,
      texelBlockDimension: [
        0,
        0,
        0,
        0
      ],
      bytesPlane: [
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
      ],
      samples: []
    }],
    keyValue: {},
    globalData: null
  };
}
var BufferReader = class {
  _dataView;
  _littleEndian;
  _offset;
  constructor(data, byteOffset, byteLength, littleEndian) {
    this._dataView = new DataView(data.buffer, data.byteOffset + byteOffset, byteLength);
    this._littleEndian = littleEndian;
    this._offset = 0;
  }
  _nextUint8() {
    const value = this._dataView.getUint8(this._offset);
    this._offset += 1;
    return value;
  }
  _nextUint16() {
    const value = this._dataView.getUint16(this._offset, this._littleEndian);
    this._offset += 2;
    return value;
  }
  _nextUint32() {
    const value = this._dataView.getUint32(this._offset, this._littleEndian);
    this._offset += 4;
    return value;
  }
  _nextUint64() {
    const value = this._dataView.getUint32(this._offset, this._littleEndian) + 2 ** 32 * this._dataView.getUint32(this._offset + 4, this._littleEndian);
    this._offset += 8;
    return value;
  }
  _nextInt32() {
    const value = this._dataView.getInt32(this._offset, this._littleEndian);
    this._offset += 4;
    return value;
  }
  _nextUint8Array(len) {
    const value = new Uint8Array(this._dataView.buffer, this._dataView.byteOffset + this._offset, len);
    this._offset += len;
    return value;
  }
  _skip(bytes) {
    this._offset += bytes;
    return this;
  }
  _scan(maxByteLength, term = 0) {
    const byteOffset = this._offset;
    let byteLength = 0;
    while (this._dataView.getUint8(this._offset) !== term && byteLength < maxByteLength) {
      byteLength++;
      this._offset++;
    }
    if (byteLength < maxByteLength) this._offset++;
    return new Uint8Array(this._dataView.buffer, this._dataView.byteOffset + byteOffset, byteLength);
  }
};
var NUL = new Uint8Array([0]);
var KTX2_ID = [
  171,
  75,
  84,
  88,
  32,
  50,
  48,
  187,
  13,
  10,
  26,
  10
];
function decodeText(buffer) {
  return new TextDecoder().decode(buffer);
}
function read(data) {
  const bytes = data;
  const id = new Uint8Array(bytes.buffer, bytes.byteOffset, KTX2_ID.length);
  if (id[0] !== KTX2_ID[0] || id[1] !== KTX2_ID[1] || id[2] !== KTX2_ID[2] || id[3] !== KTX2_ID[3] || id[4] !== KTX2_ID[4] || id[5] !== KTX2_ID[5] || id[6] !== KTX2_ID[6] || id[7] !== KTX2_ID[7] || id[8] !== KTX2_ID[8] || id[9] !== KTX2_ID[9] || id[10] !== KTX2_ID[10] || id[11] !== KTX2_ID[11]) throw new Error("Missing KTX 2.0 identifier.");
  const container = createDefaultContainer();
  const headerByteLength = 17 * Uint32Array.BYTES_PER_ELEMENT;
  const headerReader = new BufferReader(bytes, KTX2_ID.length, headerByteLength, true);
  container.vkFormat = headerReader._nextUint32();
  container.typeSize = headerReader._nextUint32();
  container.pixelWidth = headerReader._nextUint32();
  container.pixelHeight = headerReader._nextUint32();
  container.pixelDepth = headerReader._nextUint32();
  container.layerCount = headerReader._nextUint32();
  container.faceCount = headerReader._nextUint32();
  container.levelCount = headerReader._nextUint32();
  container.supercompressionScheme = headerReader._nextUint32();
  const dfdByteOffset = headerReader._nextUint32();
  const dfdByteLength = headerReader._nextUint32();
  const kvdByteOffset = headerReader._nextUint32();
  const kvdByteLength = headerReader._nextUint32();
  const sgdByteOffset = headerReader._nextUint64();
  const sgdByteLength = headerReader._nextUint64();
  const levelByteLength = Math.max(container.levelCount, 1) * 3 * 8;
  const levelReader = new BufferReader(bytes, KTX2_ID.length + headerByteLength, levelByteLength, true);
  for (let i = 0, il = Math.max(container.levelCount, 1); i < il; i++) container.levels.push({
    levelData: new Uint8Array(bytes.buffer, bytes.byteOffset + levelReader._nextUint64(), levelReader._nextUint64()),
    uncompressedByteLength: levelReader._nextUint64()
  });
  const dfdReader = new BufferReader(bytes, dfdByteOffset, dfdByteLength, true);
  dfdReader._skip(4);
  const vendorId = dfdReader._nextUint16();
  const descriptorType = dfdReader._nextUint16();
  const versionNumber = dfdReader._nextUint16();
  const descriptorBlockSize = dfdReader._nextUint16();
  const dfd = {
    vendorId,
    descriptorType,
    versionNumber,
    colorModel: dfdReader._nextUint8(),
    colorPrimaries: dfdReader._nextUint8(),
    transferFunction: dfdReader._nextUint8(),
    flags: dfdReader._nextUint8(),
    texelBlockDimension: [
      dfdReader._nextUint8(),
      dfdReader._nextUint8(),
      dfdReader._nextUint8(),
      dfdReader._nextUint8()
    ],
    bytesPlane: [
      dfdReader._nextUint8(),
      dfdReader._nextUint8(),
      dfdReader._nextUint8(),
      dfdReader._nextUint8(),
      dfdReader._nextUint8(),
      dfdReader._nextUint8(),
      dfdReader._nextUint8(),
      dfdReader._nextUint8()
    ],
    samples: []
  };
  const numSamples = (descriptorBlockSize / 4 - 6) / 4;
  for (let i = 0; i < numSamples; i++) {
    const sample = {
      bitOffset: dfdReader._nextUint16(),
      bitLength: dfdReader._nextUint8(),
      channelType: dfdReader._nextUint8(),
      samplePosition: [
        dfdReader._nextUint8(),
        dfdReader._nextUint8(),
        dfdReader._nextUint8(),
        dfdReader._nextUint8()
      ],
      sampleLower: Number.NEGATIVE_INFINITY,
      sampleUpper: Number.POSITIVE_INFINITY
    };
    if (sample.channelType & 64) {
      sample.sampleLower = dfdReader._nextInt32();
      sample.sampleUpper = dfdReader._nextInt32();
    } else {
      sample.sampleLower = dfdReader._nextUint32();
      sample.sampleUpper = dfdReader._nextUint32();
    }
    dfd.samples[i] = sample;
  }
  container.dataFormatDescriptor.length = 0;
  container.dataFormatDescriptor.push(dfd);
  const kvdReader = new BufferReader(bytes, kvdByteOffset, kvdByteLength, true);
  while (kvdReader._offset < kvdByteLength) {
    const keyValueByteLength = kvdReader._nextUint32();
    const keyData = kvdReader._scan(keyValueByteLength);
    const key = decodeText(keyData);
    container.keyValue[key] = kvdReader._nextUint8Array(keyValueByteLength - keyData.byteLength - 1);
    if (key.match(/^ktx/i)) {
      const text = decodeText(container.keyValue[key]);
      container.keyValue[key] = text.substring(0, text.lastIndexOf("\0"));
    }
    const kvPadding = keyValueByteLength % 4 ? 4 - keyValueByteLength % 4 : 0;
    kvdReader._skip(kvPadding);
  }
  if (sgdByteLength <= 0) return container;
  const sgdReader = new BufferReader(bytes, sgdByteOffset, sgdByteLength, true);
  const endpointCount = sgdReader._nextUint16();
  const selectorCount = sgdReader._nextUint16();
  const endpointsByteLength = sgdReader._nextUint32();
  const selectorsByteLength = sgdReader._nextUint32();
  const tablesByteLength = sgdReader._nextUint32();
  const extendedByteLength = sgdReader._nextUint32();
  const imageDescs = [];
  for (let i = 0, il = Math.max(container.levelCount, 1); i < il; i++) imageDescs.push({
    imageFlags: sgdReader._nextUint32(),
    rgbSliceByteOffset: sgdReader._nextUint32(),
    rgbSliceByteLength: sgdReader._nextUint32(),
    alphaSliceByteOffset: sgdReader._nextUint32(),
    alphaSliceByteLength: sgdReader._nextUint32()
  });
  const endpointsByteOffset = sgdByteOffset + sgdReader._offset;
  const selectorsByteOffset = endpointsByteOffset + endpointsByteLength;
  const tablesByteOffset = selectorsByteOffset + selectorsByteLength;
  const extendedByteOffset = tablesByteOffset + tablesByteLength;
  container.globalData = {
    endpointCount,
    selectorCount,
    imageDescs,
    endpointsData: new Uint8Array(bytes.buffer, bytes.byteOffset + endpointsByteOffset, endpointsByteLength),
    selectorsData: new Uint8Array(bytes.buffer, bytes.byteOffset + selectorsByteOffset, selectorsByteLength),
    tablesData: new Uint8Array(bytes.buffer, bytes.byteOffset + tablesByteOffset, tablesByteLength),
    extendedData: new Uint8Array(bytes.buffer, bytes.byteOffset + extendedByteOffset, extendedByteLength)
  };
  return container;
}

// src/parsers/texture.ts
var KHR_DF_MODEL_UASTC = 166;
var VK_FORMAT_SPECS = {
  // Uncompressed formats
  37: { name: "R8G8B8A8_UNORM", blockW: 1, blockH: 1, bytesPerBlock: 4 },
  43: { name: "R8G8B8A8_SRGB", blockW: 1, blockH: 1, bytesPerBlock: 4 },
  97: { name: "R16G16B16A16_SFLOAT", blockW: 1, blockH: 1, bytesPerBlock: 8 },
  109: { name: "R32G32B32A32_SFLOAT", blockW: 1, blockH: 1, bytesPerBlock: 16 },
  // BCn formats
  131: { name: "BC1_RGB_UNORM", blockW: 4, blockH: 4, bytesPerBlock: 8 },
  132: { name: "BC1_RGB_SRGB", blockW: 4, blockH: 4, bytesPerBlock: 8 },
  133: { name: "BC1_RGBA_UNORM", blockW: 4, blockH: 4, bytesPerBlock: 8 },
  134: { name: "BC1_RGBA_SRGB", blockW: 4, blockH: 4, bytesPerBlock: 8 },
  137: { name: "BC3_UNORM", blockW: 4, blockH: 4, bytesPerBlock: 16 },
  138: { name: "BC3_SRGB", blockW: 4, blockH: 4, bytesPerBlock: 16 },
  139: { name: "BC4_UNORM", blockW: 4, blockH: 4, bytesPerBlock: 8 },
  141: { name: "BC5_UNORM", blockW: 4, blockH: 4, bytesPerBlock: 16 },
  145: { name: "BC7_UNORM", blockW: 4, blockH: 4, bytesPerBlock: 16 },
  146: { name: "BC7_SRGB", blockW: 4, blockH: 4, bytesPerBlock: 16 },
  // ETC2 formats
  147: { name: "ETC2_R8G8B8_UNORM", blockW: 4, blockH: 4, bytesPerBlock: 8 },
  148: { name: "ETC2_R8G8B8_SRGB", blockW: 4, blockH: 4, bytesPerBlock: 8 },
  149: { name: "ETC2_R8G8B8A1_UNORM", blockW: 4, blockH: 4, bytesPerBlock: 8 },
  150: { name: "ETC2_R8G8B8A1_SRGB", blockW: 4, blockH: 4, bytesPerBlock: 8 },
  151: { name: "ETC2_R8G8B8A8_UNORM", blockW: 4, blockH: 4, bytesPerBlock: 16 },
  152: { name: "ETC2_R8G8B8A8_SRGB", blockW: 4, blockH: 4, bytesPerBlock: 16 },
  // ASTC formats
  157: { name: "ASTC_4x4_UNORM", blockW: 4, blockH: 4, bytesPerBlock: 16 },
  158: { name: "ASTC_4x4_SRGB", blockW: 4, blockH: 4, bytesPerBlock: 16 },
  161: { name: "ASTC_5x5_UNORM", blockW: 5, blockH: 5, bytesPerBlock: 16 },
  162: { name: "ASTC_5x5_SRGB", blockW: 5, blockH: 5, bytesPerBlock: 16 },
  165: { name: "ASTC_6x6_UNORM", blockW: 6, blockH: 6, bytesPerBlock: 16 },
  166: { name: "ASTC_6x6_SRGB", blockW: 6, blockH: 6, bytesPerBlock: 16 },
  171: { name: "ASTC_8x8_UNORM", blockW: 8, blockH: 8, bytesPerBlock: 16 },
  172: { name: "ASTC_8x8_SRGB", blockW: 8, blockH: 8, bytesPerBlock: 16 }
};
var NON_GPU_ICON_PATTERNS = [
  /(^|\/)favicon[^/]*$/i,
  /(^|\/)apple-touch-icon[^/]*$/i,
  /(^|\/)android-chrome[^/]*$/i,
  /(^|\/)mstile[^/]*$/i,
  /(^|\/)(og|open-graph|twitter)[-_][^/]*$/i,
  /(^|\/)(pwa|maskable|manifest)[-_]?icon[^/]*$/i,
  /(^|\/)icon[-_]?(16|32|48|64|72|96|120|128|144|152|180|192|384|512)[^/]*$/i
];
function isNonGpuWebIcon(relPath, extraPatterns) {
  const normalized = relPath.replace(/\\/g, "/");
  if (NON_GPU_ICON_PATTERNS.some((re) => re.test(normalized))) {
    return true;
  }
  if (extraPatterns?.length) {
    const lower = normalized.toLowerCase();
    for (const pat of extraPatterns) {
      if (pat && lower.includes(pat.toLowerCase())) {
        return true;
      }
    }
  }
  return false;
}
function fullMipLevelCount(width, height) {
  const maxDim = Math.max(1, width, height);
  return Math.floor(Math.log2(maxDim)) + 1;
}
function calcUncompressedVramBytes(width, height, bytesPerPixel = 4, withMipmaps = true, faces = 1, layers = 1) {
  const w0 = Math.max(1, width);
  const h0 = Math.max(1, height);
  const levels = withMipmaps ? fullMipLevelCount(w0, h0) : 1;
  let total = 0;
  for (let i = 0; i < levels; i++) {
    const wi = Math.max(1, w0 >> i);
    const hi = Math.max(1, h0 >> i);
    total += wi * hi * bytesPerPixel;
  }
  return {
    bytes: total * Math.max(1, faces) * Math.max(1, layers),
    mipLevels: levels
  };
}
function calcBlockCompressedVramBytes(width, height, blockW, blockH, bytesPerBlock, mipLevels, faces = 1, layers = 1) {
  const w0 = Math.max(1, width);
  const h0 = Math.max(1, height);
  const levels = mipLevels > 0 ? mipLevels : fullMipLevelCount(w0, h0);
  let total = 0;
  for (let i = 0; i < levels; i++) {
    const wi = Math.max(1, w0 >> i);
    const hi = Math.max(1, h0 >> i);
    const blocksX = Math.ceil(wi / blockW);
    const blocksY = Math.ceil(hi / blockH);
    total += blocksX * blocksY * bytesPerBlock;
  }
  return total * Math.max(1, faces) * Math.max(1, layers);
}
function parseHdrDimensions(buf) {
  const maxHeaderBytes = Math.min(buf.byteLength, 4096);
  const headerText = Buffer.from(buf.subarray(0, maxHeaderBytes)).toString("ascii");
  if (!headerText.startsWith("#?RADIANCE") && !headerText.startsWith("#?RGBE")) {
    return null;
  }
  const match = headerText.match(/(?:^|\r?\n)\s*([-+])([XY])\s+(\d+)\s+([-+])([XY])\s+(\d+)\s*(?:\r?\n|$)/);
  if (!match) return null;
  const axis1 = match[2];
  const val1 = Number(match[3]);
  const axis2 = match[5];
  const val2 = Number(match[6]);
  if (!Number.isFinite(val1) || !Number.isFinite(val2) || val1 <= 0 || val2 <= 0) {
    return null;
  }
  if (axis1 === "Y" && axis2 === "X") return { width: val2, height: val1 };
  if (axis1 === "X" && axis2 === "Y") return { width: val1, height: val2 };
  return null;
}
function parseExrDimensions(buf) {
  if (buf.byteLength < 20) return null;
  if (buf[0] !== 118 || buf[1] !== 47 || buf[2] !== 49 || buf[3] !== 1) {
    return null;
  }
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let offset = 8;
  const limit = Math.min(buf.byteLength, 65536);
  const readCString = () => {
    const start = offset;
    while (offset < limit && buf[offset] !== 0) offset++;
    if (offset >= limit) return null;
    const str = Buffer.from(buf.subarray(start, offset)).toString("ascii");
    offset++;
    return str;
  };
  while (offset < limit) {
    if (buf[offset] === 0) break;
    const attrName = readCString();
    if (!attrName) break;
    const attrType = readCString();
    if (!attrType) break;
    if (offset + 4 > limit) break;
    const attrSize = view.getInt32(offset, true);
    offset += 4;
    if (attrSize < 0 || offset + attrSize > buf.byteLength) break;
    if (attrName === "dataWindow" && attrType === "box2i" && attrSize === 16) {
      const xMin = view.getInt32(offset, true);
      const yMin = view.getInt32(offset + 4, true);
      const xMax = view.getInt32(offset + 8, true);
      const yMax = view.getInt32(offset + 12, true);
      const width = xMax - xMin + 1;
      const height = yMax - yMin + 1;
      if (width > 0 && height > 0) return { width, height };
      return null;
    }
    offset += attrSize;
  }
  return null;
}
function detectPngAlpha(buf) {
  if (buf.byteLength >= 26 && buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71) {
    const colorType = buf[25];
    if (colorType === 4 || colorType === 6) return true;
    if (colorType === 0 || colorType === 2 || colorType === 3) {
      const slice = Buffer.from(buf.subarray(0, Math.min(buf.byteLength, 4096)));
      return slice.includes("tRNS");
    }
  }
  return void 0;
}
function isKtx2Buffer(buf) {
  return buf.byteLength >= 12 && buf[0] === 171 && buf[1] === 75 && buf[2] === 84 && buf[3] === 88 && buf[4] === 32 && buf[5] === 50 && buf[6] === 48 && buf[7] === 187;
}
function analyzeTextureBuffer(input) {
  const { buf, name, sourcePath, embeddedIn } = input;
  const ext = (input.ext ?? "").toLowerCase().replace(/^\./, "");
  const slot = input.slot ?? (ext === "hdr" || ext === "exr" ? "environment" : "standalone");
  const sha256 = input.computeHash ? createHash("sha256").update(buf).digest("hex") : void 0;
  if (ext === "ktx2" || isKtx2Buffer(buf)) {
    try {
      const container = read(buf);
      const width = container.pixelWidth;
      const height = Math.max(1, container.pixelHeight);
      const faces = Math.max(1, container.faceCount || 1);
      const layers = Math.max(1, container.layerCount || 1);
      const mipLevels = container.levelCount === 0 ? fullMipLevelCount(width, height) : Math.max(container.levelCount, container.levels.length);
      if (container.vkFormat !== 0) {
        const spec = VK_FORMAT_SPECS[container.vkFormat] ?? {
          name: `VK_${container.vkFormat}`,
          blockW: 4,
          blockH: 4,
          bytesPerBlock: 16
        };
        const bpp2 = spec.bytesPerBlock * 8 / (spec.blockW * spec.blockH);
        const estVramBytes2 = calcBlockCompressedVramBytes(
          width,
          height,
          spec.blockW,
          spec.blockH,
          spec.bytesPerBlock,
          mipLevels,
          faces,
          layers
        );
        return {
          name,
          sourcePath,
          embeddedIn,
          slot,
          format: "ktx2",
          compression: "ktx2-vkformat",
          width,
          height,
          mipLevels,
          faces,
          layers,
          diskBytes: buf.byteLength,
          estVramBytes: estVramBytes2,
          vramBpp: Number(bpp2.toFixed(2)),
          vramFormula: `KTX2 ${spec.name} (${bpp2.toFixed(1)} bpp, ${mipLevels} mips)`,
          sha256
        };
      }
      const dfd = container.dataFormatDescriptor[0];
      const colorModel = dfd?.colorModel;
      const sampleCount = dfd?.samples?.length ?? 1;
      const hasAlpha = sampleCount > 1;
      if (colorModel === KHR_DF_MODEL_UASTC || container.supercompressionScheme === 2) {
        const estVramBytes2 = calcBlockCompressedVramBytes(
          width,
          height,
          4,
          4,
          16,
          mipLevels,
          faces,
          layers
        );
        const fallbackRgba2 = calcUncompressedVramBytes(width, height, 4, mipLevels > 1, faces, layers).bytes;
        return {
          name,
          sourcePath,
          embeddedIn,
          slot,
          format: "ktx2",
          compression: "ktx2-uastc",
          width,
          height,
          mipLevels,
          faces,
          layers,
          hasAlpha,
          diskBytes: buf.byteLength,
          estVramBytes: estVramBytes2,
          estFallbackVramBytes: fallbackRgba2,
          vramBpp: 8,
          vramFormula: `KTX2 UASTC -> ASTC4x4/BC7 (8 bpp, ${mipLevels} mips; RGBA8 fallback ${Math.round(fallbackRgba2 / 1048576)}MB)`,
          sha256
        };
      }
      const bytesPerBlock = hasAlpha ? 16 : 8;
      const bpp = hasAlpha ? 8 : 4;
      const estVramBytes = calcBlockCompressedVramBytes(
        width,
        height,
        4,
        4,
        bytesPerBlock,
        mipLevels,
        faces,
        layers
      );
      const fallbackRgba = calcUncompressedVramBytes(width, height, 4, mipLevels > 1, faces, layers).bytes;
      return {
        name,
        sourcePath,
        embeddedIn,
        slot,
        format: "ktx2",
        compression: "ktx2-etc1s",
        width,
        height,
        mipLevels,
        faces,
        layers,
        hasAlpha,
        diskBytes: buf.byteLength,
        estVramBytes,
        estFallbackVramBytes: fallbackRgba,
        vramBpp: bpp,
        vramFormula: hasAlpha ? `KTX2 ETC1S+alpha -> ETC2_RGBA/BC7/ASTC4x4 (8 bpp, ${mipLevels} mips)` : `KTX2 ETC1S -> ETC2/BC1 (4 bpp mobile; up to 8 bpp BC7 desktop, ${mipLevels} mips)`,
        sha256
      };
    } catch {
      return null;
    }
  }
  if (ext === "hdr") {
    const dims = parseHdrDimensions(buf);
    if (!dims) return null;
    const { bytes } = calcUncompressedVramBytes(dims.width, dims.height, 8, false);
    return {
      name,
      sourcePath,
      embeddedIn,
      slot: "environment",
      format: "hdr",
      compression: "hdr-float",
      width: dims.width,
      height: dims.height,
      mipLevels: 1,
      faces: 1,
      layers: 1,
      diskBytes: buf.byteLength,
      estVramBytes: bytes,
      vramBpp: 64,
      vramFormula: "RGBA16F HalfFloat base (64 bpp; +PMREM overhead if envMap)",
      sha256
    };
  }
  if (ext === "exr") {
    const dims = parseExrDimensions(buf);
    if (!dims) return null;
    const { bytes } = calcUncompressedVramBytes(dims.width, dims.height, 8, false);
    return {
      name,
      sourcePath,
      embeddedIn,
      slot: "environment",
      format: "exr",
      compression: "hdr-float",
      width: dims.width,
      height: dims.height,
      mipLevels: 1,
      faces: 1,
      layers: 1,
      diskBytes: buf.byteLength,
      estVramBytes: bytes,
      vramBpp: 64,
      vramFormula: "RGBA16F HalfFloat base (64 bpp; +PMREM overhead if envMap)",
      sha256
    };
  }
  try {
    const dim = imageSize(buf);
    if (!dim.width || !dim.height) return null;
    if (dim.type === "svg") return null;
    const useMips = input.withMipmaps !== false;
    const { bytes, mipLevels } = calcUncompressedVramBytes(dim.width, dim.height, 4, useMips);
    const fmt = (dim.type ?? ext) || "image";
    const hasAlpha = fmt === "png" ? detectPngAlpha(buf) : fmt === "jpg" || fmt === "jpeg" ? false : void 0;
    return {
      name,
      sourcePath,
      embeddedIn,
      slot,
      format: fmt,
      compression: "uncompressed",
      width: dim.width,
      height: dim.height,
      mipLevels,
      faces: 1,
      layers: 1,
      hasAlpha,
      diskBytes: buf.byteLength,
      estVramBytes: bytes,
      vramBpp: 32,
      vramFormula: useMips ? `RGBA8 + ${mipLevels} mips (32 bpp \xD7 ~1.333)` : "RGBA8 base only (32 bpp, no mipmaps)",
      sha256
    };
  } catch {
    return null;
  }
}

// src/rules/prescriptions.ts
var SEVERITY_RANK = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1
};
function needsUastc(tex) {
  return tex.slot === "normal" || tex.slot === "metallicRoughness" || tex.slot === "occlusion" || tex.hasAlpha === true;
}
function slotToGltfTransformPattern(slot) {
  switch (slot) {
    case "baseColor":
      return "baseColorTexture";
    case "normal":
      return "normalTexture";
    case "metallicRoughness":
      return "metallicRoughnessTexture";
    case "occlusion":
      return "occlusionTexture";
    case "emissive":
      return "emissiveTexture";
    default:
      return null;
  }
}
function shellQuote(p) {
  if (/^[a-zA-Z0-9._/\-:]+$/.test(p)) return p;
  return `'${p.replace(/'/g, "'\\''")}'`;
}
function resolveSourceTarget(relPath, sourceRoot) {
  if (!sourceRoot) return relPath;
  const cleanRoot = sourceRoot.replace(/\/+$/, "");
  return `${cleanRoot}/${relPath.replace(/^\/+/, "")}`;
}
function formatSlotsGlob(slots) {
  const unique = Array.from(new Set(slots)).sort();
  if (unique.length === 1) return unique[0];
  return `{${unique.join(",")}}`;
}
function generatePrescriptions(assets, textures, htmlFindings, network, maxTextureDimension = 2048, remoteAssets = [], sourceRoot) {
  const prescriptions = [];
  let seq = 1;
  const nextId = () => `RX-${String(seq++).padStart(2, "0")}`;
  for (const asset of assets) {
    if (!asset.glb) continue;
    const glb = asset.glb;
    const srcPath = resolveSourceTarget(asset.path, sourceRoot);
    const outPath = srcPath.replace(/\.(glb|gltf)$/i, ".opt.glb");
    const srcQ = shellQuote(srcPath);
    const outQ = shellQuote(outPath);
    let needsResize = false;
    const uastcSlots = /* @__PURE__ */ new Set();
    const etc1sSlots = /* @__PURE__ */ new Set();
    let hasUnknownUastc = false;
    let hasUnknownEtc1s = false;
    let totalSaveVram = 0;
    let totalSaveTransfer = 0;
    let worstTexVram = 0;
    const texHighlights = [];
    for (const tex of glb.embeddedTextures) {
      if (tex.compression !== "uncompressed") continue;
      const maxDim = Math.max(tex.width, tex.height);
      const isOversized = maxDim > maxTextureDimension;
      const isHeavy = tex.estVramBytes >= 4 * MB;
      if (!isOversized && !isHeavy) continue;
      if (isOversized) needsResize = true;
      if (tex.estVramBytes > worstTexVram) worstTexVram = tex.estVramBytes;
      const uastc = needsUastc(tex);
      const scale = isOversized ? maxTextureDimension / maxDim : 1;
      const newW = Math.max(4, Math.round(tex.width * scale));
      const newH = Math.max(4, Math.round(tex.height * scale));
      const targetVram = calcBlockCompressedVramBytes(
        newW,
        newH,
        4,
        4,
        uastc ? 16 : 8,
        fullMipLevelCount(newW, newH)
      );
      totalSaveVram += Math.max(0, tex.estVramBytes - targetVram);
      const transferFactor = isOversized ? 0.55 : tex.format === "png" ? uastc ? 0.35 : 0.65 : uastc ? 0 : 0.2;
      totalSaveTransfer += Math.round(tex.diskBytes * transferFactor);
      const gltfSlot = slotToGltfTransformPattern(tex.slot);
      if (uastc) {
        if (gltfSlot) uastcSlots.add(gltfSlot);
        else hasUnknownUastc = true;
      } else {
        if (gltfSlot) etc1sSlots.add(gltfSlot);
        else hasUnknownEtc1s = true;
      }
      if (texHighlights.length < 3) {
        texHighlights.push(
          `${tex.name} (${tex.width}x${tex.height} ${tex.format.toUpperCase()} -> ${formatBytes(tex.estVramBytes)} VRAM)`
        );
      }
    }
    const needsMeshopt = !glb.hasDraco && !glb.hasMeshopt && glb.geometryDiskBytes >= 500 * KB;
    const needsAnimOpt = !glb.hasMeshopt && glb.animationDiskBytes >= 500 * KB;
    if (needsMeshopt) {
      totalSaveTransfer += Math.round(glb.geometryDiskBytes * 0.65);
    }
    if (needsAnimOpt) {
      const scaleBr = asset.diskBytes > 0 ? asset.brotliBytes / asset.diskBytes : 1;
      totalSaveTransfer += Math.round(glb.animationDiskBytes * scaleBr * 0.5);
    }
    const hasTextureWork = needsResize || uastcSlots.size > 0 || etc1sSlots.size > 0 || hasUnknownUastc || hasUnknownEtc1s;
    if (!hasTextureWork && !needsMeshopt && !needsAnimOpt) continue;
    const steps = [];
    const prerequisites = [];
    const slotsUsed = [];
    const ioArgs = () => steps.length === 0 ? `${srcQ} ${outQ}` : `${outQ} ${outQ}`;
    if (needsResize) {
      steps.push(
        `npx @gltf-transform/cli resize ${ioArgs()} --width ${maxTextureDimension} --height ${maxTextureDimension}`
      );
    }
    const hasBothKtxModes = (uastcSlots.size > 0 || hasUnknownUastc) && (etc1sSlots.size > 0 || hasUnknownEtc1s);
    if (uastcSlots.size > 0 || hasUnknownUastc) {
      prerequisites.push("KTX-Software (toktx)", "Three.js/Babylon KTX2Loader");
      if (hasBothKtxModes && uastcSlots.size > 0 && !hasUnknownUastc) {
        const glob = formatSlotsGlob(Array.from(uastcSlots));
        slotsUsed.push(`uastc:${glob}`);
        steps.push(`npx @gltf-transform/cli uastc ${ioArgs()} --slots ${shellQuote(glob)}`);
      } else {
        slotsUsed.push("uastc:*");
        steps.push(`npx @gltf-transform/cli uastc ${ioArgs()}`);
      }
    }
    if (etc1sSlots.size > 0 || hasUnknownEtc1s) {
      if (!prerequisites.includes("KTX-Software (toktx)")) {
        prerequisites.push("KTX-Software (toktx)", "Three.js/Babylon KTX2Loader");
      }
      if (hasBothKtxModes && uastcSlots.size > 0 && !hasUnknownUastc && etc1sSlots.size > 0) {
        const glob = formatSlotsGlob(Array.from(etc1sSlots));
        slotsUsed.push(`etc1s:${glob}`);
        steps.push(`npx @gltf-transform/cli etc1s ${ioArgs()} --slots ${shellQuote(glob)}`);
      } else if (!hasBothKtxModes) {
        slotsUsed.push("etc1s:*");
        steps.push(`npx @gltf-transform/cli etc1s ${ioArgs()}`);
      }
    }
    if (needsAnimOpt) {
      steps.push(`npx @gltf-transform/cli resample ${ioArgs()}`);
    }
    if (needsMeshopt || needsAnimOpt) {
      prerequisites.push("MeshoptDecoder (EXT_meshopt_compression)");
      steps.push(`npx @gltf-transform/cli meshopt ${ioArgs()}`);
    }
    const severity = worstTexVram >= 40 * MB || totalSaveVram >= 80 * MB ? "critical" : worstTexVram >= 16 * MB || totalSaveVram >= 20 * MB || glb.geometryDiskBytes >= 3 * MB ? "high" : "medium";
    const parts = [];
    if (texHighlights.length > 0) parts.push(`textures: ${texHighlights.join(", ")}`);
    if (needsMeshopt) parts.push(`uncompressed mesh ${formatBytes(glb.geometryDiskBytes)}`);
    if (needsAnimOpt) {
      parts.push(`${glb.animationCount} animation clip(s) ${formatBytes(glb.animationDiskBytes)}`);
    }
    const sourceHint = sourceRoot ? `Edit source under ${sourceRoot}/ (not dist/).` : "Run on your source asset (e.g. public/), not dist/ build output.";
    const prereqNote = prerequisites.length ? ` Requires: ${prerequisites.join(" + ")}.` : "";
    const title = hasTextureWork ? `Optimize GLB (${formatBytes(asset.diskBytes)} disk -> ${formatBytes(glb.totalVramBytes)} static VRAM)` : needsAnimOpt ? `Heavy GLB animation tracks (${formatBytes(glb.animationDiskBytes)} raw across ${glb.animationCount} clip(s))` : `Uncompressed GLB mesh buffers (${formatBytes(glb.geometryDiskBytes)}, ${glb.triangleCount.toLocaleString()} tris)`;
    prescriptions.push({
      id: nextId(),
      rule: hasTextureWork ? "GLB_OPTIMIZE_PIPELINE" : needsAnimOpt ? "GLB_HEAVY_ANIMATIONS" : "GLB_NO_GEOMETRY_COMPRESSION",
      severity,
      target: asset.path,
      sourceTarget: sourceRoot ? srcPath : void 0,
      slots: slotsUsed.length ? slotsUsed : void 0,
      prerequisites: prerequisites.length ? prerequisites : void 0,
      title,
      detail: `${parts.join(" \xB7 ")}. ${sourceHint}${prereqNote}`,
      estSaveTransferBytes: totalSaveTransfer,
      estSaveVramBytes: totalSaveVram,
      estSaveTransferMs: calcTransferDeltaMs(totalSaveTransfer, network),
      command: steps.join(" && ")
    });
  }
  for (const tex of textures) {
    if (tex.embeddedIn) continue;
    const maxDim = Math.max(tex.width, tex.height);
    const srcPath = resolveSourceTarget(tex.sourcePath, sourceRoot);
    if (tex.compression === "hdr-float") {
      if (maxDim > 2048 || tex.estVramBytes >= 16 * MB) {
        const targetW = Math.min(tex.width, 1024);
        const targetH = Math.min(tex.height, 512);
        const targetVram2 = targetW * targetH * 8;
        const saveVram2 = Math.max(0, tex.estVramBytes - targetVram2);
        const saveTransfer2 = Math.round(tex.diskBytes * 0.65);
        prescriptions.push({
          id: nextId(),
          rule: "HDR_OVERSIZED",
          severity: tex.estVramBytes >= 32 * MB ? "critical" : "high",
          target: tex.sourcePath,
          sourceTarget: sourceRoot ? srcPath : void 0,
          prerequisites: ["ffmpeg"],
          title: `Oversized ${tex.format.toUpperCase()} environment map (${tex.width}x${tex.height})`,
          detail: `Disk ${formatBytes(tex.diskBytes)} expands to ${formatBytes(tex.estVramBytes)} RGBA16F VRAM (+PMREM). Downsample IBL env map to ${targetW}x${targetH}.`,
          estSaveTransferBytes: saveTransfer2,
          estSaveVramBytes: saveVram2,
          estSaveTransferMs: calcTransferDeltaMs(saveTransfer2, network),
          command: `ffmpeg -i ${shellQuote(srcPath)} -vf scale=${targetW}:${targetH} ${shellQuote(`env_1k.${tex.format}`)}`
        });
      }
      continue;
    }
    if (tex.compression !== "uncompressed") {
      if (maxDim > maxTextureDimension) {
        const scale2 = maxTextureDimension / maxDim;
        const newW2 = Math.max(4, Math.round(tex.width * scale2));
        const newH2 = Math.max(4, Math.round(tex.height * scale2));
        const targetVram2 = Math.round(tex.estVramBytes * scale2 * scale2);
        const saveVram2 = Math.max(0, tex.estVramBytes - targetVram2);
        const saveTransfer2 = Math.round(tex.diskBytes * (1 - scale2 * scale2) * 0.8);
        prescriptions.push({
          id: nextId(),
          rule: "TEXTURE_OVERSIZED",
          severity: saveVram2 >= 16 * MB ? "high" : "medium",
          target: tex.sourcePath,
          sourceTarget: sourceRoot ? srcPath : void 0,
          title: `Oversized KTX2 texture (${tex.width}x${tex.height} > ${maxTextureDimension}px)`,
          detail: `Downscaling to ${newW2}x${newH2} cuts GPU VRAM by ${formatBytes(saveVram2)} on mobile devices.`,
          estSaveTransferBytes: saveTransfer2,
          estSaveVramBytes: saveVram2,
          estSaveTransferMs: calcTransferDeltaMs(saveTransfer2, network)
        });
      }
      continue;
    }
    const isOversized = maxDim > maxTextureDimension;
    const isHeavyUncompressed = tex.estVramBytes >= 4 * MB;
    if (!isOversized && !isHeavyUncompressed) continue;
    if (tex.slot === "dom-image") {
      if (!isOversized && (tex.format === "webp" || tex.format === "avif")) {
        continue;
      }
      const targetDim2 = isOversized ? maxTextureDimension : maxDim;
      const scale2 = isOversized ? targetDim2 / maxDim : 1;
      const newW2 = Math.max(4, Math.round(tex.width * scale2));
      const newH2 = Math.max(4, Math.round(tex.height * scale2));
      const targetMem = Math.round(tex.estVramBytes * scale2 * scale2);
      const saveMem = Math.max(0, tex.estVramBytes - targetMem);
      const saveTransfer2 = Math.round(
        tex.diskBytes * (isOversized ? 0.6 : tex.format === "png" ? 0.55 : 0.25)
      );
      const outWebp = `${tex.name.replace(/\.[^.]+$/, "")}.webp`;
      const scaleFilter = isOversized ? `-vf scale=${newW2}:${newH2} ` : "";
      prescriptions.push({
        id: nextId(),
        rule: isOversized ? "DOM_IMAGE_OVERSIZED" : "DOM_IMAGE_UNOPTIMIZED",
        severity: tex.estVramBytes >= 40 * MB ? "high" : "medium",
        target: tex.sourcePath,
        sourceTarget: sourceRoot ? srcPath : void 0,
        prerequisites: ["ffmpeg"],
        title: isOversized ? `Oversized DOM image (${tex.width}x${tex.height} ${tex.format.toUpperCase()})` : `Heavy DOM ${tex.format.toUpperCase()} image (${tex.width}x${tex.height})`,
        detail: `Referenced by HTML/CSS (excluded from WebGL VRAM; not KTX2-compatible). Disk ${formatBytes(tex.diskBytes)} decodes to ~${formatBytes(tex.estVramBytes)} bitmap RAM. ${isOversized ? `Resize to ${newW2}x${newH2} and convert to WebP/AVIF.` : "Convert to WebP/AVIF to shrink transfer."}`,
        estSaveTransferBytes: saveTransfer2,
        estSaveVramBytes: saveMem,
        estSaveTransferMs: calcTransferDeltaMs(saveTransfer2, network),
        command: `ffmpeg -i ${shellQuote(srcPath)} ${scaleFilter}-quality 82 ${shellQuote(outWebp)}`
      });
      continue;
    }
    const uastc = needsUastc(tex);
    const targetDim = isOversized ? maxTextureDimension : maxDim;
    const scale = isOversized ? targetDim / maxDim : 1;
    const newW = Math.max(4, Math.round(tex.width * scale));
    const newH = Math.max(4, Math.round(tex.height * scale));
    const targetBpb = uastc ? 16 : 8;
    const targetVram = calcBlockCompressedVramBytes(
      newW,
      newH,
      4,
      4,
      targetBpb,
      fullMipLevelCount(newW, newH)
    );
    const saveVram = Math.max(0, tex.estVramBytes - targetVram);
    const transferFactor = isOversized ? 0.55 : tex.format === "png" ? uastc ? 0.35 : 0.65 : uastc ? 0 : 0.2;
    const saveTransfer = Math.round(tex.diskBytes * transferFactor);
    const ktxMode = uastc ? "uastc" : "etc1s";
    const outName = `${tex.name.replace(/\.[^.]+$/, "")}.ktx2`;
    const resizeFlag = isOversized ? ` --resize ${newW}x${newH}` : "";
    const command = uastc ? `toktx --t2 --encode uastc --zcmp 18 --genmipmap${resizeFlag} ${shellQuote(outName)} ${shellQuote(srcPath)}` : `toktx --t2 --encode etc1s --clevel 2 --qlevel 128 --genmipmap${resizeFlag} ${shellQuote(outName)} ${shellQuote(srcPath)}`;
    const isTrueVramBomb = tex.estVramBytes >= 16 * MB;
    const severity = tex.estVramBytes >= 40 * MB ? "critical" : isTrueVramBomb ? "high" : "medium";
    const slotNote = tex.slot !== "standalone" && tex.slot !== "unknown" ? ` [${tex.slot}]` : "";
    const domCaveat = tex.slot === "standalone" ? " (If rendered via DOM <img> instead of WebGL, resize & use WebP/AVIF rather than KTX2.)" : "";
    prescriptions.push({
      id: nextId(),
      rule: isOversized ? "VRAM_BOMB_RESIZE_AND_KTX2" : "TEXTURE_UNCOMPRESSED_GPU",
      severity,
      target: tex.sourcePath,
      sourceTarget: sourceRoot ? srcPath : void 0,
      prerequisites: ["KTX-Software (toktx)", "Three.js/Babylon KTX2Loader"],
      title: isOversized ? isTrueVramBomb ? `VRAM bomb: ${tex.width}x${tex.height} uncompressed ${tex.format.toUpperCase()}${slotNote}` : `Oversized texture dimension (${tex.width}x${tex.height} > ${maxTextureDimension}px) ${tex.format.toUpperCase()}${slotNote}` : `Uncompressed ${tex.width}x${tex.height} ${tex.format.toUpperCase()} texture${slotNote}`,
      detail: `Disk ${formatBytes(tex.diskBytes)} expands to ${formatBytes(tex.estVramBytes)} VRAM (${tex.vramFormula}). ${isOversized ? `Resize to ${newW}x${newH} + convert to ` : "Convert to "}KTX2 (${ktxMode.toUpperCase()}) -> est. ${formatBytes(targetVram)} VRAM.${domCaveat}`,
      estSaveTransferBytes: saveTransfer,
      estSaveVramBytes: saveVram,
      estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
      command
    });
  }
  for (const asset of assets) {
    if (!asset.audio?.isUncompressedPcm || asset.diskBytes < 100 * KB) continue;
    const estOggBytes = asset.audio.durationSec ? Math.round(asset.audio.durationSec * 16e3) : Math.round(asset.diskBytes * 0.12);
    const saveTransfer = Math.max(0, asset.brotliBytes - estOggBytes);
    if (saveTransfer < 64 * KB) continue;
    const srcPath = resolveSourceTarget(asset.path, sourceRoot);
    const outAudio = `${srcPath.replace(/\.wav$/i, "")}.ogg`;
    prescriptions.push({
      id: nextId(),
      rule: "AUDIO_UNCOMPRESSED_WAV",
      severity: asset.diskBytes >= 2 * MB ? "high" : "medium",
      target: asset.path,
      sourceTarget: sourceRoot ? srcPath : void 0,
      prerequisites: ["ffmpeg"],
      title: `Uncompressed PCM WAV audio (${formatBytes(asset.diskBytes)})`,
      detail: `Transcoding to 128 kbps OGG/Opus or MP3 saves ~${formatBytes(saveTransfer)} transfer.`,
      estSaveTransferBytes: saveTransfer,
      estSaveVramBytes: 0,
      estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network),
      command: `ffmpeg -i ${shellQuote(srcPath)} -c:a libvorbis -b:a 128k ${shellQuote(outAudio)}`
    });
  }
  const hashGroups = /* @__PURE__ */ new Map();
  for (const asset of assets) {
    if (asset.diskBytes < 50 * KB) continue;
    const list = hashGroups.get(asset.sha256) ?? [];
    list.push({
      path: asset.path,
      diskBytes: asset.diskBytes,
      brotliBytes: asset.brotliBytes,
      vramBytes: asset.estVramBytes
    });
    hashGroups.set(asset.sha256, list);
  }
  for (const tex of textures) {
    if (!tex.embeddedIn || !tex.sha256 || tex.diskBytes < 50 * KB) continue;
    const list = hashGroups.get(tex.sha256) ?? [];
    list.push({
      path: tex.sourcePath,
      diskBytes: tex.diskBytes,
      brotliBytes: tex.diskBytes,
      vramBytes: tex.estVramBytes
    });
    hashGroups.set(tex.sha256, list);
  }
  for (const group of hashGroups.values()) {
    if (group.length < 2) continue;
    const dupCount = group.length - 1;
    const sample = group[0];
    const saveTransfer = sample.brotliBytes * dupCount;
    const saveVram = sample.vramBytes * dupCount;
    const pathsPreview = group.slice(0, 3).map((g) => g.path).join(", ");
    prescriptions.push({
      id: nextId(),
      rule: "DUPLICATE_ASSET_HASH",
      severity: saveVram >= 8 * MB || saveTransfer >= 1 * MB ? "high" : "medium",
      target: sample.path,
      title: `Duplicate asset bundled ${group.length}x (${formatBytes(sample.diskBytes)} each)`,
      detail: `Identical SHA-256 found across: ${pathsPreview}${group.length > 3 ? ` (+${group.length - 3} more)` : ""}. Deduplicate or share external asset.`,
      estSaveTransferBytes: saveTransfer,
      estSaveVramBytes: saveVram,
      estSaveTransferMs: calcTransferDeltaMs(saveTransfer, network)
    });
  }
  for (const asset of assets) {
    if (asset.hasPrecompressedBr) continue;
    const compressibleDelta = asset.diskBytes - asset.brotliBytes;
    if (compressibleDelta < 256 * KB) continue;
    if (asset.category === "engine-data" && asset.diskBytes >= 1 * MB) {
      prescriptions.push({
        id: nextId(),
        rule: "MISSING_PRECOMPRESSION",
        severity: "medium",
        target: asset.path,
        title: `Uncompressed engine container (${formatBytes(asset.diskBytes)} raw -> ${formatBytes(asset.brotliBytes)} br)`,
        detail: `Cloudflare and CloudFront skip .data/.pck (application/octet-stream) by default. Enable CDN Compression Rules or pre-compress (.br) to avoid shipping ${formatBytes(compressibleDelta)} extra.`,
        estSaveTransferBytes: 0,
        estSaveVramBytes: 0,
        estSaveTransferMs: 0,
        command: `brotli -q 11 -k ${shellQuote(asset.path)}`
      });
    } else if (asset.category === "wasm" && asset.diskBytes >= 10 * MB) {
      prescriptions.push({
        id: nextId(),
        rule: "MISSING_PRECOMPRESSION",
        severity: "low",
        target: asset.path,
        title: `Large WASM >= 10 MB without .br (${formatBytes(asset.diskBytes)} raw -> ${formatBytes(asset.brotliBytes)} br)`,
        detail: `Exceeds AWS CloudFront's 10 MB automatic compression cap; on Cloudflare, pre-compressing at Brotli q11 can also beat edge dynamic q4 by ~10-20%.`,
        estSaveTransferBytes: 0,
        estSaveVramBytes: 0,
        estSaveTransferMs: 0,
        command: `brotli -q 11 -k ${shellQuote(asset.path)}`
      });
    }
  }
  for (const finding of htmlFindings) {
    if (finding.blockingScripts.length > 0) {
      prescriptions.push({
        id: nextId(),
        rule: "HTML_CRITICAL_PATH_BLOCKING",
        severity: "medium",
        target: finding.file,
        title: `${finding.blockingScripts.length} render-blocking <script> tag(s) in ${finding.file}`,
        detail: `Blocking scripts: ${finding.blockingScripts.slice(0, 4).join(", ")}. Add defer or type="module" to unblock first paint.`,
        estSaveTransferBytes: 0,
        estSaveVramBytes: 0,
        estSaveTransferMs: 0
      });
    }
  }
  for (const asset of assets) {
    if (asset.category === "js" && asset.brotliBytes >= 600 * KB) {
      prescriptions.push({
        id: nextId(),
        rule: "LARGE_UNSPLIT_JS",
        severity: asset.brotliBytes >= 1500 * KB ? "high" : "medium",
        target: asset.path,
        title: `Heavy JS chunk (${formatBytes(asset.brotliBytes)} brotli / ${formatBytes(asset.diskBytes)} raw)`,
        detail: `Consider splitting non-initial 3D loaders, physics engines, or post-processing behind dynamic import() and verifying tree-shaking.`,
        estSaveTransferBytes: 0,
        estSaveVramBytes: 0,
        estSaveTransferMs: 0
      });
    }
  }
  const heavyRemote = remoteAssets.filter((r) => r.kind === "3d" || r.kind === "wasm");
  if (heavyRemote.length > 0) {
    const sampleUrls = heavyRemote.slice(0, 3).map((r) => r.url).join(", ");
    const targetRef = heavyRemote[0].referencedBy[0] ?? "dist/";
    prescriptions.push({
      id: nextId(),
      rule: "UNAUDITED_REMOTE_ASSETS",
      severity: "medium",
      target: targetRef,
      title: `${heavyRemote.length} remote 3D/Wasm URL(s) fetched at runtime \u2014 unaudited by local scan`,
      detail: `Remote CDN 3D/Wasm assets are excluded from local dist/ Disk/Transfer/VRAM totals. Sample: ${sampleUrls}${heavyRemote.length > 3 ? ` (+${heavyRemote.length - 3} more)` : ""}. Audit CDN assets separately before shipping to mobile.`,
      estSaveTransferBytes: 0,
      estSaveVramBytes: 0,
      estSaveTransferMs: 0
    });
  }
  prescriptions.sort((a, b) => {
    const sevDiff = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    if (sevDiff !== 0) return sevDiff;
    const scoreA = a.estSaveVramBytes + a.estSaveTransferBytes * 4;
    const scoreB = b.estSaveVramBytes + b.estSaveTransferBytes * 4;
    return scoreB - scoreA;
  });
  prescriptions.forEach((p, idx) => {
    p.id = `RX-${String(idx + 1).padStart(2, "0")}`;
  });
  return prescriptions;
}

// src/scanner.ts
import { createHash as createHash2 } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, extname, posix, relative, resolve } from "node:path";
import { promisify } from "node:util";
import { brotliCompress, constants as zlibConstants, gzip } from "node:zlib";

// src/parsers/audio.ts
function parseAudioBuffer(buf, ext) {
  const normalized = ext.toLowerCase().replace(/^\./, "");
  if (normalized === "wav") {
    const wav = parseWavHeader(buf);
    if (wav) return wav;
    return { format: "wav", isUncompressedPcm: true };
  }
  if (normalized === "mp3") return { format: "mp3", isUncompressedPcm: false };
  if (normalized === "ogg" || normalized === "opus") {
    return { format: "ogg", isUncompressedPcm: false };
  }
  if (normalized === "m4a" || normalized === "aac") {
    return { format: "m4a", isUncompressedPcm: false };
  }
  if (normalized === "flac") return { format: "flac", isUncompressedPcm: false };
  return { format: "other", isUncompressedPcm: false };
}
function parseWavHeader(buf) {
  if (buf.byteLength < 44) return null;
  const riff = Buffer.from(buf.subarray(0, 4)).toString("ascii");
  const wave = Buffer.from(buf.subarray(8, 12)).toString("ascii");
  if (riff !== "RIFF" || wave !== "WAVE") return null;
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let offset = 12;
  let audioFormat = 1;
  let channels;
  let sampleRate;
  let byteRate;
  let bitDepth;
  let dataSize;
  while (offset + 8 <= buf.byteLength) {
    const chunkId = Buffer.from(buf.subarray(offset, offset + 4)).toString("ascii");
    const chunkSize = view.getUint32(offset + 4, true);
    offset += 8;
    if (offset + chunkSize > buf.byteLength) break;
    if (chunkId === "fmt " && chunkSize >= 16) {
      audioFormat = view.getUint16(offset, true);
      channels = view.getUint16(offset + 2, true);
      sampleRate = view.getUint32(offset + 4, true);
      byteRate = view.getUint32(offset + 8, true);
      bitDepth = view.getUint16(offset + 14, true);
    } else if (chunkId === "data") {
      dataSize = chunkSize;
    }
    offset += chunkSize + chunkSize % 2;
  }
  const durationSec = dataSize && byteRate && byteRate > 0 ? Number((dataSize / byteRate).toFixed(2)) : void 0;
  return {
    format: "wav",
    channels,
    sampleRate,
    bitDepth,
    durationSec,
    isUncompressedPcm: audioFormat === 1 || audioFormat === 3
  };
}

// src/parsers/glb.ts
var GLB_MAGIC = 1179937895;
var CHUNK_TYPE_JSON = 1313821514;
var CHUNK_TYPE_BIN = 5130562;
function componentByteSize(componentType) {
  switch (componentType) {
    case 5120:
    // BYTE
    case 5121:
      return 1;
    case 5122:
    // SHORT
    case 5123:
      return 2;
    case 5125:
    // UNSIGNED_INT
    case 5126:
      return 4;
    default:
      return 4;
  }
}
function accessorComponents(type) {
  switch (type) {
    case "SCALAR":
      return 1;
    case "VEC2":
      return 2;
    case "VEC3":
      return 3;
    case "VEC4":
    case "MAT2":
      return 4;
    case "MAT3":
      return 9;
    case "MAT4":
      return 16;
    default:
      return 1;
  }
}
function mimeToExt(mimeType) {
  if (!mimeType) return "";
  const m = mimeType.toLowerCase();
  if (m.includes("ktx2")) return "ktx2";
  if (m.includes("png")) return "png";
  if (m.includes("jpeg") || m.includes("jpg")) return "jpg";
  if (m.includes("webp")) return "webp";
  if (m.includes("avif")) return "avif";
  return "";
}
function decodeDataUri(uri) {
  const match = uri.match(/^data:([^;,]+)?(;base64)?,(.*)$/i);
  if (!match) return null;
  const mime = match[1];
  const isBase64 = Boolean(match[2]);
  const payload = match[3] ?? "";
  const buf = isBase64 ? Buffer.from(payload, "base64") : Buffer.from(decodeURIComponent(payload), "utf8");
  return { buf, ext: mimeToExt(mime) };
}
function buildImageSlotMap(json) {
  const texToSlot = /* @__PURE__ */ new Map();
  const priority = {
    normal: 5,
    metallicRoughness: 4,
    baseColor: 3,
    emissive: 2,
    occlusion: 1,
    environment: 1,
    "dom-image": 0,
    standalone: 0,
    unknown: 0
  };
  const assignTex = (texIdx, slot) => {
    if (texIdx === void 0) return;
    const prev = texToSlot.get(texIdx);
    if (!prev || priority[slot] > priority[prev]) {
      texToSlot.set(texIdx, slot);
    }
  };
  for (const mat of json.materials ?? []) {
    assignTex(mat.pbrMetallicRoughness?.baseColorTexture?.index, "baseColor");
    assignTex(mat.pbrMetallicRoughness?.metallicRoughnessTexture?.index, "metallicRoughness");
    assignTex(mat.normalTexture?.index, "normal");
    assignTex(mat.occlusionTexture?.index, "occlusion");
    assignTex(mat.emissiveTexture?.index, "emissive");
  }
  const imageToSlot = /* @__PURE__ */ new Map();
  const textures = json.textures ?? [];
  for (let texIdx = 0; texIdx < textures.length; texIdx++) {
    const tex = textures[texIdx];
    if (!tex) continue;
    const slot = texToSlot.get(texIdx) ?? "unknown";
    const imgIdx = tex.extensions?.KHR_texture_basisu?.source ?? tex.extensions?.EXT_texture_webp?.source ?? tex.source;
    if (imgIdx !== void 0) {
      const prev = imageToSlot.get(imgIdx);
      if (!prev || priority[slot] > priority[prev]) {
        imageToSlot.set(imgIdx, slot);
      }
    }
  }
  return imageToSlot;
}
function inspectGltfJson(json, binChunk, relPath) {
  const extensionsUsed = json.extensionsUsed ?? [];
  const extensionsRequired = json.extensionsRequired ?? [];
  const allExts = /* @__PURE__ */ new Set([...extensionsUsed, ...extensionsRequired]);
  const hasDraco = allExts.has("KHR_draco_mesh_compression");
  const hasMeshopt = allExts.has("EXT_meshopt_compression");
  const hasKtx2 = allExts.has("KHR_texture_basisu");
  const hasWebp = allExts.has("EXT_texture_webp");
  const accessors = json.accessors ?? [];
  const bufferViews = json.bufferViews ?? [];
  const meshes = json.meshes ?? [];
  let primitiveCount = 0;
  let vertexCount = 0;
  let triangleCount = 0;
  let morphTargetCount = 0;
  let instancingCount = 0;
  const geomAccessorIndices = /* @__PURE__ */ new Set();
  const geomBufferViewIndices = /* @__PURE__ */ new Set();
  for (const mesh of meshes) {
    for (const prim of mesh.primitives ?? []) {
      primitiveCount++;
      const attrs = prim.attributes ?? {};
      const posIdx = attrs.POSITION;
      if (posIdx !== void 0 && accessors[posIdx]) {
        vertexCount += accessors[posIdx].count;
      }
      const mode = prim.mode ?? 4;
      if (prim.indices !== void 0 && accessors[prim.indices]) {
        geomAccessorIndices.add(prim.indices);
        const idxCount = accessors[prim.indices].count;
        if (mode === 4) triangleCount += Math.floor(idxCount / 3);
        else if (mode === 5 || mode === 6) triangleCount += Math.max(0, idxCount - 2);
      } else if (posIdx !== void 0 && accessors[posIdx]) {
        const vCount = accessors[posIdx].count;
        if (mode === 4) triangleCount += Math.floor(vCount / 3);
      }
      for (const accIdx of Object.values(attrs)) {
        geomAccessorIndices.add(accIdx);
      }
      for (const target of prim.targets ?? []) {
        morphTargetCount++;
        for (const accIdx of Object.values(target)) {
          geomAccessorIndices.add(accIdx);
        }
      }
      const dracoBv = prim.extensions?.KHR_draco_mesh_compression?.bufferView;
      if (dracoBv !== void 0) {
        geomBufferViewIndices.add(dracoBv);
      }
    }
  }
  for (const node of json.nodes ?? []) {
    const instAttrs = node.extensions?.EXT_mesh_gpu_instancing?.attributes;
    if (!instAttrs) continue;
    instancingCount++;
    for (const accIdx of Object.values(instAttrs)) {
      geomAccessorIndices.add(accIdx);
    }
  }
  let geometryVramBytes = 0;
  for (const accIdx of geomAccessorIndices) {
    const acc = accessors[accIdx];
    if (!acc) continue;
    geometryVramBytes += acc.count * componentByteSize(acc.componentType) * accessorComponents(acc.type);
    if (acc.bufferView !== void 0) {
      geomBufferViewIndices.add(acc.bufferView);
    }
  }
  let geometryDiskBytes = 0;
  for (const bvIdx of geomBufferViewIndices) {
    const bv = bufferViews[bvIdx];
    if (bv) geometryDiskBytes += bv.byteLength;
  }
  const animations = json.animations ?? [];
  const animBufferViewIndices = /* @__PURE__ */ new Set();
  for (const anim of animations) {
    for (const sampler of anim.samplers ?? []) {
      for (const accIdx of [sampler.input, sampler.output]) {
        if (accIdx === void 0) continue;
        const acc = accessors[accIdx];
        if (acc?.bufferView !== void 0 && !geomBufferViewIndices.has(acc.bufferView)) {
          animBufferViewIndices.add(acc.bufferView);
        }
      }
    }
  }
  let animationDiskBytes = 0;
  for (const bvIdx of animBufferViewIndices) {
    const bv = bufferViews[bvIdx];
    if (bv) animationDiskBytes += bv.byteLength;
  }
  const imageSlots = buildImageSlotMap(json);
  const embeddedTextures = [];
  const externalImageRefs = [];
  const images = json.images ?? [];
  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    if (!img) continue;
    const slot = imageSlots.get(i) ?? "unknown";
    const fallbackName = img.name?.trim() || `image_${i}`;
    if (img.bufferView !== void 0 && binChunk) {
      const bv = bufferViews[img.bufferView];
      if (!bv) continue;
      const start = bv.byteOffset ?? 0;
      const end = start + bv.byteLength;
      if (start < 0 || end > binChunk.byteLength) continue;
      const slice = binChunk.subarray(start, end);
      const ext = mimeToExt(img.mimeType);
      const displayName = ext && !fallbackName.toLowerCase().endsWith(`.${ext}`) ? `${fallbackName}.${ext}` : fallbackName;
      const texInfo = analyzeTextureBuffer({
        buf: slice,
        name: displayName,
        sourcePath: `${relPath} -> ${displayName}`,
        embeddedIn: relPath,
        ext,
        slot,
        computeHash: true
      });
      if (texInfo) embeddedTextures.push(texInfo);
    } else if (img.uri) {
      if (img.uri.startsWith("data:")) {
        const decoded = decodeDataUri(img.uri);
        if (decoded) {
          const displayName = decoded.ext && !fallbackName.toLowerCase().endsWith(`.${decoded.ext}`) ? `${fallbackName}.${decoded.ext}` : fallbackName;
          const texInfo = analyzeTextureBuffer({
            buf: decoded.buf,
            name: displayName,
            sourcePath: `${relPath} -> ${displayName}`,
            embeddedIn: relPath,
            ext: decoded.ext,
            slot,
            computeHash: true
          });
          if (texInfo) embeddedTextures.push(texInfo);
        }
      } else {
        externalImageRefs.push({ uri: img.uri, slot });
      }
    }
  }
  const embeddedVram = embeddedTextures.reduce((sum, t) => sum + t.estVramBytes, 0);
  return {
    extensionsUsed,
    extensionsRequired,
    hasDraco,
    hasMeshopt,
    hasKtx2,
    hasWebp,
    meshCount: meshes.length,
    primitiveCount,
    vertexCount,
    triangleCount,
    morphTargetCount,
    instancingCount,
    animationCount: animations.length,
    geometryDiskBytes,
    animationDiskBytes,
    geometryVramBytes,
    embeddedTextures,
    totalVramBytes: geometryVramBytes + embeddedVram,
    externalImageRefs
  };
}
function parseGlbBuffer(buf, relPath) {
  if (buf.byteLength < 20) return null;
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const declaredLength = view.getUint32(8, true);
  if (magic !== GLB_MAGIC || version !== 2) return null;
  if (declaredLength < 20 || declaredLength > buf.byteLength) return null;
  let offset = 12;
  let jsonChunk = null;
  let binChunk = null;
  while (offset + 8 <= declaredLength) {
    const chunkLength = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    offset += 8;
    if (offset + chunkLength > declaredLength) return null;
    if (chunkType === CHUNK_TYPE_JSON && !jsonChunk) {
      try {
        const text = Buffer.from(buf.subarray(offset, offset + chunkLength)).toString("utf8");
        jsonChunk = JSON.parse(text);
      } catch {
        return null;
      }
    } else if (chunkType === CHUNK_TYPE_BIN && !binChunk) {
      binChunk = buf.subarray(offset, offset + chunkLength);
    }
    offset += chunkLength;
  }
  if (!jsonChunk) return null;
  return inspectGltfJson(jsonChunk, binChunk, relPath);
}
function parseGltfBuffer(buf, relPath) {
  try {
    const json = JSON.parse(Buffer.from(buf).toString("utf8"));
    if (!json || typeof json !== "object") return null;
    return inspectGltfJson(json, null, relPath);
  } catch {
    return null;
  }
}

// src/parsers/html.ts
var SCRIPT_TAG_RE = /<script\b([^>]*)>/gi;
var LINK_TAG_RE = /<link\b([^>]*)>/gi;
function getAttr(attrs, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i");
  const m = attrs.match(re);
  return m?.[1] ?? m?.[2] ?? m?.[3];
}
function hasBoolAttr(attrs, name) {
  return new RegExp(`\\b${name}(?:\\s*=|\\s|$)`, "i").test(attrs);
}
function analyzeHtmlEntry(relPath, htmlText, largeWasmPaths) {
  const blockingScripts = [];
  const preloadedHrefs = [];
  for (const match of htmlText.matchAll(SCRIPT_TAG_RE)) {
    const attrs = match[1] ?? "";
    const src = getAttr(attrs, "src");
    if (!src) continue;
    const type = (getAttr(attrs, "type") ?? "").toLowerCase();
    const isDeferred = hasBoolAttr(attrs, "defer") || hasBoolAttr(attrs, "async") || type === "module" || type === "importmap";
    if (!isDeferred) {
      blockingScripts.push(src);
    }
  }
  for (const match of htmlText.matchAll(LINK_TAG_RE)) {
    const attrs = match[1] ?? "";
    const rel = (getAttr(attrs, "rel") ?? "").toLowerCase();
    const href = getAttr(attrs, "href");
    if (href && (rel === "preload" || rel === "modulepreload")) {
      preloadedHrefs.push(href);
    }
  }
  const normalizedPreloads = preloadedHrefs.map((h) => h.replace(/^\.?\//, "").toLowerCase());
  const missingWasmPreloads = largeWasmPaths.filter((wasmPath) => {
    const lower = wasmPath.toLowerCase();
    const base = lower.split("/").pop() ?? lower;
    return !normalizedPreloads.some((p) => p.endsWith(lower) || p.endsWith(base));
  });
  return {
    file: relPath,
    blockingScripts,
    preloadedHrefs,
    missingWasmPreloads
  };
}
function detectEngines(assets, jsSampleText) {
  const detected = /* @__PURE__ */ new Set();
  const opaqueContainers = [];
  const paths = assets.map((a) => a.path.toLowerCase());
  const hasUnityFramework = paths.some(
    (p) => p.endsWith(".framework.js") || p.endsWith(".loader.js")
  );
  for (const asset of assets) {
    const lower = asset.path.toLowerCase();
    if (lower.endsWith(".data") && (hasUnityFramework || lower.includes("build/"))) {
      detected.add("unity-webgl");
      opaqueContainers.push({
        path: asset.path,
        engine: "unity-webgl",
        diskBytes: asset.diskBytes,
        brotliBytes: asset.brotliBytes
      });
    } else if (lower.endsWith(".pck")) {
      detected.add("godot-web");
      opaqueContainers.push({
        path: asset.path,
        engine: "godot-web",
        diskBytes: asset.diskBytes,
        brotliBytes: asset.brotliBytes
      });
    }
  }
  if (hasUnityFramework) detected.add("unity-webgl");
  if (/THREE\.|WebGLRenderer|WebGPURenderer|three\.module|@react-three/i.test(jsSampleText) || paths.some((p) => /three/i.test(p))) {
    detected.add("three");
  }
  if (/BABYLON\.|@babylonjs|babylon/i.test(jsSampleText) || paths.some((p) => /babylon/i.test(p))) {
    detected.add("babylon");
  }
  if (/PIXI\.|pixi\.js/i.test(jsSampleText) || paths.some((p) => /pixi/i.test(p))) {
    detected.add("pixi");
  }
  if (/Phaser\.|phaser/i.test(jsSampleText) || paths.some((p) => /phaser/i.test(p))) {
    detected.add("phaser");
  }
  if (/PlayCanvas|pc\.Application/i.test(jsSampleText)) {
    detected.add("playcanvas");
  }
  if (detected.size === 0) {
    detected.add("generic-webgl");
  }
  const has3dEngine = detected.has("three") || detected.has("babylon") || detected.has("playcanvas") || detected.has("unity-webgl") || detected.has("godot-web") || assets.some((a) => a.category === "glb");
  const is2dOnly = !has3dEngine && (detected.has("pixi") || detected.has("phaser"));
  return {
    detected: Array.from(detected),
    opaqueContainers,
    is2dOnly
  };
}

// src/scanner.ts
var gzipAsync = promisify(gzip);
var brotliAsync = promisify(brotliCompress);
var DEFAULT_IGNORED_DIRS = /* @__PURE__ */ new Set(["node_modules", ".git", ".svn", ".hg"]);
var MAX_CONCURRENCY = 8;
var MAX_INFLIGHT_BYTES = 64 * 1024 * 1024;
var ALREADY_COMPRESSED_EXTS = /* @__PURE__ */ new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".avif",
  ".gif",
  ".mp3",
  ".ogg",
  ".opus",
  ".m4a",
  ".aac",
  ".woff2",
  ".zip",
  ".mp4",
  ".webm"
]);
var TEXTURE_EXTS = /* @__PURE__ */ new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".avif",
  ".gif",
  ".bmp",
  ".ktx2",
  ".hdr",
  ".exr"
]);
var AUDIO_EXTS = /* @__PURE__ */ new Set([".wav", ".mp3", ".ogg", ".opus", ".m4a", ".aac", ".flac"]);
var FONT_EXTS = /* @__PURE__ */ new Set([".woff2", ".woff", ".ttf", ".otf", ".eot"]);
var REMOTE_ASSET_URL_RE = /["'`](https?:\/\/[^\s"'`<>\\]{6,300}?\.(glb|gltf|ktx2|hdr|exr|wasm|png|jpe?g|webp|avif|mp3|ogg|wav|mp4|webm)(?:[?#][^\s"'`<>\\]*)?)["'`]/gi;
var IGNORED_REMOTE_HOSTS = [
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "example.com",
  "example.org",
  "example.net",
  "w3.org",
  "schema.org",
  "github.com",
  "npmjs.org",
  "developer.mozilla.org",
  // Engine SDK built-in default fallback URLs bundled inside vendor chunks
  "assets.babylonjs.com",
  "cdn.babylonjs.com",
  "playground.babylonjs.com"
];
var DOM_IMG_REF_RE = /<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
var CSS_URL_REF_RE = /url\(\s*["']?([^"')]+)["']?\s*\)/gi;
function classifyRemoteKind(ext) {
  const e = ext.toLowerCase();
  if (e === "glb" || e === "gltf" || e === "ktx2" || e === "hdr" || e === "exr") return "3d";
  if (e === "wasm") return "wasm";
  if (e === "mp3" || e === "ogg" || e === "wav") return "audio";
  if (e === "mp4" || e === "webm") return "video";
  return "texture";
}
function isIgnoredRemoteUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (host.endsWith(".example") || host.endsWith(".local") || host.endsWith(".invalid")) {
      return true;
    }
    return IGNORED_REMOTE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return true;
  }
}
function collectRemoteAssetUrls(text, sourceRelPath, map) {
  const slice = text.length > 4e6 ? text.slice(0, 4e6) : text;
  for (const match of slice.matchAll(REMOTE_ASSET_URL_RE)) {
    const url = match[1];
    const ext = match[2];
    if (!url || !ext || url.includes("${") || isIgnoredRemoteUrl(url)) continue;
    const existing = map.get(url);
    if (existing) {
      existing.refs.add(sourceRelPath);
    } else if (map.size < 100) {
      map.set(url, { kind: classifyRemoteKind(ext), refs: /* @__PURE__ */ new Set([sourceRelPath]) });
    }
  }
}
function extractDomImageRefs(text, isCss, refs) {
  const re = isCss ? CSS_URL_REF_RE : DOM_IMG_REF_RE;
  for (const match of text.matchAll(re)) {
    const raw = match[1]?.trim();
    if (!raw || raw.startsWith("data:") || /^https?:\/\//i.test(raw)) continue;
    const clean = raw.split(/[?#]/)[0]?.replace(/^\.?\//, "");
    if (clean) refs.add(clean.toLowerCase());
  }
}
function toPosixPath(p) {
  return p.split("\\").join("/");
}
function classifyExtension(ext) {
  if (ext === ".js" || ext === ".mjs" || ext === ".cjs") return "js";
  if (ext === ".css") return "css";
  if (ext === ".wasm") return "wasm";
  if (ext === ".html" || ext === ".htm") return "html";
  if (ext === ".glb" || ext === ".gltf") return "glb";
  if (TEXTURE_EXTS.has(ext)) return "texture";
  if (AUDIO_EXTS.has(ext)) return "audio";
  if (FONT_EXTS.has(ext)) return "font";
  if (ext === ".data" || ext === ".pck" || ext === ".unityweb") return "engine-data";
  return "other";
}
async function mapWithByteBudget(items, getBytes, maxWorkers, maxInFlightBytes, fn) {
  const results = new Array(items.length);
  let nextIdx = 0;
  let activeCount = 0;
  let inFlightBytes = 0;
  return new Promise((resolveAll, rejectAll) => {
    let settled = false;
    const launch = () => {
      if (settled) return;
      if (nextIdx >= items.length && activeCount === 0) {
        settled = true;
        resolveAll(results);
        return;
      }
      while (nextIdx < items.length && activeCount < maxWorkers) {
        const item = items[nextIdx];
        const cost = Math.max(1, getBytes(item));
        if (activeCount > 0 && inFlightBytes + cost > maxInFlightBytes) {
          break;
        }
        const idx = nextIdx++;
        activeCount++;
        inFlightBytes += cost;
        fn(item).then((res) => {
          results[idx] = res;
          activeCount--;
          inFlightBytes -= cost;
          launch();
        }).catch((err) => {
          if (!settled) {
            settled = true;
            rejectAll(err);
          }
        });
      }
    };
    launch();
  });
}
async function scanBuildDirectory(targetDir, config) {
  const absRoot = resolve(targetDir);
  const rootStat = await stat(absRoot);
  if (!rootStat.isDirectory()) {
    throw new Error(`Target path is not a directory: ${targetDir}`);
  }
  const entries = await readdir(absRoot, { recursive: true, withFileTypes: true });
  const includeSourceMaps = Boolean(config?.includeSourceMaps);
  const extraIgnore = config?.ignore ?? [];
  let ignoredSourceMaps = 0;
  const groups = /* @__PURE__ */ new Map();
  for (const dirent of entries) {
    if (!dirent.isFile()) continue;
    const parentPath = dirent.parentPath ?? absRoot;
    const absPath = resolve(parentPath, dirent.name);
    const relPath = toPosixPath(relative(absRoot, absPath));
    const segments = relPath.split("/");
    if (segments.some((seg) => DEFAULT_IGNORED_DIRS.has(seg))) continue;
    if (dirent.name === ".DS_Store" || dirent.name === "Thumbs.db") continue;
    if (extraIgnore.some((pat) => pat && relPath.includes(pat))) continue;
    if (!includeSourceMaps && relPath.endsWith(".map")) {
      ignoredSourceMaps++;
      continue;
    }
    let logicalRelPath = relPath;
    let encoding = "raw";
    if (relPath.endsWith(".br") && relPath.length > 3) {
      logicalRelPath = relPath.slice(0, -3);
      encoding = "br";
    } else if (relPath.endsWith(".gz") && relPath.length > 3) {
      logicalRelPath = relPath.slice(0, -3);
      encoding = "gz";
    }
    let group = groups.get(logicalRelPath);
    if (!group) {
      group = {
        logicalRelPath,
        primaryAbsPath: absPath,
        primaryEncoding: encoding,
        estimatedBytes: 0
      };
      groups.set(logicalRelPath, group);
    }
    if (encoding === "raw") {
      group.primaryAbsPath = absPath;
      group.primaryEncoding = "raw";
    } else if (encoding === "br") {
      group.brAbsPath = absPath;
      if (group.primaryEncoding === "gz") {
        group.primaryAbsPath = absPath;
        group.primaryEncoding = "br";
      }
    } else if (encoding === "gz") {
      group.gzAbsPath = absPath;
    }
  }
  const fileList = Array.from(groups.values());
  await Promise.all(
    fileList.map(async (g) => {
      g.estimatedBytes = (await stat(g.primaryAbsPath)).size;
    })
  );
  const htmlTexts = [];
  const jsSamples = [];
  const remoteUrlMap = /* @__PURE__ */ new Map();
  const domImageRefs = /* @__PURE__ */ new Set();
  const unparsedAssets = [];
  const assets = await mapWithByteBudget(
    fileList,
    (g) => g.estimatedBytes,
    MAX_CONCURRENCY,
    MAX_INFLIGHT_BYTES,
    async (group) => {
      const ext = extname(group.logicalRelPath).toLowerCase();
      const category = classifyExtension(ext);
      const primaryBuf = await readFile(group.primaryAbsPath);
      const sha256 = createHash2("sha256").update(primaryBuf).digest("hex");
      const hasPrecompressedBr = Boolean(group.brAbsPath);
      const hasPrecompressedGz = Boolean(group.gzAbsPath);
      let diskBytes = primaryBuf.byteLength;
      let brotliBytes;
      let gzipBytes;
      let brotliSource = "measured";
      if (group.primaryEncoding === "br") {
        brotliBytes = primaryBuf.byteLength;
        brotliSource = "precompressed";
        gzipBytes = group.gzAbsPath ? (await stat(group.gzAbsPath)).size : Math.round(primaryBuf.byteLength * 1.15);
        diskBytes = primaryBuf.byteLength;
      } else if (group.primaryEncoding === "gz") {
        gzipBytes = primaryBuf.byteLength;
        if (group.brAbsPath) {
          brotliBytes = (await stat(group.brAbsPath)).size;
          brotliSource = "precompressed";
        } else {
          brotliBytes = Math.round(primaryBuf.byteLength * 0.88);
          brotliSource = "estimated-from-gzip";
        }
        diskBytes = primaryBuf.byteLength;
      } else {
        if (group.brAbsPath) {
          brotliBytes = (await stat(group.brAbsPath)).size;
          brotliSource = "precompressed";
        } else if (ALREADY_COMPRESSED_EXTS.has(ext) || primaryBuf.byteLength === 0) {
          brotliBytes = primaryBuf.byteLength;
          brotliSource = "measured";
        } else {
          const compressed = await brotliAsync(primaryBuf, {
            params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 }
          });
          brotliBytes = Math.min(primaryBuf.byteLength, compressed.byteLength);
          brotliSource = "measured";
        }
        if (group.gzAbsPath) {
          gzipBytes = (await stat(group.gzAbsPath)).size;
        } else if (ALREADY_COMPRESSED_EXTS.has(ext) || primaryBuf.byteLength === 0) {
          gzipBytes = primaryBuf.byteLength;
        } else {
          const compressed = await gzipAsync(primaryBuf, { level: 6 });
          gzipBytes = Math.min(primaryBuf.byteLength, compressed.byteLength);
        }
      }
      const entry = {
        path: group.logicalRelPath,
        category,
        diskBytes,
        gzipBytes,
        brotliBytes,
        brotliSource,
        hasPrecompressedBr,
        hasPrecompressedGz,
        sha256,
        estVramBytes: 0
      };
      if (group.primaryEncoding === "raw") {
        if (category === "texture") {
          const excluded = isNonGpuWebIcon(group.logicalRelPath, config?.excludeFromVram);
          const tex = analyzeTextureBuffer({
            buf: primaryBuf,
            name: group.logicalRelPath.split("/").pop() ?? group.logicalRelPath,
            sourcePath: group.logicalRelPath,
            ext,
            withMipmaps: config?.mipmaps !== false
          });
          if (tex) {
            tex.sha256 = sha256;
            entry.texture = tex;
            if (excluded) {
              entry.excludedFromVram = true;
              entry.estVramBytes = 0;
            } else {
              entry.estVramBytes = tex.estVramBytes;
            }
          } else {
            unparsedAssets.push({
              path: group.logicalRelPath,
              category,
              reason: `Failed to parse ${ext || "image"} header; VRAM excluded from totals`
            });
          }
        } else if (category === "glb") {
          const glb = ext === ".glb" ? parseGlbBuffer(primaryBuf, group.logicalRelPath) : parseGltfBuffer(primaryBuf, group.logicalRelPath);
          if (glb) {
            entry.glb = glb;
            entry.estVramBytes = glb.totalVramBytes;
          } else {
            unparsedAssets.push({
              path: group.logicalRelPath,
              category,
              reason: `Invalid or truncated ${ext} container; geometry & embedded texture VRAM excluded`
            });
          }
        } else if (category === "audio") {
          entry.audio = parseAudioBuffer(primaryBuf, ext);
        } else if (category === "html") {
          const text = primaryBuf.toString("utf8");
          htmlTexts.push({ path: group.logicalRelPath, text });
          extractDomImageRefs(text, false, domImageRefs);
          collectRemoteAssetUrls(text, group.logicalRelPath, remoteUrlMap);
        } else if (category === "css") {
          const text = primaryBuf.toString("utf8");
          extractDomImageRefs(text, true, domImageRefs);
          collectRemoteAssetUrls(text, group.logicalRelPath, remoteUrlMap);
        } else if (category === "js") {
          const text = primaryBuf.toString("utf8");
          if (jsSamples.length < 8) {
            jsSamples.push(text.slice(0, 65536));
          }
          collectRemoteAssetUrls(text, group.logicalRelPath, remoteUrlMap);
        } else if (ext === ".json" && primaryBuf.byteLength <= 2 * 1024 * 1024) {
          collectRemoteAssetUrls(primaryBuf.toString("utf8"), group.logicalRelPath, remoteUrlMap);
        }
      }
      return entry;
    }
  );
  const assetByPath = new Map(assets.map((a) => [a.path, a]));
  for (const asset of assets) {
    if (!asset.glb?.externalImageRefs.length) continue;
    const baseDir = dirname(asset.path);
    for (const ref of asset.glb.externalImageRefs) {
      const resolvedRel = posix.normalize(
        baseDir === "." ? ref.uri : `${baseDir}/${ref.uri}`
      );
      const target = assetByPath.get(resolvedRel);
      if (target?.texture && ref.slot !== "unknown") {
        target.texture.slot = ref.slot;
      }
    }
  }
  if (domImageRefs.size > 0) {
    for (const asset of assets) {
      if (!asset.texture || asset.texture.slot !== "standalone") continue;
      const lowerPath = asset.path.toLowerCase();
      const baseName = lowerPath.split("/").pop() ?? lowerPath;
      for (const ref of domImageRefs) {
        if (lowerPath === ref || lowerPath.endsWith(`/${ref}`) || baseName === ref) {
          asset.texture.slot = "dom-image";
          const decoded = calcUncompressedVramBytes(
            asset.texture.width,
            asset.texture.height,
            4,
            false
          );
          asset.texture.mipLevels = 1;
          asset.texture.estVramBytes = decoded.bytes;
          asset.texture.vramFormula = "DOM RGBA8 decoded bitmap (no mipmaps; excluded from WebGL VRAM)";
          asset.domImageMemoryBytes = decoded.bytes;
          asset.estVramBytes = 0;
          break;
        }
      }
    }
  }
  const engines = detectEngines(assets, jsSamples.join("\n"));
  if (engines.is2dOnly && config?.mipmaps === void 0) {
    for (const asset of assets) {
      if (asset.texture && asset.texture.compression === "uncompressed" && asset.texture.slot !== "dom-image" && !asset.excludedFromVram) {
        const base = calcUncompressedVramBytes(asset.texture.width, asset.texture.height, 4, false);
        asset.texture.mipLevels = 1;
        asset.texture.estVramBytes = base.bytes;
        asset.texture.vramFormula = "RGBA8 2D sprite (32 bpp, no mipmaps)";
        asset.estVramBytes = base.bytes;
      }
    }
  }
  const textures = [];
  for (const asset of assets) {
    if (asset.texture && !asset.excludedFromVram) {
      textures.push(asset.texture);
    }
    if (asset.glb?.embeddedTextures.length) {
      textures.push(...asset.glb.embeddedTextures);
    }
  }
  const remoteKindRank = {
    "3d": 5,
    wasm: 4,
    video: 3,
    texture: 2,
    audio: 1
  };
  const remoteAssets = Array.from(remoteUrlMap.entries()).map(([url, info]) => ({
    url,
    kind: info.kind,
    referencedBy: Array.from(info.refs).slice(0, 5)
  })).sort((a, b) => remoteKindRank[b.kind] - remoteKindRank[a.kind] || a.url.localeCompare(b.url)).slice(0, 50);
  const largeWasmPaths = assets.filter((a) => a.category === "wasm" && a.diskBytes >= 256 * 1024).map((a) => a.path);
  const htmlFindings = htmlTexts.map(
    (h) => analyzeHtmlEntry(h.path, h.text, largeWasmPaths)
  );
  assets.sort((a, b) => b.brotliBytes - a.brotliBytes);
  textures.sort((a, b) => b.estVramBytes - a.estVramBytes);
  return {
    assets,
    textures,
    htmlFindings,
    remoteAssets,
    unparsedAssets,
    engines,
    ignoredSourceMaps
  };
}

// src/reporters/terminal.ts
var import_picocolors = __toESM(require_picocolors(), 1);
function statusBadge(status) {
  if (status === "pass") return import_picocolors.default.green("\u2713 PASS");
  if (status === "warn") return import_picocolors.default.yellow("\u26A0 WARN");
  return import_picocolors.default.red("\u2717 FAIL");
}
function severityTag(sev) {
  if (sev === "critical") return import_picocolors.default.bgRed(import_picocolors.default.white(" CRITICAL "));
  if (sev === "high") return import_picocolors.default.red("[HIGH]");
  if (sev === "medium") return import_picocolors.default.yellow("[MED]");
  return import_picocolors.default.cyan("[LOW]");
}
function bar(ratio, width = 16) {
  const filled = Math.max(0, Math.min(width, Math.round(ratio * width)));
  return "\u2588".repeat(filled) + "\u2591".repeat(width - filled);
}
function padEnd(str, len) {
  return str.length >= len ? str : str + " ".repeat(len - str.length);
}
function renderTerminalReport(report, top = 8) {
  const lines = [];
  const { totals, network, preset } = report;
  lines.push("");
  lines.push(
    `${import_picocolors.default.bold(import_picocolors.default.cyan(`glxray v${report.toolVersion}`))} \xB7 ${import_picocolors.default.bold(report.targetDir)}  ${import_picocolors.default.dim(
      `[preset: ${preset} | ${network.name}]`
    )}  ${import_picocolors.default.dim(`(${totals.files} files in ${(report.scanDurationMs / 1e3).toFixed(2)}s)`)}`
  );
  lines.push(
    `${import_picocolors.default.dim("Detected stack:")} ${report.engines.detected.join(", ")}${totals.ignoredSourceMaps > 0 ? import_picocolors.default.dim(` \xB7 ignored ${totals.ignoredSourceMaps} .map file(s)`) : ""}`
  );
  lines.push("");
  const transferBudget = report.budgets.find((b) => b.metric === "brotliTransfer");
  const vramBudget = report.budgets.find((b) => b.metric === "estVram");
  lines.push(import_picocolors.default.bold("  THREE LEDGERS"));
  lines.push(
    `  ${padEnd("Disk Size", 20)} ${import_picocolors.default.bold(padEnd(formatBytes(totals.diskBytes), 12))} ${import_picocolors.default.dim(
      `(${totals.files} logical assets)`
    )}`
  );
  lines.push(
    `  ${padEnd("Brotli Transfer", 20)} ${import_picocolors.default.bold(padEnd(formatBytes(totals.brotliBytes), 12))} ${transferBudget ? statusBadge(transferBudget.status) : ""}  ${import_picocolors.default.dim(
      `gzip ${formatBytes(totals.gzipBytes)} \xB7 est. ${formatMs(totals.estTransferBaselineMs)} @ ${network.name}`
    )}`
  );
  lines.push(
    `  ${padEnd("Static Asset VRAM", 20)} ${import_picocolors.default.bold(padEnd(formatBytes(totals.estVramBytes), 12))} ${vramBudget ? statusBadge(vramBudget.status) : ""}  ${import_picocolors.default.dim(
      `textures ${formatBytes(totals.estTextureVramBytes)} + geo ${formatBytes(totals.estGeometryVramBytes)} (scope: ${report.budgetScope}; excl. RenderTargets)`
    )}`
  );
  if (totals.estDomImageMemoryBytes > 0) {
    lines.push(
      `  ${padEnd("DOM Image RAM", 20)} ${import_picocolors.default.bold(padEnd(formatBytes(totals.estDomImageMemoryBytes), 12))} ${import_picocolors.default.dim(
        "(HTML/CSS <img> bitmap decode; excluded from WebGL VRAM)"
      )}`
    );
  }
  if (report.unparsedAssets.length > 0) {
    lines.push(
      `  ${padEnd("Unparsed Assets", 20)} ${import_picocolors.default.yellow(padEnd(`${report.unparsedAssets.length} file(s)`, 12))} ${import_picocolors.default.yellow("\u26A0 WARN")}  ${import_picocolors.default.dim(
        report.unparsedAssets.slice(0, 2).map((u) => u.path).join(", ")
      )}`
    );
  }
  const extraBudgets = report.budgets.filter(
    (b) => b.metric !== "brotliTransfer" && b.metric !== "estVram" && b.status !== "pass"
  );
  for (const b of extraBudgets) {
    const valStr = b.unit === "bytes" ? formatBytes(b.actual) : b.unit === "px" ? `${b.actual}px` : b.unit === "ms" ? formatMs(b.actual) : String(b.actual);
    const lim = b.failLimit ?? b.warnLimit;
    const limStr = lim === void 0 ? "" : b.unit === "bytes" ? formatBytes(lim) : b.unit === "px" ? `${lim}px` : b.unit === "ms" ? formatMs(lim) : String(lim);
    lines.push(
      `  ${padEnd(b.label, 20)} ${import_picocolors.default.bold(padEnd(valStr, 12))} ${statusBadge(b.status)}  ${import_picocolors.default.dim(
        limStr ? `(limit: ${limStr})` : ""
      )}`
    );
  }
  if (report.diff) {
    lines.push("");
    lines.push(import_picocolors.default.bold("  DIFF VS BASELINE"));
    lines.push(
      `  Transfer (br): ${report.diff.brotliDeltaBytes > 0 ? import_picocolors.default.red(formatDeltaBytes(report.diff.brotliDeltaBytes)) : import_picocolors.default.green(formatDeltaBytes(report.diff.brotliDeltaBytes))}  |  Est. VRAM: ${report.diff.vramDeltaBytes > 0 ? import_picocolors.default.red(formatDeltaBytes(report.diff.vramDeltaBytes)) : import_picocolors.default.green(formatDeltaBytes(report.diff.vramDeltaBytes))}  |  Transfer Baseline: ${formatDeltaMs(report.diff.transferMsDelta)}`
    );
  }
  if (report.byCategory.length > 0) {
    lines.push("");
    lines.push(import_picocolors.default.bold("  BREAKDOWN BY CATEGORY (Transfer vs Est. VRAM)"));
    const maxTransfer = Math.max(1, ...report.byCategory.map((c) => c.brotliBytes));
    for (const cat of report.byCategory) {
      const ratio = cat.brotliBytes / maxTransfer;
      const vramCol = cat.estVramBytes > 0 ? import_picocolors.default.magenta(`VRAM ${formatBytes(cat.estVramBytes)}`) : import_picocolors.default.dim("-");
      lines.push(
        `  ${padEnd(cat.category, 12)} ${import_picocolors.default.cyan(bar(ratio, 14))} ${padEnd(
          formatBytes(cat.brotliBytes),
          10
        )} ${import_picocolors.default.dim(`(${String(cat.count).padStart(3)} files)`)}  ${vramCol}`
      );
    }
  }
  if (report.scenes && report.scenes.length > 0) {
    lines.push("");
    lines.push(import_picocolors.default.bold("  SCENES BREAKDOWN"));
    for (const s of report.scenes) {
      lines.push(
        `  ${padEnd(s.name, 16)} ${padEnd(formatBytes(s.brotliBytes), 10)} br  ${import_picocolors.default.magenta(
          `VRAM ${formatBytes(s.estVramBytes)}`
        )}  ${import_picocolors.default.dim(`(${s.files} files)`)}`
      );
    }
  }
  const topTextures = report.textures.filter((t) => t.slot !== "dom-image").slice(0, Math.min(top, 5));
  if (topTextures.length > 0) {
    lines.push("");
    lines.push(import_picocolors.default.bold("  TOP GPU VRAM TEXTURES (Disk -> GPU Expansion)"));
    for (const tex of topTextures) {
      const ratio = tex.diskBytes > 0 ? (tex.estVramBytes / tex.diskBytes).toFixed(1) : "0";
      const vramColor = tex.estVramBytes >= 20 * 1024 * 1024 ? import_picocolors.default.red : import_picocolors.default.yellow;
      lines.push(
        `  ${vramColor(padEnd(formatBytes(tex.estVramBytes), 10))} ${import_picocolors.default.dim(
          `<- ${padEnd(formatBytes(tex.diskBytes), 9)} (${ratio}x)`
        )} ${tex.width}x${tex.height} ${tex.format.toUpperCase()}  ${tex.sourcePath}`
      );
    }
  }
  if (report.remoteAssets.length > 0) {
    lines.push("");
    lines.push(
      `${import_picocolors.default.bold("  REMOTE ASSET URLS DETECTED")} ${import_picocolors.default.dim(
        `(${report.remoteAssets.length} unaudited by static scan)`
      )}`
    );
    for (const r of report.remoteAssets.slice(0, 5)) {
      lines.push(`  ${import_picocolors.default.yellow(`[${r.kind}]`.padEnd(10))} ${r.url}`);
    }
    if (report.remoteAssets.length > 5) {
      lines.push(import_picocolors.default.dim(`  ... and ${report.remoteAssets.length - 5} more`));
    }
  }
  lines.push("");
  if (report.prescriptions.length === 0) {
    lines.push(import_picocolors.default.green("  \u2713 No major asset bloat or VRAM issues detected."));
  } else {
    const shown = report.prescriptions.slice(0, top);
    const totalSaveTransfer = report.prescriptions.reduce((s, p) => s + p.estSaveTransferBytes, 0);
    const totalSaveVram = report.prescriptions.reduce((s, p) => s + p.estSaveVramBytes, 0);
    lines.push(
      `${import_picocolors.default.bold(`  ACTIONABLE PRESCRIPTIONS`)} ${import_picocolors.default.dim(
        `(showing ${shown.length}/${report.prescriptions.length} \xB7 potential savings up to ${formatBytes(
          totalSaveTransfer
        )} transfer, ${formatBytes(totalSaveVram)} VRAM)`
      )}`
    );
    for (const rx of shown) {
      const savings = [];
      if (rx.estSaveVramBytes > 0) savings.push(`-${formatBytes(rx.estSaveVramBytes)} VRAM`);
      if (rx.estSaveTransferBytes > 0) {
        savings.push(
          `-${formatBytes(rx.estSaveTransferBytes)} transfer (-${formatMs(rx.estSaveTransferMs)})`
        );
      }
      lines.push("");
      lines.push(`  ${severityTag(rx.severity)} ${import_picocolors.default.bold(rx.title)}`);
      lines.push(`    ${import_picocolors.default.dim("Target:")} ${rx.target}`);
      lines.push(`    ${rx.detail}`);
      if (savings.length > 0) {
        lines.push(`    ${import_picocolors.default.green("Est. Save:")} ${import_picocolors.default.green(savings.join(" \xB7 "))}`);
      }
      if (rx.command) {
        lines.push(`    ${import_picocolors.default.dim("Run:")} ${import_picocolors.default.cyan(rx.command)}`);
      }
    }
  }
  lines.push("");
  for (const caveat of report.caveats) {
    lines.push(import_picocolors.default.dim(`  * ${caveat}`));
  }
  lines.push("");
  lines.push(
    `  ${import_picocolors.default.bold("Overall Verdict:")} ${statusBadge(report.status)} ${import_picocolors.default.dim(
      `(exit code ${report.exitCode})`
    )}`
  );
  lines.push("");
  return lines.join("\n");
}

// src/reporters/json.ts
function renderFullJson(report) {
  return JSON.stringify(report, null, 2);
}

// src/reporters/markdown.ts
var STICKY_COMMENT_MARKER = "<!-- glxray-report -->";
function statusEmoji(status) {
  if (status === "pass") return "\u{1F7E2} PASS";
  if (status === "warn") return "\u{1F7E1} WARN";
  return "\u{1F534} FAIL";
}
function escapePipe(text) {
  return text.replace(/\|/g, "\\|");
}
function renderMarkdownReport(report, top = 8) {
  const { totals, diff } = report;
  const lines = [
    STICKY_COMMENT_MARKER,
    `### \u{1FA7B} glxray Build Audit \u2014 ${statusEmoji(report.status)}`,
    "",
    `> **Preset**: \`${report.preset}\` \xB7 **Scope**: \`${report.budgetScope}\` \xB7 **Network**: \`${report.network.label}\` \xB7 **Files**: ${totals.files} \xB7 **Scan**: ${(report.scanDurationMs / 1e3).toFixed(2)}s`,
    "",
    "| Metric | Current | Delta vs Base | Budget | Status |",
    "| :--- | ---: | ---: | ---: | :---: |"
  ];
  const transferBudget = report.budgets.find((b) => b.metric === "brotliTransfer");
  const vramBudget = report.budgets.find((b) => b.metric === "estVram");
  lines.push(
    `| **Disk Size** | ${formatBytes(totals.diskBytes)} | ${diff ? formatDeltaBytes(diff.diskDeltaBytes) : "\u2014"} | \u2014 | \u2014 |`
  );
  lines.push(
    `| **Brotli Transfer** | ${formatBytes(totals.brotliBytes)} | ${diff ? formatDeltaBytes(diff.brotliDeltaBytes) : "\u2014"} | ${transferBudget?.failLimit ? formatBytes(transferBudget.failLimit) : "\u2014"} | ${transferBudget ? statusEmoji(transferBudget.status) : "\u2014"} |`
  );
  lines.push(
    `| **Est. Static Asset VRAM**\\*\\* | **${formatBytes(totals.estVramBytes)}** | ${diff ? `**${formatDeltaBytes(diff.vramDeltaBytes)}**` : "\u2014"} | ${vramBudget?.failLimit ? formatBytes(vramBudget.failLimit) : "\u2014"} | ${vramBudget ? statusEmoji(vramBudget.status) : "\u2014"} |`
  );
  lines.push(
    `| **Est. Transfer Baseline**\\* | ${formatMs(totals.estTransferBaselineMs)} | ${diff ? formatDeltaMs(diff.transferMsDelta) : "\u2014"} | \u2014 | \u2014 |`
  );
  if (diff && diff.topChanges.length > 0) {
    lines.push("");
    lines.push("#### Changed Assets (Top Regressions / Deltas)");
    lines.push("| File | Change | Transfer \u0394 (br) | Est. VRAM \u0394 | Current VRAM |");
    lines.push("| :--- | :---: | ---: | ---: | ---: |");
    for (const c of diff.topChanges.slice(0, top)) {
      lines.push(
        `| \`${escapePipe(c.path)}\` | ${c.status} | ${formatDeltaBytes(c.brotliDeltaBytes)} | ${formatDeltaBytes(c.vramDeltaBytes)} | ${c.currentVramBytes > 0 ? formatBytes(c.currentVramBytes) : "\u2014"} |`
      );
    }
  }
  if (report.prescriptions.length > 0) {
    lines.push("");
    lines.push("#### Top Actionable Prescriptions");
    lines.push("| Severity | Target | Issue | Est. Savings |");
    lines.push("| :---: | :--- | :--- | :--- |");
    for (const rx of report.prescriptions.slice(0, 6)) {
      const saveParts = [];
      if (rx.estSaveVramBytes > 0) saveParts.push(`-${formatBytes(rx.estSaveVramBytes)} VRAM`);
      if (rx.estSaveTransferBytes > 0) {
        saveParts.push(`-${formatBytes(rx.estSaveTransferBytes)} transfer`);
      }
      lines.push(
        `| \`${rx.severity.toUpperCase()}\` | \`${escapePipe(rx.target)}\` | ${escapePipe(rx.title)} | ${saveParts.join(", ") || "See detail"} |`
      );
    }
    const seenCmds = /* @__PURE__ */ new Set();
    const withCommands = report.prescriptions.filter((p) => {
      if (!p.command || seenCmds.has(p.command)) return false;
      seenCmds.add(p.command);
      return true;
    }).slice(0, 5);
    if (withCommands.length > 0) {
      lines.push("");
      lines.push("<details>");
      lines.push("<summary>Copyable optimization commands</summary>");
      lines.push("");
      lines.push("```bash");
      for (const rx of withCommands) {
        lines.push(`# ${rx.target} (${rx.rule})`);
        lines.push(rx.command);
      }
      lines.push("```");
      lines.push("</details>");
    }
  }
  if (report.unparsedAssets.length > 0) {
    lines.push("");
    lines.push(
      `> \u26A0\uFE0F **Unparsed Assets**: ${report.unparsedAssets.length} file(s) failed header parsing (\`${report.unparsedAssets.slice(0, 3).map((u) => escapePipe(u.path)).join("`, `")}\`) \u2014 their VRAM is excluded from totals.`
    );
  }
  if (report.remoteAssets.length > 0) {
    const heavyCount = report.remoteAssets.filter((r) => r.kind === "3d" || r.kind === "wasm").length;
    lines.push("");
    lines.push(
      `> \u26A0\uFE0F **Unaudited Remote Assets**: Detected ${report.remoteAssets.length} hardcoded CDN/remote asset URL(s) (${heavyCount} 3D/Wasm) in JS/HTML/JSON \u2014 not counted in local \`dist/\` totals.`
    );
  }
  lines.push("");
  lines.push(
    `<sub>* Pure network transfer baseline at ${report.network.label}; excludes JS/Wasm parsing and GPU shader compilation. ** Static texture & geometry VRAM estimate only (excludes runtime RenderTargets, MSAA/post-processing FBOs, shadow maps, and live device peak). Audited by <a href="https://www.npmjs.com/package/glxray">glxray</a> v${report.toolVersion}.</sub>`
  );
  return lines.join("\n");
}

// src/reporters/html.ts
function escapeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}
function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return ch;
    }
  });
}
function buildTreemapData(report) {
  const items = [];
  for (const asset of report.assets) {
    if (asset.glb && asset.glb.embeddedTextures.length > 0) {
      const embeddedDiskSum = asset.glb.embeddedTextures.reduce((s, t) => s + t.diskBytes, 0);
      const nonTexDisk = Math.max(0, asset.diskBytes - embeddedDiskSum);
      const scaleBr = asset.diskBytes > 0 ? asset.brotliBytes / asset.diskBytes : 1;
      if (nonTexDisk > 0 || asset.glb.geometryVramBytes > 0) {
        items.push({
          id: `${asset.path}#geometry`,
          label: `${asset.path.split("/").pop()} (mesh)`,
          path: `${asset.path} [geometry & scene]`,
          category: "glb",
          disk: nonTexDisk,
          transfer: Math.round(nonTexDisk * scaleBr),
          vram: asset.glb.geometryVramBytes,
          meta: `${asset.glb.triangleCount.toLocaleString()} tris \xB7 ${asset.glb.hasDraco ? "Draco" : asset.glb.hasMeshopt ? "Meshopt" : "Uncompressed mesh"}`
        });
      }
      for (const tex of asset.glb.embeddedTextures) {
        items.push({
          id: tex.sourcePath,
          label: tex.name,
          path: tex.sourcePath,
          category: "glb-texture",
          disk: tex.diskBytes,
          transfer: Math.round(tex.diskBytes * scaleBr),
          vram: tex.estVramBytes,
          meta: `${tex.width}x${tex.height} ${tex.format.toUpperCase()} [${tex.slot}] \xB7 ${tex.vramFormula}`
        });
      }
      continue;
    }
    const meta = asset.texture ? `${asset.texture.width}x${asset.texture.height} ${asset.texture.format.toUpperCase()} \xB7 ${asset.texture.vramFormula}` : asset.audio ? `${asset.audio.format.toUpperCase()}${asset.audio.durationSec ? ` \xB7 ${asset.audio.durationSec}s` : ""}` : asset.glb ? `${asset.glb.triangleCount.toLocaleString()} tris` : asset.category.toUpperCase();
    items.push({
      id: asset.path,
      label: asset.path.split("/").pop() ?? asset.path,
      path: asset.path,
      category: asset.category,
      disk: asset.diskBytes,
      transfer: asset.brotliBytes,
      vram: asset.estVramBytes,
      meta
    });
  }
  return items;
}
function renderHtmlReport(report) {
  const payload = {
    meta: {
      toolVersion: report.toolVersion,
      generatedAt: report.generatedAt,
      targetDir: report.targetDir,
      preset: report.preset,
      network: report.network,
      status: report.status,
      scanDurationMs: report.scanDurationMs,
      engines: report.engines.detected
    },
    totals: report.totals,
    budgets: report.budgets,
    prescriptions: report.prescriptions.slice(0, 20),
    caveats: report.caveats,
    items: buildTreemapData(report)
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>glxray Report \u2014 ${escapeHtml(report.targetDir)}</title>
<style>
  :root {
    --bg: #0b0f17;
    --surface: #131926;
    --surface-2: #1a2233;
    --border: #253047;
    --text: #e6edf7;
    --muted: #8b9bb4;
    --pass: #22c55e;
    --warn: #f59e0b;
    --fail: #ef4444;
    --accent: #38bdf8;
    --vram: #f43f5e;
    --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  @media (prefers-color-scheme: light) {
    :root {
      --bg: #f6f8fb;
      --surface: #ffffff;
      --surface-2: #f0f4fa;
      --border: #d8e1ee;
      --text: #0f172a;
      --muted: #475569;
      --accent: #0284c7;
      --vram: #e11d48;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 24px;
    background: var(--bg);
    color: var(--text);
    font-family: var(--sans);
    line-height: 1.5;
  }
  .wrap { max-width: 1180px; margin: 0 auto; }
  header {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 12px; margin-bottom: 20px;
  }
  .brand { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
  .brand span { color: var(--accent); font-family: var(--mono); }
  .meta-line { font-size: 13px; color: var(--muted); font-family: var(--mono); }
  .badge {
    display: inline-block; padding: 3px 10px; border-radius: 999px;
    font-size: 12px; font-weight: 700; font-family: var(--mono); text-transform: uppercase;
  }
  .badge-pass { background: rgba(34,197,94,0.16); color: var(--pass); border: 1px solid rgba(34,197,94,0.4); }
  .badge-warn { background: rgba(245,158,11,0.16); color: var(--warn); border: 1px solid rgba(245,158,11,0.4); }
  .badge-fail { background: rgba(239,68,68,0.18); color: var(--fail); border: 1px solid rgba(239,68,68,0.45); }

  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-bottom: 20px; }
  .card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px;
  }
  .card-label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  .card-val { font-size: 24px; font-weight: 700; font-family: var(--mono); margin: 4px 0; }
  .card-sub { font-size: 12px; color: var(--muted); font-family: var(--mono); }

  .panel {
    background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
    padding: 16px; margin-bottom: 20px;
  }
  .panel-head {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 12px; margin-bottom: 12px;
  }
  .panel-title { font-size: 15px; font-weight: 700; margin: 0; }
  .tabs { display: inline-flex; background: var(--surface-2); border: 1px solid var(--border); border-radius: 8px; padding: 3px; gap: 3px; }
  .tab {
    border: 0; background: transparent; color: var(--muted); font-size: 13px; font-weight: 600;
    padding: 6px 12px; border-radius: 6px; cursor: pointer; font-family: var(--sans);
  }
  .tab.active { background: var(--accent); color: #fff; }
  .tab.active[data-mode="vram"] { background: var(--vram); }

  .treemap-box { position: relative; width: 100%; height: 420px; border-radius: 8px; overflow: hidden; background: var(--surface-2); }
  svg { width: 100%; height: 100%; display: block; }
  .tile rect { stroke: var(--bg); stroke-width: 1.5; transition: opacity 0.12s; cursor: pointer; }
  .tile:hover rect { opacity: 0.85; stroke: #fff; stroke-width: 2; }
  .tile text { pointer-events: none; fill: #fff; font-family: var(--mono); text-shadow: 0 1px 2px rgba(0,0,0,0.65); }

  .legend { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 10px; font-size: 12px; color: var(--muted); }
  .legend-item { display: inline-flex; align-items: center; gap: 6px; }
  .swatch { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }

  .tooltip {
    position: fixed; z-index: 99; pointer-events: none; display: none;
    background: #0f172a; color: #f8fafc; border: 1px solid #334155;
    border-radius: 8px; padding: 10px 12px; font-size: 12px; max-width: 380px;
    box-shadow: 0 10px 28px rgba(0,0,0,0.45); font-family: var(--mono);
  }
  .rx-list { display: grid; gap: 10px; }
  .rx {
    background: var(--surface-2); border: 1px solid var(--border); border-radius: 8px; padding: 12px 14px;
  }
  .rx-top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 4px; }
  .sev { font-size: 11px; font-weight: 700; font-family: var(--mono); padding: 2px 7px; border-radius: 4px; text-transform: uppercase; }
  .sev-critical { background: rgba(239,68,68,0.22); color: #f87171; }
  .sev-high { background: rgba(249,115,22,0.2); color: #fb923c; }
  .sev-medium { background: rgba(245,158,11,0.2); color: #fbbf24; }
  .sev-low { background: rgba(56,189,248,0.18); color: #38bdf8; }
  .rx-title { font-weight: 600; font-size: 14px; }
  .rx-target { font-size: 12px; color: var(--muted); font-family: var(--mono); word-break: break-all; }
  .rx-detail { font-size: 13px; margin: 6px 0; }
  .rx-save { font-size: 12px; font-family: var(--mono); color: var(--pass); font-weight: 600; }
  .cmd-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
  .cmd {
    flex: 1; background: var(--bg); border: 1px solid var(--border); border-radius: 6px;
    padding: 6px 10px; font-family: var(--mono); font-size: 12px; overflow-x: auto; white-space: nowrap;
  }
  .copy-btn {
    border: 1px solid var(--border); background: var(--surface); color: var(--text);
    border-radius: 6px; padding: 6px 10px; font-size: 12px; cursor: pointer;
  }
  .copy-btn:hover { border-color: var(--accent); }
  footer { font-size: 12px; color: var(--muted); margin-top: 16px; }
  footer ul { margin: 6px 0 0 18px; padding: 0; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <div class="brand"><span>glxray</span> Build X-Ray Report</div>
      <div class="meta-line" id="meta-line"></div>
    </div>
    <div id="verdict-badge"></div>
  </header>

  <section class="cards" id="cards"></section>

  <section class="panel">
    <div class="panel-head">
      <h2 class="panel-title" id="treemap-title">Asset Treemap</h2>
      <div class="tabs" role="tablist">
        <button class="tab active" data-mode="vram">Static Asset VRAM</button>
        <button class="tab" data-mode="transfer">Transfer (Brotli)</button>
        <button class="tab" data-mode="disk">Disk Size</button>
      </div>
    </div>
    <div class="treemap-box" id="treemap-box">
      <svg id="treemap-svg"></svg>
    </div>
    <div class="legend" id="legend"></div>
  </section>

  <section class="panel">
    <div class="panel-head">
      <h2 class="panel-title">Actionable Prescriptions</h2>
    </div>
    <div class="rx-list" id="rx-list"></div>
  </section>

  <footer>
    <strong>Methodology &amp; Caveats</strong>
    <ul id="caveats"></ul>
  </footer>
</div>
<div class="tooltip" id="tooltip"></div>

<script>
const DATA = ${escapeJsonForScript(payload)};

const COLORS = {
  'glb-texture': '#e11d48',
  texture: '#f97316',
  glb: '#8b5cf6',
  wasm: '#0ea5e9',
  js: '#3b82f6',
  audio: '#10b981',
  'engine-data': '#ec4899',
  css: '#06b6d4',
  font: '#6366f1',
  html: '#64748b',
  other: '#475569',
};

function fmtBytes(b) {
  const abs = Math.abs(b);
  if (abs >= 1048576) return (b / 1048576).toFixed(abs >= 104857600 ? 1 : 2) + ' MB';
  if (abs >= 1024) return (b / 1024).toFixed(abs >= 102400 ? 0 : 1) + ' KB';
  return Math.round(b) + ' B';
}
function fmtMs(ms) {
  return ms >= 1000 ? (ms / 1000).toFixed(1) + 's' : Math.round(ms) + 'ms';
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// Header & cards
document.getElementById('meta-line').textContent =
  DATA.meta.targetDir + ' \xB7 preset: ' + DATA.meta.preset + ' \xB7 ' + DATA.meta.network.label +
  ' \xB7 ' + DATA.totals.files + ' files (' + (DATA.meta.scanDurationMs / 1000).toFixed(2) + 's)';
document.getElementById('verdict-badge').innerHTML =
  '<span class="badge badge-' + DATA.meta.status + '">' + DATA.meta.status + '</span>';

const tBudget = DATA.budgets.find(b => b.metric === 'brotliTransfer');
const vBudget = DATA.budgets.find(b => b.metric === 'estVram');
document.getElementById('cards').innerHTML = [
  {
    label: 'Disk Size',
    val: fmtBytes(DATA.totals.diskBytes),
    sub: DATA.totals.files + ' logical assets'
  },
  {
    label: 'Brotli Transfer',
    val: fmtBytes(DATA.totals.brotliBytes),
    sub: 'gzip ' + fmtBytes(DATA.totals.gzipBytes) + (tBudget && tBudget.failLimit ? ' \xB7 limit ' + fmtBytes(tBudget.failLimit) : ''),
    status: tBudget ? tBudget.status : null
  },
  {
    label: 'Est. Static Asset VRAM',
    val: fmtBytes(DATA.totals.estVramBytes),
    sub: 'tex ' + fmtBytes(DATA.totals.estTextureVramBytes) + ' + geo ' + fmtBytes(DATA.totals.estGeometryVramBytes) + ' (excl. RenderTargets)' + (vBudget && vBudget.failLimit ? ' \xB7 limit ' + fmtBytes(vBudget.failLimit) : ''),
    status: vBudget ? vBudget.status : null
  },
  {
    label: 'Est. Transfer Baseline*',
    val: fmtMs(DATA.totals.estTransferBaselineMs),
    sub: DATA.meta.network.name + ' (network only)'
  }
].map(c => '<div class="card"><div class="card-label">' + c.label +
  (c.status ? ' <span class="badge badge-' + c.status + '" style="float:right;padding:1px 7px;font-size:10px">' + c.status + '</span>' : '') +
  '</div><div class="card-val">' + c.val + '</div><div class="card-sub">' + c.sub + '</div></div>').join('');

// Squarified Treemap layout (Bruls et al.)
function squarify(items, x, y, w, h) {
  const valid = items.filter(d => d.val > 0).sort((a, b) => b.val - a.val);
  const total = valid.reduce((s, d) => s + d.val, 0);
  if (!valid.length || total <= 0 || w <= 0 || h <= 0) return [];
  const scale = (w * h) / total;
  const nodes = valid.map(d => ({ ...d, area: d.val * scale }));
  const rects = [];

  function worst(row, side) {
    if (!row.length) return Infinity;
    const sum = row.reduce((s, d) => s + d.area, 0);
    const maxA = Math.max(...row.map(d => d.area));
    const minA = Math.min(...row.map(d => d.area));
    const s2 = side * side;
    return Math.max((s2 * maxA) / (sum * sum), (sum * sum) / (s2 * minA));
  }

  let rx = x, ry = y, rw = w, rh = h;
  let i = 0;
  while (i < nodes.length) {
    const side = Math.min(rw, rh);
    const row = [nodes[i++]];
    while (i < nodes.length) {
      const next = [...row, nodes[i]];
      if (worst(next, side) <= worst(row, side)) {
        row.push(nodes[i++]);
      } else break;
    }
    const rowArea = row.reduce((s, d) => s + d.area, 0);
    if (rw >= rh) {
      const colW = rowArea / rh;
      let cy = ry;
      for (const d of row) {
        const ch = d.area / colW;
        rects.push({ ...d, x: rx, y: cy, w: colW, h: ch });
        cy += ch;
      }
      rx += colW; rw -= colW;
    } else {
      const rowH = rowArea / rw;
      let cx = rx;
      for (const d of row) {
        const cw = d.area / rowH;
        rects.push({ ...d, x: cx, y: ry, w: cw, h: rowH });
        cx += cw;
      }
      ry += rowH; rh -= rowH;
    }
  }
  return rects;
}

let currentMode = DATA.totals.estVramBytes > 0 ? 'vram' : 'transfer';
const svg = document.getElementById('treemap-svg');
const tooltip = document.getElementById('tooltip');

function renderTreemap() {
  document.querySelectorAll('.tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === currentMode);
  });
  const box = document.getElementById('treemap-box');
  const W = Math.max(320, box.clientWidth);
  const H = box.clientHeight;
  const mapped = DATA.items.map(it => ({ ...it, val: it[currentMode] || 0 })).filter(it => it.val > 0);
  const totalVal = mapped.reduce((s, d) => s + d.val, 0);
  const titleMap = { vram: 'Est. Static Asset VRAM Treemap (Textures + Geometry)', transfer: 'Brotli Transfer Treemap', disk: 'Disk Size Treemap' };
  document.getElementById('treemap-title').textContent = titleMap[currentMode] + ' (' + fmtBytes(totalVal) + ')';

  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  if (!mapped.length) {
    svg.innerHTML = '<text x="50%" y="50%" text-anchor="middle" fill="#94a3b8" font-size="14">No GPU VRAM assets detected in this directory. Switch to Transfer or Disk view.</text>';
    return;
  }

  const rects = squarify(mapped, 0, 0, W, H);
  const usedCats = new Set();
  svg.innerHTML = rects.map((r, idx) => {
    usedCats.add(r.category);
    const fill = COLORS[r.category] || COLORS.other;
    const pct = ((r.val / totalVal) * 100).toFixed(1);
    const showLabel = r.w > 78 && r.h > 34;
    const showSub = r.w > 78 && r.h > 50;
    const maxChars = Math.max(4, Math.floor((r.w - 12) / 7));
    const lbl = r.label.length > maxChars ? r.label.slice(0, maxChars - 1) + '\u2026' : r.label;
    return '<g class="tile" data-idx="' + idx + '">' +
      '<rect x="' + r.x.toFixed(1) + '" y="' + r.y.toFixed(1) + '" width="' + Math.max(0, r.w).toFixed(1) + '" height="' + Math.max(0, r.h).toFixed(1) + '" fill="' + fill + '" rx="3" />' +
      (showLabel ? '<text x="' + (r.x + 7).toFixed(1) + '" y="' + (r.y + 18).toFixed(1) + '" font-size="12" font-weight="600">' + esc(lbl) + '</text>' : '') +
      (showSub ? '<text x="' + (r.x + 7).toFixed(1) + '" y="' + (r.y + 34).toFixed(1) + '" font-size="11" opacity="0.9">' + fmtBytes(r.val) + ' (' + pct + '%)</text>' : '') +
      '</g>';
  }).join('');

  document.getElementById('legend').innerHTML = Array.from(usedCats).map(c =>
    '<span class="legend-item"><span class="swatch" style="background:' + (COLORS[c] || COLORS.other) + '"></span>' + esc(c) + '</span>'
  ).join('');

  svg.querySelectorAll('.tile').forEach(el => {
    const r = rects[Number(el.dataset.idx)];
    el.addEventListener('mousemove', e => {
      tooltip.style.display = 'block';
      tooltip.style.left = Math.min(window.innerWidth - 390, e.clientX + 14) + 'px';
      tooltip.style.top = Math.min(window.innerHeight - 150, e.clientY + 14) + 'px';
      tooltip.innerHTML =
        '<div style="font-weight:700;margin-bottom:4px;word-break:break-all">' + esc(r.path) + '</div>' +
        '<div>Disk: ' + fmtBytes(r.disk) + ' \xB7 Transfer(br): ' + fmtBytes(r.transfer) + '</div>' +
        '<div style="color:#fb7185;font-weight:700">Static VRAM: ' + fmtBytes(r.vram) + '</div>' +
        '<div style="color:#94a3b8;margin-top:4px">' + esc(r.meta) + '</div>';
    });
    el.addEventListener('mouseleave', () => { tooltip.style.display = 'none'; });
  });
}

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => { currentMode = btn.dataset.mode; renderTreemap(); });
});
window.addEventListener('resize', renderTreemap);
renderTreemap();

// Prescriptions
const rxList = document.getElementById('rx-list');
if (!DATA.prescriptions.length) {
  rxList.innerHTML = '<div style="color:var(--pass);font-weight:600">No major asset bloat or VRAM issues detected.</div>';
} else {
  rxList.innerHTML = DATA.prescriptions.map((rx, idx) => {
    const saves = [];
    if (rx.estSaveVramBytes > 0) saves.push('-' + fmtBytes(rx.estSaveVramBytes) + ' VRAM');
    if (rx.estSaveTransferBytes > 0) saves.push('-' + fmtBytes(rx.estSaveTransferBytes) + ' transfer (-' + fmtMs(rx.estSaveTransferMs) + ')');
    return '<div class="rx">' +
      '<div class="rx-top"><span class="sev sev-' + rx.severity + '">' + rx.severity + '</span><span class="rx-title">' + esc(rx.title) + '</span></div>' +
      '<div class="rx-target">' + esc(rx.target) + '</div>' +
      '<div class="rx-detail">' + esc(rx.detail) + '</div>' +
      (saves.length ? '<div class="rx-save">Est. Save: ' + saves.join(' \xB7 ') + '</div>' : '') +
      (rx.command ? '<div class="cmd-row"><code class="cmd">' + esc(rx.command) + '</code><button class="copy-btn" data-cmd="' + idx + '">Copy</button></div>' : '') +
      '</div>';
  }).join('');

  rxList.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = DATA.prescriptions[Number(btn.dataset.cmd)].command;
      navigator.clipboard?.writeText(cmd);
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy'; }, 1200);
    });
  });
}

document.getElementById('caveats').innerHTML = DATA.caveats.map(c => '<li>' + esc(c) + '</li>').join('');
</script>
</body>
</html>`;
}

// src/index.ts
var TOOL_VERSION = "0.2.0";
function matchSimpleGlob(path, pattern) {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "::GLOBSTAR::").replace(/\*/g, "[^/]*").replace(/\?/g, ".").replace(/::GLOBSTAR::/g, ".*");
  return new RegExp(`^${escaped}$`, "i").test(path);
}
function buildSceneSummaries(assets, sceneDefs) {
  if (!sceneDefs || Object.keys(sceneDefs).length === 0) return void 0;
  const summaries = [];
  for (const [name, patterns] of Object.entries(sceneDefs)) {
    let files = 0;
    let diskBytes = 0;
    let brotliBytes = 0;
    let estVramBytes = 0;
    for (const asset of assets) {
      if (patterns.some((pat) => matchSimpleGlob(asset.path, pat))) {
        files++;
        diskBytes += asset.diskBytes;
        brotliBytes += asset.brotliBytes;
        estVramBytes += asset.estVramBytes;
      }
    }
    summaries.push({ name, files, diskBytes, brotliBytes, estVramBytes });
  }
  return summaries;
}
async function loadConfig(configPath) {
  const path = configPath ? resolve2(configPath) : resolve2(process.cwd(), "glxray.config.json");
  try {
    const raw = await readFile2(path, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    if (configPath) {
      throw new Error(
        `Failed to load config file "${configPath}": ${err instanceof Error ? err.message : String(err)}`
      );
    }
    return void 0;
  }
}
async function loadCompareReport(reportPath) {
  const raw = await readFile2(resolve2(reportPath), "utf8");
  const parsed = JSON.parse(raw);
  if (!parsed || parsed.schemaVersion !== "1.0" || !Array.isArray(parsed.assets)) {
    throw new Error(`Invalid glxray baseline report JSON: ${reportPath}`);
  }
  return parsed;
}
async function analyzeDirectory(options) {
  const startedAt = performance.now();
  const config = options.config;
  const presetName = options.preset ?? config?.preset ?? "mobile-ios";
  const networkName = options.network ?? config?.network ?? "4g-typical";
  const sourceRoot = options.sourceRoot ?? config?.sourceRoot;
  const network = NETWORK_PROFILES[networkName];
  const raw = await scanBuildDirectory(options.targetDir, config);
  const catMap = /* @__PURE__ */ new Map();
  let diskBytes = 0;
  let gzipBytes = 0;
  let brotliBytes = 0;
  let estTextureVramBytes = 0;
  let estGeometryVramBytes = 0;
  let estVramFallbackMaxBytes = 0;
  let estDomImageMemoryBytes = 0;
  let maxSingleFileBytes = 0;
  let estimatedBrotliCount = 0;
  for (const asset of raw.assets) {
    diskBytes += asset.diskBytes;
    gzipBytes += asset.gzipBytes;
    brotliBytes += asset.brotliBytes;
    if (asset.brotliSource === "estimated-from-gzip") estimatedBrotliCount++;
    if (asset.diskBytes > maxSingleFileBytes) {
      maxSingleFileBytes = asset.diskBytes;
    }
    if (asset.domImageMemoryBytes) {
      estDomImageMemoryBytes += asset.domImageMemoryBytes;
    }
    if (asset.glb) {
      estGeometryVramBytes += asset.glb.geometryVramBytes;
      estVramFallbackMaxBytes += asset.glb.geometryVramBytes;
      for (const tex of asset.glb.embeddedTextures) {
        estTextureVramBytes += tex.estVramBytes;
        estVramFallbackMaxBytes += tex.estFallbackVramBytes ?? tex.estVramBytes;
      }
    } else if (asset.texture && !asset.excludedFromVram && asset.texture.slot !== "dom-image") {
      estTextureVramBytes += asset.texture.estVramBytes;
      estVramFallbackMaxBytes += asset.texture.estFallbackVramBytes ?? asset.texture.estVramBytes;
    }
    const existing = catMap.get(asset.category) ?? {
      category: asset.category,
      count: 0,
      diskBytes: 0,
      gzipBytes: 0,
      brotliBytes: 0,
      estVramBytes: 0
    };
    existing.count++;
    existing.diskBytes += asset.diskBytes;
    existing.gzipBytes += asset.gzipBytes;
    existing.brotliBytes += asset.brotliBytes;
    existing.estVramBytes += asset.estVramBytes;
    catMap.set(asset.category, existing);
  }
  const estVramBytes = estTextureVramBytes + estGeometryVramBytes;
  const maxTextureDimension = raw.textures.reduce(
    (max, t) => t.slot === "dom-image" ? max : Math.max(max, t.width, t.height),
    0
  );
  const scenes = buildSceneSummaries(raw.assets, config?.scenes);
  const entrySceneName = config?.entryScene ?? (scenes?.find((s) => s.name === "boot") ? "boot" : void 0);
  const entryScene = entrySceneName ? scenes?.find((s) => s.name === entrySceneName) : void 0;
  const transferForBaseline = entryScene ? entryScene.brotliBytes : brotliBytes;
  const totals = {
    files: raw.assets.length,
    ignoredSourceMaps: raw.ignoredSourceMaps,
    unparsedCount: raw.unparsedAssets.length,
    estimatedBrotliCount,
    diskBytes,
    gzipBytes,
    brotliBytes,
    estVramBytes,
    estTextureVramBytes,
    estGeometryVramBytes,
    estVramFallbackMaxBytes,
    estDomImageMemoryBytes,
    maxTextureDimension,
    maxSingleFileBytes,
    estTransferBaselineMs: calcTransferBaselineMs(transferForBaseline, network),
    estTransferGzipBaselineMs: calcTransferBaselineMs(gzipBytes, network)
  };
  const byCategory = Array.from(catMap.values()).sort((a, b) => b.brotliBytes - a.brotliBytes);
  const diff = options.compareReport ? computeReportDiff(totals, raw.assets, options.compareReport) : void 0;
  const { budgets, status, exitCode, budgetScope } = evaluateBudgets(
    totals,
    presetName,
    config,
    diff,
    entryScene
  );
  const maxTexDimLimit = config?.budgets?.maxTextureDimension ?? BUDGET_PRESETS[presetName].thresholds.maxTextureDimension ?? 2048;
  const prescriptions = generatePrescriptions(
    raw.assets,
    raw.textures,
    raw.htmlFindings,
    network,
    maxTexDimLimit,
    raw.remoteAssets,
    sourceRoot
  );
  const presetInfo = BUDGET_PRESETS[presetName];
  const caveats = [
    `Transfer time is a pure network baseline at ${network.label}; excludes JS/Wasm parse & instantiation, HTTP/2 concurrency variance, and GPU shader compilation.`,
    `Est. Static Asset VRAM estimates decoded texture + geometry buffers only (${raw.engines.is2dOnly ? "2D non-mipmapped RGBA8 for detected 2D engine" : "RGBA8 + mipmaps for uncompressed 3D textures; block-accurate mip sum for KTX2"}) \u2014 excludes runtime RenderTargets, MSAA/post-processing FBOs, shadow maps, and live device peak.`
  ];
  if (estVramFallbackMaxBytes > estVramBytes) {
    caveats.push(
      `KTX2 software RGBA8 fallback upper bound: ${(estVramFallbackMaxBytes / (1024 * 1024)).toFixed(1)} MB if target GPU lacks compressed texture support (desktop ETC1S may also transcode to 8 bpp BC7 instead of 4 bpp ETC2).`
    );
  }
  if (raw.unparsedAssets.length > 0) {
    caveats.push(
      `${raw.unparsedAssets.length} asset(s) failed binary header parsing (${raw.unparsedAssets.slice(0, 3).map((u) => u.path).join(", ")}); their GPU VRAM is NOT included in totals.`
    );
  }
  if (estimatedBrotliCount > 0) {
    caveats.push(
      `${estimatedBrotliCount} .gz-only asset(s) had Brotli transfer estimated as gzip \xD7 0.88.`
    );
  }
  if (raw.remoteAssets.length > 0) {
    caveats.push(
      `Detected ${raw.remoteAssets.length} hardcoded remote asset URL(s) in JS/HTML/JSON; remote CDN payloads are not fetched or counted in local totals.`
    );
  }
  if (presetInfo.isHeuristic) {
    caveats.push(`Preset "${presetName}" uses community heuristic limits (${presetInfo.scopeNote})`);
  }
  if (raw.engines.opaqueContainers.length > 0) {
    caveats.push(
      `Opaque engine container(s) detected (${raw.engines.opaqueContainers.map((c) => c.path).join(", ")}): v0.2 checks outer delivery compression & platform budgets without unpacking Unity .data / Godot .pck internals.`
    );
  }
  const scanDurationMs = Math.max(1, Math.round(performance.now() - startedAt));
  return {
    schemaVersion: "1.0",
    toolVersion: TOOL_VERSION,
    generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    targetDir: options.targetDir,
    scanDurationMs,
    preset: presetName,
    budgetScope,
    network,
    status,
    exitCode,
    totals,
    byCategory,
    scenes,
    budgets,
    engines: raw.engines,
    htmlFindings: raw.htmlFindings,
    remoteAssets: raw.remoteAssets,
    unparsedAssets: raw.unparsedAssets,
    prescriptions,
    assets: raw.assets,
    textures: raw.textures,
    diff,
    caveats
  };
}

// src/action.ts
function getInput(name, fallback = "") {
  const key = `INPUT_${name.replace(/ /g, "_").toUpperCase()}`;
  return (process.env[key] ?? fallback).trim();
}
async function setOutput(name, value) {
  const outFile = process.env.GITHUB_OUTPUT;
  if (!outFile) return;
  await appendFile(outFile, `${name}=${value}
`, "utf8");
}
async function getPullRequestNumber() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath) return null;
  try {
    const raw = await readFile3(eventPath, "utf8");
    const payload = JSON.parse(raw);
    const pr = payload.pull_request?.number ?? payload.number;
    return typeof pr === "number" ? pr : null;
  } catch {
    return null;
  }
}
async function upsertStickyPrComment(body, token) {
  const repo = process.env.GITHUB_REPOSITORY;
  const prNumber = await getPullRequestNumber();
  if (!repo || !prNumber) return;
  const apiBase = process.env.GITHUB_API_URL || "https://api.github.com";
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "glxray-action"
  };
  const listUrl = `${apiBase}/repos/${repo}/issues/${prNumber}/comments?per_page=100`;
  const listRes = await fetch(listUrl, { headers });
  if (!listRes.ok) {
    throw new Error(`GitHub list comments failed (${listRes.status}): ${await listRes.text()}`);
  }
  const comments = await listRes.json();
  const existing = comments.find((c) => c.body?.includes(STICKY_COMMENT_MARKER));
  if (existing) {
    const patchUrl = `${apiBase}/repos/${repo}/issues/comments/${existing.id}`;
    const patchRes = await fetch(patchUrl, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ body })
    });
    if (!patchRes.ok) {
      throw new Error(`GitHub update comment failed (${patchRes.status}): ${await patchRes.text()}`);
    }
  } else {
    const postUrl = `${apiBase}/repos/${repo}/issues/${prNumber}/comments`;
    const postRes = await fetch(postUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({ body })
    });
    if (!postRes.ok) {
      throw new Error(`GitHub create comment failed (${postRes.status}): ${await postRes.text()}`);
    }
  }
}
async function run() {
  const targetDir = getInput("dir", "./dist");
  const presetRaw = getInput("preset", "mobile-ios");
  const networkRaw = getInput("network", "4g-typical");
  const configPath = getInput("config");
  const comparePath = getInput("compare");
  const jsonOut = getInput("json-out");
  const htmlOut = getInput("html-out");
  const failOnBudget = getInput("fail-on-budget", "false") === "true";
  const commentOnPr = getInput("comment", "true") !== "false";
  const githubToken = getInput("github-token") || process.env.GITHUB_TOKEN || "";
  const preset = isValidPreset(presetRaw) ? presetRaw : "mobile-ios";
  const network = isValidNetworkProfile(networkRaw) ? networkRaw : "4g-typical";
  const config = await loadConfig(configPath || void 0);
  const compareReport = comparePath ? await loadCompareReport(comparePath) : void 0;
  const report = await analyzeDirectory({
    targetDir,
    preset,
    network,
    config,
    compareReport
  });
  process.stdout.write(renderTerminalReport(report));
  if (jsonOut) {
    await writeFile(resolve3(jsonOut), renderFullJson(report), "utf8");
  }
  if (htmlOut) {
    await writeFile(resolve3(htmlOut), renderHtmlReport(report), "utf8");
  }
  const markdown = renderMarkdownReport(report);
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, `${markdown}
`, "utf8");
  }
  await setOutput("status", report.status);
  await setOutput("brotli-bytes", String(report.totals.brotliBytes));
  await setOutput("vram-bytes", String(report.totals.estVramBytes));
  await setOutput("transfer-baseline-ms", String(report.totals.estTransferBaselineMs));
  if (commentOnPr && githubToken) {
    try {
      await upsertStickyPrComment(markdown, githubToken);
    } catch (err) {
      process.stderr.write(
        `::warning::glxray could not post PR comment (common on read-only fork PR tokens): ${err instanceof Error ? err.message : String(err)}
`
      );
    }
  }
  if (failOnBudget && report.exitCode !== 0) {
    process.stderr.write(`::error::glxray budget gate failed (status=${report.status})
`);
    process.exit(1);
  }
}
run().catch((err) => {
  process.stderr.write(`::error::glxray action error: ${err instanceof Error ? err.message : String(err)}
`);
  process.exit(2);
});
