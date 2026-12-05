# Dashboard (/home) and You (/me) review

Date: 2026-12-05. Site: prototype.katta.cc. Nothing has been changed yet; this lists what to fix.

Checked signed out on the live prototype, and signed in locally as a new user and as one with some
progress, on desktop (1440px), tablet (768px) and phone (430px).

**What the pages are for.**

- **/home** is where a signed-in learner lands. Its one job is to show the next step and get the
  learner into it.
- **/me** is for the account and settings.

## Must fix

### 1. Too many cards on /home

Signed in, the page stacks nine boxed cards, as well as 11 part chips and a 3D figure:

- the solve card;
- the incident card;
- the progress panel;
- the "Continue · Concept" card;
- five "Everything here" place cards;
- "Recently completed".

Four of them answer the same question, "what next?":

- the solve card;
- "Next recommended" in the progress panel;
- the Continue card;
- the "Next: …" line on each place card.

Every card has the same weight, so nothing reads as the main action.

**Fix:**

- Keep one **Continue** block at the top: the next concept and the next problem, side by side.
- Turn the incident card into one line under that block.
- Fold the progress panel into one row of numbers.
- Make "Everything here" a plain list, not cards. The sidebar and the tab bar already lead to
  these places.
- Aim for at most three boxed blocks on the page.

### 2. Signed in, /home is too long and its next step appears twice

- The page runs about 3 screens on desktop and about 5 on a phone.
- "Design a URL shortener" is in the solve card and again under "Next recommended".
- "Not sure where to start?" repeats a section of the landing page.
- On a phone, the "Continue · Concept 02" card only appears on the third screen.

**Fix:** finding 1 fixes most of this. Also remove "Next recommended" and "Not sure where to start?"
from /home.

### 3. Signed out, /home hides the sign-in

- The sign-in card comes after the solve card, the incident card and the "Revising?" links. That is
  about 825px down on desktop and the third screen on a phone.
- Both cards above it open pages that ask for sign-in, so the first two taps lead straight to a
  sign-in prompt.

**Fix:** signed out, put the sign-in card first, and show the rest of the page under it as a preview
of what is behind it.

### 4. "Clear my progress" is on the dashboard

It sits under "Recently completed", and one tap there wipes progress. /me already has "Clear progress
on this device".

**Fix:** remove it from /home and keep it only on /me, with a confirm step.

## Should fix

### 5. The counts disagree

- /home says "Articles read 0 of 37".
- The sidebar and /me say "Interview guides 0 of 32".
- The sidebar shows "Interview guides 0/32" next to "25 problems".

**Fix:** use one source and one name for every total.

### 6. The "Try it in 2D" floating button shows on the dashboard

On phones it covers the text of the Continue card, just above the tab bar.

**Fix:** show it on the canvas pages only.

### 7. Spacing

- On desktop, the "Revising?" line touches the incident card with no gap, and the lead text sits
  right under it.
- On phones, the 3D figure lands mid-page, between the cards and the text that explains it.

### 8. The part chips need too much explaining

On phones, the 11 chips ("Users 0/1" … "Special stores 0/4") sit under a five-line paragraph.

**Fix:**

- Cut the text to one line: "Tap a part to open its next concept."
- Put the chips next to the 3D figure, or directly under it.

### 9. /me shows things that don't apply

- On phones, /me shows "Keyboard shortcuts". They don't apply there, so hide the section on touch
  devices.
- Signed out, /me shows Appearance and Keyboard shortcuts under the sign-in card. Only the sign-in is
  needed there.

## Nice to have

10. The breadcrumb links (29×19px) and the Privacy and Terms links are smaller than the 44px
    minimum for touch targets on phones.
11. There is a large empty area under the content on desktop /home.
12. The /me title reads "You / Account and look". "Your account" would be clearer.

## What already works

- The account card on /me, with "Sign out" and "Sign out everywhere", is clear.
- The 3D parts figure is a good, distinctive picture of the learner's progress. Keep it, with less
  around it.
