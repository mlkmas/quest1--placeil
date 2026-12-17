// Collects everything fetched this run into one clean list,
// filters it, removes duplicates and builds the first AI request.
const cfg = $('Config & CV').first().json;

const strip = (h = '') => String(h)
  .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"')
  .replace(/\s+/g, ' ').trim();

// Read a source node's output; a failed or skipped source just gives nothing.
const safe = (name) => {
  try { return $(name).all().map(i => i.json).filter(j => j && !j.error); }
  catch (e) { return []; }
};

const cutoff = Date.now() - cfg.daysBack * 864e5;
const recent = (d) => !d || isNaN(Date.parse(d)) || Date.parse(d) >= cutoff;
const keywords = (cfg.roleKeywords || []).map(k => k.toLowerCase());
const matches = (t) => keywords.length === 0 || keywords.some(k => String(t).toLowerCase().includes(k));
const MAXTEXT = 1500;

// --- Remote jobs: We Work Remotely (RSS) ---
const jobs = [];
for (const j of safe('We Work Remotely RSS')) {
  if (!j.link || !recent(j.isoDate || j.pubDate)) continue;
  const title = j.title || '';
  const text = strip(j.content || j['content:encoded'] || j.contentSnippet || '');
  if (!matches(title + ' ' + text)) continue;
  jobs.push({ source: 'WeWorkRemotely', hint: 'remote job', title, org: (title.split(':')[0] || '').trim(), url: j.link, text: text.slice(0, MAXTEXT) });
}

// --- Remote jobs: Remote OK (JSON API) ---
for (const j of safe('Remote OK API')) {
  if (!j.position || !j.url || !recent(j.date)) continue;
  const text = strip(j.description || '') + (Array.isArray(j.tags) && j.tags.length ? ' Tags: ' + j.tags.join(', ') : '');
  if (!matches(j.position + ' ' + text)) continue;
  jobs.push({ source: 'RemoteOK', hint: 'remote job', title: j.position, org: j.company || '', url: j.url, text: text.slice(0, MAXTEXT) });
}

// --- Hackathons: Devpost ---
const hacks = [];
for (const r of safe('Devpost hackathons')) {
  for (const h of (r.hackathons || [])) {
    if (!h.url) continue;
    hacks.push({
      source: 'Devpost', hint: 'hackathon', title: h.title || '', org: h.organization_name || '', url: h.url,
      text: [
        `Dates: ${h.submission_period_dates || ''}`,
        `Time left: ${h.time_left_to_submission || ''}`,
        `Location: ${(h.displayed_location && h.displayed_location.location) || ''}`,
        `Themes: ${(h.themes || []).map(t => t.name).join(', ')}`,
        `Prize: ${strip(h.prize_amount || '')}`,
        `Status: ${h.open_state || ''}`,
      ].join('. '),
    });
  }
}

// --- Things you sent on Telegram (Notion inbox, status New) ---
const plain = (p) => ((p && (p.title || p.rich_text)) || []).map(t => t.plain_text).join('');
const inbox = [];
for (const r of safe('Get Telegram inbox')) {
  for (const p of (r.results || [])) {
    const pr = p.properties || {};
    inbox.push({ source: 'Telegram', hint: 'sent by you: could be a job, bootcamp, hackathon or freelance gig', pageId: p.id, title: plain(pr.Name) || 'Untitled', org: '', url: (pr.Link && pr.Link.url) || '', text: plain(pr.Text).slice(0, 3000) });
  }
}

// --- Job-alert emails from Gmail (LinkedIn, Drushim, AllJobs...) ---
// Links are kept next to their text so the AI can give every job its own link.
const emailText = (html, text) => html
  ? strip(String(html).replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (m, href, t) => {
      const label = strip(t);
      return label ? ` ${label} [${href.slice(0, 250)}] ` : ' ';
    }))
  : String(text || '');
const alerts = [];
for (const m of safe('Gmail job alerts')) {
  if (!m.html && !m.text) continue;
  alerts.push({
    source: 'Email alert', key: 'mail:' + (m.id || m.messageId || m.subject),
    hint: 'job-alert email: it usually lists SEVERAL jobs. Return each job as its own item with its own link.',
    title: m.subject || 'Job alert', org: (m.from && m.from.text) || '', url: '',
    text: emailText(m.html, m.text).slice(0, 6000),
  });
}

// --- De-duplicate and cap ---
const seen = new Set();
const uniq = (list) => list.filter(x => {
  const key = (x.key || x.url || x.title).toLowerCase().replace(/[?#].*$/, '').replace(/\/$/, '');
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
const all = [
  ...uniq(inbox).slice(0, cfg.maxInbox),
  ...uniq(alerts).slice(0, cfg.maxAlertEmails),
  ...uniq(jobs).slice(0, cfg.maxJobs),
  ...uniq(hacks).slice(0, cfg.maxHackathons),
].map((x, i) => ({ id: 'p' + (i + 1), ...x }));

if (all.length === 0) {
  throw new Error('No postings found this run. Check the sources, widen roleKeywords, or send some links on Telegram.');
}

// --- First AI call: classify every posting and extract its skills ---
const system = `You are a precise tech-recruiting analyst. You receive a batch of postings: jobs, remote jobs, freelance gigs, hackathons, bootcamps and other programs.

For EACH posting return one item. Exception: a job-alert email that lists several jobs gives one item PER JOB, all with the email's id.
Fields:
- id: the id you were given.
- url: the link of this specific job, copied exactly from the text (the [link] after its title), or "" if there is none.
- type: one of job (employment, on-site or hybrid), remote_job (fully remote employment), freelance (contract, gig or project work), hackathon, bootcamp (course, bootcamp, fellowship, accelerator or training program), other.
- title and org: short and clean.
- deadline: application or submission deadline as YYYY-MM-DD if the text states one, else "".
- location: city/country, "Remote", or "" if unknown.
- seniority: intern, junior, mid, senior, any, or n/a (for hackathons and bootcamps).
- skills: the concrete technical skills and tools it asks for or teaches, at most 12, most important first.

Rules for skills:
- Use canonical names: "JavaScript" not "JS", "PostgreSQL" not "Postgres", "Node.js", "React", "Docker", "Kubernetes", "AWS", "REST APIs", "Git", "CI/CD", "LLM APIs", "RAG", "Prompt engineering".
- Skip vague items such as "programming", "problem solving", "computer science degree", "fast learner".
- Only list what the text actually says. Never invent skills.`;

const user = 'Postings (JSON):\n' + JSON.stringify(all.map(({ id, source, hint, title, org, url, text }) => ({ id, source, hint, title, org, url, text })));

const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'url', 'type', 'title', 'org', 'deadline', 'location', 'seniority', 'skills'],
        properties: {
          id: { type: 'string' },
          url: { type: 'string' },
          type: { type: 'string', enum: ['job', 'remote_job', 'freelance', 'hackathon', 'bootcamp', 'other'] },
          title: { type: 'string' },
          org: { type: 'string' },
          deadline: { type: 'string' },
          location: { type: 'string' },
          seniority: { type: 'string', enum: ['intern', 'junior', 'mid', 'senior', 'any', 'n/a'] },
          skills: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
};

return [{ json: {
  postings: all,
  counts: { jobs: jobs.length, alerts: alerts.length, hackathons: hacks.length, inbox: inbox.length, sent: all.length },
  requestBody: {
    model: cfg.model,
    max_tokens: 16000,
    system,
    messages: [{ role: 'user', content: user }],
    output_config: { format: { type: 'json_schema', schema } },
  },
} }];
