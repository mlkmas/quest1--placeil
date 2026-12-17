// Applications tracker housekeeping (Notion opportunities with Status = Applied):
// - fills "Applied on" if you left it empty (uses the day you changed the row)
// - marks the application "Ghosted" after ghostAfterDays with no reply
const cfg = $('Config & CV').first().json;
const limit = cfg.ghostAfterDays * 864e5;
const out = [];
for (const r of $input.all().map(i => i.json).filter(j => j && !j.error)) {
  for (const pg of (r.results || [])) {
    const pr = pg.properties || {};
    const applied = pr['Applied on'] && pr['Applied on'].date && pr['Applied on'].date.start;
    const last = pr['Last contact'] && pr['Last contact'].date && pr['Last contact'].date.start;
    const props = {};
    const appliedOn = applied || String(pg.last_edited_time || new Date().toISOString()).slice(0, 10);
    if (!applied) props['Applied on'] = { date: { start: appliedOn } };
    const since = last || appliedOn;
    if (Date.now() - Date.parse(since) > limit) props.Status = { select: { name: 'Ghosted' } };
    if (Object.keys(props).length) out.push({ json: { pageId: pg.id, body: { properties: props } } });
  }
}
return out;
