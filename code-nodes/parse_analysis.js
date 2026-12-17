// Reads the second AI answer and joins it with the market map.
const prev = $('Build market map').first().json;
const resp = $input.first().json;

function readClaude(r, label) {
  if (r.type === 'error' || r.error) throw new Error(`${label}: API error ${JSON.stringify(r.error || r)}`);
  if (r.stop_reason === 'refusal') throw new Error(`${label}: the model declined this request`);
  if (r.stop_reason === 'max_tokens') throw new Error(`${label}: answer was cut off`);
  const text = (r.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
}

const a = readClaude(resp, 'Skill analyzer');
const scores = Object.fromEntries((a.opportunities || []).map(o => [o.id, o]));
const opportunities = prev.items
  .map(i => ({ ...i, match: scores[i.id] ? scores[i.id].match : 0, why: scores[i.id] ? scores[i.id].why : '' }))
  .sort((x, y) => y.match - x.match);

return [{ json: {
  summary: a.summary,
  learnedPreferences: a.learned_preferences || '',
  decisionsUsed: prev.decisionsUsed || 0,
  have: a.have || [],
  gaps: (a.gaps || []).slice(0, 3),
  weeklyTask: a.weekly_task,
  market: prev.market,
  marketPostings: prev.marketPostings,
  opportunities,
} }];
