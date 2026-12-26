import { sendInteractive } from '../../lib/sendInteractive.js';
import { resolveYoutubeAudio, mediaBuffer } from '../../lib/downloaderChain.js';
import { sendAudioSafe } from '../../lib/sendAudioSafe.js';

import { legacyCard } from '../../lib/brand.js';

// .song and .play share the same YouTube audio chain — .song sends the
// actual audio file, exactly like .play, just with a music-facing caption.
export default async (context) => {
  const { client, m, text } = context;
  await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
  const fmt = (msg) => `${legacyCard(`SONG`, `${msg}`)}`;

  try {
    const query = (text || '').trim();
    if (!query) {
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      return sendInteractive(client, m, fmt('Provide a song name.\nExample: .song bella shmurda cash app'));
    }

    if (query.length > 100) {
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      return sendInteractive(client, m, fmt('Keep the song name short — max 100 characters.'));
    }

    const media = await resolveYoutubeAudio(query);
    const buf = await mediaBuffer(media);
    const title = (media.title || query || 'audio').slice(0, 80);
    const meta = [media.channel, media.duration].filter(Boolean).join(' · ');
    const caption = fmt(`🎵 ${title}${meta ? `\n${meta}` : ''}`);

    await sendAudioSafe(client, m.chat, buf, { title, quoted: m, caption });
    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
  } catch (error) {
    console.error('song error:', error);
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    await sendInteractive(client, m, fmt(`Song failed: ${error.message || error}`));
  }
};
