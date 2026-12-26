import { BRAND } from '../../lib/brand.js';

export default {
    name: 'ping',
    aliases: ['p', 'speed', 'latency', 'response', 'pong'],
    description: 'Measures the bot response speed',
    run: async (context) => {
        const { client, m } = context;
        try { await client.sendMessage(m.chat, { react: { text: '⚡', key: m.reactKey } }).catch(() => {}); } catch {}

        // Real round-trip latency: how long ago WhatsApp delivered this
        // command, i.e. the delivery leg the sender actually waits for.
        const msgTs = Number(m.messageTimestamp) || 0;
        const latency = msgTs > 0 ? Math.max(0, Date.now() - msgTs * 1000) : 0;

        await client.sendMessage(m.chat, { text: `⚡ ${latency} ms` });
    }
};
