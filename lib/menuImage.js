// Menu image rotation for the main ".menu" command.
//
// The five APPROVED MaloneX menu images, shipped in assets/menu/ and kept
// there permanently until the developer deliberately changes them. All five
// share one brand identity (electric blue, neon purple, black, metallic
// silver, circuit aesthetics, 3D chrome "MALONEX" wordmark with a large
// capital X) and one exact format — 1344×768 JPEG — so WhatsApp never crops,
// stretches or misfits them. Each is ≤ ~150 KB, so uploads stay quick.
// malonex-logo.png / Malone.jpg are NOT part of the menu rotation: they are
// general brand assets (context.pict) with different aspect ratios, and
// mixing them into the pool was the cause of the old image-fitting errors.
//
// Contract:
//   • getRandomMenuPict(fallback) → Buffer: random pick from the collection,
//     never the immediately previous image when alternatives exist, falling
//     back to the provided default (context.pict) if nothing is readable.
//   • Buffers are read once and cached in memory, so the first and every
//     later menu send is disk-free.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Predefined, approved collection (repo paths, one visual identity, one size).
const MENU_IMAGE_PATHS = [
    path.resolve(__dirname, '../assets/menu/01-emblem.jpg'),   // chrome X monument
    path.resolve(__dirname, '../assets/menu/02-holo.jpg'),     // holographic HUD panels
    path.resolve(__dirname, '../assets/menu/03-portal.jpg'),   // neon portal ring
    path.resolve(__dirname, '../assets/menu/04-circuit.jpg'),  // circuit-board convergence
    path.resolve(__dirname, '../assets/menu/05-streams.jpg'),  // data-stream diagonals
];

const _cache = new Map(); // path -> Buffer|null (null = unreadable, cached too)
// Survives hot reloads / multiple module instances in one process.
if (globalThis.__menuImageState === undefined) globalThis.__menuImageState = { lastPath: null };
const _state = globalThis.__menuImageState;

function loadBuffer(p) {
    if (_cache.has(p)) return _cache.get(p);
    let buf = null;
    try {
        const stat = fs.statSync(p);
        if (stat.isFile() && stat.size > 0) buf = fs.readFileSync(p);
    } catch {}
    _cache.set(p, buf);
    return buf;
}

export function getRandomMenuPict(fallback = null) {
    // Collection scan: available = non-empty readable buffers; the fallback
    // (permanent logo) is always the last-resort identity.
    const pool = [];
    for (const p of MENU_IMAGE_PATHS) {
        const buf = loadBuffer(p);
        if (buf && buf.length > 0) pool.push({ path: p, buf });
    }
    if (pool.length === 0) return fallback || null;

    // No immediate repeat: exclude the previous image when alternatives exist.
    const choices = pool.length > 1 && _state.lastPath
        ? pool.filter((e) => e.path !== _state.lastPath)
        : pool;
    const picked = choices[Math.floor(Math.random() * choices.length)];
    _state.lastPath = picked.path;
    return picked.buf;
}

// Diagnostics without secrets: which sources are usable (no buffers leaked).
export function menuImageStatus() {
    return MENU_IMAGE_PATHS.map((p) => ({
        file: path.basename(p),
        available: Boolean(loadBuffer(p)),
    }));
}
