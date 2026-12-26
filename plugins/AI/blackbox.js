import { sendInteractive } from '../../lib/sendInteractive.js';
import { legacyCard } from '../../lib/brand.js';
import { keithAiText } from '../../lib/keithApi.js';

const box = (title, body) => `${legacyCard(`${title}`, `${body}`)}`;

export default {
  name: 'blackbox',
  aliases: ['blackboxai', 'bbai'],
  description: 'Blackbox AI coding assistant',
  run: async (context) => {
    const { client, m, text } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    if (!text?.trim()) {
      return sendInteractive(client, m, box('BLACKBOX AI', 'Ask me anything or give me a coding task.\nExample: .blackbox write a javascript function to sum an array'));
    }

    try {
      const { text: reply, fellBack } = await keithAiText(['/ai/blackbox'], text, { timeout: 90000 });
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
      const body = fellBack
        ? `${reply}\n\n> Blackbox endpoint is down right now — answered by Keith AI.`
        : reply;
      return sendInteractive(client, m, box('BLACKBOX AI', body));
    } catch (e) {
      console.error('blackbox error:', e?.message);
      return sendInteractive(client, m, box('BLACKBOX AI', `AI service unavailable: ${e?.message || e}`));
    }
  }
};
