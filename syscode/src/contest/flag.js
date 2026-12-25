// Why one switch for every door (tab, routes, chunks): contests stay hidden until the owner's go, and they need an API (36-CONTEST-PLAN.md section 7).
// Why the first test: in Node there is no import.meta.env, and the router and the bar are tested there
export const CONTESTS = Boolean(import.meta.env && import.meta.env.VITE_CONTESTS === '1' && import.meta.env.VITE_API_URL)
