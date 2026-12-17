// =====================================================================
//  CONFIG & CV  -  the only node you need to edit
// =====================================================================
// 1) Paste your CV as plain text between the backticks.
const CV = `
PASTE YOUR CV TEXT HERE
`;

const config = {
  // Claude model. claude-haiku-5-5 is the cheapest (well under 1 cent per run).
  // For deeper analysis use claude-sonnet-5-5 or claude-opus-5-5.
  model: 'claude-haiku-5-5',

  // Your Telegram chat id (send /start to @userinfobot to get it).
  telegramChatId: 'YOUR_TELEGRAM_CHAT_ID',

  // Notion database ids (the 32-character id in each database's URL).
  notion: {
    skillsDb: 'SKILLS_DATABASE_ID',
    opportunitiesDb: 'OPPORTUNITIES_DATABASE_ID',
    inboxDb: 'INBOX_DATABASE_ID',
  },

  // A job post is kept only if its title or text contains one of these (lower-case).
  // Leave the list empty to keep every post.
  roleKeywords: ['junior', 'entry', 'graduate', 'python', 'javascript', 'typescript', 'react', 'node', 'full stack', 'fullstack', 'backend', 'ai', 'machine learning', 'data'],

  // Gmail label your job-alert emails get (LinkedIn, Drushim, AllJobs, Glassdoor...).
  gmailLabel: 'job-alerts',
  maxAlertEmails: 6,

  // An application with Status "Applied" and no reply for this many days becomes "Ghosted".
  ghostAfterDays: 21,

  // How many postings of each kind go to the AI per run.
  maxJobs: 10,
  maxHackathons: 8,
  maxInbox: 15,

  // Only postings published in the last N days.
  daysBack: 8,

  // Opportunities scoring below this match % are not saved to Notion.
  minMatchToSave: 40,

  // What you are aiming for, in one line. Helps the AI judge fit.
  target: 'Junior / entry-level software developer role (AI, full stack or backend), remote or in Israel',
};

return [{ json: { cv: CV.trim(), ...config, runAt: new Date().toISOString() } }];
