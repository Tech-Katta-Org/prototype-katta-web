// The per-problem switch of the new HLD judge's problem page (22-HLD-JUDGE-PLAN.md H8, H9).
// Why a list in code and not a setting: turning a problem over is a reviewed change with the owner's yes (21 section 13, question 8), and one problem at a time
// keeps every other problem exactly as it is today.

// The slugs that use the new HLD judge. Why only `url-shortener` (H9): it is the one problem with a problems2 folder whose correct drawings all reach Design Accepted from
// the canvas alone (hld-design.test.mjs), and every other problem stays exactly as it is until its own PR adds it here; H11 removes the switch when the old HLD path is off
// for every problem.
export const HLD2_PROBLEMS = Object.freeze(['url-shortener'])

// `?hld2=1` on the page address previews the new page for any problem that has a problems2 folder, without touching the list.
// Why a query and not a menu entry: it is for the owners and for testing, as `?early=1` is for the solution timer; and a bad or missing query reads as off.
export const hld2Preview = (search) => {
  try {
    return new URLSearchParams(search || '').get('hld2') === '1'
  } catch {
    return false
  }
}

// True when this problem page shows the new description. `list` is a parameter so a test can switch a problem on without editing the real list.
export const hld2Enabled = (slug, search, list = HLD2_PROBLEMS) => list.includes(slug) || hld2Preview(search)
