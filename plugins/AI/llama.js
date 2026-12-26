import { sendInteractive } from '../../lib/sendInteractive.js';
import { legacyCard } from '../../lib/brand.js';
import { keithAiText } from '../../lib/keithApi.js';

const box = (title, body) => `${legacyCard(`${title}`, `${body}`)}`;

export default {
  name: 'llama',
  aliases: ['ilama', 'metai'],
  description: 'Meta Llama AI chat',
  run: async (context) => {
    const { client, m, text } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    if (!text?.trim()) {
      return sendInteractive(client, m, box('LLAMA AI', 'Ask me anything.\nExample: .llama give me tips to learn javascript'));
    }

    try {
      // /ai/ilama was returning HTTP 500 at test time — the chain falls back
      // to /keithai and the reply is labeled honestly.
      const { text: reply, fellBack } = await keithAiText(['/ai/ilama'], text, { timeout: 90000 });
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
      const body = fellBack
        ? `${reply}\n\n> Llama endpoint is down right now — answered by Keith AI.`
        : reply;
      return sendInteractive(client, m, box('LLAMA AI', body));
    } catch (e) {
      console.error('llama error:', e?.message);
      return sendInteractive(client, m, box('LLAMA AI', `AI service unavailable: ${e?.message || e}`));
    }
  }
};
