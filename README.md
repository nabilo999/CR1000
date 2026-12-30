# CR1000

An interactive archive of Cristiano Ronaldo’s goals, with individual clips, a calendar, career statistics, a trophy cabinet and arcade games.

## Running a fresh clone

Use Node.js 22.19 or later. The repository contains the site, goal records, clip manifest and artwork. Keep a separate backup of the videos. Copy the numbered MP4 files listed in `clips.json` into `clips/` before building. The current set runs from `0001.mp4` through `0992.mp4`.

From the project root, run these commands to generate the browser files and start the local server.

```sh
node scripts/build.cjs
node serve.cjs
```

The local server needs no package installation. For the static release and Firebase tooling, see [Deployment and the zero-cost limit](DEPLOY.md).

The initial page loads the archive and fixture data. Stats, Trophies, Arcade and About load separate generated modules on first use. Keep `features/` alongside the generated archive files. For the optional Cloudflare Pages and Oracle video setup see [Hosting migration](MIGRATION.md).

Open [the local archive](http://127.0.0.1:4992/). To start it again on Windows, double-click **Open CR1000.cmd** and leave the server window open. Alternatively, run `node serve.cjs` from this folder. Node.js is the only runtime dependency. All fonts and media are local.

## About and credits

The [About page](http://127.0.0.1:4992/#about) collects the archive notes, video credits, trophy references, fixture and crest sources, and Arcade reading list. The social links and story live in `index.html`. The build combines `src/sources.json`, the individual source URLs in `clips.json` and the references in `src/trivia.json`. Search by career number under **Video credits**. The two compilation credits were matched by title and duration. The second compilation covers goals 901–949 here, with separate footage beginning at 950.

## Watch

Select a goal to play its MP4 or view match details if a clip is still missing. Use the arrow buttons to change goals, **M** to toggle sound and **Esc** to close. **Autoplay next** follows the current set of clips. Use the three legend buttons to filter the grid. Click a filter again to clear it. **Milestone** shows goal 1 and every hundredth goal. **Final** includes both legs of two-legged finals, checked against [the finals match list](https://messivsronaldo.football/stats/finals) and [the December 2026 Saudi Super Cup report](https://www.aa.com.tr/en/sports/ronaldo-scores-992nd-career-goal-as-al-nassr-win-saudi-super-cup/4169191). **Iconic** is an editorial selection in `src/player.js`. Hover over a marked goal for its description.

## Birthday and stats

The [calendar](http://127.0.0.1:4992/#birthday) groups goals by month and day across all years, including leap day. Select a date to see the individual numbers. Closing playback returns to the date list.

The [stats view](http://127.0.0.1:4992/#stats) lets you combine team, opponent, competition and year. Search by team name or click a chart bar to toggle a filter. **Play goals** plays the matching clips in order. The breakdowns below the clips play subsets of the current selection, such as all equalisers or every goal in matches where Ronaldo scored exactly three times.

The score is shown immediately after each goal with Ronaldo’s side first. Scoring matches count distinct match dates in this archive. A goal from a tied score takes the lead, even if the other team later equalises. Scores come from the same career table as the dates. The repeated 1–0 entry for goal 410 is corrected to 5–1 using [UEFA’s Portugal–Cameroon report](https://www.uefa.com/news-media/news/0253-0d7f2bf794d1-6a0e54cf9812-1000--ronaldo-reaches-new-milestone-in-portugal-win/).

For each club and country, `src/crests.json` lists the local PNG basename under `assets/crests` and either the path in [Football Logos](https://github.com/JoseArroyave/football-logos/tree/5ab11fed47427b3003f4b276554491fe683387b1) or a numeric FotMob ID ([Al-Adalah](https://www.fotmob.com/teams/582816/overview/al-adalah), [Al-Tai](https://www.fotmob.com/teams/101917/squad/al-taee), [Istiklol](https://www.fotmob.com/teams/606032/fixtures/fc-istiklol)). One design represents each team across all seasons. Add any new team to both the manifest and the image folder before running `node scripts/build.cjs`.

The local snapshot in `goals.json` contains 992 senior goals. It joins to the supplied MP4s by career number. The source video and goal classifications have not been individually audited against one another. Each record has a single primary finish category. A penalty counts as a penalty even if struck with the right foot.

The browser assets are built from `src/` and `goals.json`. Run `node scripts/build.cjs` after edits, then refresh the browser. The site runs offline with the generated files. To reconstruct the index from the saved HTML snapshots, run `python scripts/records.py` with lxml installed before rebuilding.

### Data sources

The [senior goal list by Wikipedia contributors](https://en.wikipedia.org/wiki/List_of_senior_career_goals_by_Cristiano_Ronaldo) supplied numbering, teams, opponents, competitions and dates. Team names, competition editions and dates were normalized. The adapted index uses [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Goat1KGoal](https://goat1kgoal.com/all-goals/) supplied primary goal classifications and cross-checks. [To1000](https://to1000.com/goals) supplied missing earlier club finishes. [UEFA](https://www.uefa.com/european-qualifiers/news/0257-0e001aafb4e9-7c6ad3889ce0-1000--cristiano-ronaldo-s-103-international-goals-who-what-when-how/) supplied Portugal finishes where the date and international sequence matched.

Individual finish checks cover [827](https://www.messivsronaldo.app/ronaldo-all-goals/827-damac/), [913](https://www.messivsronaldo.app/ronaldo-all-goals/913-al-gharafa/), [924](https://www.messivsronaldo.app/ronaldo-all-goals/924-al-feiha/), [954](https://www.spl.com.sa/en/news/mw9-talking-points-wow-ronaldo-classic-kessie-al-hazem-make-history), [957](https://www.goal.com/en/lists/cristiano-ronaldo-miracle-goal-back-al-nassr-al-ettifaq-georginio-wijnaldum/blt5560e69e582c318d) and [989](https://www.arabnews.com/saudi-pro-league/ronaldo-inspires-al-nassr-comeback-win-over-al-shabab-3016230).

## Scope

- The counter displays the length of the bundled goal index. It does not update from fixtures.
- Next matches follows [Al-Nassr on FotMob](https://www.fotmob.com/teams/101918/fixtures/al-nassr-fc). Only scheduled club matches appear. Lineups are not predicted. Confirmed kickoffs use Eastern Time (ET), including daylight saving time. Tentative dates retain the league matchday. The server checks for changes every six hours while the archive is in use and keeps the last successful calendar and team badges locally.
- Run `node --use-system-ca scripts/fixtures.cjs` to refresh the schedule manually. Run `node scripts/build.cjs` to update the bundled fallback too.
- The optional `src/google-matches.json` maps FotMob fixture IDs to verified Google match share links or match cards. Verify both teams and the specific date before adding a URL, then rebuild. Unlisted matches stay plain text. A linked match remains available until the schedule drops it or three hours after kickoff, whichever comes first.
- Goals 1–900 use the first compilation. Goals 901–949 use the second. Goal 950 and subsequent clips come from individual broadcasts or match highlights. No independent match database is required to play them.
- The 15-column desktop grid adapts to narrower screens. **Search goal #** accepts any available number.
- The ten PNGs in `digits/` are generated with `node scripts/digits.cjs` (Node 22+). The local fonts are Inter, Chakra Petch and Roboto Condensed. Their licenses are included.
- The server is bound to the loopback interface. It only serves the archive UI, its assets and individual MP4 files.

## Media

Both original compilations are unchanged. Each file in `clips` contains standalone H.264 video and stereo AAC audio. Video dimensions and frame rates vary by source. Numbering uses four digits, from `0001.mp4` to `0992.mp4`. The player requests files directly and never seeks through the compilation.

`clips.json` records exported file paths, source frame boundaries and duration. The end frame is exclusive. Entries without a source field use the first compilation. The build checks the file list and uses the available goal numbers for playback.

## Reprocessing

The Python scripts are optional. Run them from the project root. They use NumPy, OpenCV and imageio-ffmpeg. Steps 1–4 apply to the first compilation.

1. `python scripts/scan.py` builds temporary grayscale previews and label strips. This needs about 2.7 GB of scratch space.
2. `python scripts/split.py` detects the 899 white transitions, leaves out the flashes and exports any missing clips. Existing files are skipped. The optional `scripts/batch.py` is an alternate exporter for contiguous ranges using Intel Quick Sync.
3. `python scripts/review.py` generates contact sheets for checking the numbers and transitions.
4. `python scripts/check.py` decodes the opening frames and checks track headers and frame counts. `python scripts/audit.py` rechecks flagged images with the original scaling method, checks track durations and writes the manifest when all 900 pass.

5. For the second compilation, run `python scripts/extend950.py --install` to extract and verify goals 901–949. Existing MP4 files are never replaced. Run `node scripts/build.cjs` to update playback availability.

6. Goal 950 uses seconds 16–31 of `work/goal950-vsports.mp4`. The original compilation jumps directly to the celebration. The replacement clip is also saved in `work/goal950-15s.mp4`. Increment the clip revision in `clips.json` after replacing a clip and rebuild to refresh the browser cache.

7. For goals 951–992, `clips.json` lists each source URL, local video, frame rate and frame boundaries. These are approximately 15-second extracts. The original match footage remains in `work/tail/` and is not served.

The older YouTube feasibility files are separate from the local archive and aren't used by the player.
