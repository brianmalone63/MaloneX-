import { legacyCard } from '../lib/brand.js';

export function buildMsg(title, lines = [], footer = '👑 *MaloneX*') {
    const body = lines.map(l => `${l}`).join('\n');
    return `${legacyCard(`${title}`, `${body}`)}> ${footer}`;
}

export function buildLine(msg, footer = '👑 *MaloneX*') {
    return `${msg}
━━━━━━━━━━
> ${footer}`;
}

export function buildError(title, err, footer = '👑 *MaloneX*') {
    const msg = err instanceof Error ? err.message : String(err);
    return `${legacyCard(`${title} ERROR`, `${msg}`)}> ${footer}`;
}

export function buildList(title, items = [], footer = '👑 *MaloneX*') {
    const body = items.map((item, i) => `${i + 1}. ${item}`).join('\n');
    return `${legacyCard(`${title}`, `${body}`)}> ${footer}`;
}

export function buildField(title, fields = {}, footer = '👑 *MaloneX*') {
    const body = Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join('\n');
    return `${legacyCard(`${title}`, `${body}`)}> ${footer}`;
}

export function buildUsage(cmd, usage, example, footer = '👑 *MaloneX*') {
    return `${legacyCard(`${cmd.toUpperCase()}`, `Usage: ${usage}
Example: ${example}`)}> ${footer}`;
}
