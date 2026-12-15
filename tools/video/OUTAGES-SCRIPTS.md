# Biggest outages ever: the 10 scripts

Written by the main session (Opus), 2026-12-15. Reels 1 and 2 were approved line by line by the owner; on 2026-12-15 the owner
then **auto-approved every script of this series** ("No need for my approval / Auto approved all future"), so 3–10 below are
final as written unless a fact check changes them. Each reel gets its own `outage-NN-<slug>-reel/PREPRODUCTION.md` built from
this text when its turn comes. Keep scripts to about 60 words (about 25 s): v4 growth rule, and ElevenLabs credits
(reel 2 at 110 words cost 634 credits).

Every script ends: "That's part N of the biggest outages ever. Follow for part N+1." Part 10 ends on the series.
Claim only what the primary source says; press-only details stay out of the voice.

## 1 · CrowdStrike, 19 Jul 2024 (voiced, building)
See `outage-01-crowdstrike-reel/PREPRODUCTION.md`.

## 2 · Facebook, 4 Oct 2021 (voiced, building)
See `outage-02-facebook-reel/PREPRODUCTION.md`.

## 3 · AWS S3, 28 Feb 2017
Source: AWS, "Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region".
> One typo broke thousands of websites. February 2017. An AWS engineer ran a command to remove a few S3 servers. One input was wrong, and it removed far more. S3 in Virginia went down for about four hours. Even AWS's own status page couldn't update: it depended on S3. The fix? Tools now remove capacity slowly, never below a safe minimum. That's part 3 of the biggest outages ever. Follow for part 4.

## 4 · Knight Capital, 1 Aug 2012
Source: SEC order against Knight Capital Americas (16 Oct 2013).
> A trading firm lost 460 million dollars in 45 minutes. August 1, 2012. Knight Capital put new code on eight servers. One server was missed. It still had old, dead code, and a reused flag woke it up. It fired millions of orders nobody wanted. It sent about 4 million trades nobody wanted. The lesson? Automate deploys, and delete dead code. That's part 4 of the biggest outages ever. Follow for part 5.

## 5 · GitLab, 31 Jan 2017
Source: GitLab, "Postmortem of database outage of January 31".
> An engineer deleted GitLab's production database. By accident. January 2017. Late at night, fixing replication, they ran a delete on the wrong server. About 300 gigabytes, gone. Then the backups: five methods, and none worked reliably. A six-hour-old copy saved them, and they streamed the recovery live. The lesson? A backup you've never restored isn't a backup. That's part 5 of the biggest outages ever. Follow for part 6.

## 6 · Cloudflare, 2 Jul 2019
Source: Cloudflare blog, "Details of the Cloudflare outage on July 2, 2019".
> One line of code took Cloudflare down worldwide. July 2019. Engineers pushed a new firewall rule. Inside it, a regular expression that backtracked, again and again. Every server handling web traffic hit 100% CPU. Sites showed errors for 27 minutes, because the rule went everywhere at once. The lesson? Test the worst-case input, and roll out slowly. That's part 6 of the biggest outages ever. Follow for part 7.

## 7 · Fastly, 8 Jun 2021
Source: Fastly blog, "Summary of June 8 outage".
> Reddit, Amazon and the UK government's website went down at the same moment. June 2021. They all sat behind one CDN: Fastly. A month earlier, a hidden bug had shipped. Then one customer changed a setting, a perfectly valid one. 85% of Fastly's network started returning errors. Fastly spotted it in one minute and fixed most of it in 49. The lesson? One provider is one point of failure. That's part 7 of the biggest outages ever. Follow for part 8.
(The site names are widely reported, not in Fastly's post; the caption says "reported".)

## 8 · Google, 14 Dec 2020
Source: Google Cloud incident report 20013 (User ID Service quota).
> Gmail, YouTube and Google Docs failed together. December 2020. The cause? Google's login system ran out of storage quota. A migration left an old tool reporting its usage as zero. So the quota shrank, and the login database stopped accepting writes. About 45 minutes of failed sign-ins worldwide. The lesson? Never trust a number that suddenly drops to zero. That's part 8 of the biggest outages ever. Follow for part 9.

## 9 · AWS us-east-1, 20 Oct 2025
Source: AWS, "Summary of the Amazon DynamoDB Service Disruption in the Northern Virginia (US-EAST-1) Region" (aws.amazon.com/message/101925).
> For about 15 hours, apps across the internet kept breaking. October 2025. The root? One DNS record for DynamoDB, in AWS's biggest region, turned up empty. Two copies of an automation raced each other, and the cleanup deleted the live plan. No address, no database. Then EC2 and the services built on it stumbled for hours. The lesson? Guard your automation against itself. That's part 9 of the biggest outages ever. Follow for the finale.

## 10 · Cloudflare, 18 Nov 2025
Source: Cloudflare blog, "Cloudflare outage on November 18, 2025".
> A big part of the web showed Cloudflare errors for hours. November 2025. It started with one database permission change. A query returned every row twice. A config file doubled in size, past a hard limit, and Cloudflare's proxy crashed. Worse, the file was rebuilt every five minutes, so the network flickered up and down. The lesson? Validate config like code. That was the biggest outages ever. Which one should we cover next?
