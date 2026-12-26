import { generateWAMessageFromContent, proto, startPairing, isPairingActive } from '@whiskeysockets/baileys';
import { sendInteractive } from '../../lib/sendInteractive.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';

import { legacyCard } from '../../lib/brand.js';

function cleanNumber(input) {
    let num = input.replace(/[\s\-\(\)\+\.]/g, '');
    num = num.replace(/[^0-9]/g, '');
    if (num.startsWith('00')) {
        num = num.slice(2);
    }
    return num;
}

export default {
    name: 'pair',
    aliases: ['getcode', 'paircode', 'pairingcode', 'connect'],
    description: 'Generates a pairing code for WhatsApp multi-device linking',
    run: async (context) => {
        // Pairing links a NEW DEVICE to this bot's WhatsApp account and hands
        // out the full Session ID. Owner-only: without this gate any user who
        // DMs the bot could take over the account. The owner keeps the same
        // flow for their own deployment needs.
        await ownerMiddleware(context, async () => {
        const { client, m, text, prefix } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

        try {
            if (!text) {
                return await sendInteractive(client, m, `${legacyCard(`PAIRING`, `Oi genius, give me a number
to pair with. You think I can
read your mind?

Usage: *${prefix}pair <number>*
Example: *${prefix}pair 254712345678*
Example: *${prefix}pair +1 234 567 8901*

Spaces, dashes, plus signs..
I'll clean that mess up for you.`)}`);
            }

            const number = cleanNumber(text);

            if (number.length < 6 || number.length > 15) {
                return await sendInteractive(client, m, `${legacyCard(`INVALID NUMBER`, `Invalid number.
Cleaned: ${number}
Needs 6-15 digits with country code.
Try again.`)}`);
            }

            if (isPairingActive(number)) {
                return await sendInteractive(client, m, `${legacyCard(`PAIRING`, `A pairing for ${number}
is already running.
Wait for it to finish first.`)}`);
            }

            await sendInteractive(client, m, `${legacyCard(`PAIRING`, `Generating code for: ${number}
Hold on, this takes a sec..
This takes a moment.`)}`);

            await startPairing(number, {
                newsletterJid: '120363425667150709@newsletter',
                onCode: async (code) => {
                    const formattedCode = code.match(/.{1,4}/g)?.join('-') || code;
                    try {
                        const ctaMsg = generateWAMessageFromContent(m.chat, {
                            interactiveMessage: {
                                body: {
                                    text: `${legacyCard(`PAIRING CODE`, `Number: ${number}
Code: *${formattedCode}*

Copy the code and paste it
in your WhatsApp linked
devices section.

The code expires quickly so
move your slow ass.`)}`
                                },
                                footer: {
                                    text: 'MaloneX Pairing System'
                                },
                                nativeFlowMessage: {
                                    messageVersion: 1,
                                    buttons: [
                                        {
                                            name: 'cta_copy',
                                            buttonParamsJson: JSON.stringify({
                                                display_text: 'Copy Pairing Code',
                                                copy_code: formattedCode
                                            })
                                        }
                                    ]
                                }
                            }
                        }, { userJid: client.user?.id });

                        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
                        await client.relayMessage(m.chat, ctaMsg.message, { messageId: ctaMsg.key.id });
                    } catch (btnErr) {
                        console.error('[pair] code button failed:', btnErr?.message || btnErr);
                        await client.sendMessage(m.chat, { react: { text: '', key: m.reactKey } }).catch(() => {});
                        await sendInteractive(client, m, `${legacyCard(`PAIRING CODE`, `Number: ${number}
Code: *${formattedCode}*

Copy the code above and paste
it in your WhatsApp linked
devices section. Hurry up,
it expires quick.`)}`);
                    }
                },
                onConnected: async ({ sessionId, userJid }) => {
                    let quotedMsg = null;
                    try {
                        const sessionMsg = generateWAMessageFromContent(userJid, proto.Message.fromObject({
                            interactiveMessage: {
                                body: { text: sessionId },
                                footer: { text: '' },
                                nativeFlowMessage: {
                                    messageVersion: 1,
                                    buttons: [{
                                        name: 'cta_copy',
                                        buttonParamsJson: JSON.stringify({ display_text: 'Copy Session id', copy_code: sessionId })
                                    }],
                                    messageParamsJson: ''
                                }
                            }
                        }), { userJid: client.user.id });

                        await client.relayMessage(userJid, sessionMsg.message, { messageId: sessionMsg.key.id });
                        quotedMsg = sessionMsg;
                    } catch (sendError) {
                        try { quotedMsg = await client.sendMessage(userJid, { text: sessionId }); } catch {}
                    }

                    try {
                        await client.sendMessage(userJid, {
                            text: `${legacyCard(`SEssION CONNECTED`, `The long code above is your
Session ID. Copy and store it
safely, you'll need it to
deploy your MaloneX bot!
This ID does not expire.

Repo: github.com/brianmalone63/MaloneX-
Official pairing: https://brian.pairsite.space/`)}`
                        }, quotedMsg ? { quoted: quotedMsg } : {});
                    } catch {}

                    await sendInteractive(client, m, `${legacyCard(`PAIRING`, `${number} paired successfully ✅️
Session ID sent to that
number's DM.`)}`);
                },
                onError: async (error) => {
                    console.error("Error in pair command:", error);
                    await client.sendMessage(m.chat, { react: { text: '', key: m.reactKey } }).catch(() => {});
                    await sendInteractive(client, m, `${legacyCard(`PAIRING FAILED`, `Couldn't generate the code.
${error.message || 'Unknown error'}

Make sure the number is valid
and actually on WhatsApp.
Then try again, if you can
manage that.`)}`);
                }
            });
        } catch (error) {
            console.error("Error in pair command:", error);
            await client.sendMessage(m.chat, { react: { text: '', key: m.reactKey } }).catch(() => {});
            await sendInteractive(client, m, `${legacyCard(`PAIRING FAILED`, `Couldn't generate the code.
${error.message || 'Unknown error'}

Make sure the number is valid
and actually on WhatsApp.
Then try again, if you can
manage that.`)}`);
        }
        });
    }
};
