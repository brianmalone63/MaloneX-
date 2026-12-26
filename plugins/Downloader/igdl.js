import { sendInteractive } from '../../lib/sendInteractive.js';
import { resolveInstagram, dlDownload } from '../../lib/downloaderChain.js';

import { legacyCard } from '../../lib/brand.js';

export default async (context) => {
  const { client, m, text } = context;
  await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
  if (!text) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    return sendInteractive(client, m, legacyCard(`IGDL`, `Give me an Instagram link.`));
  }
  if (!text.includes('instagram.com')) return sendInteractive(client, m, legacyCard(`IGDL`, `That's not an Instagram link.`));
  try {
    const { media, title, username, likes, comment } = await resolveInstagram(text.trim());
    // caption only carries real facts — no "N/A" filler, no [object Object]
    // (normalizeIg guarantees title/username are strings and likes/comment
    // are numbers or undefined)
    const info = [
      String(title).slice(0, 100),
      username ? `👤 @${username}` : '',
      [
        likes != null ? `❤️ ${likes.toLocaleString()} likes` : '',
        comment != null ? `💬 ${comment.toLocaleString()} comments` : ''
      ].filter(Boolean).join(' · ')
    ].filter(Boolean).join('\n');
    let sent = 0;
    for (const item of media.slice(0, 5)) {
      try {
        const buf = await dlDownload(item.url, { headers: { Referer: 'https://www.instagram.com/' }, minBytes: 1000 });
        // identical caption on every carousel item is noise — caption the first only
        const cap = sent === 0 ? legacyCard(`Instagram DL`, info) : '';
        if (item.type === 'mp4') {
          await client.sendMessage(m.chat, { video: buf, caption: cap, mimetype: 'video/mp4' });
        } else {
          await client.sendMessage(m.chat, { image: buf, caption: cap });
        }
        sent++;
      } catch {}
    }
    if (!sent) throw new Error('all media downloads failed');
    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
  } catch (e) {
    console.error('igdl error:', e);
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    sendInteractive(client, m, `${legacyCard(`IGDL`, `Could not fetch that media right now. Please try again later.`)}`);
  }
};
