# CR1000 analytics

## View the numbers

Double-click **CR1000 Report.cmd** in the project root. This runs `node analytics/view.cjs` with the project's existing SSH identity and pinned Oracle host key, writes a private snapshot to `work/analytics/CR1000.html` and opens it. Run again to refresh. No database, private ID, or key is in the report. The CSV button saves aggregate UTC daily history, including today's partial day. Dates before the first samples are unknown.

Both Windows launchers use local SSH settings. Create the ignored file `.tools/analytics-ssh.conf` with your server details.

```sshconfig
Host cr1000-analytics
    HostName media.example.org
    User ubuntu
    IdentityFile ~/.ssh/example-key
    IdentitiesOnly yes
```

Save the verified host key for that hostname in `.tools/oci_known_hosts`. Confirm its fingerprint through the server console before using either launcher. Keep the private key outside the repository.

Open Dashboards and Synthetic Monitoring in Datadog US5 to view the dashboard and tests.

Configure independent checks every 15 minutes, with no retries or external notification recipients. The site test expects HTML with status 200. The clip check requests bytes 0–31 of goal 1 with Origin https://cr1000.me and expects HTTP 206 and video/mp4. Total 5,952 scheduled API runs per 31 days, plus any manual tests. No RUM, session replay or log ingestion is needed. Review limits before changing the schedule or monetizing.

## Datadog audience widgets

Verify the most recent successful export with `sudo journalctl -u cr1000-report --grep='Datadog US5 accepted' -n 1` on Oracle. Expect 41 series before the first playback attempt and up to 42 afterward. The timer runs every five minutes with no browser, date or goal tags. Check your plan's custom metric allowance before enabling export. The private report and Datadog external checks work even when export is paused.

Use the following steps only for initial setup or key rotation.

1. In [US5 API keys](https://us5.datadoghq.com/organization-settings/api-keys), use a dedicated API key from your Datadog organization. An application key is unnecessary.
2. Double-click **Connect Datadog.cmd** and paste the key once into the hidden prompt. Keep it out of chat, scripts and Git. The prompt uses Python getpass, sends the value over verified SSH to the VM, checks it against US5, then stores it in a root-only file at `/etc/cr1000-stats.env`. Only the reporting service receives the key. If the key has just been created, allow time for propagation. Clear the clipboard afterward.
3. Check the dashboard after five minutes. Counts cover today and the most recent 7 and 30 UTC calendar days as labeled. Use the latest values. Summing rolling counts across time double-counts browsers. Previous days will contribute to each window, but Datadog chart history starts with the first export. A missing failure percentage means there are no video attempts yet.
4. To pause export, move the root-only environment file out of the service path to a protected backup on the VM. Revoke an unused key in Datadog after checking it is dedicated to CR1000. The dashboard layout is reproducible with `node analytics/dashboard.cjs`. Import `dashboard.json` into a new blank dashboard only. The external charts group all synthetic checks in this organization by test name.

## Measurement rules

- First-party opt-in on cr1000.me and www.cr1000.me only. Declining, ignoring the choice, GPC, DNT and WebDriver produce no analytics. About allows changes. For owner testing, open [the site with analytics off](https://cr1000.me/?analytics=off) and [the www site with analytics off](https://www.cr1000.me/?analytics=off) once per browser. These links persist the off preference. Never add individual users to metric tags.
- A visitor is a random ID per browser origin, expiring after 90 days. The database stores its digest. Clearing local storage, changing browser, using both domains or the expiry can cause another count. A visit starts on first contact or after 30 minutes without a report. New and returning counts overlap when a new visitor returns during the period. A session spanning midnight only contributes a visit start on the earlier day.
- Reach counts distinct browsers that opened each tab, including the automatic archive landing. Interacted counts in-tab input or playback activity. Navigation alone does not count as engagement. Time stops in hidden tabs or after 30 seconds without input, except during playback. Foreground time is an estimate. Network loss, closed tabs and multiple windows can affect it. Clip metrics measure the first playing or error event per load. Manual starts include shuffle, retries and manual next or previous. Autoplay and mystery clips are excluded from goal rankings.
- No raw IP, referrer, selected date, input text or social source fields enter the database. The server sees normal network information and Nginx rate-limits requests. Synthetic checks are independent of audience opt-in. Anonymous submissions can be forged. Use engagement results as estimates.
- Oracle probes sample both origins every five minutes. Failed samples times five estimate downtime. A full VM outage can suppress these probes, so use Datadog's external checks for independent evidence. Both methods can miss brief failures.

## Service maintenance

The original video process on 8791 and its ledger are separate. The Nginx TLS virtual host proxies only POST /usage to loopback 8792. The collector is unprivileged. The database at `/var/lib/cr1000-stats/data.sqlite3` uses WAL and retains up to 90 UTC days of per-browser rows. Daily anonymous summaries persist. Back up using SQLite's backup API. The snapshot report is not a backup of the database.

Run `npm.cmd test`, `python analytics/test_usage.py`, then the Pages steps in MIGRATION.md for client changes. To reinstall on the existing Ubuntu media host, transfer collector.py, report.py, configure.py, usage.conf and install.sh into a dedicated directory. Run `sudo bash install.sh` there after reviewing the media virtual host. The installer assumes the project's existing Nginx layout and checks it before reload. It leaves the separate video process running.

Check `systemctl status cr1000-collector cr1000-report.timer` and `sudo journalctl -u cr1000-report -n 20`. To pause analytics immediately, stop cr1000-collector and cr1000-report.timer. The website will continue working. Pause the two external tests separately in Datadog if needed.
