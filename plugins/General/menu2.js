import { prepareWAMessageMedia } from '@whiskeysockets/baileys';
import sharp from 'sharp';
import { DateTime } from 'luxon';
import { getCommandCategories } from '../../lib/menuCommands.js';
import { BRAND, rule, sectionRaw, footer, menuHead } from '../../lib/brand.js';

const HOSTING_URL = 'https://brian.pairsite.space/';

export default {
    name: 'menu2',
    aliases: ['menufull'],
    description: 'Show all commands grouped by category (link preview style)',
    run: async (context) => {
        const { client, m, pict, botname, prefix, mode } = context;

        await client.sendMessage(m.chat, { react: { text: '👑', key: m.key } });

        const { categories, total } = await getCommandCategories();

        const senderName = m.pushName || m.sender.split('@')[0].split(':')[0];
        // Professional layout, in this exact order:
        //   1. MaloneX heading with crown branding
        //   2. ONE personalized greeting (menuHead emits greeting + bot info
        //      rows once — the old standalone greeting line duplicated both)
        //   3. Bot info: name, prefix, mode, total commands
        //   4. ONE clean divider (the old layout had three rule lines)
        //   5. Command categories — plain, three per line, alphabetical
        //      (menuCommands.js already sorts + dedupes each category)
        //   6. Short navigation instructions, then a slogan-free footer
        const menuTextParts = [
            `👑 *${BRAND.upper} · FULL MENU*`,
            ...menuHead({ senderName, prefix, mode, totalCommands: total }),
            '',
            rule(),
            ''
        ];
        for (const cat of categories) {
            menuTextParts.push(sectionRaw(`${cat.name} (${cat.commands.length})`));
            for (let i = 0; i < cat.commands.length; i += 3) {
                menuTextParts.push('• ' + cat.commands.slice(i, i + 3).join('  ·  '));
            }
            menuTextParts.push('');
        }
        menuTextParts.push(`> Navigation: ${prefix}menu3 picks a category by number · ${prefix}menu interactive menu`);
        menuTextParts.push(footer());
        const menuText = menuTextParts.join('\n').trim();

        try {
            if (!pict?.length) throw new Error('no menu image');
            const resized = await sharp(pict)
                .resize(736, 1308, { fit: 'cover', position: 'center' })
                .jpeg({ quality: 90 })
                .toBuffer();

            const media = await prepareWAMessageMedia(
                { image: resized },
                { upload: client.waUploadToServer }
            );

            const payload = {
                extendedTextMessage: {
                    endCardTiles: [],
                    text: menuText,
                    matchedText: HOSTING_URL,
                    description: `Powered by ${botname || BRAND.name}`,
                    title: botname || BRAND.name,
                    previewType: 0,
                    jpegThumbnail: media.imageMessage.jpegThumbnail,
                    thumbnailDirectPath: media.imageMessage.directPath,
                    thumbnailSha256: media.imageMessage.fileSha256,
                    thumbnailEncSha256: media.imageMessage.fileEncSha256,
                    mediaKey: media.imageMessage.mediaKey,
                    mediaKeyTimestamp: media.imageMessage.mediaKeyTimestamp,
                    thumbnailHeight: 1308,
                    thumbnailWidth: 736,
                    inviteLinkGroupTypeV2: 0,
                    contextInfo: {
                        mentionedJid: [m.sender],
                        groupMentions: [],
                        statusAttributions: [],
                        forwardingScore: 1,
                        isForwarded: true
                    }
                }
            };

            await client.relayMessage(m.chat, payload, {});
        } catch {
            await client.sendMessage(m.chat, {
                text: menuText,
                mentions: [m.sender]
            });
        }
    }
};
