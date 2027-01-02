# TikTok batch (3 Jan – 1 Feb 2027, 5 posts a day)

150 videos from the 38 worn photos, scheduled in TikTok Studio (it accepts 30 days ahead at most).

| Format | Code | Based on |
| --- | --- | --- |
| Candid, no text | `A` | Say Way, Talkless, Less Said: worn back, 5–6 s |
| Paper-peel reveal | `B` | Teeboyz, Today's Uniform: "made this one for…", highest shares |
| POV push-in | `C` | Less Said, Say Way captions |
| Pick one of three | `P` | our own test, aimed at comments |

- Slots (Rome): 12:30, 14:15, 17:30, 21:45, 23:30, around the hours the top posts went out.
- Sound: original, generated per video. No licensed music.
- Every post has the AI label and the "your brand" disclosure on.

`plan.json` holds id, caption, date, time. `make_videos.py` renders; it expects stills in `/home/claude/tiktok/f/NN.png`.
Next batch: rank posts by shares per view, drop the weakest format, and use new photos where possible.
