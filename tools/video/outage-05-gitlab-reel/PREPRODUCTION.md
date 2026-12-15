# PREPRODUCTION: "GitLab deleted its own database" (Biggest outages ever · 5/10)

Written by the main session (Opus), 2026-12-15. Row o5 of the queue's "Biggest outages ever series". Script auto-approved by the owner (`../OUTAGES-SCRIPTS.md`). Build it like the other outage reels (shared `outage.js`, series tag, end card) and follow every rule in `../REEL-BRIEF.md`.

## Sources (primary only)

GitLab, "Postmortem of database outage of January 31" (about.gitlab.com blog, 10 Feb 2017), and its live incident doc:
| Fact | Source (close) |
|---|---|
| When | 31 Jan 2017, late evening UTC; an engineer was working on database replication problems (the secondary had fallen behind) |
| Mistake | While trying to restart replication, the engineer ran a directory removal on the primary database host instead of the secondary; about 300 GB of data was removed before it was stopped |
| Backups | GitLab wrote that out of five backup/replication techniques deployed, none were working reliably or set up in the first place (e.g. pg_dump backups failing silently, disk snapshots not enabled for the database servers) |
| Recovery | Restored from an LVM snapshot taken about six hours earlier (made for staging); data created in those hours was lost |
| Live | GitLab live-streamed the recovery on YouTube and kept a public doc of it |
| Lesson | GitLab's corrective actions include testing that backups can actually be restored |

Rules: never name the engineer; never mock; the delete command shown is generic (`delete data/` on a box labelled "PRIMARY"), not a real shell command. No real logos (a generic "fox-less" tag "GitLab" in plain text is fine).

## Narration (real voice in `audio/`, used exactly)

> An engineer deleted GitLab's production database. By accident. January 2017. Late at night, fixing replication, they ran a delete on the wrong server. About 300 gigabytes, gone. Then the backups: five methods, and none worked reliably. A six-hour-old copy saved them, and they streamed the recovery live. The lesson? A backup you've never restored isn't a backup. That's part 5 of the biggest outages ever. Follow for part 6.

## Scenes (each cued from a word in `audio/reel.words.json`)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Series tag "BIGGEST OUTAGES EVER · 5/10". Huge hook "GitLab **deleted** its own database" ("deleted" coral). Hero ≥600 px: a database cylinder labelled "PRODUCTION DB" emptying (fill level dropping, coral), a trash glyph. Motion from frame 0. |
| 1 | "…production database. By accident." | The cylinder drains; kinetic "BY ACCIDENT". |
| 2 | "January 2017." | Date card "31 JAN 2017 · late night". |
| 3 | "Late at night, fixing replication, they ran a delete on the wrong server." | Two DB boxes "PRIMARY" and "SECONDARY" with a replication arrow (lagging, dashed); a moon/clock glyph; a delete command card aims at SECONDARY, then on "wrong" the target arrow snaps to PRIMARY (coral). |
| 4 | "About 300 gigabytes, gone." | Counter "300 GB" landing on "gigabytes"; data blocks vanish from PRIMARY; kinetic "GONE". |
| 5 | "Then the backups: five methods, and none worked reliably." | Five backup cards in a column/grid appear one per beat (labels: "pg_dump", "disk snapshots", "replica", "cloud backup", "webhook backups" — keep them generic: "BACKUP 1…5" with a small type label is fine), each gets a coral ✕ by "reliably". Kinetic "0 OF 5". |
| 6 | "A six-hour-old copy saved them, and they streamed the recovery live." | One lilac "COPY · 6 h old" card slides in and refills the cylinder (to ~most, with a thin gap labelled "6 h lost"); a "LIVE ●" badge with a stream window. |
| 7 | "The lesson? A backup you've never restored isn't a backup." | Kinetic "THE LESSON". A backup card goes through a "RESTORE TEST" gate and gets a white ✓; untested card stays grey with "?". |
| 8 | "That's part 5 … Follow for part 6." | End card per series rules; teaser "Next: one regex took down Cloudflare"; small copy of the frame-0 cylinder. |

## POST.md

Hook: "GitLab deleted its own database."

Caption:
> Biggest outages ever · Part 5/10
> A late-night delete hit the wrong server. 300 GB gone. Five backup methods, none working reliably. A 6-hour-old copy saved GitLab.
> Follow for part 6: the regex that took down Cloudflare.
>
> #systemdesign #database #devops #softwareengineering #techexplained

First comment: "Source: GitLab's own postmortem (Feb 2017). When did you last test a restore? 👇"
