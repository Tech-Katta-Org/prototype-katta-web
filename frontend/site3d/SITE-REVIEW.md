# Whole-site review: too many ways to do one thing

Date: 2026-12-05. Site: prototype.katta.cc. The owner agreed to all eight points the same day, and they
are fixed in the same change. This file records what was found, what changed, and why.

It follows the cards review. That review found that an article showed its content twice, once as cards
and once as text, so the cards were removed. This review looked for the same problem across the whole
site: one job done in several places, or one page carrying more than it needs.

Checked on desktop (1440px) and phone (390px), signed out and signed in.

## What was found, and what changed

### 1. Six places to practise

**Found.** There were five kinds of practice:

- Problems (25);
- Challenges (8);
- Warm-ups (5);
- the Sandbox;
- drills (31).

There was also a hidden /practice page, with 10 problems in an old table layout. Only search linked to
it. Interview guides repeated all 25 problems as "Answers to the problems", and each row had its own
Solve button.

**Changed.**

- **Problems** is the one place to practise. Its list has two tabs: Problems and Warm-ups. Warm-ups are
  the easy first step.
- **Challenges** left the lists, the sidebar and search. Their addresses (/problems/challenge/<id>)
  still open.
- **/practice** left search.
- **Drills** stay under Learn, where revision belongs.
- **Interview guides** keep the answers as rows to read. The second Solve button on each row is gone.

### 2. Progress shown four or five times

**Found.** Progress counts appeared in:

- the sidebar;
- /home;
- a progress box on every Learn list and on Solve;
- "done" chips on each group;
- tiles on /me.

**Changed.**

- The counts stay in the sidebar.
- "What next" lives only on /home.
- The progress boxes, the group chips and the /me tiles are gone.
- /me keeps one line about where progress is kept, and the button that clears it.

### 3. The concept page

**Found.**

- On phones, the 3D story came first: seven screens before the first section.
- The page had two headers: a breadcrumb plus reading time, then the hero.
- Most figures were only a caption in a box with a fake drawing.
- The running example (Uber Eats) was a boxed card.
- The right rail held a 3D preview, a figure card and a list of the section's other articles, all next
  to "On this page".
- "Try it in 2D" floated over the text.

**Changed.**

- Every screen opens the text. (2026-12-06: the story and its switch then left the article; see "The article as a lesson".) The story is one tap away in the Story | Text switch, and the choice is
  remembered.
- There is one header.
- A figure with no drawing is one plain line.
- The example is one paragraph. Its parts are folded under "Uber Eats' parts".
- The rail keeps only "On this page" and the problem link.
- The 2D button hides once the reader is past the story.

### 4. Decorative 3D preview on the list pages

**Found.** Concepts, Components and Solve each had a 3D preview box beside the list. It showed nothing
about the row under the pointer that the row did not already say.

**Changed.** Removed. The list takes the full width, and the first problem is on the first screen.

### 5. Quick Notes listed notes that could not be read

**Found.** Three notes were "Planned" and one was "Draft". They were listed, but none could be opened.

**Changed.** Only notes that can be read are listed. With none published, the page says what the notes
will be about.

### 6. About 18 controls on the problem page

**Found.** The problem page had about 18 controls:

- **Top bar:** Hide, previous, next, Bookmark, Guided, Mock interview, Timer, Reset, Run, Submit and Ask
  the interviewer.
- **Canvas bar:** the name field, 3D/2D, Present, Tidy up, Keyboard shortcuts and Export.

The Description also opened with a long how-to paragraph.

**Changed.**

- **Top bar:** Run and Submit stay in view. Bookmark, Guided steps, Mock interview, the timer and Reset
  are in one **More** menu.
  - A running timer and a running mock interview still show in the bar.
- **Canvas bar:** the name and 3D/2D stay in view. Present, Tidy up, Keyboard shortcuts, Export and
  Import are in one **Design** menu.
  - "End presenting" stays in view while presenting.
- **Hints** are a tab of the problem pane.
- **How-to:** the paragraph is folded under "How this works".
- **Phones** already had a More sheet, so they are unchanged.

### 7. Duplicates and names

**Found.**

- The sidebar rows repeated the list's tabs (Problems, Challenges and Warm-ups were rows as well as
  tabs).
- One thing had three names: "Warm-ups", "Simulator" and "Simulator scenarios".
- The theme switch appeared twice: in the sidebar and again on /me.
- Challenge rows showed "···" and lowercase levels.

**Changed.**

- The Solve rows in the sidebar are Problems and Sandbox. The tabs choose Problems or Warm-ups.
- The name is "Warm-ups" everywhere, including the landing footer. /simulator opens the Warm-ups tab.
- The theme switch is in the sidebar and the top bar only.
- The challenge rows are gone (see 1).

### 8. One line repeated on every Learn list

**Found.** "Revising? One-minute drills and decision guides" appeared on every Learn list page.

**Changed.** It shows on Concepts only. Home keeps its own links to drills and guides.

## Decisions taken while fixing

- **"Ask the interviewer" is off until it launches** (owner, the same day: "Remove the ask interviewer feature. We
  will launch it later"). One switch, `ASK_ON` in `frontend/src/practice/review.jsx`, hides the button on the problem
  page, its phone menu and the practice pages, and stops the credits request. The review code and the API stay, so
  launching it is that one line.

- **Challenges are hidden, not deleted.** Their pages, the API (/v1/lab) and saved stars stay, so a
  link someone kept still works.
- **Text first on every screen.** The 3D story is the site's signature, but readers come to learn the
  concept. The story is one tap away.
- **Clearing progress stays on /me.** It is an account action, not a progress display.

## Not changed

- Drills stay at /drills and decision guides at /guides. Since 2026-12-06 nothing links to them (see "Drills and
  decision guides hidden at launch" below).
- The sim pages (/simulator/<id>) keep their addresses; only the list moved under Problems.

## Round 2: the same day, after the eight fixes

The owner asked for a second pass ("I want all the clustered things gone from the website. Take decisions yourself."). Nine more
places did one job twice or carried more than they needed. All nine are fixed.

### 1. Home showed progress three times

**Found.** Under the headline Home had the counts line, eleven part chips with counts, an "Everything here" list and a colour key,
next to the sidebar's counts. On phones the 3D map pushed everything down.

**Changed.**

- The counts line stays; the chips, the list and the key are gone.
- The 3D map stays on wide screens only. Phones get the counts and the Continue block.
- "Revising? One-minute drills · Decision guides" sits under the Continue block. "Recently completed" shows only when there is
  something in it.

### 2. The sidebar

**Found.**

- Signed out it showed two account rows, "Sign in" and "You".
- The open section listed up to nine of its articles under its row, with "All N".
- Drills and decision guides lit "Concepts", which they are not part of.

**Changed.**

- One account row: "Sign in" while signed out, your name once signed in. Both open /me, where signing in and out happen.
- No article list under a section: the section page and the article's own Previous and Next do that job.
- Drills and guides light no row.

### 3. The top of an article

**Found.** A lone "Share" button sat above the text, under a rule, after an empty gap. On wide screens the box was empty
apart from Share.

**Changed.** Share is at the end, beside "Mark complete & next". The box above the text is gone on wide screens; on phones
it holds only the "On this page" fold.

### 4. Problem guides

**Found.**

- "Solve it on the canvas" was on the first screen twice: the hero button and a card in the right rail.
- At the end, a "Try the … challenge" box pointed at a challenge, though challenges left the site in round 1.

**Changed.**

- The rail card is gone; the hero button stays.
- No "Try it" box on a problem's guide, and none anywhere that opens a challenge. Concept and component pages keep the
  boxes that open a problem.

### 5. List rows

**Found.** The tag on the right of a row often repeated its title ("Caching" next to Caching). On Interview guides every
answer row said "Read the answer".

**Changed.** A tag shows only when it adds something (Cassandra: "Wide-column database"). Answer rows have no tag.

### 6. The footer

**Found.** Nine links: Home, Learn, Problems, Warm-ups, Start here, Free, What's new, Privacy and Terms.

**Changed.** Six: Learn, Problems, Start here, What's new, Privacy and Terms.

- Home is the sidebar's first row.
- Warm-ups is a tab of Problems.
- /free stays for old links but is no longer linked.

### 7. /me

**Found.** Three headings said the same thing ("You", "Your account", "Your account, and what this device keeps."), and a
"Privacy · Terms" line repeated the footer.

**Changed.**

- One heading, "Your account", and no lead.
- No Privacy · Terms line.
- Where signing in is optional (tech.katta.cc), the sign-in card no longer says "Sign in once and everything opens", because
  everything is already open. It says what signing in adds: the progress is kept in the account, on every device.

### 8. The end of the landing

**Found.** After the canvas glimpse came three path cards ("Not sure where to start?"), which repeat /start, and then "Free
while in beta". A line under the glimpse also said again that it is free.

**Changed.** One closing block: "Free while in beta", its buttons, and one line, "New here? Pick a path for your experience",
that opens /start.

### 9. Dead styles

The styles of everything removed above went with it: the part chips, the Home list and its fold, the sidebar's article list,
the article's tool button and done chip, and the rail card.

## Round 3: the pages the first two rounds did not cover (2026-12-05, late)

The rest of the site was checked the same way: Problems (both tabs), a problem's page, the Sandbox, Start here, drills,
decision guides, What's new, Components, Real systems, Privacy, Terms and the page for an unknown address, on desktop
and phone. Most were already clean. Five things were fixed:

1. **"Open the canvas →" on every problem row.** All 25 rows said the same words on the right; the whole row is the
   link. Removed.
2. **Start here: the three "Start this path" buttons sat at three heights**, because the paths have 7 or 8 steps of
   different lengths. The cards are now the same height and the buttons line up at the foot.
3. **A problem's page had two labels above its title**: a breadcrumb "Problems / Q01" (whose link went nowhere on this
   site) and "Problem · Easy". It is one label now, "PROBLEM 01 · EASY" (labels are set in capitals). The old
   hash-routed dashboard keeps its "← Problems" link.
4. **Tags were cut short** ("Wide-column databa…" on Components). They have room for their full name now.
5. **What's new stopped at 29 November**, though a lot changed since. It has a 5 December entry. Its text lives with
   the rest of the site copy in each site's API (`content/site.json`): `tech-katta-api` #56 for tech.katta.cc and
   `prototype-katta-api` #24 for the prototype.

**Checked and kept:** the Warm-ups tab, drills, decision guides, Real systems and the unknown-address page. The
sidebar highlight that seemed out of place on the Warm-ups tab was the highlight caught sliding between rows.

**Not changed here:** the Privacy page still names Vercel Web Analytics and challenge stars. That text is legal copy,
and its update is a separate open change (`yashbhoomkar/tech-katta` #448).

## Round 4: checked by tools, then by eye (2026-12-06)

Rounds 1 to 3 had looked at every page. This round checked tech.katta.cc another way. Every internal link (121) was
fetched. 23 pages were run through an accessibility checker (axe, WCAG 2 AA) and measured for small tap targets, text
cut off and sideways scrolling, on desktop and phone, light and dark. The results were then looked at by eye.
Contrast, headings, labels and sideways scrolling were already clean. Seven things were fixed:

1. **The warm-ups answered "not found".** All five `/simulator/<id>` pages drew fine but came with HTTP status 404,
   because the build wrote no page for them and the host served the folder's fallback. Search engines drop such pages
   and link checkers flag them. The build now writes one page per warm-up, with its own title and description.
2. **"Free" where everything is free.** Problem and concept rows carried a "Free" badge. It marks the sample that opens
   without signing in, so it means nothing to a reader who is signed in, or on tech.katta.cc, where sign-in is
   optional. It is hidden for them.
3. **A problem's last tab was cut to "Submis".** The five tabs needed 517 px in a 458 px pane. They fit a desktop pane
   now. On a laptop's narrower pane the row fades at its edge to show there is more, and the open tab is scrolled into
   full view.
4. **The warm-up's parts hid behind the cost.** On a 1440 px screen, Queue and CDN sat out of sight under "Cost a
   month", with no sign they were there. On wide screens the five parts share the row as short columns.
5. **Quick Notes said its name three times**: a "Quick Notes" label over the "Quick Notes" title, and the numbers card
   repeated the intro with its own title. The card now starts with the chart.
6. **"Try it in 2D" on phones was see-through.** Pinned above the tab bar, it mixed with the words of the story card
   scrolling under it. It is solid now, like the tab bar.
7. **Small fixes.** Footer links are 28 px tall on desktop, over the 24 px minimum. The table that scrolls sideways on a
   problem's page can be reached and scrolled with the keyboard.

**Checked and kept:** breadcrumb links look small, but their hit area is already larger. The keyboard shortcuts on
/me are already hidden on touch screens; the emulator had shown them. The console errors seen came from the test
machine's network, or from Google's sign-in script.

**Since then:** What's new and Privacy on tech.katta.cc were stuck at the 29 November and 26 November text, because the
API could not deploy (the server could not fetch the now-private repo). That was fixed on 2026-12-06
(`yashbhoomkar/tech-katta` #450), and both are live.

## One frame, like the courses people already use (2026-12-06)

The owner compared three sites people prepare on (fanout.sh's course overview, internals.build's system design course,
Hello Interview's dashboard): "I think the three websites follow a pattern. We need the same pattern for easier user
intuition." They share one frame:

- **A slim bar over the page.** Left: where you are (fanout: "System Design ◇ Overview"; internals: the course and the
  page). Right: search, theme and Sign in. Hello Interview puts search on the left, but theme and the account are on
  the right too.
- **A left sidebar only for moving around**: the places, then the course outline.
- **A main column** with the title, your progress and the outline of the course.

This site already had the sidebar and the main column, and its section lists are the outline, with a tick per lesson.
What it lacked was the bar. On wide screens Search, Theme and Sign in sat in the sidebar, and the breadcrumb sat in the
page, so the account was in a different place from every other site. Changed (wide screens, 1000 px and up):

1. **A header over every app page**, 56 px, from the sidebar's edge to the right. Left: the breadcrumb
   ("Concepts / Caching"; one word on a top page). Right: "Search ⌘K", the theme switch and Sign in. Signed in, Sign in
   becomes your initial and name, which opens /me.
2. **The sidebar lost Search, Account and Theme**: they are in the header. It is now only Home, Learn and Solve.
3. **The page's own breadcrumb is hidden there**, so where you are is said once.

**Kept as they were:** phones (their top bar already had search, theme and Sign in, and the tab bar has You); the
landing; the workspace and the simulator, which fill the screen with their own toolbars, so there the sidebar keeps
Search, Theme and the account. The sidebar does not list each section's lessons again: that was removed on purpose in
round 2, and the section pages show them.

### Home, as a course overview (same day)

The owner then marked two boxes on fanout.sh's overview ("I think we should follow this layout"): its curriculum
structure and its grid of lesson cards. They asked for a Concepts row, a Components row and a Practice row of problem
titles, and said "We don't want our dashboard to have over animations". Home is now:

1. **The title**, then **one slim bar**. Signed out it says "Track your progress", with a Sign in button and "or start
   with Networking essentials". Signed in it shows your progress in one line: problems, warm-ups, your weakest area and
   your path's next step.
2. **Box 1, what is next:** a Concepts row, a Components row and a Practice row, three items each. These are the next
   ones you have not done; signed out, the first ones. A problem you have started comes first, as "Continue solving".
   This week's incident sits under Practice. The rows carry no counts: the bar and the sidebar have them.
3. **Box 2, everything:** every lesson as a card, grouped as the section pages group them, one section at a time
   (Concepts first).

**Removed:** the 3D system and its posters, the Continue block, "Recently completed" and the "Revising?" links. Drills and
decision guides are on the Concepts page. Nothing on Home moves except a hover colour. On phones, each row of box 1 is a
strip you swipe sideways, so the three rows stay short.

### The article as a lesson (same day)

The owner compared one article on fanout.sh, internals.build, Hello Interview and tech.katta.cc, then said "I think we
should follow the fanout.sh layout", and later: "We will create videos, so leave spaces for that in every article page".
Every article (Concepts, Components, Interview guides, Real systems) is now laid out the way fanout.sh lays out a lesson:

1. **A title card:** a back link to the section with the group's name ("‹ Concepts / Core"), the lesson's number
   (`01.04`: the 4th lesson of the section's 1st group), the title and its second line, the summary and the read time.
   A problem's answer keeps its one "Solve it on the canvas" here.
2. **The video's space:** a 16:9 frame labelled "Video · 01.04". Until a lesson has its video, the frame says "The
   video for this lesson is on its way. Everything it will cover is in the text below." To add one, add a line to
   `scripts/videos.js` and the files under `/videos/` (MP4 or WebM, a poster, English captions). The CSP allows media
   from the site itself only. A YouTube or Vimeo embed would need that host in `frame-src` (hosting/routes.json).
3. **The text in a panel.** Inside it, headings are a size smaller than before.
4. **Beside it, "Used in":** the problems that use this concept or component, each opening its canvas. Beside a
   problem's answer the box is "Uses": the concepts and components the answer leans on. "On this page" follows. The
   table is kept by hand in `scripts/used-in.js`, and a unit test checks every slug in it. On narrow screens the box
   comes after the text.
5. **The end:** "Mark complete & next", then Previous / Next cards with their lesson numbers. Share moved to the bar,
   and "All concepts" moved to the bar's lesson list.
6. **A bar fixed to the bottom,** as on fanout.sh. On the left, the section. In the middle, previous, "Core 4/9" and
   next; "Core 4/9" opens the group's lessons, numbered and ticked, with "All concepts" at the end. On the right: Video,
   Share, a tick that marks the lesson done without leaving it, and Next. On phones the bar takes the tab bar's place
   while you read, and keeps previous, the lesson list, next, the tick and Next.
7. **The sidebar lists the section's lessons** under its section's row, only on an article: every lesson, under its
   group's name (Core, Patterns, ...), current lesson lit and done lessons ticked, as fanout.sh lists its modules.
   Round 2 had taken the article lists out of the sidebar; this one comes back on articles only. The list sits in a box
   about 330 px tall that scrolls on its own, opened at the lesson you are on. Owner: "How will the user know to scroll
   the concepts? There should be a small vertical scroll bar." So the box always shows a thin scroll bar, and its top
   and bottom edges fade when there are more lessons above or below. It takes keyboard focus, so arrow keys scroll it.

Phones: the title card now starts below the fixed top bar. Before, the page's breadcrumb showed through it.

**No more 3D story or Story | Text switch.** The owner asked "Why do we have story and text?" and to check the three
sites. None of them has one. fanout.sh's Notes | Code switches to different content: a small code project for the
lesson. internals.build and Hello Interview put their video and their moving diagrams inside the one page. The owner
decided: "Drop the 3D story. It will become too heavy at the client's browser to run everything." An article now draws
no 3D at all: no WebGL, and three.js is never fetched for it. Gone with the story: `figures.js` (the story recipes),
`reading.js` (the switch and its `tk-reading` choice), the stories request (`/v1/stories`, which the API still serves),
the locked page's "Play the story" button and their styles. The landing keeps its own 3D, and the problem canvas keeps
its 3D and 2D.

### Drills and decision guides hidden at launch (same day)

The owner: "Our website has 'Revising? One-minute drills and decision guides (Redis or Kafka? SQL or NoSQL?)'. I don't
think we need this at the very launch of the website. This might distract user first." So a first visit sees lessons
and problems only. Removed:

- the "Revising?" line under the Concepts list;
- "Warming up? One-minute drills" under Problems (the Sandbox sentence stays);
- the drills and decision guides in search: the two places, the "Guides" filter and every guide (search no longer
  fetches `/v1/guides`), and any of them saved in a visitor's recent searches;
- their addresses in `sitemap.xml`; the pages now carry `noindex`, so search engines drop the copies they have.

The pages, their text in the HTML and the API's `/v1/drills` and `/v1/guides` stay, so anyone with an old link still
gets the page. To bring them back, undo these places (`HIDDEN` in `scripts/search.js`, `noindex` in `hosting/switch.mjs`). An end-to-end test checks that Concepts, Problems and search
lead to neither.

## For tech.katta.cc

All four rounds are on tech.katta.cc: round 1 with tech-katta-web PR #35, round 2 with #37, round 3 with #39 and round 4 with #41. The one frame, Home as a course overview and the article as a lesson went there together, on the owner's "Merge and deploy on tech katta" (2026-12-06). There sign-in is optional, so the sign-in card says what signing in adds.
The context repo's 06-PLAN ("From the prototype to tech.katta.cc") records the ports.
