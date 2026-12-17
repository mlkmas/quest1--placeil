// One Notion row per opportunity worth your time (match >= minMatchToSave).
const cfg = $('Config & CV').first().json;
const a = $('Parse skill analysis').first().json;
const today = new Date().toISOString().slice(0, 10);

const TYPE = { job: 'Job', remote_job: 'Remote job', freelance: 'Freelance', hackathon: 'Hackathon', bootcamp: 'Bootcamp', other: 'Other' };
const rt = (s) => ({ rich_text: s ? [{ text: { content: String(s).slice(0, 2000) } }] : [] });
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '');

return a.opportunities
  .filter(o => o.match >= cfg.minMatchToSave)
  .map(o => {
    const title = [o.title, o.org].filter(Boolean).join(' · ').slice(0, 200) || 'Untitled';
    return { json: {
      title,
      findBody: o.url
        ? { filter: { property: 'Link', url: { equals: o.url } }, page_size: 1 }
        : { filter: { property: 'Name', title: { equals: title } }, page_size: 1 },
      createBody: {
        parent: { database_id: cfg.notion.opportunitiesDb },
        properties: {
          Name: { title: [{ text: { content: title } }] },
          Type: { select: { name: TYPE[o.type] || 'Other' } },
          Link: { url: o.url || null },
          'Match %': { number: o.match },
          Deadline: isDate(o.deadline) ? { date: { start: o.deadline } } : { date: null },
          Why: rt(o.why),
          Skills: rt((o.skills || []).join(', ')),
          Location: rt(o.location),
          Source: { select: { name: o.source || 'Other' } },
          Status: { select: { name: 'New' } },
          Found: { date: { start: today } },
        },
      },
    } };
  });
