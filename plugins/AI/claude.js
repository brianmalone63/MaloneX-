import { sendInteractive } from '../../lib/sendInteractive.js';
import { legacyCard } from '../../lib/brand.js';
import { keithAiText } from '../../lib/keithApi.js';

const box = (title, body) => `${legacyCard(`${title}`, `${body}`)}`;

export default {
  name: 'claude',
  aliases: ['claudeai'],
  description: 'Claude AI chat',
  run: async (context) => {
    const { client, m, text } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    if (!text?.trim()) {
      return sendInteractive(client, m, box('CLAUDE AI', 'Ask me anything.\nExample: .claude explain black holes simply'));
    }

    try {
      // Verified live: /ai/claudeai → { status:true, result:"…" } (see lib/keithApi.js)
      const { text: reply } = await keithAiText(['/ai/claudeai'], text, { timeout: 90000 });
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
      return sendInteractive(client, m, box('CLAUDE AI', reply));
    } catch (e) {
      console.error('claude error:', e?.message);
      return sendInteractive(client, m, box('CLAUDE AI', `AI service unavailable: ${e?.message || e}`));
    }
  }
};
