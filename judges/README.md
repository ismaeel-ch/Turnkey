# For judges: everything in one place

This folder holds every material for reviewing Turnkey: the videos, the slides, the research behind them, and links to
the live app and the documents in this repository. Nothing needs installing and nothing needs a login.

**Live app:** https://turnkey-bay.vercel.app/ (no login; **Demo** replays saved builds and calls no model)

## Start here (about 10 minutes)

1. Watch the [product demo](videos/turnkey-demo.mp4) (2:28): one sentence becomes a working, tested app.
2. Open the [live app](https://turnkey-bay.vercel.app/) and follow
   [See it in two minutes](../README.md#see-it-in-two-minutes) in the main README.
3. Skim the [platform vision slides](slides/turnkey-platform-vision.pdf) or watch the
   [platform vision video](videos/platform-vision.mp4) (2:58): what Turnkey can become for a software house.

## Videos

GitHub plays these in the browser: open a file and press play. If a video does not start, use **Download raw file**.
Every video except Why Turnkey has an English subtitle file beside it.

| Video                                         | Length | What it shows                                                                             | Subtitles                                                                                     |
| --------------------------------------------- | -----: | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| [Product demo](videos/turnkey-demo.mp4)       |   2:28 | Describe, questions, plan, build by the agent team, first use, change and release again   | [turnkey-demo.srt](videos/turnkey-demo.srt)                                                   |
| [Why Turnkey](videos/why-turnkey.mp4)         |   2:13 | The problem it solves and why the approach can be trusted                                 |                                                                                               |
| [Features tour](videos/features.mp4)          |   3:20 | Everything around the build: switches, sharing, the phone, everyday tools                 | [features.srt](videos/features.srt), [script](videos/features-script.md)                      |
| [Platform vision](videos/platform-vision.mp4) |   2:58 | One engine, three uses: faster engineers, industry products, internal teams building apps | [platform-vision.srt](videos/platform-vision.srt), [script](videos/platform-vision-script.md) |

## Slides

| File                                                                | Format                       |
| ------------------------------------------------------------------- | ---------------------------- |
| [turnkey-platform-vision.pdf](slides/turnkey-platform-vision.pdf)   | PDF, opens in the browser    |
| [turnkey-platform-vision.pptx](slides/turnkey-platform-vision.pptx) | PowerPoint, download to open |

## How it was built

Every change went through the same GitHub flow a software house would use: an issue, a branch, a pull request, CI
checks, a squash merge, and a release that deploys and tags the live site. Read
[How Turnkey was built on GitHub](github-practice.md) for the flow, the workflows and the counts, or look directly at
the [issues](https://github.com/ismaeel-ch/Turnkey/issues?q=is%3Aissue),
[pull requests](https://github.com/ismaeel-ch/Turnkey/pulls?q=is%3Apr+is%3Amerged),
[Actions runs](https://github.com/ismaeel-ch/Turnkey/actions), [releases](https://github.com/ismaeel-ch/Turnkey/releases)
and [CHANGELOG](../CHANGELOG.md).

## Research and documents

| Document                                                         | What it is                                                              |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [Platform vision brief](research/platform-vision-brief.md)       | The research behind the slides and video, with market facts and sources |
| [How it was built on GitHub](github-practice.md)                 | Issues, pull requests, CI, releases and live checks, with counts        |
| [Every feature](../docs/FEATURES.md)                             | Each Turnkey feature with a screenshot and where to find it in the app  |
| [Main README](../README.md)                                      | What Turnkey is, the two-minute walk, how it is built, how to run it    |
| [Hackathon criteria and evidence](../docs/hackathon/criteria.md) | Each judging criterion and where the evidence is                        |
| [Architecture](../docs/architecture/)                            | How the agents, the workflow and the app fit together                   |
| [Decisions](../docs/adr/)                                        | Why each main technical choice was made                                 |

## Run it yourself

The live site is the quickest way. To run it locally: `npm ci`, then `LLM_PROVIDER=mock npm run dev` and open
http://localhost:3000. No key is needed.
