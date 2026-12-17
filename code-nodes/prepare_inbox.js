// Builds the Notion page for a link or pasted text you sent on Telegram.
const cfg = $('Config & CV').first().json;
const r = $('Route message').first().json;

const strip = (h = '') => String(h)
  .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"')
  .replace(/\s+/g, ' ').trim();

let title = '';
let body = '';
if (r.route === 'link') {
  const html = String($input.first().json.data || '');
  title = strip((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const desc = (html.match(/<meta[^>]+(?:property|name)=["'](?:og:)?description["'][^>]*content=["']([^"']*)/i) || [])[1] || '';
  body = [r.note, strip(desc), strip(html)].filter(Boolean).join('\n');
  if (!title) title = r.url;
} else {
  title = r.text.split('\n')[0];
  body = r.text;
}
title = title.slice(0, 150);
body = body.slice(0, 6000);

// Notion allows 2000 characters per text block.
const chunks = [];
for (let i = 0; i < body.length; i += 2000) chunks.push({ text: { content: body.slice(i, i + 2000) } });

const today = new Date().toISOString().slice(0, 10);
return [{ json: {
  chatId: r.chatId,
  title,
  reply: '✅ Saved to your inbox: ' + (title || 'Untitled') +
    '\nIt will be analyzed in the next weekly run, or send /report to run it now.' +
    (r.route === 'link' && body.length < 300 ? '\n\n⚠️ I could only read a little of that page (sites like LinkedIn hide posts from bots). Paste the post text too for a better analysis.' : ''),
  notionBody: {
    parent: { database_id: cfg.notion.inboxDb },
    properties: {
      Name: { title: [{ text: { content: title || 'Untitled' } }] },
      Link: { url: r.url || null },
      Text: { rich_text: chunks },
      Status: { select: { name: 'New' } },
      Added: { date: { start: today } },
    },
  },
} }];
