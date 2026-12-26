import { sendInteractive } from '../../lib/sendInteractive.js';
import { legacyCard } from '../../lib/brand.js';
import { keithAiText } from '../../lib/keithApi.js';

const box = (title, body) => `${legacyCard(`${title}`, `${body}`)}`;

export default {
  name: 'deepseek',
  aliases: ['deepseekai', 'r1'],
  description: 'DeepSeek AI chat',
  run: async (context) => {
    const { client, m, text } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    if (!text?.trim()) {
      return sendInteractive(client, m, box('DEEPSEEK AI', 'Ask me anything.\nExample: .deepseek write a haiku about rain'));
    }

    try {
      // /ai/deepseek and /ai/deepseekr were returning empty / HTTP 422 at test
      // time — the chain falls back to /keithai and the reply is labeled.
      const { text: reply, fellBack } = await keithAiText(['/ai/deepseek', '/ai/deepseekr'], text, { timeout: 90000 });
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
      const body = fellBack
        ? `${reply}\n\n> DeepSeek endpoint is down right now — answered by Keith AI.`
        : reply;
      return sendInteractive(client, m, box('DEEPSEEK AI', body));
    } catch (e) {
      console.error('deepseek error:', e?.message);
      return sendInteractive(client, m, box('DEEPSEEK AI', `AI service unavailable: ${e?.message || e}`));
    }
  }
};
