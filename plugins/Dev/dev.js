import { generateWAMessageFromContent } from '@whiskeysockets/baileys';
import { sendInteractive } from '../../lib/sendInteractive.js';
import { getSudoUsers, getBannedUsers } from '../../database/config.js';
import { BRAND, rule, section, row, footer, note } from '../../lib/brand.js';

export default {
  name: 'dev',
  aliases: ['developer', 'contact', 'owner', 'creator', 'devcontact'],
  description: 'Shows developer info with interactive contact card',
  run: async (context) => {
    const { client, m } = context;
    await client.sendMessage(m.chat, { react: { text: '👑', key: m.reactKey } });

    const devPhone = '254794730077';
    const devName = 'Brian Malone';
    const devOrg = 'MaloneX Bot';
    const githubUrl = BRAND.repo;
    const waUrl = `https://wa.me/${devPhone}`;

    // Live bot stats for the info section (best-effort — never block the card).
    let totalUsers = '—';
    let bannedUsers = '—';
    let totalGroups = '—';
    try {
      const [sudo, banned] = await Promise.all([getSudoUsers(), getBannedUsers()]);
      totalUsers = String(sudo.length);
      bannedUsers = String(banned.length);
    } catch {}
    try {
      totalGroups = String(Object.keys(await client.groupFetchAllParticipating()).length);
    } catch {}

    const bodyText =
      `*👑 ${BRAND.upper} · OWNER DETAILS*
` + rule() + '\n' +
      section('Owner') + '\n' +
      row('Owner', `@${devPhone} 🇰🇪`, '👤') + '\n' +
      row('Tag', `@${devName}`, '📌') + '\n' +
      row('Status', 'Developer', '⚡') + '\n' +
      '' + '\n' +
      section('Info') + '\n' +
      row('Total Users', totalUsers, '👥') + '\n' +
      row('Banned Users', bannedUsers, '🚫') + '\n' +
      row('Total Groups', totalGroups, '💬') + '\n' +
      '' + '\n' +
      section('Rules') + '\n' +
      `• Don't call the owner's number
` +
      `• Be respectful — no spam
` +
      `• Serious bugs only` + '\n' +
      note(`Respect the owner ❤️`) + '\n' +
      rule() + '\n' +
      footer('', { withTime: false });

    try {
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });

      await client.relayMessage(m.chat, {
        interactiveMessage: {
          header: {
            title: BRAND.name,
            hasMediaAttachment: false
          },
          body: { text: bodyText },
          footer: { text: footer('', { withTime: false }) },
          nativeFlowMessage: {
            buttons: [
              {
                name: "booking_confirmation",
                buttonParamsJson: JSON.stringify({
                  icon: "default",
                  start_datetime: "2026-06-10T10:37:10.967Z",
                  end_datetime: "2026-06-10T10:47:10.967Z",
                  location: "MaloneX",
                  booking_url: waUrl,
                  phone_number: `+${devPhone}`,
                  booking_management_url: "https://brian.pairsite.space/",
                  description: `*👤 Name:* ${devName}
*📞 Number:* +${devPhone}
*⚡ Status:* Developer
*Country:* Kenya`,
                  email: "",
                  display_text: "Owner Info",
                  display_content: {
                    display_language: "en",
                    display_meeting_type: "Info",
                    display_bottom_sheet_header: "OWNER · PROFILE",
                    display_add_to_calendar_cta_text: "CALENDAR",
                    display_view_on_maps_cta_text: "COUNTRY",
                    display_manage_booking_cta_text: "Follow",
                    display_manage_booking_not_supported_text: "OWNER NOT REGISTERED",
                    display_read_more: "READ MORE"
                  }
                })
              },
              {
                name: "cta_url",
                buttonParamsJson: JSON.stringify({
                  display_text: "Owner Number",
                  url: waUrl
                })
              },
              {
                name: "cta_url",
                buttonParamsJson: JSON.stringify({
                  display_text: "GitHub Repo",
                  url: githubUrl
                })
              }
            ],
            messageParamsJson: ""
          },
          contextInfo: {
            mentionedJid: [
              `${devPhone}@s.whatsapp.net`
            ]
          }
        }
      }, {});

      const vcard = `BEGIN:VCARD
VERSION:3.0
FN:${devName}
ORG:${devOrg};
TEL;type=CELL;type=VOICE;waid=${devPhone}:+${devPhone}
END:VCARD`;
      await client.sendMessage(m.chat, {
        contacts: {
          displayName: devName,
          contacts: [{ vcard }]
        }
      });

    } catch (error) {
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      const vcard = `BEGIN:VCARD
VERSION:3.0
FN:${devName}
ORG:${devOrg};
TEL;type=CELL;type=VOICE;waid=${devPhone}:+${devPhone}
END:VCARD`;
      await sendInteractive(client, m, bodyText);
      await client.sendMessage(m.chat, { contacts: { displayName: devName, contacts: [{ vcard }] } });
    }
  }
};
