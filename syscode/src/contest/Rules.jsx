// Why on the page before Join: nobody should learn a rule from a penalty (36-CONTEST-PLAN.md section 2)
export const Rules = ({ penaltySeconds }) => (
  <>
    <h2 className="ch">Rules</h2>
    <ul className="crules">
      <li>Each problem has an HLD and an LLD. Each gives its points once.</li>
      <li>The LLD opens after you solve that problem's HLD in this contest.</li>
      {/* a late joiner reads these rules: their time does not start when they join */}
      <li>Rank is by points, then time: from the contest's start, even if you join late, to your last Submit that scored. Ties share a rank.</li>
      <li>A wrong Submit adds {penaltySeconds / 60} minutes, only if you solve that half later.</li>
      <li>A Submit's time is when the server receives it. From the end on, it is refused.</li>
      <li>A Submit that is refused, or that our judge cannot finish, costs nothing.</li>
      <li>The problems and solutions are public on this site, so this is about honesty.</li>
    </ul>
  </>
)
