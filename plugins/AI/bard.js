import { sendInteractive } from '../../lib/sendInteractive.js';
import { legacyCard } from '../../lib/brand.js';
import { keithAiText } from '../../lib/keithApi.js';

const box = (title, body) => `${legacyCard(`${title}`, `${body}`)}`;

export default {
  name: 'bard',
  aliases: ['bardai', 'googlebard'],
  description: 'Google Bard AI chat',
  run: async (context) => {
    const { client, m, text } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    if (!text?.trim()) {
      return sendInteractive(client, m, box('BARD AI', 'Ask me anything.\nExample: .bard who won the world cup in 2022'));
    }

    try {
      const { text: reply, fellBack } = await keithAiText(['/ai/bard'], text, { timeout: 90000 });
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
      const body = fellBack
        ? `${reply}\n\n> Bard endpoint is down right now — answered by Keith AI.`
        : reply;
      return sendInteractive(client, m, box('BARD AI', body));
    } catch (e) {
      console.error('bard error:', e?.message);
      return sendInteractive(client, m, box('BARD AI', `AI service unavailable: ${e?.message || e}`));
    }
  }
};
