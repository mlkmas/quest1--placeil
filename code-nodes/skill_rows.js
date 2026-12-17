// One Notion row per market skill + per gap skill.
// New skills are created; existing ones are updated without touching your Status.
const cfg = $('Config & CV').first().json;
const a = $('Parse skill analysis').first().json;
const today = new Date().toISOString().slice(0, 10);

const rt = (s) => ({ rich_text: s ? [{ text: { content: String(s).slice(0, 2000) } }] : [] });
const haveSet = new Set(a.have.map(s => s.toLowerCase()));
const gapByName = Object.fromEntries(a.gaps.map(g => [g.skill.toLowerCase(), g]));
const marketByName = Object.fromEntries(a.market.map(m => [m.name.toLowerCase(), m]));

const names = [...new Set([...a.market.map(m => m.name), ...a.gaps.map(g => g.skill)].map(n => n.toLowerCase()))];

return names.map(key => {
  const m = marketByName[key];
  const g = gapByName[key];
  const name = (m && m.name) || (g && g.skill);
  const inCv = haveSet.has(key);

  const props = {
    Frequency: { number: m ? m.count : (g ? g.frequency : 0) },
    'Market share %': { number: m ? m.share : null },
    Focus: { checkbox: !!g },
    'In my CV': { checkbox: inCv },
    'Last seen': { date: { start: today } },
  };
  if (g) {
    props.Why = rt(g.why);
    props['Study plan'] = rt(g.topics.map((t, i) => `${i + 1}. ${t}`).join('\n'));
    props.Resources = rt(g.resources.map(r => `${r.title}: ${r.url}`).join('\n'));
    props['Mini project'] = rt(g.mini_project);
  }

  return { json: {
    name,
    findBody: { filter: { property: 'Name', title: { equals: name } }, page_size: 1 },
    updateBody: { properties: props },
    createBody: {
      parent: { database_id: cfg.notion.skillsDb },
      properties: {
        Name: { title: [{ text: { content: name } }] },
        Status: { select: { name: inCv ? 'Done' : 'To learn' } },
        ...props,
      },
    },
  } };
});
