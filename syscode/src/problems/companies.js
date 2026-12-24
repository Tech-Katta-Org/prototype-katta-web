// Why said in both places that name companies: a bare list of names reads like "asked in their interviews", which is not what it means
export const COMPANIES_TITLE = 'Systems of Companies'
export const COMPANIES_NOTE = 'Practice problems based on systems like theirs, with our own numbers. Not questions from their interviews. Not affiliated with any company named here.'

// Why names from the titles: the counts are then true for this list with no extra data
const NAMES = ['Amazon', 'Uber', 'Google', 'Microsoft', 'Airbnb', 'Shopify', 'Instagram', 'Spotify', 'Lyft', 'Zillow', 'Facebook', 'Walmart', 'Instacart', 'PlayStation', 'Apple', 'Wix', 'eBay', 'DoorDash', 'Strava', 'Splitwise', 'GitHub', 'Yelp', 'Datadog', 'TikTok', 'X', 'Reddit', 'Tinder', 'WhatsApp', 'LaunchDarkly', 'AWS', 'Dropbox', 'Cash App', 'Gmail']
// the App Store is Apple's, so it counts under Apple
const ALIASES = { Apple: 'Apple|App Store' }
// built once: the filter asks for every row
const PATTERNS = new Map(NAMES.map((name) => [name, new RegExp(`\\b(${ALIASES[name] ?? name})\\b`)]))

// Why: the address is typed by anyone, so only listed names are accepted
export const isCompany = (name) => PATTERNS.has(name)

export const mentions = (title, name) => PATTERNS.get(name).test(title)

// Why the same matcher as the list: a problem's chips and the list's counts must agree
export const companiesOf = (title) => NAMES.filter((name) => mentions(title, name))

// Why sorted by count: the ones with the most to practise come first
export const companyCounts = (list) =>
  NAMES.map((name) => [name, list.filter((p) => mentions(p.title, name)).length])
    .filter(([, count]) => count)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
