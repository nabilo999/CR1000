# CR1000 launch checklist

This is the standalone Firebase release. The separate [Cloudflare and Oracle deployment](MIGRATION.md) can be prepared without replacing it. Keep the Firebase release on Spark while testing.

Use classic **Firebase Hosting** on the **Spark** plan. The free address is `https://PROJECT_ID.web.app`. GitHub is optional for source backup. A clone alone cannot deploy because the MP4s stay on this computer.

## What the owner needs to do

1. In the [Firebase console](https://console.firebase.google.com/), create a new project for CR1000. Skip optional Analytics. Keep Spark. Do not link a billing account, activate a paid trial or select Blaze.
2. Copy the **Project ID** under **Project settings → General**. This ID is public. You do not need to register a web app, set up App Hosting, Cloud Storage, a database or a paid domain.
3. Double-click **Sign in to Firebase.cmd** in this folder. Sign in to the same Google account in the browser. Optional feature and usage reporting prompts can be declined. This step only logs the local CLI in.
4. Give the deployer the project ID and confirm that the archive and footage are ready for public release. Keep passwords, login codes, tokens and keys private.

## What protects the budget

Firebase [Spark](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) has no linked billing account. At the [Hosting limits](https://firebase.google.com/docs/hosting/usage-quotas-pricing), new releases can be blocked by the 10 GB storage quota. Transfer is 10 GB per month across the project. After a short grace period, Firebase disables the sites until the next month. The provider enforces the spending limit even if users request MP4s directly.

Keep the project on Spark for its lifetime. Linking billing automatically upgrades it. The deployment check reads [Cloud Billing project information](https://docs.cloud.google.com/billing/docs/reference/rest/v1/projects/getBillingInfo) immediately before upload and stops on errors, a linked account, missing data or a project mismatch. It cannot prevent an owner from changing plans later. Do not bypass a failed check. If Google reports that the Cloud Billing API is disabled, review the API access message for the specific project. Never attach a billing account to resolve it.

## Release procedure

Node 22.19+ is required for this tooling. The CLI is pinned in the lockfile. In PowerShell on a fresh machine, run `npm.cmd ci --ignore-scripts` and restore the original numbered MP4s in `clips/`. No global installation or `firebase init` is required.

Run the following from the project folder, replacing PROJECT_ID with the actual ID.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run check-plan -- PROJECT_ID
```

The first two commands are local. The third uses the signed-in account for a read-only check. Review the destination, confirm publication is authorized, then run the following command to publish to the default Hosting site.

```powershell
npm.cmd run deploy -- PROJECT_ID
```

This rebuilds and repeats the billing check. The CLI receives only the allowlisted `dist/` folder and a temporary Hosting configuration. Treat `dist/` as generated and read-only. Its clip files are hard links to the originals, so editing one in place edits the original. If the build reports unexpected files, inspect them and move the existing output folder aside before rebuilding.

After upload, check the home page, fixture badges, clips 1 and 992, video seeking on a phone, Arcade playback, and the absence of preview controls. Test a byte-range request with `curl.exe -sS -D - -o NUL --range 0-1 https://PROJECT_ID.web.app/clips/0001.mp4`. Check for HTTP 206 and Content-Range before relying on partial downloads. Watch Hosting usage and retained versions in the Firebase console.

The hosted schedule is a snapshot. The browser removes elapsed entries based on time. To pick up fixture changes, run `node --use-system-ca scripts/fixtures.cjs`, review the updated schedule and publish again. Live scoring, clip downloads and automatic deployments are outside this release.
