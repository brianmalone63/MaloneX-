import { sendInteractive } from '../../lib/sendInteractive.js';
import { legacyCard } from '../../lib/brand.js';
import { keithAiText } from '../../lib/keithApi.js';

const box = (title, body) => `${legacyCard(`${title}`, `${body}`)}`;

export default {
    name: 'gpt',
    aliases: ['ai', 'chatgpt'],
    description: 'Chat with AI',
    run: async (context) => {
        const { client, m, text, prefix } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
        if (!text?.trim()) {
            return sendInteractive(client, m, box('GPT', `Ask me anything.\nExample: ${prefix || '.'}gpt hello`));
        }
        try {
            // Verified live: /ai/gpt → { status:true, result:"…" } (see lib/keithApi.js)
            const { text: reply } = await keithAiText(['/ai/gpt'], text, { timeout: 90000 });
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, box('GPT', reply));
        } catch (e) {
            console.error('gpt error:', e?.message);
            return sendInteractive(client, m, box('GPT', `AI service unavailable: ${e?.message || e}`));
        }
    }
};
