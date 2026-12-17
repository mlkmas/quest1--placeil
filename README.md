# Skill Analyzer (PlaceIL AI Quest 1)

An n8n automation that, every Sunday at 09:00 (Israel time):

1. **Collects** remote developer jobs (We Work Remotely RSS, Remote OK), open hackathons (Devpost), your **job-alert emails** from Gmail (LinkedIn, Drushim, AllJobs, Glassdoor... the AI splits each email into separate jobs), and anything you sent to your Telegram bot during the week (bootcamps, WhatsApp group posts, freelance gigs...).
2. **Analyzes** them with Claude in two steps:
   - **AI 1, market map:** classifies each posting (job / remote job / freelance / hackathon / bootcamp) and extracts its skills with canonical names. Code then counts how many postings ask for each skill.
   - **AI 2, skill analyzer:** compares the market with your CV, picks the 2–3 skills that would raise your fit the most, builds a mini syllabus, resources and a weekend portfolio project for each, and scores every opportunity 0–100 for you.
3. **Learns from you:** opportunities you mark **Applied**, **Interviewing** or **Skipped** in Notion (plus your short note on why) are fed back to the AI, so next week's match scores follow your real choices.
4. **Tracks your applications** in the same Notion table: date applied, CV version used, status, days waiting. Applications with no reply after 21 days are marked **Ghosted** automatically.
5. **Acts:** updates a Notion skills board (To learn / In progress / Done), saves good opportunities to a Notion opportunities board, and sends you a weekly Telegram report.

On Telegram you can also: send a link or paste a post to save it to your inbox, send `/report` to run the analysis now, and send `/help`.

## Files

| File | What it is |
|---|---|
| `skill-analyzer.n8n.json` | The workflow. Import it into n8n. |
| `docker-compose.yml` | Runs n8n on your computer. |
| `code-nodes/*.js` | Readable copies of the JavaScript inside the Code nodes (already inside the JSON). |
| `WRITEUP.md` | Draft of the submission explanation. |

---

## Setup (about 45 minutes)

### 1. Run n8n

Pick one:

- **n8n Cloud** (easiest, Telegram works right away because it has https): sign up at n8n.io and use the trial if one is offered.
- **On your computer with Docker:** install Docker Desktop, open a terminal in this folder and run `docker compose up -d`. Open http://localhost:5678 and create your owner account.

### 2. Make Telegram reachable (Docker only)

Telegram can only send messages to an **https** address. The schedule works without this, so you can skip it until you want the Telegram inbox.

1. Install `cloudflared` and run: `cloudflared tunnel --url http://localhost:5678`
2. It prints an address like `https://random-words.trycloudflare.com`.
3. Create a file named `.env` next to `docker-compose.yml` containing `WEBHOOK_URL=https://random-words.trycloudflare.com/`
4. Run `docker compose up -d` again.

The quick tunnel address changes every time you restart cloudflared. For a permanent address use ngrok's free static domain or a named Cloudflare tunnel.

### 3. Create the Telegram bot

1. In Telegram, open **@BotFather**, send `/newbot`, choose a name. Copy the **token**.
2. Open **@userinfobot**, send `/start`. Copy your numeric **chat id**.
3. Send any message to your new bot once (bots can't message you first).

### 4. Get a Claude API key

Your Claude Pro subscription does not include the API. Go to console.anthropic.com, open **Billing**, add $5 of credit (the minimum), then **API keys → Create key**. With Claude Haiku 5.5 a weekly run costs well under 1 cent.

### 5. Create the Notion databases

1. In Notion: **Settings → Connections → Develop or manage integrations → New integration**. Name it "Skill Analyzer", copy the **Internal Integration Secret**.
2. Create a page called **Skill Analyzer**, and inside it three **full-page databases** with exactly these property names and types (names are case-sensitive):

**Skills**

| Property | Type | Options |
|---|---|---|
| Name | Title | |
| Status | Select | To learn, In progress, Done |
| Frequency | Number | |
| Market share % | Number | |
| Focus | Checkbox | |
| In my CV | Checkbox | |
| Why | Text | |
| Study plan | Text | |
| Resources | Text | |
| Mini project | Text | |
| Last seen | Date | |

Tip: add a **Board** view grouped by Status. That's your learning board.

**Opportunities**

| Property | Type | Options |
|---|---|---|
| Name | Title | |
| Type | Select | Job, Remote job, Freelance, Hackathon, Bootcamp, Other |
| Link | URL | |
| Match % | Number | |
| Deadline | Date | |
| Why | Text | |
| Skills | Text | |
| Location | Text | |
| Source | Select | (created automatically) |
| Status | Select | New, Applied, Interviewing, Offer, Rejected, Ghosted, Skipped |
| My note | Text | |
| Applied on | Date | |
| CV version | Select | your CV names, e.g. "CV v1 general", "CV v2 AI" |
| Last contact | Date | |
| Days waiting | Formula | `dateBetween(now(), prop("Applied on"), "days")` |
| Found | Date | |

**Inbox**

| Property | Type | Options |
|---|---|---|
| Name | Title | |
| Link | URL | |
| Text | Text | |
| Status | Select | New, Processed |
| Added | Date | |

3. On the **Skill Analyzer** page click **••• → Connections → add "Skill Analyzer"** so the integration can see all three databases.
4. Copy each database's id: open the database as a full page; the id is the 32-character code in the URL before `?v=`.

### 5b. Gmail job alerts (LinkedIn, Drushim, AllJobs...)

1. Turn on **job alerts** on each site for your roles: LinkedIn (Jobs → set alert), Drushim, AllJobs, Glassdoor. Use the Gmail address you'll connect.
2. In Gmail, search: `from:(jobalerts-noreply@linkedin.com OR drushim.co.il OR alljobs.co.il OR glassdoor.com)`. Open one alert email first to check the sender address and fix the search if needed.
3. Click the filter icon in the search bar → **Create filter** → tick **Apply the label** → new label `job-alerts` → also tick **Also apply filter to matching conversations**.
4. In n8n create a **Gmail OAuth2** credential. On n8n Cloud that's a single "Sign in with Google" click. When self-hosting you first need a Google Cloud OAuth client: follow the link n8n shows in the credential window (about 10 minutes).

If you skip Gmail, the workflow still runs: that source just stays empty.

### 6. Import the workflow

1. In n8n: **Create workflow → ••• menu → Import from file** → choose `skill-analyzer.n8n.json`.
2. Create three credentials (**Overview → Credentials → Create**):
   - **Notion API**: paste the integration secret.
   - **Anthropic**: paste the API key.
   - **Telegram API**: paste the bot token.
   - **Gmail OAuth2**: see step 5b.
3. Open every node with a red warning (the Notion, AI and Telegram nodes) and pick the matching credential.

### 7. Edit the Config & CV node

Open **Config & CV** and fill in:

- `CV`: paste your CV as plain text.
- `telegramChatId`: your chat id.
- `notion`: the three database ids.
- `roleKeywords` and `target`: what you're looking for.

### 8. Test, then switch it on

1. Click **Execute workflow**. It runs the full analysis from the schedule trigger. Check Notion and Telegram.
2. Activate (Publish) the workflow so the Sunday schedule and the Telegram bot run on their own.
3. In Telegram send `/help`, then a link to a bootcamp or job, then `/report`.

### 9. Teach it your taste

Each week, open the Opportunities board and change **Status** on what you acted on: **Applied** or **Interviewing** for things you went for, **Skipped** for things you didn't want. Add a few words in **My note** ("too senior", "needs Hebrew", "love backend"). Your notes count the most. The next run reads your last 40 decisions. It scores similar opportunities up or down, and the report shows a "What I learned from your choices" section.

### 10. Track your applications

When you apply somewhere, set **Status = Applied** and pick the **CV version** you sent. If it's not on the board yet (you found it elsewhere), add a row by hand. When a company answers, set **Last contact** and change Status to Interviewing, Rejected or Offer.

The weekly run does the bookkeeping for you:
- It fills **Applied on** if you left it empty.
- After 21 days with no Last contact, it changes Applied to **Ghosted**. Change `ghostAfterDays` in Config & CV to adjust.

**Views for your stats** (in the Opportunities database: **+ Add view**):
- **Applications** (Table): filter Status is not New and not Skipped, sort by Applied on, newest first.
- **By CV version** (Table): group by CV version. Each group shows its count; set the Status column's footer to **Calculate → Count per group** (or **Percent per group**) to see how many got replies, interviews or ghosted, per CV.
- **Pipeline** (Board): group by Status. Drag cards as things change.
- Optional **Chart** view: bar chart with X axis = CV version, grouped by Status. That compares your CVs at a glance. Notion's free plan includes one chart.

---

## Troubleshooting

- **"No postings found this run"**: widen `roleKeywords` (or empty it) or raise `daysBack`.
- **Notion 400 "property does not exist"**: a property name or type differs from the tables above.
- **Notion 404**: the database isn't shared with the integration (step 5.3), or the id is wrong.
- **LinkedIn links save almost no text**: LinkedIn hides posts from bots. Paste the post text into Telegram with the link.
- **Telegram Trigger won't activate**: n8n has no https address. See step 2, or delete the Telegram Trigger node to use only the schedule.
- **Better analysis**: change `model` in Config & CV to `claude-sonnet-5-5` (about 7 cents per run).

## Ideas for later

- Add a "Who is hiring" source (Hacker News monthly thread via the Algolia API).
- Unset last week's Focus checkboxes before a run.
- Track skill frequency week by week in a separate Notion database and chart the trend.
