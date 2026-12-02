# Semester Grade Dashboard

A free website for college students: drop in your syllabi and see your weighted grades, what you need on each final, your crunch weeks, and what's coming up.

- `index.html`: the whole website (grades are saved in each visitor's own browser)
- `api/parse.js`: a small server function that reads syllabi with Claude, using your API key
- `vercel.json`, `package.json`: settings for hosting

---

## Put it online (about 30–60 minutes, $0 to start)

### 1. Get an Anthropic API key (this pays for syllabus reading)
1. Go to **console.anthropic.com** and make an account.
2. Add a small amount of prepaid credit, like $5. That alone covers a couple thousand syllabi.
3. **Set a monthly spending limit** (Settings → Limits). This is your real safety net. Start at $10/month.
4. Go to **API Keys → Create Key** and copy the key. It starts with `sk-ant-`. Keep it secret: never paste it into `index.html` or share it.

### 2. Put the code on GitHub
1. Make a free account at **github.com**.
2. Click **New repository**, name it `gradedash`, set it to Public or Private, and click **Create**.
3. Click **uploading an existing file** and drag in everything from this folder, keeping the `api` folder. Click **Commit changes**.

### 3. Host it on Vercel (free)
1. Go to **vercel.com** and click **Sign up with GitHub**.
2. Click **Add New → Project**, pick your `gradedash` repo, and click **Import**.
3. Leave Framework Preset set to **Other**.
4. Open **Environment Variables** and add:
   - `ANTHROPIC_API_KEY` = your key from step 1
   - *(optional)* `DAILY_LIMIT` = `25` (uploads per visitor per day)
   - *(optional)* `MODEL` = `claude-haiku-5-5` (cheapest; switch to `claude-sonnet-5-5` for better accuracy on messy syllabi)
5. Click **Deploy**. In about a minute you'll get a link like `gradedash.vercel.app`, and your site is live.

### 4. Test it
Open your link, drop in a real syllabus, and check that the class appears with the right weights and dates.

### 5. (Optional) Your own domain
Buy a name like `gradedash.com` (about $10–15/year) from Vercel or Namecheap. In Vercel, go to **Project → Settings → Domains → Add** and follow the steps.

---

## Updating the site
Edit a file on GitHub (or upload a new version) and commit. Vercel redeploys automatically within a minute.

## Costs
- Hosting on Vercel's free Hobby plan: **$0**. Note that the Hobby plan is meant for personal, non-commercial projects. If you ever charge money or run ads, upgrade to Pro.
- Syllabus reading with Haiku 5.5: roughly **0.2–0.3 cents per syllabus** (about 300–500 syllabi per $1), so 500 students × 5 syllabi is about $4–8. Sonnet 5.5 costs about 20× more per syllabus.
- Everything else (grade math, charts, saving, opening PDFs and Word files) runs in the visitor's browser and costs nothing.

## Privacy
Grades never leave the student's device; nothing is stored on a server. Uploaded syllabus text or images are sent to Anthropic's API only to read the grading structure.

## Good to know
- The daily limit per visitor is best-effort; your Anthropic spending limit is the hard stop.
- Grades are saved per browser. A student who switches from laptop to phone starts fresh there.
- Check Vercel's **Logs** tab if syllabus reading ever stops working. A missing or expired API key is the usual cause.
