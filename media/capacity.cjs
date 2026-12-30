'use strict';
// Offline only. No requests to Oracle, Cloudflare or Firebase.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..', process.argv.includes('--optimized') ? 'media-optimized' : '.');
const clips = require('../clips.json').map(({number, file, durationSeconds}) => {
  const bytes = fs.statSync(path.resolve(root, file)).size;
  assert(bytes > 0 && durationSeconds > 0);
  return {number, bytes, seconds: durationSeconds, mbits: bytes * 8 / 1e6};
});
const sum = (items, key) => items.reduce((s, x) => s + x[key], 0);
const latest = clips.at(-1);
const average = sum(clips, 'mbits') / clips.length;
const rate = sum(clips, 'mbits') / sum(clips, 'seconds');
console.log(clips.length, 'clips. Mean MB:', (average / 8).toFixed(2),
  'Continuous Mbps:', rate.toFixed(2), 'Goal', latest.number, 'Mbps:', (latest.mbits / latest.seconds).toFixed(2));
console.log('10,000 visits x 3 full clips:', (average * 30000 / 8000).toFixed(1), 'GB');
for (const hours of [1, 6, 24]) {
  console.log('Uniform traffic over', hours, hours===1?'hour:':'hours:', (average * 30000 / (hours * 3600)).toFixed(1), 'Mbps');
}

// Synchronized cold starts. Split throughput equally, reallocating each
// finished transfer's share. Assume a constant bitrate within each clip.
// The delay is how long a player would have to wait to avoid any stall.
function simulate(batch, mbps) {
  const sorted = [...batch].sort((a, b) => a.mbits - b.mbits);
  const wait = new Float64Array(batch.length);
  let elapsed = 0, delivered = 0;
  for (const [i, clip] of sorted.entries()) {
    elapsed += (clip.mbits - delivered) * (sorted.length - i) / mbps;
    delivered = clip.mbits;
    for (let j = i; j < sorted.length; j++) {
      const target = sorted[j];
      wait[j] = Math.max(wait[j], elapsed - delivered * target.seconds / target.mbits);
    }
  }
  return wait;
}
assert.deepEqual([...simulate(Array(3).fill({mbits: 20, seconds: 4}), 10)], [2, 2, 2]);
for (const bandwidth of [40, 50]) {
  let seed = 1000;
  function pick() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return clips[Math.floor(seed / 2 ** 32 * clips.length)];
  }
  console.log('Modeled Mbps:', bandwidth, 'Continuous random streams:', (bandwidth / rate).toFixed(1));
  console.log('Simultaneous starts | Random clips needing >2s buffer | Latest clip minimum buffer (s)');
  for (const count of [1, 5, 10, 15, 20, 50, 100]) {
    let delayed = 0;
    const trials = 1000;
    for (let i = 0; i < trials; i++) {
      const waits = simulate(Array.from({length: count}, pick), bandwidth);
      for (const wait of waits) if (wait > 2) delayed++;
    }
    console.log(count, (100 * delayed / (count * trials)).toFixed(1) + '%',
      Math.max(0, latest.mbits * count / bandwidth - latest.seconds).toFixed(1));
  }
}
