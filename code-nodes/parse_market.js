// Reads the first AI answer, counts how often each skill appears
// across the job postings (the "market map"), and builds the second AI request.
const cfg = $('Config & CV').first().json;
const prev = $('Collect & clean postings').first().json;
const resp = $input.first().json;

function readClaude(r, label) {
  if (r.type === 'error' || r.error) throw new Error(`${label}: API error ${JSON.stringify(r.error || r)}`);
  if (r.stop_reason === 'refusal') throw new Error(`${label}: the model declined this request`);
  if (r.stop_reason === 'max_tokens') throw new Error(`${label}: answer was cut off. Lower maxJobs/maxHackathons in Config & CV`);
  const text = (r.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
}

const ai = readClaude(resp, 'Market map');
const byId = Object.fromEntries(prev.postings.map(p => [p.id, p]));
// Alert emails can turn into several jobs, so every item gets a new unique id (o1, o2...).
const items = (ai.items || []).filter(x => byId[x.id]).map((x, i) => {
  const src = byId[x.id];
  const url = /^https?:\/\//.test(x.url || '') ? x.url : src.url;
  return { ...src, ...x, url, postingId: x.id, id: 'o' + (i + 1), text: undefined };
});

// Count skills only over employment-type postings: that is "the market".
const MARKET = new Set(['job', 'remote_job', 'freelance']);
const marketItems = items.filter(x => MARKET.has(x.type));
const counter = {};
for (const it of marketItems) {
  const unique = new Set((it.skills || []).map(s => s.trim()).filter(Boolean));
  for (const s of unique) {
    const key = s.toLowerCase();
    counter[key] = counter[key] || { name: s, count: 0 };
    counter[key].count++;
  }
}
const total = marketItems.length || 1;
const market = Object.values(counter)
  .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  .slice(0, 15)
  .map(s => ({ ...s, share: Math.round((s.count / total) * 100) }));

// --- Your past decisions (Notion opportunities you marked Applied / Interviewing / Skipped) ---
const plainText = (pr) => ((pr && (pr.title || pr.rich_text)) || []).map(t => t.plain_text).join('');
let decisions = [];
try {
  for (const r of $('Get my past decisions').all().map(i => i.json).filter(j => j && !j.error)) {
    for (const pg of (r.results || [])) {
      const pr = pg.properties || {};
      const status = pr.Status && pr.Status.select && pr.Status.select.name;
      if (!status) continue;
      decisions.push({
        decision: status,
        title: plainText(pr.Name),
        type: (pr.Type && pr.Type.select && pr.Type.select.name) || '',
        skills: plainText(pr.Skills),
        location: plainText(pr.Location),
        my_note: plainText(pr['My note']),
      });
    }
  }
} catch (e) { decisions = []; }

// --- Second AI call: compare with the CV, pick gaps, plan learning, score opportunities ---
const system = `You are an honest, practical career coach for software developers.
You get: the candidate's CV, their target, the most requested skills in this week's job postings (with how many postings asked for each), and a list of opportunities (jobs, remote jobs, freelance gigs, hackathons, bootcamps).

Do this:
1. have: which of the market skills the CV clearly shows (use the exact market skill names).
2. gaps: pick the 2 or 3 missing skills that would raise the candidate's fit the most. Weigh how often the market asks for it, how relevant it is to the target, and how quickly the candidate can learn it on top of what they already know (1 to 3 weeks). For each gap give:
   - frequency: the market count you were given for it.
   - why: 1 to 2 sentences, mention the numbers.
   - topics: 3 to 5 study topics in learning order.
   - resources: 2 or 3 free, well-known resources (official docs, official tutorials, freeCodeCamp, MDN, Coursera audit, YouTube channels of the tool's maintainers). Use only URLs you are sure exist; prefer the official docs homepage.
   - mini_project: one portfolio project doable in a weekend that uses the new skill together with the candidate's existing stack.
3. weekly_task: one concrete task for this week, 3 hours or less, that starts the first gap.
4. opportunities: score EVERY opportunity id from 0 to 100 for how good a use of the candidate's time it is right now (skills overlap, seniority, location or remote, deadline not passed, and for hackathons and bootcamps how much it helps with the gaps). why: one short line.
5. learned_preferences: if PAST DECISIONS are given, 1 to 3 sentences on the patterns you see in what the candidate applied to versus skipped (type, seniority, location, stack, their notes). If there are fewer than 3 decisions, return "".
6. summary: 2 sentences on where the candidate stands this week.

Using PAST DECISIONS: Applied, Interviewing, Offer, Rejected and Ghosted all mean the candidate chose to go for it; Skipped means they didn't want it. Score new opportunities that resemble Applied ones higher and ones that resemble Skipped ones lower, and give the candidate's own notes the most weight. When a past decision changed a score, say so briefly in that opportunity's why.
Be specific and do not flatter.`;

const user = [
  `TARGET: ${cfg.target}`,
  `CV:\n${cfg.cv}`,
  `MARKET SKILLS (from ${marketItems.length} postings): ${JSON.stringify(market.map(m => ({ skill: m.name, postings: m.count })))}`,
  `OPPORTUNITIES: ${JSON.stringify(items.map(i => ({ id: i.id, type: i.type, title: i.title, org: i.org, location: i.location, seniority: i.seniority, deadline: i.deadline, skills: i.skills })))}`,
  `PAST DECISIONS (most recent first): ${decisions.length ? JSON.stringify(decisions) : 'none yet'}`,
  `TODAY: ${new Date().toISOString().slice(0, 10)}`,
].join('\n\n');

const str = { type: 'string' };
const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'learned_preferences', 'have', 'gaps', 'weekly_task', 'opportunities'],
  properties: {
    summary: str,
    learned_preferences: str,
    have: { type: 'array', items: str },
    gaps: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['skill', 'frequency', 'why', 'topics', 'resources', 'mini_project'],
        properties: {
          skill: str,
          frequency: { type: 'integer' },
          why: str,
          topics: { type: 'array', items: str },
          resources: {
            type: 'array',
            items: { type: 'object', additionalProperties: false, required: ['title', 'url'], properties: { title: str, url: str } },
          },
          mini_project: str,
        },
      },
    },
    weekly_task: str,
    opportunities: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'match', 'why'],
        properties: { id: str, match: { type: 'integer' }, why: str },
      },
    },
  },
};

return [{ json: {
  items,
  market,
  marketPostings: marketItems.length,
  decisionsUsed: decisions.length,
  requestBody: {
    model: cfg.model,
    max_tokens: 16000,
    system,
    messages: [{ role: 'user', content: user }],
    output_config: { format: { type: 'json_schema', schema } },
  },
} }];
