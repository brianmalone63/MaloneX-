// MaloneX design system — the single source of truth for response formatting.
//
// Response standard (official PING reference): minimal, direct output.
//   • command responses carry only genuinely necessary information
//   • no decorative separators, no repeated bot identity, no promotional
//     signatures, no unnecessary headings or greetings in replies
//   • primitives below remain for panels that genuinely need structure
//     (menu variants) and for tabular or status content
// No plugin may define its own box art or table template — add helpers HERE.
// legacyCard() is the migration shim the codemod rewires old box formatters
// to; it renders the same content in the MaloneX identity.
import fs from 'fs';
import path from 'path';
import { DateTime } from 'luxon';

export const BRAND = Object.freeze({
    name: 'MaloneX',
    upper: 'MALONEX',
    repo: 'https://github.com/brianmalone63/MaloneX-'
});

const ICONS = Object.freeze({
    menu: '👑', ping: '⚡', settings: '⚙️', downloader: '⬇️', owner: '👑',
    group: '👥', ai: '🧠', tools: '🛠️', privacy: '🛡️', heroku: '☁️',
    dev: '🧑‍💻', update: '🚀', warn: '⚠️', error: '❌', ok: '✅', info: 'ℹ️'
});
export const ICON = ICONS;

// Version lives in package.json; cached so commands never re-read the file.
let _version;
export function version() {
    if (_version) return _version;
    try {
        _version = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')).version || '1.0.0';
    } catch {
        _version = '1.0.0';
    }
    return _version;
}

const RULE = '━━━━━━━━━━';
const time = () => DateTime.now().setZone('Africa/Nairobi').toLocaleString(DateTime.TIME_SIMPLE);

export function timeGreeting(hour = DateTime.now().setZone('Africa/Nairobi').hour) {
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour < 21) return 'Good evening';
    return 'Good night';
}

// ── primitives ──────────────────────────────────────────────────────────────
export const rule = () => RULE;

// "⚡ MALONEX · PING"
export function title(module, icon) {
    const ic = icon || ICONS[String(module || '').toLowerCase()] || '';
    return `*${ic ? ic + ' ' : ''}${BRAND.upper} · ${String(module || '').toUpperCase()}*`;
}

// "▸ PERFORMANCE"
export const section = (name) => `*▸ ${String(name).toUpperCase()}*`;

// "▸ APK & Apps (5)" — preserves the label's own case (mockup group rows).
export const sectionRaw = (label) => `*▸ ${String(label)}*`;

// "⏱ Uptime: 2d 14h" — one functional icon, bold label, plain value.
export const row = (label, value, icon = '') => `${icon ? icon + ' ' : ''}*${label}:* ${String(value)}`;

// Grey blockquote line — WhatsApp renders these muted; use for hints/examples.
export const note = (text) => `> ${text}`;

// " > .play <song name>" — command example line.
export const example = (prefix, cmd, args = '') => `> \`${prefix}${cmd}${args ? ' ' + args : ''}\``;

// ── status indicators ───────────────────────────────────────────────────────
export const onOff = (v) => (v === true || v === 'true' || v === 1 ? '✅ ON' : '❌ OFF');

export function statusText(v, { on = 'ON', off = 'OFF' } = {}) {
    if (v === true || v === 'true' || v === 1) return `✅ ${on}`;
    if (v === false || v === 'false' || v === 0 || v == null) return `❌ ${off}`;
    return `⚙️ ${String(v)}`;
}

// ── footers ─────────────────────────────────────────────────────────────────
// "👑 MaloneX · 22:19"
export function footer(tagline, { withTime = true } = {}) {
    const parts = [`👑 *${BRAND.name}*`];
    if (tagline) parts.push(String(tagline));
    if (withTime) parts.push(time());
    return parts.join(' · ');
}

// ── card shells ─────────────────────────────────────────────────────────────
// Minimal (PING-reference) response style: the body IS the response. No
// decorative panel, no repeated bot identity, no footer — command responses
// carry only information that is genuinely necessary. Menu panels
// (menu.js/menu2.js/menu3.js/fullmenu.js/menuSession.js) keep their own
// approved panel composition via the primitives above.
export function card({ module, icon, body, tagline, withTime = true }) {
    const lines = (Array.isArray(body) ? body : [body]).filter(l => String(l).trim() !== '');
    return lines.length ? lines.join('\n') : String(module || 'MaloneX');
}

export function errorCard(module, message, { hint } = {}) {
    const out = [`❌ ${message}`.trim()];
    if (hint) out.push(note(hint));
    return out.join('\n');
}

export function okCard(module, message) {
    return `✅ ${message}`.trim();
}

// ── menu composition ────────────────────────────────────────────────────────
// Welcome head used by every menu variant: greeting, identity, session facts.
export function menuHead({ senderName, prefix, mode, totalCommands }) {
    return [
        `Hello, *${senderName}* — ${timeGreeting().toLowerCase()}.`,
        '',
        row('Bot', BRAND.name, '🤖'),
        row('Prefix', prefix || '.', '⌨️'),
        row('Mode', mode || 'public', '📡'),
        row('Commands', String(totalCommands), '📦')
    ];
}

// Command list body for one category: "cmd — description" or bare names.
export function commandList(commands, { perLine = 1, descriptions = null } = {}) {
    if (perLine === 1) {
        return commands.map(c => `• ${descriptions?.[c] ? `*${c}* — ${descriptions[c]}` : `*${c}*`}`);
    }
    const out = [];
    for (let i = 0; i < commands.length; i += perLine) {
        out.push(`• ` + commands.slice(i, i + perLine).map(c => `*${c}*`).join('  '));
    }
    return out;
}

// ── tables ───────────────────────────────────────────────────────────────────
// Genuine tabular data rendered in a WhatsApp monospace block, so columns line
// up on every device. Only use where rows are truly tabular (leaderboards,
// provider lists); otherwise prefer rows().
export function monoTable(headers, rows, { pad = 2 } = {}) {
    const clean = (s) => String(s ?? '').replace(/[*_~`]/g, '');
    const widths = headers.map((h, i) => Math.max(clean(h).length, ...rows.map(r => clean(r[i]).length)));
    const fmtRow = (cells) => cells.map((c, i) => clean(c).padEnd(widths[i])).join(' '.repeat(pad)).trimEnd();
    const out = ['```', fmtRow(headers), '─'.repeat(widths.reduce((a, b) => a + b, 0) + pad * (headers.length - 1))];
    for (const r of rows) out.push(fmtRow(r));
    out.push('```');
    return out.join('\n');
}

// ── migration shim (legacy box formatter compatibility) ─────────────────────
// Legacy plugins called a local fmt(title, msg) that drew box-art panels.
// The codemod rewires those calls to this shim, which now renders the body
// alone in the minimal PING style — the panel heading duplicated the command
// name the user already typed, and rules/footers were pure decoration.
// Titles are still normalized (fancy unicode → plain) and box-art residue is
// stripped from bodies, so old call sites emit clean output untouched.
export function legacyCard(titleText, body, { icon = '', tagline = '' } = {}) {
    const plain = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const sc = { 'ʀ': 'R', 'ᴇ': 'E', 'ɴ': 'N', 'ᴏ': 'O', 'ᴠ': 'V', 'ᴀ': 'A', 'ᴄ': 'C', 'ᴅ': 'D', 'ɪ': 'I', 'ᴜ': 'U', 'ʟ': 'L', 'ʜ': 'H', 'ᴋ': 'K', 'ᴍ': 'M', 'ᴘ': 'P', 'ꜱ': 'S', 'ᴛ': 'T', 'ʙ': 'B', 'ɢ': 'G', 'ʏ': 'Y', 'ꜰ': 'F', 'ǫ': 'Q', 'ᴊ': 'J', 'ᴡ': 'W', 'ᴢ': 'Z' };
    const cleanTitle = String(titleText || '')
        .replace(/[\u{1D400}-\u{1D7FF}]/gu, ch => {
            const idx = ch.codePointAt(0) - 0x1D400;
            return /[A-Za-z0-9]/.test(ch) ? (plain[idx] || ch) : ch;
        })
        .replace(/[ʀᴇɴᴏᴠᴀᴄᴅɪᴜʟʜᴋᴍᴘꜱᴛʙɢʏꜰǫᴊᴡᴢ]/g, ch => sc[ch] || ch)
        .replace(/[「」]/g, '')
        .trim()
        .toUpperCase();

    // Body cleanup: drop legacy row prefixes and any box/footer residue that
    // survived inside concatenated arguments, so output never shows old art.
    const lines = String(body ?? '')
        .split('\n')
        .map(l => l.replace(/^│ ?/, '').replace(/^│$/, '').trimEnd())
        .filter(l => !/^╰[─]*$/.test(l))
        // standalone heavy rules inside legacy bodies are decoration the design
        // system replaces with bold section headers — drop them from dynamic
        // content too (sources were already normalized by the codemod)
        .filter(l => !/^━{4,}$/.test(l.trim()))
        .filter(l => !/^>? ?©/.test(l))
        .map(l => l.replace(/[╰╭][─]{2,}/g, '').replace(/^>? ?👑 \*MaloneX\*$/, '').trimEnd())
        .filter(l => l.trim() !== '' || true)
        // collapse runs of blank lines created by the cleanup
        .reduce((acc, l) => {
            if (l === '' && (acc.length === 0 || acc[acc.length - 1] === '')) return acc;
            acc.push(l);
            return acc;
        }, []);

    const bodyText = lines.join('\n').trim();
    if (bodyText) return bodyText;
    return cleanTitle || 'MaloneX';
}
