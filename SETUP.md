# Goal Tracker: cross-device sync setup (about 5 minutes)

Your check-ins will be stored in a Google Sheet that you own. Each device keeps a local copy, so the app still works offline and uploads anything that's waiting once it's back online.

Use a **personal Google account**. School Workspace domains often block web apps that are set to "Anyone."

## 1. Make the Sheet and paste the script
1. Create a new Google Sheet. Name it something like *Goal Tracker Data*.
2. Open **Extensions → Apps Script**.
3. Delete what's in `Code.gs`, then paste in the contents of this folder's `Code.gs`.
4. Near the top, change `SECRET` to your own long phrase, for example `"purple-otter-stretches-daily-42"`.
5. Click **Save** (the disk icon).

## 2. Give it permission (one time)
1. In the function menu next to ▶ Run, choose **setup**, then click **▶ Run**.
2. Click **Review permissions** and choose your account.
3. Google warns that the app isn't verified, because you wrote it yourself. Click **Advanced → Go to (project name) (unsafe) → Allow**.
4. Back in the Sheet, you'll see two new tabs: **log** and **goals**.

## 3. Publish it as a web app
1. Click **Deploy → New deployment**.
2. Click the gear icon ⚙ next to "Select type" and choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
4. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.

"Anyone" means anyone who has the URL can reach the script. The script still refuses every request that doesn't include your secret.

## 4. Connect each device
1. In the app, open ⚙︎ **Settings → Sync across devices**.
2. Paste the Web app URL, type your secret, and tap **Connect**.
3. Repeat on each device. Check-ins already on a device are merged in, not overwritten.

A small status pill appears in the header:
- 🟢 **Synced**
- 🟠 **n waiting**: offline or between uploads
- 🔴 **Sync error**: tap it to retry, or open Settings to see the message

Other devices pick up changes when you open or switch back to the app, and every 2 minutes while it's on screen.

## Good to know
- **Don't commit your real secret to GitHub.** It lives only in the Apps Script editor and in each device's browser. The `Code.gs` in your repo can keep the placeholder.
- **If you edit the script later**, use **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. That keeps the same URL. A *New deployment* would give you a new URL.
- **To check it's working**, open `YOUR_URL?key=YOUR_SECRET` in a browser. You'll see your data as JSON.
- **The Sheet is yours.** You can sort it or make charts on a separate tab. Avoid editing the `log` and `goals` tabs by hand while the app is open.
- **Importing a backup** while connected adds its check-ins to the Sheet. It doesn't delete anything that's already there.
