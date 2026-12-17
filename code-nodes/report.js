// Builds the weekly Telegram report (HTML formatting).
const cfg = $('Config & CV').first().json;
const a = $('Parse skill analysis').first().json;
const counts = $('Collect & clean postings').first().json.counts;

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const link = (title, url) => url ? `<a href="${esc(url)}">${esc(title)}</a>` : esc(title);
const TYPE = { job: 'Job', remote_job: 'Remote', freelance: 'Freelance', hackathon: 'Hackathon', bootcamp: 'Bootcamp', other: 'Other' };
const today = new Date().toISOString().slice(0, 10);

const lines = [];
lines.push('<b>🧠 Skill Analyzer: your weekly focus</b>');
lines.push(`<i>${today} · ${a.marketPostings} job posts analyzed · ${counts.alerts || 0} alert emails · ${counts.hackathons} hackathons · ${counts.inbox} from your inbox</i>`);
lines.push('');

lines.push('<b>🔥 Top 3 hot skills this week</b>');
a.market.slice(0, 3).forEach((m, i) => {
  const mark = a.have.map(h => h.toLowerCase()).includes(m.name.toLowerCase()) ? ' ✅ you have it' : '';
  lines.push(`${i + 1}. <b>${esc(m.name)}</b>: in ${m.count} of ${a.marketPostings} posts (${m.share}%)${mark}`);
});
lines.push('');

lines.push('<b>🎯 Your skills to learn</b>');
a.gaps.forEach((g, i) => {
  lines.push(`<b>${i + 1}. ${esc(g.skill)}</b>: ${esc(g.why)}`);
  lines.push(`📚 ${g.topics.map(esc).join(' → ')}`);
  if (g.resources.length) lines.push(`🔗 ${g.resources.map(r => link(r.title, r.url)).join(' · ')}`);
  lines.push(`🛠 Mini project: ${esc(g.mini_project)}`);
  lines.push('');
});

lines.push('<b>✅ This week\'s task</b>');
lines.push(esc(a.weeklyTask));
lines.push('');

const top = a.opportunities.filter(o => o.match >= cfg.minMatchToSave).slice(0, 6);
if (top.length) {
  lines.push('<b>🚀 Worth applying to</b>');
  for (const o of top) {
    const dl = o.deadline ? ` · ⏰ ${esc(o.deadline)}` : '';
    lines.push(`• [${TYPE[o.type] || 'Other'}] ${link(o.title + (o.org ? ' · ' + o.org : ''), o.url)}: ${o.match}%${dl}`);
    lines.push(`   <i>${esc(o.why)}</i>`);
  }
  lines.push('');
}

if (a.learnedPreferences) {
  lines.push(`<b>🧭 What I learned from your choices</b> <i>(${a.decisionsUsed} decisions)</i>`);
  lines.push(esc(a.learnedPreferences));
  lines.push('');
} else {
  lines.push('<i>Tip: mark opportunities as Applied or Skipped in Notion (add a note on why) and my matches will learn from you.</i>');
  lines.push('');
}

lines.push(`<i>${esc(a.summary)}</i>`);

// Telegram allows 4096 characters. Every line is complete HTML, so cut whole lines.
let text = lines.join('\n');
while (text.length > 4000 && lines.length > 1) {
  lines.splice(lines.length - 2, 1);
  text = lines.join('\n');
}
return [{ json: { text, chatId: cfg.telegramChatId } }];
