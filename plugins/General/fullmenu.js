import { getCommandCategories } from '../../lib/menuCommands.js';
import { getDeviceMode } from '../../lib/deviceMode.js';
import { ButtonV2 } from '@whiskeysockets/baileys';
import { BRAND, version, rule, sectionRaw, footer, menuHead, commandList, timeGreeting, ICON } from '../../lib/brand.js';

// NSFW is intentionally displayed restricted in the full menu (existing policy).
const NSFW_WHITELIST = ['xvideo'];
// Display-name overrides kept from the previous menu (user-facing naming).
const DISPLAY = { NSFW: '+18 MENU' };

export default {
  name: 'fullmenu',
  aliases: ['allmenu', 'commandslist', 'allcommands', 'fullcmds', 'fcmds', 'fm'],
  description: 'Displays the full bot command menu by category',
  run: async (context) => {
    const { client, m, mode, prefix } = context;
    await client.sendMessage(m.chat, { react: { text: '👑', key: m.reactKey } });

    const senderName = m.pushName || m.sender.split('@')[0].split(':')[0];
    const { categories, total } = await getCommandCategories();

    const parts = [
      `${ICON.menu} *${BRAND.upper} · FULL MENU*`,
      rule(),
      `Hello, *${senderName}* — ${timeGreeting().toLowerCase()}.`,
      ...menuHead({ senderName, prefix, mode, totalCommands: total }),
      rule()
    ];

    let shown = 0;
    for (const cat of categories) {
      let commands = cat.commands;
      if (cat.name === 'NSFW') commands = commands.filter(c => NSFW_WHITELIST.includes(c));
      if (!commands.length && cat.name !== 'NSFW') continue;
      const display = DISPLAY[cat.name] || cat.name;
      parts.push(sectionRaw(`${display} (${commands.length})`));
      parts.push(commandList(commands, { perLine: 3 }).join('\n'));
      parts.push('');
      shown += commands.length;
    }

    parts.push(rule());
    parts.push(footer());
    const menuText = parts.join('\n');

    await client.sendMessage(m.chat, {
      text: menuText,
      contextInfo: { mentionedJid: [m.sender] }
    });

    const device = await getDeviceMode();

    if (device === 'ios') {
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
      return;
    }

    try {
      const btnV2 = new ButtonV2(client);
      btnV2.setBody(
        `${ICON.menu} *${BRAND.upper} · QUICK NAV*
` + rule() + '\n' +
        `Tap a category to jump straight to it.`
      )
          .setFooter(footer('', { withTime: false }))
          .addButton('General', `${prefix}generalmenu`)
          .addButton('Settings', `${prefix}settingsmenu`)
          .addButton('Groups', `${prefix}groupmenu`);
      await btnV2.send(m.chat, { userJid: client.user?.id || '', mentions: [m.sender] });
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
    } catch {
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
    }
  }
};
