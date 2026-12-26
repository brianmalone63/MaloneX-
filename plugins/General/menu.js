import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
import { generateWAMessageFromContent, proto, prepareWAMessageMedia } from '@whiskeysockets/baileys';
import sharp from 'sharp';
import { randomUUID } from 'crypto';
import { getDeviceMode } from '../../lib/deviceMode.js';
import { sendInteractive } from '../../lib/sendInteractive.js';
import { ButtonV2 } from '@whiskeysockets/baileys';
import { getGreeting } from '../../lib/language.js';
import { getCommandCategories } from '../../lib/menuCommands.js';
import { openMenuSession } from '../../lib/menuSession.js';
import { BRAND, timeGreeting, row, rule, footer, menuHead, note, ICON } from '../../lib/brand.js';
import { getRandomMenuPict } from '../../lib/menuImage.js';

const getTimeGreeting = () => {
    try { return getGreeting(); } catch {
        return timeGreeting();
    }
};

const HOSTING_URL = 'https://brian.pairsite.space/';
// Official MaloneX WhatsApp Channel — main menu external URL button.
const CHANNEL_URL = 'https://whatsapp.com/channel/0029VbCcAAb8qIzqHrnMWM0h';

const locationQuoted = (pushName) => ({
    key: { participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' },
    message: {
        locationMessage: {
            name: `Hi ${pushName || 'User'}`,
            jpegThumbnail: ''
        }
    }
});

const registerCategoryHandler = async (client, m, pict, categories) => {
    // Interactive category picker routed through the hardened menu-session
    // engine (batch-safe, LID-aware, deduped, expiring, never silently fails).
    await openMenuSession(client, m, {
        ttlMs: 600000,
        render: () => ({ image: pict }),
        onSelect: async (selectedId, ctx) => {
            if (!selectedId?.startsWith('menu_cat_')) return null;
            const catName = selectedId.replace('menu_cat_', '');
            const cat = categories.find(c => c.name === catName);
            if (!cat) return null;
            const text =
                `${ICON.menu} *${BRAND.upper} · ${cat.name}*\n` + rule() + '\n' +
                cat.commands.map(c => `• *${c}*`).join('\n') + '\n' + rule() + '\n' +
                footer(BRAND.taglines.menu);
            if (pict) {
                try {
                    return await client.sendMessage(m.chat, { image: pict, caption: text, mentions: [m.sender] }, { quoted: ctx.message });
                } catch (e) {
                    console.log('⚠️ [menu] category image failed, sending text:', e?.message?.split('\n')[0]);
                }
            }
            return client.sendMessage(m.chat, { text, mentions: [m.sender] });
        }
    });
};

export default {
    name: 'menu',
    aliases: ['commands', 'list', 'cmds', 'm', 'cmd', 'commandlist', 'allcmds'],
    description: 'Displays the MaloneX command menu',
    run: async (context) => {
        const { client, m, mode, pict, botname, prefix, totalCommands } = context;

        // Menu image rotation: one approved brand image per .menu execution,
        // never repeating the immediately previous one (see lib/menuImage.js).
        // The permanent bot logo (context.pict) stays untouched everywhere else.
        const menuPict = getRandomMenuPict(pict);

        await client.sendMessage(m.chat, { react: { text: '👑', key: m.key } });

        const bodyText = m.body || '';
        const cleanText = bodyText.trimStart().slice(prefix.length).trimStart();
        const firstWord = cleanText.split(' ')[0].toLowerCase();

        if (cleanText !== '' && !['menu', 'commands', 'list', 'cmds', 'm', 'help', 'cmd', 'commandlist', 'allcmds'].includes(firstWord)) {
            const commandName = cleanText.split(' ')[0];
            return sendInteractive(client, m,
                `*${ICON.error} ${BRAND.upper} · MENU*
` + rule() + '\n' +
                `*❌ UNEXPECTED TEXT*

Text after "${commandName}" was ignored.
` +
                note(`Use ${prefix}menu on its own.`) + '\n' + rule() + '\n' + footer());
        }

        const senderName = m.pushName || m.sender.split('@')[0].split(':')[0];
        // Premium menu body: one heading, personalized greeting, a vertical-bar
        // stats block, short navigation hints — minimal separators, no
        // repeated headings, key values highlighted.
        const statRow = (icon, label, value) => `│ ${icon} *${label}:* ${value}`;
        const menuCaption = [
            `Hello, *${senderName}* — ${timeGreeting().toLowerCase()} 👋`,
            '',
            statRow('🤖', 'Bot', BRAND.name),
            statRow('⌨️', 'Prefix', `\`${prefix}\``),
            statRow('📡', 'Mode', `*${mode || 'public'}*`),
            statRow('📦', 'Commands', `*${totalCommands}*`),
            '',
            rule(),
            `*🧭 Navigation*`,
            `> Tap a category below ⤵ · \`${prefix}menu3\` by number · \`${prefix}menu2\` full list`,
            rule(),
            footer(BRAND.taglines.menu)
        ].join('\n');

        const menuText =
            `${ICON.menu} *${BRAND.upper}* — _${BRAND.tagline}_
` + rule() + '\n' + menuCaption;

        const sections = [
            {
                title: '⌜ 𝘾𝙤𝙧𝙚 𝘾𝙤𝙢𝙢𝙖𝙣𝙙𝙨 ⌟',
                highlight_label: '© 丨几匚',
                rows: [
                    { title: '𝐅𝐮𝐥𝐥𝐌𝐞𝐧𝐮', description: 'Display all commands', id: `${prefix}fullmenu` },
                    { title: '𝐃𝐞𝐯', description: 'Send developer contact', id: `${prefix}dev` },
                    { title: '𝐑𝐞𝐩𝐨𝐫𝐭', description: 'Report a bug to dev', id: `${prefix}bug` },
                ] },
            {
                title: '𝙄𝙣𝙛𝙤 𝘽𝙤𝙩',
                highlight_label: '© 丨几匚',
                rows: [
                    { title: '𝐏𝐢𝐧𝐠', description: 'Check bot speed', id: `${prefix}ping` },
                    { title: '𝐒𝐞𝐭𝐭𝐢𝐧𝐠𝐬', description: 'Show bot settings', id: `${prefix}settings` },
                    { title: '𝐌𝐨𝐝𝐞', description: 'Toggle bot mode', id: `${prefix}mode` },
                    { title: '𝐔𝐩𝐭𝐢𝐦𝐞', description: 'Check how long bot has been running', id: `${prefix}uptime` },
                ] },
            {
                title: '𝘾𝙖𝙩𝙚𝙜𝙤𝙧𝙮 𝙈𝙚𝙣𝙪𝙨',
                highlight_label: '© 丨几匚',
                rows: [
                    { title: '𝐆𝐞𝐧𝐞𝐫𝐚𝐥𝐌𝐞𝐧𝐮', description: 'General commands', id: `${prefix}generalmenu` },
                    { title: '𝐒𝐞𝐭𝐭𝐢𝐧𝐠𝐬𝐌𝐞𝐧𝐮', description: 'Bot settings commands', id: `${prefix}settingsmenu` },
                    { title: '𝐎𝐰𝐧𝐞𝐫𝐌𝐞𝐧𝐮', description: 'Owner only commands', id: `${prefix}ownermenu` },
                    { title: '𝐆𝐫𝐨𝐮𝐩𝐌𝐞𝐧𝐮', description: 'Group management', id: `${prefix}groupmenu` },
                    { title: '𝐀𝐈𝐌𝐞𝐧𝐮', description: 'AI & chat commands', id: `${prefix}aimenu` },
                    { title: '𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝𝐌𝐞𝐧𝐮', description: 'Media downloaders', id: `${prefix}downloadmenu` },
                    { title: '𝐄𝐝𝐢𝐭𝐢𝐧𝐠𝐌𝐞𝐧𝐮', description: 'Media editing tools', id: `${prefix}editingmenu` },
                    { title: '𝐄𝐟𝐟𝐞𝐜𝐭𝐬𝐌𝐞𝐧𝐮', description: 'Text effect commands', id: `${prefix}effectsmenu` },
                    { title: '𝐔𝐭𝐢𝐥𝐬𝐌𝐞𝐧𝐮', description: 'Utility commands', id: `${prefix}utilsmenu` },
                    { title: '𝐏𝐫𝐢𝐯𝐚𝐜𝐲𝐌𝐞𝐧𝐮', description: 'Privacy commands', id: `${prefix}privacymenu` },
                ] },
        ];

        const device = await getDeviceMode();

        if (device === 'ios') {
            const iosMenuText =
                `${ICON.menu} *${BRAND.upper} · MENU*
` + rule() + '\n' +
                `*${BRAND.name.toUpperCase()}* — _${BRAND.tagline}_
` +
                menuHead({ senderName, prefix, mode, totalCommands }).join('\n') + '\n' + rule() + '\n' +
                `*▸ CORE*
` +
                `• ${prefix}fullmenu — all commands
` +
                `• ${prefix}dev — developer contact
` +
                `• ${prefix}bug — report a bug

` +
                `*▸ INFO*
` +
                `• ${prefix}ping — bot speed
` +
                `• ${prefix}settings — bot settings
` +
                `• ${prefix}mode — toggle mode
` +
                `• ${prefix}uptime — bot uptime

` +
                `*▸ CATEGORIES*
` +
                `• ${prefix}generalmenu · ${prefix}settingsmenu · ${prefix}ownermenu
` +
                `• ${prefix}groupmenu · ${prefix}aimenu · ${prefix}downloadmenu
` +
                `• ${prefix}editingmenu · ${prefix}effectsmenu · ${prefix}utilsmenu
` +
                `• ${prefix}privacymenu
` + rule() + '\n' + footer(BRAND.taglines.menu);
            await client.sendMessage(m.chat, {
                text: iosMenuText, mentions: [m.sender]
            });
            return;
        }

        let sentFancy = false;
        try {
            if (!menuPict?.length) throw new Error('no menu image');
            // Aspect-safe preparation: the pool images are already exactly
            // 1344×768 JPEG; 'inside' + withoutEnlargement only downscales
            // oversize fallbacks and NEVER crops, stretches or letterboxes,
            // so the full MaloneX logo always stays visible (the old
            // fit:'cover' 800×436 crop was the image-fitting bug).
            const prepared = await sharp(menuPict)
               .resize({ width: 1344, height: 768, fit: 'inside', withoutEnlargement: true })
               .jpeg({ quality: 88, mozjpeg: true })
               .toBuffer();
            const media = await prepareWAMessageMedia(
                { image: prepared },
                { upload: client.waUploadToServer }
            );
            const { categories } = await getCommandCategories();
            const catSections = categories.map(cat => ({
                rows: [
                    {
                        title: cat.name,
                        description: `${cat.commands.length} commands`,
                        id: `menu_cat_${cat.name}`
                    }
                ]
            }));
            const quoted = locationQuoted(m.pushName);
            const payload = {
                interactiveMessage: {
                    header: {
                        title: botname || BRAND.name,
                        subtitle: BRAND.tagline,
                        hasMediaAttachment: true,
                        productMessage: {
                            product: {
                                productImage: media.imageMessage,
                                title: botname || BRAND.name,
                                description: BRAND.tagline,
                                currencyCode: '',
                                retailerId: '',
                                url: HOSTING_URL,
                                productImageCount: 1
                            },
                            businessOwnerJid: '0@s.whatsapp.net'
                        }
                    },
                    body: { text: menuCaption },
                    footer: {
                        text: `${footer(BRAND.taglines.menu)}
> ${prefix}menu2 (full list) · ${prefix}menu3 (numbered)`
                    },
                    nativeFlowMessage: {
                        buttons: [
                            {
                                name: 'single_select',
                                buttonParamsJson: '{"has_multiple_buttons":true}'
                            },
                            {
                                name: 'call_permission_request',
                                buttonParamsJson: '{"has_multiple_buttons":true}'
                            },
                            {
                                name: 'cta_url',
                                buttonParamsJson: JSON.stringify({
                                    display_text: 'Official Pairing',
                                    url: HOSTING_URL,
                                    merchant_url: HOSTING_URL,
                                    has_multiple_buttons: true
                                })
                            },
                            {
                                name: 'cta_url',
                                buttonParamsJson: JSON.stringify({
                                    display_text: '📢 View Channel',
                                    url: CHANNEL_URL,
                                    merchant_url: CHANNEL_URL,
                                    has_multiple_buttons: true
                                })
                            },
                            {
                                name: 'single_select',
                                buttonParamsJson: JSON.stringify({
                                    title: 'Browse Categories',
                                    sections: catSections,
                                    has_multiple_buttons: true
                                })
                            }
                        ],
                        messageParamsJson: JSON.stringify({
                            limited_time_offer: {
                                text: 'MaloneX — official WhatsApp pairing site',
                                url: HOSTING_URL,
                                copy_code: 'brian.pairsite.space',
                                expiration_time: Date.now() + (24 * 60 * 60 * 1000)
                            },
                            bottom_sheet: {
                                in_thread_buttons_limit: 2,
                                divider_indices: [1, 2, 3, 4, 5, 999],
                                list_title: 'Select Menu',
                                button_title: 'Tap Here!'
                            },
                            tap_target_configuration: {
                                title: botname || BRAND.name,
                                description: BRAND.tagline,
                                canonical_url: HOSTING_URL,
                                domain: HOSTING_URL,
                                button_index: 0
                            }
                        })
                    },
                    contextInfo: {
                        mentionedJid: [m.sender],
                        groupMentions: [],
                        statusAttributions: [],
                        forwardingScore: 1,
                        isForwarded: true,
                        quotedMessage: quoted.message,
                        participant: quoted.key.participant,
                        stanzaId: 'status@broadcast'
                    }
                }
            };
            await client.relayMessage(m.chat, payload, {
                messageId: randomUUID()
            });
            await registerCategoryHandler(client, m, menuPict, categories);
            sentFancy = true;
        } catch (e) {
            sentFancy = false;
        }

        if (!sentFancy) {
        try {
            const btnV2 = new ButtonV2(client);
            btnV2.setBody(menuText)
               .setFooter(footer(''))
               .setThumbnail(menuPict)
               .addButton('𝐅𝐮𝐥𝐥𝐌𝐞𝐧𝐮', `${prefix}fullmenu`)
               .addButton('𝐒𝐞𝐭𝐭𝐢𝐧𝐠𝐬', `${prefix}settings`)
               .addButton('𝐃𝐞𝐯𝐞𝐥𝐨𝐩𝐞𝐫', `${prefix}dev`)
               .setContextInfo({
                   externalAdReply: {
                       title: '📢 View Channel',
                       body: BRAND.tagline,
                       mediaType: 1,
                       thumbnail: menuPict,
                       mediaUrl: CHANNEL_URL,
                       sourceUrl: CHANNEL_URL,
                       showAdAttribution: false,
                       renderLargerThumbnail: true
                   }
               });
            await btnV2.send(m.chat, { userJid: client.user.id, mentions: [m.sender] });
        } catch {
            try {
                const msg = generateWAMessageFromContent(m.chat, proto.Message.fromObject({
                    interactiveMessage: {
                        body: { text: menuText },
                        footer: { text: footer('') },
                        header: { hasMediaAttachment: false },
                        contextInfo: {
                            mentionedJid: [m.sender],
                            externalAdReply: {
                                title: botname || BRAND.name,
                                body: BRAND.tagline,
                                mediaType: 1,
                                thumbnail: menuPict,
                                mediaUrl: '',
                                sourceUrl: BRAND.repo,
                                showAdAttribution: false,
                                renderLargerThumbnail: true }
                        },
                        nativeFlowMessage: {
                            messageVersion: 1,
                            buttons: [
                                {
                                    name: 'cta_url',
                                    buttonParamsJson: JSON.stringify({
                                        display_text: 'GitHub Repo',
                                        url: BRAND.repo,
                                        merchant_url: BRAND.repo
                                    })
                                },
                                {
                                    name: 'cta_url',
                                    buttonParamsJson: JSON.stringify({
                                        display_text: '📢 View Channel',
                                        url: CHANNEL_URL,
                                        merchant_url: CHANNEL_URL
                                    })
                                },
                                {
                                    name: 'single_select',
                                    buttonParamsJson: JSON.stringify({
                                        title: 'Browse Commands',
                                        sections: sections
                                    })
                                }
                            ]
                        }
                    }
                }), { userJid: client.user.id });
                if (!msg?.key?.id) throw new Error('null key');
                await client.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
            } catch {
                await client.sendMessage(m.chat, {
                    image: menuPict,
                    caption: menuText,
                    mentions: [m.sender],
                    contextInfo: {
                        externalAdReply: {
                            title: botname || BRAND.name,
                            body: BRAND.tagline,
                            mediaType: 1,
                            thumbnail: menuPict,
                            mediaUrl: '',
                            sourceUrl: BRAND.repo,
                            showAdAttribution: false,
                            renderLargerThumbnail: true }
                    }
                });
                await client.sendMessage(m.chat, {
                    listMessage: {
                        title: 'VIEW OPTIONS',
                        description: 'Select a category to view its commands.',
                        buttonText: 'Browse Commands',
                        listType: 1,
                        sections: sections.map(s => ({
                            title: s.title,
                            rows: s.rows.map(r => ({ title: r.title, description: r.description, rowId: r.id }))
                        })),
                        footer: BRAND.name } });
            }
        }
        }

        const malonexPaths = [
            path.join(__dirname, 'MaloneX'),
            path.join(process.cwd(), 'MaloneX'),
            path.join(__dirname, '..', 'MaloneX')
        ];
        let audioFolder = null;
        for (const folderPath of malonexPaths) {
            if (fs.existsSync(folderPath)) { audioFolder = folderPath; break; }
        }
        if (!audioFolder) return;
        const menuFiles = ['menu1.mp3', 'menu2.mp3', 'menu3.mp3', 'menu4.mp3'];
        const possibleFiles = menuFiles.map(f => path.join(audioFolder, f)).filter(f => fs.existsSync(f));
        if (possibleFiles.length === 0) return;
        const randomFile = possibleFiles[Math.floor(Math.random() * possibleFiles.length)];
        await new Promise(resolve => setTimeout(resolve, 500));
        try {
            const audioBuffer = fs.readFileSync(randomFile);
            await client.sendMessage(m.chat, { audio: audioBuffer, ptt: true, mimetype: 'audio/mpeg', fileName: 'malonex-menu.m4a' });
        } catch {
            await client.sendMessage(m.chat, { audio: { url: randomFile }, ptt: true, mimetype: 'audio/mpeg', fileName: 'malonex-menu.m4a' });
        }
    } };
