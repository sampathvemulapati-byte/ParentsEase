# Putting the ParentsEase Home Audit app online

This guide is for someone who has never deployed an app. It takes about 20 minutes. You need a laptop, your email, and a card for the AI account.

At the end you'll have a web address, such as `parentsease-audit.vercel.app`. The field expert opens it on a tablet, the OT opens it on a laptop, and families open their own report through a private link.

---

## Step 1. Get the AI key (5 minutes)

The app uses Claude to read the photos. This is a separate, pay-as-you-go account, not your normal Claude subscription.

1. Go to **console.anthropic.com** and sign up with your email.
2. Click **Billing** in the left menu and add credit. **$10 (about ₹850)** is plenty for the pilot.
3. Click **API Keys**, then **Create Key**. Name it `parentsease-audit`.
4. Copy the key. It starts with `sk-ant-`. Paste it into a note on your phone for now. **You will only see it once.**

Cost guide: one full home audit (8 rooms) costs roughly **₹50 to ₹100** in AI usage. You can see exact usage under **Usage** in the same console.

## Step 2. Choose two passcodes (1 minute)

Choose two passcodes and write them down:

- **Field passcode**, for field experts. Example: `pe-field-4821`
- **OT passcode**, for OTs. This also lets you set prices. Example: `pe-ot-9375`

Use at least 8 characters. Don't use the examples above.

## Step 3. Create the Vercel account and import the app (5 minutes)

Vercel is the service that runs the app on the internet.

1. Go to **vercel.com/signup**.
2. Choose **Continue with GitHub** and sign in with the GitHub account that holds the `ParentsEase` repository.
3. When asked for a plan, choose **Hobby** to start. Vercel's Hobby plan is meant for non-commercial use. Once you start charging families, switch to **Pro** (about $20 a month) under **Settings → Billing**.
4. On the dashboard, click **Add New… → Project**.
5. Find **ParentsEase** in the list and click **Import**. If it isn't listed, click **Adjust GitHub App Permissions** and allow access to that repository.
6. **Before you click Deploy**, open **Environment Variables** and add these three, one at a time:

   | Name | Value |
   |---|---|
   | `ANTHROPIC_API_KEY` | the `sk-ant-…` key from Step 1 |
   | `FIELD_PASSCODE` | your field passcode |
   | `OT_PASSCODE` | your OT passcode |

7. Click **Deploy** and wait about 2 minutes for the confetti.

## Step 4. Connect storage for photos and reports (3 minutes)

Without this step, photos disappear. The app shows a yellow "Setup is not finished" warning until it's done.

1. In your new project, click the **Storage** tab.
2. Click **Create Database**, then choose **Blob**.
3. Name it `parentsease-audit-files`. If you're asked about access, choose **Private**, which keeps family photos off the open internet.
4. Click **Create**, then **Connect** it to the project, with all environments ticked.
5. Go to the **Deployments** tab. On the top deployment, click the **⋯** menu, then **Redeploy**, then **Redeploy** again.

If you chose **Public** storage by mistake, add one more environment variable, `BLOB_ACCESS` = `public`, and redeploy. Private is strongly recommended.

## Step 5. Check it works (5 minutes)

1. Open your app's web address. You'll find it on the project page under **Domains**.
2. Sign in with the **OT passcode**. The yellow warning should be gone.
3. Click **Products and prices**, enter your kit and product prices, then click **Save prices**.
4. Sign out. Sign in with the **field passcode** and create a test audit of your own home. Add a few bathroom photos and one short video, then click **Analyse and send to the OT**.
5. Sign in as the OT, open **Review**, correct anything that's wrong, add the OT's name, and click **Sign off and create family link**.
6. Open the family link on your phone. That's what families will see. **Save as PDF or print** makes a PDF.

## Step 6. Put it on the field expert's tablet

Open the web address in Chrome on the tablet, tap the **⋮** menu, then **Add to Home screen**. It now opens like an app. The camera opens straight from **Add photos** and **Add a short video**.

---

## Step 7. Your admin back office (5 minutes)

The app now has a back office for you and your sales team: the audit schedule, the team list, and a dashboard of audits, money, AI cost and what families need.

In Vercel, open the project, go to **Settings → Environment Variables**, and add:

| Name | Value |
|---|---|
| `ADMIN_PASSCODE` | a passcode only you know. It opens everything. |
| `SALES_PASSCODE` | a passcode for the sales team. It opens only the schedule, to book audits. |

Then go to **Deployments**, open the **⋯** menu on the top deployment and click **Redeploy**.

Until `ADMIN_PASSCODE` is set, the OT passcode also opens the back office.

Then sign in with your admin passcode:
1. **Team:** add each student or field assistant, with their phone, the areas they cover and the days and hours they work.
2. **Schedule → Book an audit:** fill in the family, address, date and time. The grid shows who is free; tap a free box or a suggestion to assign. Save, then use the WhatsApp buttons to send the details to the assistant and the family.
3. Field assistants sign in with the field passcode, pick their name under **I am**, and tap **Start visit**. The audit opens with the family's details already filled in.
4. **Dashboard:** visits, money booked and collected, AI cost per audit, storage used, and which daily-life services families want. **Download all audits (CSV)** opens in Excel or Google Sheets.
5. **Prices and AI:** set prices for products, kits and the new daily-life services (meals, cleaning, companion visits and so on). Empty prices show as "Ask us" in reports.

Optional settings: `USD_INR` (default 88) for the rupee rate used in AI cost, and `AI_PRICE_INPUT` / `AI_PRICE_OUTPUT` (USD per million tokens) if Anthropic's prices change.

## How the app works

1. **Field expert** (tablet): visit details and consent, then two mobility tests (Timed Up and Go, and the 30-second chair stand), then three key questions, then room-by-room photos and short videos. The app pulls screenshots out of each video itself.
2. **AI** (Claude): looks at each room against fall-prevention checks (CDC STEADI, HOME FAST, HSSAT) adapted to Indian homes and India's Harmonised Guidelines for Universal Accessibility (2021). It marks each hazard on the screenshot and links it to ParentsEase products.
3. **OT** (laptop): checks every finding, moves markers, edits the wording, ticks products, writes the summary and signs off with their name and registration number.
4. **Family**: gets a private link to the report, which includes the marked photos, what to do first, mobility results, the recommended kit with prices, and the OT's signature.

The family link only works after the OT signs off. Without the link, nobody outside your team can see a report or a photo.

## If something goes wrong

| What you see | What to do |
|---|---|
| Yellow "Setup is not finished" box | Step 4 isn't done, or you didn't redeploy afterwards. |
| "Demo finding: add your Anthropic API key" | `ANTHROPIC_API_KEY` is missing or misspelt. Fix it in **Settings → Environment Variables**, then redeploy. |
| "The AI is busy or out of credit" | Add credit at console.anthropic.com → Billing. |
| "The Anthropic API key is not valid" | Create a new key (Step 1) and replace the old value. |
| A passcode stopped working | You changed it in Vercel. Every change needs a redeploy. |
| A video won't process | Record in the camera's normal setting, not "HDR" or "cinematic". Or add photos instead. |

To change the AI model, add `CLAUDE_MODEL`, for example `claude-opus-5-5` for the most capable model. The default is `claude-sonnet-5-5`.

## Privacy, in short

Photos and audit data stay in your own Vercel storage, private by default. Photos go to Anthropic only to be analysed. Family consent is recorded before any photo is taken. Under India's DPDP Act, tell families what you collect and why, and delete an audit on request. The OT can open an audit and ask you to remove it from storage.
