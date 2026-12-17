// Decides what this run is: a full analysis (schedule or /report),
// or a Telegram message to save into the inbox.
const cfg = $('Config & CV').first().json;

let msg = null;
try { msg = $('Telegram Trigger').first().json.message; } catch (e) { msg = null; }

// Started by the schedule (or by hand in the editor): run the analysis.
if (!msg) return [{ json: { route: 'report', trigger: 'schedule' } }];

const chatId = String(msg.chat?.id ?? '');
const ownChat = String(cfg.telegramChatId || '');
// Ignore messages from anyone except you (once your chat id is set).
if (ownChat && !ownChat.startsWith('YOUR') && chatId !== ownChat) return [];

const text = String(msg.text || msg.caption || '').trim();
if (!text) return [];

if (/^\/report\b/i.test(text)) return [{ json: { route: 'report', trigger: 'telegram', chatId } }];

if (/^\/(start|help)\b/i.test(text)) {
  return [{ json: { route: 'help', chatId, reply:
    'Hi! I am your Skill Analyzer.\n\n' +
    '- Send me a link to a job, bootcamp, hackathon or freelance gig, or paste its text, and I will save it.\n' +
    '- Every Sunday I scan job boards and hackathons, compare everything to your CV and send your weekly focus report.\n' +
    '- Send /report to run the analysis now.' } }];
}

// Find a link: plain URL in the text, or a hidden link (forwarded posts).
let url = (text.match(/https?:\/\/[^\s<>"]+/) || [''])[0];
if (!url) {
  const ent = [...(msg.entities || []), ...(msg.caption_entities || [])].find(e => e.type === 'text_link');
  if (ent) url = ent.url;
}
const note = url ? text.replace(url, '').trim() : '';

return [{ json: { route: url ? 'link' : 'text', chatId, url, text, note } }];
