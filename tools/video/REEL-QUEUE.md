# Reel queue

One reel per syllabus article (`context/14-SYLLABUS.md`), free and paid alike, plus extras. The reel factory (`REEL-FACTORY.md`) takes the first `todo` row to build and the first `ready` row to post. States: `todo` → `building` → `ready` (real voice, MP4 in the `katta-social` bucket) → `posted` (permalink in `PUBLISHED.md`).

| # | Article | Reel folder | State |
|---|---|---|---|
| x1 | (extra) OSI model | `osi-model-reel` | posted |
| x2 | (extra) Networking layers | `network-layers-reel` | posted |
| 1 | 01.01 `request-travels`: How a request travels | `request-travels-reel` | posted |
| 2 | 01.02 `numbers-estimation`: Numbers and estimation | `numbers-estimation-reel` | posted |
| 3 | 01.04 `data-modelling`: Data modelling | `data-modelling-reel` | posted |
| 4 | 02.02 `indexes`: Indexes | `indexes-reel` | todo |
| 5 | 03.01 `caching`: Caching | `caching-reel` | ready |
| 6 | 03.03 `replication`: Replication | `replication-reel` | todo |
| 7 | 04.01 `load-balancing`: Load balancing | `load-balancing-reel` | todo |
| 8 | 04.03 `sharding`: Sharding | `sharding-reel` | ready |
| 9 | 05.01 `queues`: Queues | `queues-reel` | todo |
| 10 | 08.01 `timeouts-and-retries`: Timeouts and retries | `retries-reel` | ready |
| 11 | 06.02 `idempotency`: Idempotency | `idempotency-reel` | ready |
| 12 | 12.02 `redis`: Redis | `redis-reel` | todo |
| 13 | 12.01 `postgresql`: PostgreSQL | `postgresql-reel` | todo |
| 14 | 13.01 `url-shortener`: URL shortener | `url-shortener-reel` | todo |
| 15 | 14.01 `discord-messages`: Discord messages | `discord-messages-reel` | todo |
| 16 | 01.03 `api-design`: API design | `api-design-reel` | todo |
| 17 | 02.01 `choosing-a-database`: Choosing a database | `choosing-a-database-reel` | todo |
| 18 | 02.03 `storage-engines`: Storage engines | `storage-engines-reel` | todo |
| 19 | 02.04 `transactions`: Transactions | `transactions-reel` | todo |
| 20 | 02.05 `files-and-signed-links`: Files and signed links | `files-and-signed-links-reel` | todo |
| 21 | 03.02 `cdns`: CDNs | `cdns-reel` | todo |
| 22 | 04.02 `autoscaling`: Autoscaling | `autoscaling-reel` | todo |
| 23 | 04.04 `consistent-hashing`: Consistent hashing | `consistent-hashing-reel` | todo |
| 24 | 04.05 `hot-keys`: Hot keys | `hot-keys-reel` | todo |
| 25 | 05.02 `event-streams`: Event streams | `event-streams-reel` | todo |
| 26 | 05.03 `outbox-and-cdc`: Keeping systems in sync | `outbox-and-cdc-reel` | todo |
| 27 | 05.04 `sagas`: Multi-step workflows | `sagas-reel` | todo |
| 28 | 06.01 `consistency-and-cap`: Consistency and CAP | `consistency-and-cap-reel` | todo |
| 29 | 06.03 `locks-and-contention`: Locks | `locks-and-contention-reel` | todo |
| 30 | 06.04 `leader-election`: Leader election | `leader-election-reel` | todo |
| 31 | 07.01 `real-time-updates`: Real-time updates | `real-time-updates-reel` | todo |
| 32 | 07.02 `nearby-search`: Nearby search | `nearby-search-reel` | todo |
| 33 | 07.03 `text-search`: Text search | `text-search-reel` | todo |
| 34 | 08.02 `circuit-breakers`: Circuit breakers | `circuit-breakers-reel` | todo |
| 35 | 08.03 `rate-limiting-and-load-shedding`: Rate limiting and load shedding | `rate-limiting-and-load-shedding-reel` | todo |
| 36 | 08.04 `multi-region-and-recovery`: Multi-region and recovery | `multi-region-and-recovery-reel` | todo |
| 37 | 09.01 `metrics-logs-traces`: Metrics, logs and traces | `metrics-logs-traces-reel` | todo |
| 38 | 09.02 `slos-and-alerts`: Reliability targets and alerts | `slos-and-alerts-reel` | todo |
| 39 | 09.03 `containers-vs-serverless`: Containers vs serverless | `containers-vs-serverless-reel` | todo |
| 40 | 09.04 `safe-deployments`: Safe deployments | `safe-deployments-reel` | todo |
| 41 | 09.05 `live-migrations`: Live migrations | `live-migrations-reel` | todo |
| 42 | 10.01 `auth-and-permissions`: Sign-in and permissions | `auth-and-permissions-reel` | todo |
| 43 | 10.02 `secrets-and-encryption`: Secrets and encryption | `secrets-and-encryption-reel` | todo |
| 44 | 10.03 `cost`: Cost | `cost-reel` | todo |
| 45 | 11.01 `batch-vs-stream`: Batch vs stream | `batch-vs-stream-reel` | todo |
| 46 | 11.02 `warehouses`: Warehouses | `warehouses-reel` | todo |
| 47 | 11.03 `predictions-and-features`: Predictions such as delivery times | `predictions-and-features-reel` | todo |
| 48 | 11.04 `vector-search`: Vector search | `vector-search-reel` | todo |
| 49 | 11.05 `rag-and-llm-gateway`: AI assistants over your own data | `rag-and-llm-gateway-reel` | todo |
| 50 | 12.03 `dynamodb`: DynamoDB | `dynamodb-reel` | todo |
| 51 | 12.04 `cassandra`: Cassandra | `cassandra-reel` | todo |
| 52 | 12.05 `kafka`: Kafka | `kafka-reel` | todo |
| 53 | 12.06 `message-queues`: Message queues | `message-queues-reel` | todo |
| 54 | 12.07 `elasticsearch`: Elasticsearch | `elasticsearch-reel` | todo |
| 55 | 12.08 `api-gateway`: API gateway | `api-gateway-reel` | todo |
| 56 | 12.09 `kubernetes`: Kubernetes | `kubernetes-reel` | todo |
| 57 | 12.10 `flink`: Flink | `flink-reel` | todo |
| 58 | 13.02 `checkout-and-payments`: Checkout and payments | `checkout-and-payments-reel` | todo |
| 59 | 13.03 `rider-dispatch`: Rider dispatch | `rider-dispatch-reel` | todo |
| 60 | 13.04 `chat`: Chat | `chat-reel` | todo |
| 61 | 13.05 `news-feed`: News feed | `news-feed-reel` | todo |
| 62 | 13.06 `video-streaming`: Video streaming | `video-streaming-reel` | todo |
| 63 | 13.07 `shared-editor`: Shared editor | `shared-editor-reel` | todo |
| 64 | 13.08 `ticket-booking`: Ticket booking | `ticket-booking-reel` | todo |
| 65 | 13.09 `metrics-system`: Metrics system | `metrics-system-reel` | todo |
| 66 | 13.10 `ai-support-assistant`: AI support assistant | `ai-support-assistant-reel` | todo |
| 67 | 13.11 `notification-system`: Notification system | `notification-system-reel` | todo |
| 68 | 14.02 `figma-database-sharding`: Figma database sharding | `figma-database-sharding-reel` | todo |
| 69 | 14.03 `stripe-online-migrations`: Stripe online migrations | `stripe-online-migrations-reel` | todo |
| 70 | 14.04 `linkedin-kafka`: LinkedIn Kafka | `linkedin-kafka-reel` | todo |
| 71 | 14.05 `uber-overload-cinnamon`: Uber overload (Cinnamon) | `uber-overload-cinnamon-reel` | todo |
| 72 | 14.06 `uber-h3`: Uber H3 | `uber-h3-reel` | todo |
| 73 | 14.07 `aws-dynamodb-outage-2025`: AWS DynamoDB outage, October 2025 | `aws-dynamodb-outage-2025-reel` | todo |
| 74 | 14.08 `cloudflare-outage-2025`: Cloudflare outage, November 2025 | `cloudflare-outage-2025-reel` | todo |


## Biggest outages ever series (owner chose it first, 2026-12-15; topics approved the same day)

One reel per outage, built from the company's own postmortem. Every reel shows the tag "Biggest outages ever · N/10" all the way through, ends with the line "That's part N of the biggest outages ever. Follow for part N+1." (part 10 ends on the series), and its caption opens with "Biggest outages ever · Part N/10". Reels 1–2 were written with the owner; the owner then auto-approved all the series' scripts (2026-12-15), which are in `OUTAGES-SCRIPTS.md`. Folder: `outage-<n>-<slug>-reel`.

| # | Outage | Primary source | Reel folder | State |
|---|---|---|---|---|
| o1 | CrowdStrike, 19 Jul 2024 | CrowdStrike RCA (6 Aug 2024); Microsoft's 8.5M estimate | `outage-01-crowdstrike-reel` | posted |
| o2 | Facebook, 4 Oct 2021 | Meta engineering posts (4–5 Oct 2021) | `outage-02-facebook-reel` | posted |
| o3 | AWS S3, 28 Feb 2017 | AWS summary of the S3 disruption | `outage-03-aws-s3-reel` | posted |
| o4 | Knight Capital, 1 Aug 2012 | SEC order (2013) | `outage-04-knight-capital-reel` | posted |
| o5 | GitLab, 31 Jan 2017 | GitLab postmortem | `outage-05-gitlab-reel` | posted |
| o6 | Cloudflare, 2 Jul 2019 | Cloudflare blog postmortem | `outage-06-cloudflare-regex-reel` | posted |
| o7 | Fastly, 8 Jun 2021 | Fastly blog summary | `outage-07-fastly-reel` | posted |
| o8 | Google, 14 Dec 2020 | Google Cloud incident report | `outage-08-google-quota-reel` | posted |
| o9 | AWS us-east-1, 20 Oct 2025 | AWS post-event summary | `outage-09-aws-dynamodb-dns-reel` | posted |
| o10 | Cloudflare, 18 Nov 2025 | Cloudflare blog postmortem | `outage-10-cloudflare-config-reel` | posted |

## Big tech series ("How big tech handles it"; owner, 2026-12-15; after the outages series)

Each row is a real scenario and the company's own published mechanism. Topics come from `BIG-TECH-TOPICS.md`, ranked by virality × source quality. Folder: `bigtech-<company>-<slug>-reel`.

| # | Scenario | Company source | Reel folder | Concept | State |
|---|---|---|---|---|---|
| b1 | A concert ends; thousands request rides in one area | Uber Engineering (to verify) | `bigtech-uber-concert-reel` | geo-indexing, dispatch, surge | todo |

## News reels (one a day, posted at 18:37 IST)

The 10:07 factory run looks for the day's system-design news: a big outage, a postmortem, an engineering blog post, a scaling story or a launch. It adds a row here only if the story is valuable: true, sourced, and teaching a concept from the syllabus. Folder: `news-<yyyy-mm-dd>-<slug>-reel`.

| Date | Story | Reel folder | Linked article | State |
|---|---|---|---|---|
| 2026-12-15 | Azure DNS West Europe (JR7S-M18): lookups failed ~5 h | `news-2026-12-15-azure-dns-reel` | 01.01 `request-travels` | posted |
| 2026-12-16 | Azure Storage Host Agent outage (YG6T-SK8), 287 IndiGo flights cancelled | `news-2026-12-16-azure-indigo-reel` | - | posted |
