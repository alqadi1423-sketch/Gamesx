#!/usr/bin/env node
// App and library guards for docs/rules.md.
//  1. the Android app asks only for the permissions listed here (nearby play needs them); a new one fails
//  2. every package.json under app/ and tools/ has its lock file committed
//  3. every package in those lock files carries a license from the allowed list (commercial use, no duty to publish our code)
//  4. nearby rooms keep what a phone nearby can make the app hold small: a Bluetooth frame is at most FRAME_MAX bytes and at
//     least twice what the JS side sends in one native message (LIM); and no thread pool or queue in the app's own Java
//     takes work without a limit (the frames waiting for one phone are counted, a full queue closes its link)
//   node tools/guards/check-app.js       (vulnerabilities: npm audit, run by the workflow when packages change and monthly)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), out = [];
const PERMS = new Set(['INTERNET', 'VIBRATE', 'ACCESS_WIFI_STATE', 'CHANGE_WIFI_STATE', 'ACCESS_NETWORK_STATE', 'CHANGE_NETWORK_STATE',
  'BLUETOOTH', 'BLUETOOTH_ADMIN', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'BLUETOOTH_SCAN', 'BLUETOOTH_ADVERTISE',
  'BLUETOOTH_CONNECT', 'NEARBY_WIFI_DEVICES'].map(p => 'android.permission.' + p));
const LICENSES = new Set(['MIT', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'BlueOak-1.0.0', 'Unlicense', 'CC0-1.0', 'Python-2.0', 'Zlib']);
const MANIFEST = 'app/android/app/src/main/AndroidManifest.xml';
const JAVA = 'app/android/app/src/main/java', BT = JAVA + '/com/alaabna/games/BtRoomPlugin.java', NEAR = 'public/js/transport-near.js', FRAME_MAX = 64 * 1024;
const m = fs.readFileSync(path.join(ROOT, MANIFEST), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
for (const x of m.matchAll(/<uses-permission(?:-sdk-\d+)?\s[^>]*android:name="([^"]+)"/g)) if (!PERMS.has(x[1])) out.push(`${MANIFEST}: permission not on the allowed list: ${x[1]}`);
const pkgs = []; const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { if (e.name === 'node_modules' || e.name === 'android' || e.name.startsWith('.')) continue;
  const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name === 'package.json') pkgs.push(d); } };
walk('app'); walk('tools');
for (const d of pkgs) { const lock = path.join(ROOT, d, 'package-lock.json'); if (!fs.existsSync(lock)) { out.push(`${d}/package.json has no package-lock.json`); continue; }
  const L = JSON.parse(fs.readFileSync(lock, 'utf8')).packages || {};
  for (const [k, v] of Object.entries(L)) { if (!k) continue; const lic = String(v.license || ''); const ok = lic.replace(/[()]/g, '').split(/\s+OR\s+/).some(x => LICENSES.has(x.trim()));
    if (!ok) out.push(`${d}/package-lock.json: ${k.replace(/^.*node_modules\//, '')} has license "${lic || 'none'}"`); } }
// 4. Java without its comments, so a rule never trips on what a comment says
const java = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
const javas = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? javas(path.join(d, e.name)) : e.name.endsWith('.java') ? [path.join(d, e.name).replace(/\\/g, '/')] : []);
{ const fm = /\bMAX_FRAME\s*=\s*(\d+(?:\s*\*\s*\d+)*)\s*;/.exec(java(BT)), frame = fm ? fm[1].split('*').reduce((a, x) => a * +x, 1) : NaN;
  const lim = +(/\bLIM:(\d+)/.exec(fs.readFileSync(path.join(ROOT, NEAR), 'utf8')) || [])[1];
  if (!(frame <= FRAME_MAX)) out.push(`${BT}: MAX_FRAME is ${fm ? frame : 'not a number or a product of numbers'}, it may be at most ${FRAME_MAX} (what one frame of a phone nearby makes the app hold)`);
  if (frame > 0 && !(lim > 0 && lim * 2 <= frame)) out.push(`${NEAR}: LIM is ${lim}, it may be at most half of MAX_FRAME (${frame}) in ${BT}: a frame over MAX_FRAME closes the link`); }
// the pools of Executors and these queues take everything they are given; LinkedBlocking… does too when made without a size
const POOL = /\bExecutors\s*\.\s*new\w+|\bnew\s+(?:ScheduledThreadPoolExecutor|ForkJoinPool)\b/;
const QUEUE = /\bnew\s+LinkedBlocking(?:Queue|Deque)\s*(?:<[^>]*>)?\s*\(\s*\)|\bnew\s+(?:PriorityBlockingQueue|LinkedTransferQueue|DelayQueue|ConcurrentLinked(?:Queue|Deque))\b/;
for (const f of javas(JAVA)) { const s = java(f);
  if (POOL.test(s)) out.push(`${f}: a thread pool that takes work without a limit: use a ThreadPoolExecutor on a queue of a fixed size, and close the link when it is full`);
  if (QUEUE.test(s)) out.push(`${f}: a queue with no size limit`); }
if (out.length) { console.log(`✗ app: ${out.length}`); for (const x of out) console.log('    ' + x); process.exit(1); }
console.log(`✓ app: permissions on the list, ${pkgs.length} package file(s) locked, every license allowed, nearby frames and queues bounded`);
