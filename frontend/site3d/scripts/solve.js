// What the canvas has recorded in this browser (frontend/src/progress.js and practice.js), read by the Solve list
// (pages/problems.js): solved and started marks in tk-progress-v1 ("solved:<slug>", "practice:<slug>"), submissions in tk-subs-v1 (the best score, ignoring copied solutions). Nothing here writes to them.
import { drawn, readJson, record } from './solving.js'; // the record itself is solving.js's (shared with Home and the article pages)
export { drawn, readJson, record };
/** the canvas problems of the article list (the interview questions that are not the "Start here" guides) */
export const problemsOf = (list) => list.filter((a) => a.section === 'interview-questions' && a.group !== 'start');
