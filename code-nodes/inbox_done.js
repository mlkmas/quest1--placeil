// The Telegram inbox items used in this run get Status = Processed.
const prev = $('Collect & clean postings').first().json;
return prev.postings
  .filter(p => p.pageId)
  .map(p => ({ json: { pageId: p.pageId, body: { properties: { Status: { select: { name: 'Processed' } } } } } }));
