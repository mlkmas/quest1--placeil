# Skill Analyzer: workflow explanation (draft for the submission form)

**What it does.** Every Sunday the flow scans real postings, compares them to my CV, and sends me a focused weekly learning plan plus the opportunities worth my time. It learns from which opportunities I actually apply to or skip. Beyond jobs, it also tracks hackathons, bootcamps and freelance/remote gigs, because I use it for my own search.

## Stage 1: Trigger
- **Scheduled:** n8n Schedule Trigger, Sundays 09:00 (Asia/Jerusalem).
- **Manual:** a Telegram bot. I forward a link or paste a post (a LinkedIn job, a bootcamp page, a freelance gig) and it's saved to a Notion "Inbox". `/report` runs the analysis immediately.
- **Sources:** We Work Remotely (RSS), Remote OK (JSON API), Devpost (open hackathons), Gmail job-alert emails from LinkedIn, Drushim and AllJobs (a Gmail filter labels them; the AI splits each email into separate jobs with their own links), plus my Telegram inbox (WhatsApp group posts and bootcamps get forwarded there). LinkedIn and Drushim have no public API and forbid scraping, so their own email alerts are the legitimate way in. A Code node cleans the HTML, filters by my role keywords and date, removes duplicates and caps the batch (about 10 jobs, 8 hackathons).
- Each source is set to "continue on error", so one broken site doesn't stop the run.

## Stage 2: The Brain (Claude API)
I split the AI work into two calls so each prompt does one job:
1. **Market map (Skill Extraction):** Claude classifies every posting (job, remote job, freelance, hackathon, bootcamp) and extracts its skills using canonical names ("JavaScript", not "JS"). The answer is forced into a JSON schema (structured outputs), so parsing never breaks. **The frequencies are counted in code, not by the model**, so "Docker appears in 7 of 10 postings" is an exact number.
2. **Skill Analyzer:** Claude gets my CV, my target role, the counted market skills and all opportunities. It returns the skills I already have, the 2–3 gaps that would raise my fit the most (weighing frequency, relevance and how fast I can learn them), a mini syllabus, free resources and a weekend portfolio project for each, one weekly task of 3 hours or less, and a 0–100 match score for every opportunity.

**Feedback loop (personalization):** before the analysis, the flow reads my last 40 decisions from the Notion opportunities board (Applied, Interviewing or Skipped, plus my note on why). They go into the Skill Analyzer prompt as examples of my real preferences. New opportunities that look like what I applied to score higher, ones that look like what I skipped score lower, and the report explains what it learned. The more I use it, the better its matches get.

Model: Claude Haiku 5.5. A weekly run costs well under 1 cent; the model is one setting in the Config node.

## Stage 3: Action
- **Notion skills board:** each market skill is upserted (found by name, then updated or created) with Frequency, Market share %, Focus, In my CV, study plan, resources and mini project. The Status column (To learn / In progress / Done) is set only when a skill is created, so my own progress is never overwritten.
- **Notion opportunities board:** opportunities scoring 40% or more are saved with type, match %, deadline and reason, de-duplicated by link.
- **Applications tracker:** the same Notion board records date applied, CV version, status and days waiting. Each run fills missing dates and marks applications with no reply after 21 days as Ghosted, so I can compare response rates per CV version.
- **Telegram weekly report:** Top 3 hot skills (with counts), my skills to learn with resources and mini projects, this week's task, and the top opportunities to apply to with deadlines.

## Tools and why
- **n8n:** open source, self-hostable in Docker, strong for AI workflows, and the JSON export is version-controllable.
- **Claude API:** structured outputs give reliable JSON. Haiku is cheap enough to run weekly for free in practice.
- **Notion:** the board view is a real learning tracker I use daily.
- **Telegram:** one bot is both the manual input and the alert channel.

## What I learned
(Fill in: for example splitting extraction from reasoning, counting in code instead of trusting the model with numbers, upserts so the automation doesn't overwrite my own edits, and error-tolerant sources.)
