import { sendInteractive } from '../../lib/sendInteractive.js';
import { legacyCard } from '../../lib/brand.js';
import { keithAiText } from '../../lib/keithApi.js';

const box = (title, body) => `${legacyCard(`${title}`, `${body}`)}`;

export default {
  name: 'copilot',
  aliases: ['microsoftcopilot'],
  description: 'Microsoft Copilot AI chat',
  run: async (context) => {
    const { client, m, text } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    if (!text?.trim()) {
      return sendInteractive(client, m, box('COPILOT', 'Ask me anything.\nExample: .copilot explain what docker does'));
    }

    try {
      // Verified live: /ai/copilot → { status:true, result:"…" } (see lib/keithApi.js)
      const { text: reply } = await keithAiText(['/ai/copilot'], text, { timeout: 90000 });
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
      return sendInteractive(client, m, box('COPILOT', reply));
    } catch (e) {
      console.error('copilot error:', e?.message);
      return sendInteractive(client, m, box('COPILOT', `AI service unavailable: ${e?.message || e}`));
    }
  }
};
