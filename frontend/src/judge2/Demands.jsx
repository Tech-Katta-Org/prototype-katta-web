// Demands: "Every design must also...": what the generic tests ask of every design, hidden ones included, said before the first Submit. The lines come from the
// API (backend/judge2/lld/demands.js, held to its tests there) with the problem's public data. Drawn in the description and on the Submit tab.
export const DemandList = ({ demands }) => (
  <ul data-testid="lld-demands">
    {demands.map((d) => <li key={d.tests[0]}>{d.text}</li>)}
  </ul>
)

// The rule a test checks, or null for a test of this problem's own rules
export const ruleOf = (demands, id) => demands?.find((d) => d.tests.includes(id))?.text ?? null
