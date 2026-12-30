# Hosting migration

## Frontend deployment

Use your Pages project name and public origins in the example below. Keep the media record DNS-only. The Firebase deployment is an independent backup.

For a frontend update, run the tests and publish to Pages from the project root.

```powershell
npm.cmd test
npm.cmd run pages:deploy -- https://media.example.org PROJECT https://example.org
```

Upload new clips to Oracle before deploying their catalog entries. The Pages build versions the player URL to prevent stale media settings. Certbot handles renewal on the server. Check it with `sudo certbot renew --dry-run`.

## Optimized video releases

Keep original MP4s in `clips/`. The production profile uses H.264 at CRF 23, the medium preset, original dimensions, copied audio and fast start. It creates one version per goal. Firebase and the local development server still use the originals.

Run these commands in order with FFmpeg on PATH or set `$env:FFMPEG` to the executable path.

```powershell
npm.cmd run media:optimize
npm.cmd run media:stage
npm.cmd run media:capacity
```

The encoder reuses completed outputs whose source and output hashes match. The staging command checks the generated files, then prepares `media-upload/` with optimized media. Running `media:prepare` directly stages originals. Keep all local media folders out of Git and back up originals separately.

For a replacement server, use `media:stage` in the checklist below. Keep only one serving origin active and preserve the existing monthly quota ledger across a migration. For replacement goals, increment their revision in `clips.json` and publish the Pages build after replacing the media. An archive-wide encoding change also requires a new cache version in `src/player.js`.

## Rebuilding the infrastructure

The current Firebase release stays independent. Its existing transfer limit still applies. Send visitors to the new address only after the new player works over HTTPS. Keep a separate clip backup. Both local output folders use hard links and are not backups.

## Owner setup

1. Choose a domain. The [GitHub Student Developer Pack](https://education.github.com/pack) has Name.com, Namecheap and .TECH offers. Check the final price, renewal date and automatic renewal setting. A free Pages address can serve the website without a purchased domain. The video server also needs a DNS name for HTTPS.
2. Create a [Cloudflare Free account](https://dash.cloudflare.com/sign-up). Run **Sign in to Cloudflare.cmd** in this folder. It opens the official Wrangler login for Pages. Keep tokens local.
3. Open [Oracle Cloud Free Tier](https://www.oracle.com/cloud/free/). Stay on the unupgraded free account. In the home region choose **Compute → Instances → Create instance**, a fresh Ubuntu 24.04 image and an Always Free eligible **VM.Standard.A1.Flex** instance. Choose 1 OCPU, 6 GB memory and the default boot volume, subject to remaining [Always Free limits](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm). Give it a public IPv4 address. If capacity is unavailable, try another availability domain in the home region or wait. Stop if a paid upgrade is required.
4. Save the generated SSH private key locally outside the project. Keep it accessible only to your account. Do not paste or upload it to chat or GitHub. Provide the server's public IP, the **local file path** of the private key and the chosen domain. Confirm the SSH host fingerprint using the instance console before the first connection.

## Operator checklist

Use the project root and Node 22.19 or newer. On a new machine run `npm.cmd ci --ignore-scripts`. Keep DNS and Git credentials out of source control.

1. Confirm the Oracle account is free and the chosen VM fits remaining Always Free capacity. Limit inbound SSH to the operator's current IP. Allow public TCP 80 and 443 in the Oracle network and Ubuntu host rules while preserving SSH. Keep port 8791 on loopback. Point a DNS-only A record such as `media.example.org` at the VM. Leave Cloudflare proxying off for the video host.
2. Use `npx wrangler pages project create` for a static Direct Upload project with production branch `main`. Record its actual pages.dev hostname. Use the Free account and avoid any paid bindings. The deployment script assumes the standard PROJECT.pages.dev address, so verify it before proceeding.
3. Run the local checks and prepare a fresh transfer folder. Verify checksums before running the installer. The following commands show example hostnames and a key path. Replace them before use. Choose an empty remote upload directory. These commands assume an Ubuntu VM dedicated to CR1000.

```powershell
npm.cmd test
npm.cmd run media:check
npm.cmd run media:prepare
$key = "$HOME\.ssh\oracle.key"
$vm = "ubuntu@media.example.org"
ssh -i $key $vm "mkdir -m 700 cr1000-incoming"
scp -i $key -r media-upload/. "${vm}:cr1000-incoming/"
ssh -t -i $key $vm "cd cr1000-incoming && sha256sum -c --quiet SHA256SUMS && sudo bash media/install.sh media.example.org https://PROJECT.pages.dev,https://example.org"
```

4. Issue the certificate using `sudo certbot --nginx --redirect -d media.example.org` on the VM. Review the certificate terms and configure renewal. Run `sudo nginx -t`, `systemctl is-active cr1000` and `sudo certbot renew --dry-run`. Keep the old site live if any check fails.
5. Publish using the exact video origin, Pages project and site origin. To start without a custom website domain, use the actual Pages origin for the last argument. The script first checks range playback and CORS at both website origins for the first and latest clips. Test the Pages address, then associate the website domain in the Pages dashboard. Never upload `dist/` to Pages. The generated `pages-dist/` must be rebuilt with the real media hostname on each release.

```powershell
npm.cmd run pages:deploy -- https://media.example.org PROJECT https://example.org
```

6. Test seeking on desktop and mobile, Arcade playback, trophy scrolling and filtering. Confirm a request from an unrelated Origin receives 403. Check Oracle outbound traffic under a controlled test with actual video sizes. Scale traffic gradually. Local tests cannot predict peak VM throughput. Keep the Firebase site as a fallback while verifying the new hostname.

## How the cap works

The [unupgraded Oracle Free Tier](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier.htm) is the billing protection. Use one media service and one ledger. The service reserves each requested range plus 2,048 bytes before serving it. It conservatively books 32 MiB blocks to disk, even when a viewer cancels or the VM restarts. It refuses requests that would exceed 8 trillion reserved bytes per UTC month. Missing or corrupt state stops delivery. Keep `/var/lib/cr1000/quota.json` intact across restarts and migrations. Inspect with `sudo cat /var/lib/cr1000/quota.json`. Check logs with `journalctl -u cr1000`. To pause video service, use `sudo systemctl stop cr1000`.

The counter covers accepted video requests only. Other network activity, TLS overhead and rejected requests also use the Oracle tenancy's transfer allowance. Monitor the provider's metrics separately. The origin allowlist helps prevent browser embedding, but a standalone client can forge an Origin header. Nginx adds per-IP request and connection limits. No traffic is automatically retried against Firebase.

For future clip changes, upload a new verified file to a temporary path, then replace the destination atomically with the same ownership and permissions. Update the clip revision in `clips.json` before deploying the frontend. Cache lifetime is 30 days. Update the service's exact origin list and restart it before adding another website address.
