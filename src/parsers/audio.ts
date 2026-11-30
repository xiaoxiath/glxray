import type { AudioInfo } from '../types.js';

export function parseAudioBuffer(buf: Uint8Array, ext: string): AudioInfo {
  const normalized = ext.toLowerCase().replace(/^\./, '');

  if (normalized === 'wav') {
    const wav = parseWavHeader(buf);
    if (wav) return wav;
    return { format: 'wav', isUncompressedPcm: true };
  }

  if (normalized === 'mp3') return { format: 'mp3', isUncompressedPcm: false };
  if (normalized === 'ogg' || normalized === 'opus') {
    return { format: 'ogg', isUncompressedPcm: false };
  }
  if (normalized === 'm4a' || normalized === 'aac') {
    return { format: 'm4a', isUncompressedPcm: false };
  }
  if (normalized === 'flac') return { format: 'flac', isUncompressedPcm: false };

  return { format: 'other', isUncompressedPcm: false };
}

function parseWavHeader(buf: Uint8Array): AudioInfo | null {
  if (buf.byteLength < 44) return null;
  const riff = Buffer.from(buf.subarray(0, 4)).toString('ascii');
  const wave = Buffer.from(buf.subarray(8, 12)).toString('ascii');
  if (riff !== 'RIFF' || wave !== 'WAVE') return null;

  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let offset = 12;
  let audioFormat = 1;
  let channels: number | undefined;
  let sampleRate: number | undefined;
  let byteRate: number | undefined;
  let bitDepth: number | undefined;
  let dataSize: number | undefined;

  while (offset + 8 <= buf.byteLength) {
    const chunkId = Buffer.from(buf.subarray(offset, offset + 4)).toString('ascii');
    const chunkSize = view.getUint32(offset + 4, true);
    offset += 8;
    if (offset + chunkSize > buf.byteLength) break;

    if (chunkId === 'fmt ' && chunkSize >= 16) {
      audioFormat = view.getUint16(offset, true);
      channels = view.getUint16(offset + 2, true);
      sampleRate = view.getUint32(offset + 4, true);
      byteRate = view.getUint32(offset + 8, true);
      bitDepth = view.getUint16(offset + 14, true);
    } else if (chunkId === 'data') {
      dataSize = chunkSize;
    }

    offset += chunkSize + (chunkSize % 2); // word-aligned chunks
  }

  const durationSec =
    dataSize && byteRate && byteRate > 0 ? Number((dataSize / byteRate).toFixed(2)) : undefined;

  return {
    format: 'wav',
    channels,
    sampleRate,
    bitDepth,
    durationSec,
    isUncompressedPcm: audioFormat === 1 || audioFormat === 3,
  };
}
