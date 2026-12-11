// Concepts › CAP theorem: the figures for this article (site.json dashboard.groups.concepts, "cap"; ids listed in the API's backend/src/services/content/figs/concepts/cap-theorem.js),
// told through one Uber Eats order: Priya's order 9214 for the last risotto, the link between Virginia and Frankfurt
// dropping at 19:30 and coming back at 19:33 (restaurant 58, Olive & Thyme, is Nadia's; the rider is unnamed).
// Shared drawing parts and conventions are in ../parts.jsx. FIGS maps each figure id to { C, ar, title }.
import{BG,LINE_SOFT,SURFACE_2,SUCCESS,SUCCESS_TINT}from"../../theme/palette.js";import React from"react";import{Bx,Ar,INK,GREY,RED,BLUE,LB,LR,T,Fig,X,OK,Dot,Glow,Show,pace}from"../parts.jsx";

// the steps of a Fig loop (Steps in parts.jsx shows step i during [i/4, 1) of a pace(14) loop)
const D=pace(14);
// a region: a card with its name and one line under it
const Reg=({x,y,w,h,t,s})=><g><rect x={x} y={y} width={w} height={h} rx="9" fill={BG} stroke={GREY}/><T x={x+12} y={y+20} t={t} b/>{s&&<T x={x+12} y={y+34} t={s}/>}</g>;
// the cut link: a dashed red line with a cross on it
const Cut=({x1,x2,y})=><g><line x1={x1} y1={y} x2={x2} y2={y} stroke={RED} strokeDasharray="4 4"/><X x={(x1+x2)/2} y={y} r={8}/></g>;
// a pill (one line, rounded), for chips on a timeline
const Pill=({x,y,w=100,t,c=GREY,fill=BG,dash})=><g><rect x={x} y={y-15} width={w} height="30" rx="7" fill={fill} stroke={c} strokeDasharray={dash?"4 3":undefined}/><text x={x+w/2} y={y+4} textAnchor="middle" className="fb">{t}</text></g>;

// CAP, FIG 1: normal replication between the two regions.
function NormalFig({still,uid=""}){const M=`cn${uid}`;
const slot=x=><rect x={x} y={158} width={210} height={36} rx="7" fill="none" stroke={GREY} strokeDasharray="4 3"/>;
const base=<g><Bx x={60} y={44} w={140} h={34} t="Priya" s="in London"/><Ar x1={130} y1={80} x2={130} y2={106} m={M}/>
<Reg x={10} y={108} w={250} h={100} t="Frankfurt" s="Europe · Priya's app talks here"/><Reg x={380} y={108} w={250} h={100} t="Virginia" s="US East · the home region"/>{slot(30)}{slot(400)}
<Ar x1={264} y1={146} x2={376} y2={146} m={M}/><Ar x1={376} y1={162} x2={264} y2={162} m={M}/><T x={320} y={134} t="~80 ms" a="middle" b/><T x={320} y={180} t="round trip" a="middle"/></g>;
const row=x=><Bx x={x} y={158} w={210} h={36} t="order 9214 · $18.40" c={BLUE} fill={LB}/>;
const s1=<g><Ar x1={130} y1={80} x2={130} y2={106} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={130} x2={130} y={80} y2={106} t0={.03} t1={.1} dur={D}/>}{row(30)}</g>;
const s2=<g><Ar x1={264} y1={146} x2={376} y2={146} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={266} x2={374} y={146} t0={.28} t1={.4} dur={D}/>}<T x={320} y={122} t="copied" a="middle" c={BLUE}/></g>;
const s3=<g>{row(400)}<Glow x={380} y={108} w={250} h={100} t0={.5} t1={.74} dur={D}/></g>;
const s4=<g><OK x={246} y={236}/><T x={260} y={240} t="both copies agree" b c={BLUE}/></g>;
const caps=[["1 · Priya places order 9214 ($18.40); Frankfurt saves it in about 2 ms",BLUE],["2 · Frankfurt copies it to Virginia, an 80 ms round trip away",BLUE],["3 · Virginia saves the copy",BLUE],["4 · both regions hold the same order: the copies agree",BLUE]];
return <Fig still={still} h={256} id={`cnt${uid}`} M={M} caps={caps} title="Normal replication. Priya, a New York customer who is in London, places order 9214 for $18.40. Her app talks to Frankfurt, which saves the order in about 2 milliseconds and copies it to Virginia, the home region, a round trip of about 80 milliseconds away. Virginia saves the copy, and both regions hold the same order."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// CAP, FIG 2: 19:30, the link drops and two writes arrive, one on each side.
function PartitionFig({still,uid=""}){const M=`cq${uid}`;
const slot=(x,s)=><Bx x={x} y={164} w={200} h={40} t="risotto stock" s={s}/>;
const base=<g><Reg x={10} y={114} w={240} h={100} t="Frankfurt" s="Priya's app talks here"/><Reg x={390} y={114} w={240} h={100} t="Virginia" s="the partner service runs here"/>{slot(30,"1 portion left")}{slot(410,"1 portion left")}</g>;
const s1=<g><Cut x1={252} x2={388} y={164}/><T x={320} y={142} t="19:30 · link down" a="middle" c={RED} b/></g>;
const s2=<g><Bx x={60} y={44} w={140} h={40} t="Priya" s="orders the last one"/><Ar x1={130} y1={86} x2={130} y2={112} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={130} x2={130} y={86} y2={112} t0={.28} t1={.36} dur={D}/>}<Bx x={30} y={164} w={200} h={40} t="stock: 0" s="order 9214 · $18.40" c={BLUE} fill={LB}/></g>;
const s3=<g><Bx x={440} y={44} w={140} h={40} t="Nadia's till" s="restaurant 58"/><Ar x1={510} y1={86} x2={510} y2={112} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={510} x2={510} y={86} y2={112} t0={.53} t1={.61} dur={D}/>}<Bx x={410} y={164} w={200} h={40} t="stock: 0" s="sold at the till" c={BLUE} fill={LB}/></g>;
const s4=<g>{!still&&<><Dot x1={256} x2={304} y={164} t0={.76} t1={.86} dur={D}/><Dot x1={384} x2={336} y={164} t0={.78} t1={.88} dur={D}/></>}<T x={320} y={190} t="copies lost" a="middle" c={RED}/><T x={320} y={246} t="slow, or down? From inside, only a timeout tells." a="middle" b/></g>;
const caps=[["1 · 19:30: the link between Frankfurt and Virginia drops",RED],["2 · Priya orders the last portion: Frankfurt sets stock 1 → 0",BLUE],["3 · Nadia sells the same portion at the till: Virginia sets stock 1 → 0",BLUE],["4 · each side's copy never arrives; neither can tell slow from dead",RED]];
return <Fig still={still} h={262} id={`cqt${uid}`} M={M} caps={caps} title="The partition at 19:30 London time. The link between Frankfurt and Virginia drops. Priya orders the last portion of the risotto and Frankfurt sets the stock from 1 to 0. At the same moment Nadia sells the same last portion at her till in restaurant 58, and Virginia, through the partner service, sets the stock from 1 to 0. Each side's copy of its write is lost on the way, and neither side can tell a slow link from a dead one: only a timeout tells."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// CAP, FIG 3: the choice a side faces while the link is down.
function ChoiceFig({still,uid=""}){const M=`cc${uid}`;
const s1=<g><Bx x={10} y={100} w={130} h={40} t="Priya" s="orders the last one"/><Ar x1={142} y1={120} x2={186} y2={120} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={144} x2={184} y={120} t0={.02} t1={.1} dur={D}/>}<Bx x={190} y={96} w={142} h={48} t="Frankfurt" s="can't reach Virginia"/>
<line x1={261} y1={146} x2={261} y2={174} stroke={RED} strokeDasharray="4 4"/><X x={261} y={184} r={8}/><T x={261} y={208} t="link down" a="middle" c={RED}/></g>;
const s2=<g><Ar x1={334} y1={108} x2={386} y2={78} m={M} c={RED}/><Bx x={390} y={46} w={240} h={56} t="refuse: an error" s="the copies still agree" c={RED} fill={LR}/><T x={390} y={120} t="keeps C, gives up A" b/></g>;
const s3=<g><Ar x1={334} y1={132} x2={386} y2={172} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={336} x2={384} y={132} y2={170} t0={.53} t1={.62} dur={D}/>}<Bx x={390} y={146} w={240} h={56} t="accept: order placed" s="the copies now disagree" c={BLUE} fill={LB}/><T x={390} y={220} t="keeps A, gives up C" b c={BLUE}/></g>;
const s4=<g><T x={320} y={250} t="while the link is down, a side keeps one of the two" a="middle" b/></g>;
const caps=[["1 · the link is down and Priya's order reaches Frankfurt",RED],["2 · refuse: she sees an error, but the two copies still agree",RED],["3 · accept: she sees OK, but the copies now disagree",BLUE],["4 · every side that can't reach the other must pick refuse or accept",INK]];
return <Fig still={still} h={266} id={`cct${uid}`} M={M} caps={caps} title="The choice during a partition. With the link to Virginia down, Priya's order reaches Frankfurt. Frankfurt can refuse and return an error, which keeps the copies in agreement (consistency) but gives up answering (availability), or it can accept the order and answer OK, which keeps availability but leaves the copies disagreeing. While the link is down a side keeps one of the two."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// CAP, FIG 4: why "pick two of three" misleads.
function TwoOfThreeFig({still,uid=""}){
const cols=[150,310,470],ws=[150,150,160];
const head=<g>{[["C · consistency","reads see latest write"],["A · availability","requests get answers"],["P · partition","messages get lost"]].map(([t,s],i)=><Bx key={i} x={cols[i]} y={44} w={ws[i]} h={40} t={t} s={s}/>)}</g>;
const up=<g><T x={10} y={124} t="links up" b/><T x={10} y={138} t="almost always"/><Bx x={150} y={110} w={150} h={40} t="yes" s="one copy, in effect" c={BLUE} fill={LB}/><Bx x={310} y={110} w={150} h={40} t="yes" s="every request answered" c={BLUE} fill={LB}/><Bx x={470} y={110} w={160} h={40} t="none" s="nothing to give up"/></g>;
const cut=<g><T x={10} y={196} t="links cut" b/><T x={10} y={210} t="19:30 to 19:33"/><Bx x={150} y={182} w={150} h={40} t="refuse" s="an error, copies agree"/><Bx x={310} y={182} w={150} h={40} t="accept" s="an answer, copies differ"/><Bx x={470} y={182} w={160} h={40} t="it happens to you" s="not a choice" c={RED} fill={LR}/></g>;
const pick=<g><path d="M150 234 v6 h310 v-6" fill="none" stroke={BLUE} strokeWidth="2"/><T x={305} y={256} t="pick one: refuse or accept" a="middle" b c={BLUE}/></g>;
const real=<T x={320} y={284} t="across regions P is not on the menu: the real choice is C or A while cut" a="middle"/>;
const caps=[["1 · \"pick two of three\": consistency, availability, partition tolerance",INK],["2 · with the links up there is nothing to give up: you have C and A",BLUE],["3 · with the links cut, the partition is not your choice: it happens",RED],["4 · what you choose is C or A, while it lasts",BLUE]];
return <Fig still={still} h={298} id={`ctt${uid}`} caps={caps} title="Why pick two of three misleads. Consistency means reads see the latest write, availability means every request gets an answer, and partition means messages get lost. With the links between regions up, nothing has to be given up: a system can have both consistency and availability. When the links are cut, the partition is not a choice but something that happens to you. What you choose, while it lasts, is consistency, by refusing, or availability, by accepting."
base={null} g={[<g key="h">{head}</g>,up,cut,<g key="p">{pick}{real}</g>]} only={[]} last={<g>{head}{up}{cut}{pick}{real}</g>}/>}

// CAP, FIG 5: only a majority may keep writing.
function MajorityFig({still,uid=""}){const M=`cm${uid}`;
const vot=(x,t,s,c=GREY,fill=BG)=><Bx key={t+c} x={x} y={64} w={140} h={44} t={t} s={s} c={c} fill={fill}/>;
const base=<g>{vot(10,"Frankfurt","1 vote")}{vot(250,"Virginia","1 vote")}{vot(490,"Mumbai","1 vote · tie-breaker")}<line x1={152} y1={86} x2={248} y2={86} stroke={GREY}/><line x1={392} y1={86} x2={488} y2={86} stroke={GREY}/>
<Bx x={10} y={200} w={210} h={44} t="Priya · London" s="orders the last portion"/></g>;
const s1=<g><T x={320} y={150} t="three voters: more than half is 2 of 3" a="middle"/></g>;
const s2=<g><line x1={200} y1={52} x2={200} y2={122} stroke={RED} strokeDasharray="4 4"/><X x={200} y={86} r={8}/><T x={200} y={44} t="19:30 · cut" a="middle" c={RED} b/></g>;
const s3=<g>{vot(250,"Virginia","1 vote",BLUE,LB)}{vot(490,"Mumbai","1 vote · tie-breaker",BLUE,LB)}<Ar x1={392} y1={86} x2={487} y2={86} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={394} x2={486} y={86} t0={.53} t1={.64} dur={D}/>}<Glow x={250} y={64} w={380} h={44} t0={.5} t1={.74} dur={D}/><T x={440} y={132} t="2 of 3: a majority, keeps writing" a="middle" b c={BLUE}/></g>;
const s4=<g><Ar x1={30} y1={198} x2={30} y2={112} m={M}/><Ar x1={130} y1={112} x2={130} y2={198} m={M} c={RED}/><Bx x={10} y={200} w={210} h={44} t="Can't place your order" s="try again in a moment" c={RED} fill={LR}/><T x={150} y={150} t="1 of 3: no majority" b c={RED}/><T x={150} y={166} t="so it refuses writes"/><T x={250} y={226} t="a leader needs more than half of all voters"/><T x={250} y={242} t="two regions can't make one: add Mumbai"/></g>;
const caps=[["1 · three voters, one vote each: a majority is any 2 of the 3",INK],["2 · at 19:30 the link to Frankfurt is cut",RED],["3 · Virginia and Mumbai are 2 of 3: they elect a leader and keep writing",BLUE],["4 · Frankfurt is 1 of 3: it refuses, and Priya sees an error",RED]];
return <Fig still={still} h={262} id={`cmt${uid}`} M={M} caps={caps} title="Only a majority may write. Three voters, Frankfurt, Virginia and Mumbai, one vote each, so a majority is any two. At 19:30 the link to Frankfurt is cut. Virginia and Mumbai are two of three, so they elect a leader and keep accepting writes. Frankfurt is one of three, so it refuses writes, and Priya sees the message: can't place your order right now, try again. Two regions alone could never form a majority, so a third voter, Mumbai, is added."
base={base} g={[s1,s2,s3,s4]} only={[0]} last={<g>{s2}{s3}{s4}</g>}/>}

// CAP, FIG 6: split brain, and how a term number stops the old leader.
function SplitBrainFig({still,uid=""}){const M=`cs${uid}`;
const base=<g><Bx x={10} y={44} w={240} h={50} t="Frankfurt · old leader" s="term 4 · cut off from the rest"/><Bx x={190} y={186} w={260} h={50} t="stock record" s="highest term seen: 4" fill={SURFACE_2}/></g>;
const s1=<g><line x1={320} y1={44} x2={320} y2={150} stroke={RED} strokeDasharray="4 4"/><X x={320} y={70} r={8}/><T x={320} y={164} t="19:30 · cut" a="middle" c={RED} b/></g>;
const s2=<g><Bx x={390} y={44} w={240} h={50} t="Virginia · new leader" s="term 5 · elected by 2 of 3" c={BLUE} fill={LB}/><Ar x1={510} y1={96} x2={400} y2={184} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={508} x2={404} y={98} y2={182} t0={.27} t1={.4} dur={D}/>}<T x={456} y={148} t="set stock 0 · term 5"/><Bx x={190} y={186} w={260} h={50} t="stock record" s="highest term seen: 5" c={BLUE} fill={LB}/></g>;
const s3=<g><Ar x1={130} y1={96} x2={238} y2={184} m={M}/>{!still&&<Dot x1={132} x2={236} y={98} y2={182} t0={.53} t1={.66} dur={D}/>}<T x={14} y={150} t="set stock 0 · term 4"/></g>;
const s4=<g><X x={206} y={166} r={9}/><T x={10} y={214} t="rejected: term 4 is" c={RED} b/><T x={10} y={230} t="older than term 5" c={RED} b/><T x={320} y={262} t="a fencing number lets storage turn a stale leader away" a="middle"/></g>;
const caps=[["1 · Frankfurt led in term 4; the cut leaves it believing it still does",RED],["2 · the other two elect Virginia, term 5; storage now expects term 5",BLUE],["3 · the old leader writes, tagged with its own term: 4",INK],["4 · storage has seen term 5, so it rejects the write: no split brain",RED]];
return <Fig still={still} h={276} id={`cst${uid}`} M={M} caps={caps} title="Split brain and fencing. Frankfurt was the leader in term 4. After the cut, Virginia and Mumbai elect Virginia leader in term 5, and the stock record's storage notes that the highest term it has seen is 5. The old leader in Frankfurt, still believing it leads, writes set stock 0 tagged with term 4. Storage rejects it because 4 is older than 5, so two leaders never both get their writes through."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// CAP, FIG 7: both sides accept; one portion, two buyers.
function DivergeFig({still,uid=""}){const M=`cd${uid}`;
const slot=(x,s)=><Bx x={x} y={164} w={200} h={40} t="risotto stock" s={s}/>;
const base=<g><Reg x={10} y={114} w={240} h={100} t="Frankfurt" s="Priya's app talks here"/><Reg x={390} y={114} w={240} h={100} t="Virginia" s="the till syncs here"/>{slot(30,"1 portion left")}{slot(410,"1 portion left")}</g>;
const s1=<g><Cut x1={252} x2={388} y={164}/><T x={320} y={142} t="19:30 · link down" a="middle" c={RED} b/></g>;
const s2=<g><Bx x={60} y={44} w={140} h={40} t="Priya" s="orders the last one"/><Ar x1={130} y1={86} x2={130} y2={112} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={130} x2={130} y={86} y2={112} t0={.28} t1={.36} dur={D}/>}<Bx x={30} y={164} w={200} h={40} t="stock: 0" s="sold to Priya · order 9214" c={BLUE} fill={LB}/></g>;
const s3=<g><Bx x={440} y={44} w={140} h={40} t="Nadia's till" s="a walk-in diner"/><Ar x1={510} y1={86} x2={510} y2={112} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={510} x2={510} y={86} y2={112} t0={.53} t1={.61} dur={D}/>}<Bx x={410} y={164} w={200} h={40} t="stock: 0" s="sold at the till" c={BLUE} fill={LB}/></g>;
const s4=<g><T x={320} y={244} t="one portion, two buyers" a="middle" b c={RED}/><T x={320} y={262} t="Frankfurt says it went to Priya; Virginia says the till" a="middle"/></g>;
const caps=[["1 · 19:30: the link is cut, but both sides keep accepting writes",RED],["2 · Frankfurt: Priya orders the last risotto, $18.40; stock 1 → 0, OK",BLUE],["3 · Virginia: Nadia sells the same portion at the till; stock 1 → 0, OK",BLUE],["4 · both said yes: the copies disagree, and one buyer will be disappointed",RED]];
return <Fig still={still} h={274} id={`cdt${uid}`} M={M} caps={caps} title="Both sides accept. With the link cut at 19:30, Frankfurt accepts Priya's order 9214 for $18.40 and sets the risotto stock from 1 to 0. Virginia accepts Nadia's walk-in diner at the till and also sets the stock from 1 to 0. Both answered yes, so the last portion has been sold twice: Frankfurt's copy says it went to Priya, Virginia's says it went to the till."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// CAP, FIG 8: three ways to merge two writes.
function MergeFig({still,uid=""}){const M=`cg${uid}`;
const xs=[10,220,430];
const ins=(x,a,as,b,bs)=><g><Bx x={x} y={76} w={200} h={40} t={a} s={as}/><Bx x={x} y={122} w={200} h={40} t={b} s={bs}/><Ar x1={x+100} y1={164} x2={x+100} y2={186} m={M}/></g>;
const hd=(x,t,s)=><g><T x={x} y={50} t={t} b/><T x={x} y={64} t={s}/></g>;
const s1=<g>{hd(xs[0],"last writer wins","the newer clock wins")}{ins(xs[0],"Frankfurt: Priya's order","19:30:02 by its clock","Virginia: till sale","19:30:03 by its clock")}<Bx x={xs[0]} y={188} w={200} h={44} t="the till sale stays" s="Priya's order is dropped" c={RED} fill={LR}/><T x={xs[0]} y={252} t="a write is lost, silently," c={RED}/><T x={xs[0]} y={266} t="and clocks drift apart" c={RED}/></g>;
const s2=<g>{hd(xs[1],"keep both versions","let the app merge them")}{ins(xs[1],"Frankfurt: Priya's order","19:30:02 by its clock","Virginia: till sale","19:30:03 by its clock")}<Bx x={xs[1]} y={188} w={200} h={44} t="both are kept" s="the app decides later" c={BLUE} fill={LB}/><T x={xs[1]} y={252} t="nothing is lost; the app must" c={BLUE}/><T x={xs[1]} y={266} t="write the merge, as Dynamo did" c={BLUE}/></g>;
const s3=<g>{hd(xs[2],"merge by type","a status only moves forward")}{ins(xs[2],"Frankfurt: preparing","order 9214 status","Virginia: placed","order 9214 status")}<Bx x={xs[2]} y={188} w={200} h={44} t="preparing" s="the furthest state wins" c={BLUE} fill={LB}/>
<g>{["placed","preparing","picked up"].map((t,i)=><g key={t}><rect x={xs[2]+i*68} y={240} width={64} height={24} rx="6" fill={i===1?LB:BG} stroke={i===1?BLUE:GREY} strokeWidth={i===1?1.5:undefined}/><text x={xs[2]+i*68+32} y={256} textAnchor="middle" className="fb">{t}</text></g>)}</g></g>;
const s4=<T x={320} y={296} t="choose the rule for each field before the cut happens" a="middle" b/>;
const caps=[["1 · last writer wins: the later clock keeps its write, the other is dropped",RED],["2 · keep both versions and let the application merge them",BLUE],["3 · merge by type: an order status only moves forward, so take the furthest",BLUE],["4 · each field gets its own rule, chosen in advance",INK]];
return <Fig still={still} h={308} id={`cgt${uid}`} M={M} caps={caps} title="Three ways to merge two writes made on either side of a cut. Last writer wins keeps the write with the later clock and drops the other, so Priya's order at 19:30:02 is lost to the till sale at 19:30:03, and clocks drift. Keeping both versions loses nothing but leaves the application to merge them, as Amazon's Dynamo did with shopping carts. Merging by type uses a data type that merges itself: an order status only moves forward, placed then preparing then picked up, so preparing beats placed. Choose the rule for each field before the cut."
base={null} g={[s1,s2,s3,s4]} only={[]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// CAP, FIG 9: Uber Eats' data, sorted into refuse and accept.
function PerFeatureFig({still,uid=""}){
const L=[["Payment · $18.40","charged exactly once"],["Last portion of stock","never sold twice"],["Account balance","never wrong"]];
const R=[["Menu and photos","a stale menu is harmless"],["Order status","catches up in seconds"],["Ratings","a minute late is fine"],["Rider location","the rider's pin, seconds old"]];
const s1=<g><T x={10} y={52} t="REFUSE · consistent" b/><T x={10} y={66} t="a wrong answer costs more than an error"/>{L.map(([t,s],i)=><Bx key={t} x={10} y={76+i*48} w={300} h={40} t={t} s={s} fill={SURFACE_2}/>)}</g>;
const s2=<T x={10} y={282} t="in a cut the user sees: “try again”" c={RED}/>;
const s3=<g><T x={330} y={52} t="ACCEPT · available" b c={BLUE}/><T x={330} y={66} t="a late answer costs less than an error"/>{R.map(([t,s],i)=><Bx key={t} x={330} y={76+i*48} w={300} h={40} t={t} s={s} c={BLUE} fill={LB}/>)}</g>;
const s4=<g><T x={330} y={282} t="in a cut the user sees: this copy's answer" c={BLUE}/><T x={320} y={308} t="decide per feature, not per system" a="middle" b/></g>;
const caps=[["1 · refuse: money, the last units of stock, a balance: never wrong",INK],["2 · the price: a user in the cut region sees “try again”",RED],["3 · accept: menus, status, ratings, rider location: a little late is fine",BLUE],["4 · so Uber Eats decides feature by feature, not once for the whole system",BLUE]];
return <Fig still={still} h={322} id={`cft${uid}`} caps={caps} title="Uber Eats' data sorted into refuse and accept. Refuse, which is consistent: taking the payment of $18.40, which must be charged exactly once, the last portion of stock, which must never be sold twice, and an account balance, which must never be wrong; during a cut the user sees try again. Accept, which is available: menus and photos, order status, ratings, and the rider's location, which the rider's app updates; a slightly old answer is fine. Uber Eats decides per feature, not per system."
base={null} g={[s1,s2,s3,s4]} only={[]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// CAP, FIG 10: stock escrow, 10 portions split 6 + 4.
function EscrowFig({still,uid=""}){
const tok=(x,y,sold)=><rect key={x+"-"+y+sold} x={x} y={y} width="22" height="22" rx="5" fill={sold?BG:BLUE} stroke={sold?GREY:BLUE} strokeDasharray={sold?"3 2":undefined}/>;
const row=(x0,y,n,from=0)=>Array.from({length:n},(_,i)=>tok(x0+(from+i)*28,y,false));
const base=<g><Reg x={10} y={104} w={300} h={124} t="Virginia" s="the home region"/><Reg x={330} y={104} w={300} h={124} t="Frankfurt" s="Priya's region"/></g>;
const s1=<g><T x={320} y={50} t="restaurant 58 · 18:00 · 10 portions in stock" a="middle" b/>{row(183,62,10)}</g>;
const s2=<g><T x={298} y={122} t="gets 6" a="end" b c={BLUE}/><T x={618} y={122} t="gets 4" a="end" b c={BLUE}/>{row(26,154,6)}{row(346,154,4)}<T x={320} y={248} t="each region sells its own share, without asking the other" a="middle"/></g>;
const s3=<g>{[0,1,2].map(i=>tok(26+i*28,154,true))}{[0,1,2,3].map(i=>tok(346+i*28,154,true))}<T x={26} y={194} t="3 sold · 3 left"/><T x={346} y={194} t="4 sold, one is order 9214"/></g>;
const s4=<g><T x={346} y={212} t="next order: sold out here" c={RED}/><OK x={236} y={272} c={SUCCESS}/><T x={250} y={276} t="7 sold of 10: never oversold" b c={SUCCESS}/><T x={320} y={296} t="the cost: Frankfurt turns an order away while Virginia holds 3" a="middle" c={RED}/></g>;
const caps=[["1 · 18:00: restaurant 58 has 10 portions of the day's special",INK],["2 · Uber Eats gives 6 to Virginia and 4 to Frankfurt, once, before any cut",BLUE],["3 · 19:30, cut: each side sells from its own share; none is oversold",BLUE],["4 · no conversation needed, but unused stock can sit in the wrong region",SUCCESS]];
return <Fig still={still} h={308} id={`cet${uid}`} caps={caps} c={SUCCESS} title="Stock escrow. At 18:00 restaurant 58 has 10 portions of the day's special. Uber Eats gives 6 to Virginia and 4 to Frankfurt before any cut. During the partition each region sells only from its own share without asking the other: Frankfurt sells its 4, one of them Priya's order 9214, and Virginia sells 3 and keeps 3. Nothing is oversold, 7 sold of 10, at a cost: the next Frankfurt order is turned away as sold out while Virginia still holds 3."
base={base} g={[s1,s2,s3,s4]} only={[0]} last={<g>{s2}{s3}{s4}</g>}/>}

// CAP, FIG 11: the price when nothing is broken (PACELC): wait for the copy, or answer at once.
function PacelcFig({still,uid=""}){const x=t=>150+t*5.6;
const base=<g>{[0,20,40,60,80].map(t=><g key={t}><line x1={x(t)} y1={96} x2={x(t)} y2={248} stroke={LINE_SOFT}/><T x={x(t)} y={266} t={t===80?"80 ms":String(t)} a="middle"/></g>)}<line x1={150} y1={250} x2={x(84)} y2={250} stroke={GREY}/></g>;
const s1=<g><T x={10} y={50} t="A · wait for Virginia before saying OK" b/><T x={150} y={78} t="write in Frankfurt ~2 ms" c={BLUE}/><rect x={x(0)} y={84} width={x(2)-x(0)} height="22" fill={BLUE} stroke={BLUE}/><rect x={x(2)} y={84} width={x(82)-x(2)} height="22" fill={LR} stroke={RED}/><T x={(x(2)+x(82))/2} y={99} t="waiting for the copy to reach Virginia and come back" a="middle" c={RED}/>{!still&&<Dot x1={x(0)} x2={x(82)} y={95} t0={.03} t1={.22} dur={D}/>}</g>;
const s2=<g><line x1={x(82)} y1={78} x2={x(82)} y2={114} stroke={INK} strokeWidth="2"/><T x={x(82)} y={130} t="OK to Priya at ~82 ms" a="end" b/></g>;
const s3=<g><T x={10} y={160} t="B · say OK at once, copy afterwards" b/><T x={150} y={186} t="OK to Priya at ~2 ms" b c={BLUE}/><rect x={x(0)} y={192} width={x(2)-x(0)} height="22" fill={BLUE} stroke={BLUE}/><rect x={x(2)} y={192} width={x(42)-x(2)} height="22" fill={SURFACE_2} stroke={GREY}/><T x={(x(2)+x(42))/2} y={207} t="the copy travels to Virginia" a="middle"/>{!still&&<Dot x1={x(0)} x2={x(42)} y={203} t0={.53} t1={.7} dur={D}/>}</g>;
const s4=<g><path d={`M${x(2)} 222 v6 H${x(42)} v-6`} fill="none" stroke={RED} strokeWidth="2"/><T x={(x(2)+x(42))/2} y={244} t="Virginia may still read the old value" a="middle" c={RED}/></g>;
const caps=[["1 · A: the write must reach Virginia before Priya hears OK",INK],["2 · every write pays a round trip, about 80 ms, all day long",RED],["3 · B: answer at once, copy afterwards: Priya waits about 2 ms",BLUE],["4 · the price: for a moment Virginia can still read the old value",RED]];
return <Fig still={still} h={284} id={`cpt${uid}`} caps={caps} title="The price when nothing is broken. Priya's order is written in Frankfurt and copied to Virginia, two ways. A: wait for Virginia to confirm the copy before answering OK. The write itself takes about 2 milliseconds, then the copy makes an 80 millisecond round trip, so Priya hears OK at about 82 milliseconds, on every write. B: answer OK at once, after about 2 milliseconds, and copy afterwards. For a short window, while the copy travels, a reader in Virginia can still see the old value."
base={base} g={[s1,s2,s3,s4]} only={[]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// CAP, FIG 12: what a user can be promised, between strong and eventual.
function LevelsFig({still,uid=""}){const M=`cl${uid}`;const xs=[190,300,410,520];
const lab=(y,t,s)=><g><T x={10} y={y-2} t={t} b/><T x={10} y={y+12} t={s}/></g>;
const s1=<g>{lab(88,"read-your-writes","Priya sees her own order")}<Pill x={xs[0]} y={86} t="places 9214"/><Pill x={xs[1]} y={86} t="sees 9214" c={BLUE} fill={LB}/><T x={xs[2]} y={90} t="never “no such order”" c={RED}/></g>;
const s2=<g>{lab(158,"monotonic reads","status never goes back")}<Pill x={xs[0]} y={156} t="placed"/><Pill x={xs[1]} y={156} t="preparing" c={BLUE} fill={LB}/><Pill x={xs[2]} y={156} t="preparing" c={BLUE} fill={LB}/><T x={xs[3]} y={160} t="never placed again" c={RED}/></g>;
const s3=<g>{lab(228,"eventual","another reader, later")}<Pill x={xs[0]} y={226} t="no 9214" dash/><Pill x={xs[1]} y={226} t="no 9214" dash/><Pill x={xs[2]} y={226} t="9214 placed" c={BLUE} fill={LB}/><T x={xs[3]} y={230} t="the copies agree" c={BLUE}/></g>;
const s4=<g><T x={320} y={268} t="most screens need read-your-writes, not strong" a="middle" b/><T x={320} y={286} t="send Priya's reads to Frankfurt, where she wrote; strong (linearisable) makes every read pay a round trip" a="middle"/></g>;
const base=<g><Ar x1={190} y1={50} x2={626} y2={50} m={M}/><T x={190} y={44} t="time"/></g>;
const caps=[["1 · read-your-writes: Priya always sees the order she just placed",BLUE],["2 · monotonic reads: her order's status never moves backwards on her screen",BLUE],["3 · eventual: another reader may see the old state first, then catches up",INK],["4 · strong is the dearest level; most features need much less",INK]];
return <Fig still={still} h={298} id={`clt${uid}`} M={M} caps={caps} title="Levels between strong and eventual consistency, on Priya's screen over time. Read-your-writes: after placing order 9214 she sees it, never no such order. Monotonic reads: the status moves from placed to preparing and never back to placed. Eventual: another reader may see no order 9214 for a while and then sees it placed once the copies agree. Most screens need only read-your-writes: send Priya's reads to Frankfurt, where she wrote. Strong, or linearisable, makes every read pay a round trip."
base={base} g={[s1,s2,s3,s4]} only={[]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// CAP, FIG 13: quorums, N = 3, W = 2, R = 2.
function QuorumFig({still,uid=""}){const M=`cu${uid}`;const xs=[10,240,470];
const cp=(i,t,s,c=GREY,fill=BG)=><Bx key={t+s+c} x={xs[i]} y={80} w={160} h={56} t={t} s={s} c={c} fill={fill}/>;
const base=<g>{cp(0,"Virginia","stock 1")}{cp(1,"Frankfurt","stock 1")}{cp(2,"Mumbai","stock 1")}</g>;
const s1=<T x={320} y={48} t="N = 3 copies" a="middle" b/>;
const s2=<g><path d="M10 68 v-8 H400 v8" fill="none" stroke={BLUE} strokeWidth="2"/><T x={205} y={52} t="write to W = 2 copies" a="middle" b c={BLUE}/>{cp(0,"Virginia","stock 0",BLUE,LB)}{cp(1,"Frankfurt","stock 0",BLUE,LB)}<Bx x={470} y={80} w={160} h={56} t="Mumbai" s="stock 1 · catching up"/></g>;
const s3=<g><path d="M240 148 v8 H630 v-8" fill="none" stroke={INK} strokeWidth="2"/><T x={435} y={172} t="read from R = 2 copies" a="middle" b/>{!still&&<><Dot x1={320} x2={320} y={156} y2={140} t0={.53} t1={.6} dur={D}/><Dot x1={550} x2={550} y={156} y2={140} t0={.54} t1={.61} dur={D}/></>}<Bx x={240} y={190} w={160} h={30} t="answers: stock 0" c={BLUE} fill={LB}/><Bx x={470} y={190} w={160} h={30} t="answers: stock 1"/></g>;
const s4=<g><Glow x={240} y={80} w={160} h={56} t0={.78} t1={.98} dur={D}/><T x={320} y={248} t="the read returns the newest answer: stock 0" a="middle" b c={BLUE}/><T x={320} y={266} t="2 + 2 > 3, so a read set always shares a copy with the write set" a="middle"/></g>;
const caps=[["1 · three copies of restaurant 58's stock, all saying 1 portion left",INK],["2 · a write is done when W = 2 copies have it; the third catches up",BLUE],["3 · a read asks R = 2 copies: Frankfurt and Mumbai disagree",INK],["4 · the overlap, Frankfurt, has the latest write: the read sees it",BLUE]];
return <Fig still={still} h={280} id={`cut${uid}`} M={M} caps={caps} title="Quorums with N = 3 copies, W = 2 and R = 2. Three copies in Virginia, Frankfurt and Mumbai all hold stock 1. A write is acknowledged once two copies, Virginia and Frankfurt, hold stock 0, while Mumbai catches up. A read asks two copies, Frankfurt and Mumbai: Frankfurt answers stock 0 and Mumbai the older stock 1. The read set and the write set always overlap in at least one copy, because 2 + 2 is more than 3, so the read returns the newest answer, stock 0."
base={base} g={[s1,s2,s3,s4]} only={[0]} last={<g>{s2}{s3}{s4}</g>}/>}

// CAP, FIG 14: 19:33, the link is back and the copies are reconciled.
function RecoveryFig({still,uid=""}){const M=`cr${uid}`;
const base=<g><Reg x={10} y={46} w={200} h={104} t="Frankfurt" s="Priya's side"/><Reg x={430} y={46} w={200} h={104} t="Virginia" s="Nadia's side"/><Bx x={26} y={96} w={168} h={40} t="order 9214" s="$18.40 · stock 1 → 0"/><Bx x={446} y={96} w={168} h={40} t="till sale" s="risotto · stock 1 → 0"/></g>;
const s1=<g><line x1={212} y1={98} x2={428} y2={98} stroke={BLUE} strokeWidth="2"/><T x={320} y={84} t="19:33 · link back" a="middle" b c={BLUE}/><T x={320} y={116} t="down since 19:30" a="middle" c={RED}/></g>;
const s2=<g><Ar x1={212} y1={70} x2={428} y2={70} m={M} c={BLUE} w={2}/><Ar x1={428} y1={130} x2={212} y2={130} m={M} c={BLUE} w={2}/>{!still&&<><Dot x1={214} x2={426} y={70} t0={.28} t1={.4} dur={D}/><Dot x1={426} x2={214} y={130} t0={.3} t1={.42} dur={D}/></>}<T x={320} y={168} t="each side sends the writes the other missed" a="middle"/></g>;
const s3=<g><Bx x={120} y={176} w={400} h={44} t="the stock merge is silent: both wrote 0" s="the order records show 2 confirmed orders for 1 portion" c={RED} fill={LR}/><Ar x1={110} y1={152} x2={210} y2={174} m={M}/><Ar x1={530} y1={152} x2={430} y2={174} m={M}/></g>;
const s4=<g><Ar x1={260} y1={222} x2={150} y2={246} m={M}/><Ar x1={380} y1={222} x2={490} y2={246} m={M}/><Bx x={10} y={248} w={260} h={44} t="the till sale stands" s="the rule agreed in advance"/><Bx x={370} y={248} w={260} h={44} t="Priya's order 9214: $18.40 back" s="plus a voucher and an apology" c={SUCCESS} fill={SUCCESS_TINT}/><OK x={296} y={316} c={SUCCESS}/><T x={310} y={320} t="both copies agree, and the cut is on record" b c={SUCCESS}/></g>;
const caps=[["1 · 19:33: the link is back and both sides notice",BLUE],["2 · they exchange the writes each side missed",BLUE],["3 · stock merges silently; the order records show 2 orders for 1 portion",RED],["4 · rule agreed in advance: till sale stands, Priya refunded, cut recorded",SUCCESS]];
return <Fig still={still} h={336} id={`crt${uid}`} M={M} caps={caps} c={SUCCESS} title="Recovery at 19:33. The link comes back. Frankfurt and Virginia exchange the writes each missed: order 9214 for $18.40 and the till sale. The stock merge is silent: both sides wrote stock 0, so the copies agree and show no conflict. The order records, though, hold two confirmed orders for one portion, and no rule can merge that. The rule agreed in advance says the till sale stands, so Priya's order 9214 is cancelled and her $18.40 is refunded with a voucher and an apology. The incident is recorded, and both copies agree again."
base={base} g={[s1,s2,s3,s4]} only={[1]} last={<g>{s1}{s3}{s4}</g>}/>}

export const FIGS={
"cap-normal":{C:NormalFig,ar:640/256,title:()=>"ONE ORDER, COPIED TO TWO REGIONS"},
"cap-partition":{C:PartitionFig,ar:640/262,title:()=>"19:30: THE LINK DROPS, TWO WRITES ARRIVE"},
"cap-choice":{C:ChoiceFig,ar:640/266,title:()=>"EACH SIDE MUST REFUSE OR ACCEPT"},
"cap-two-of-three":{C:TwoOfThreeFig,ar:640/298,title:()=>"WHY \"PICK TWO\" MISLEADS"},
"cap-majority":{C:MajorityFig,ar:640/262,title:()=>"ONLY A MAJORITY MAY WRITE"},
"cap-split-brain":{C:SplitBrainFig,ar:640/276,title:()=>"TWO LEADERS, ONE FENCING NUMBER"},
"cap-diverge":{C:DivergeFig,ar:640/274,title:()=>"ONE PORTION, TWO BUYERS"},
"cap-merge":{C:MergeFig,ar:640/308,title:()=>"THREE WAYS TO MERGE TWO TRUTHS"},
"cap-per-feature":{C:PerFeatureFig,ar:640/322,title:()=>"REFUSE OR ACCEPT, FEATURE BY FEATURE"},
"cap-escrow":{C:EscrowFig,ar:640/308,title:()=>"ESCROW: EACH REGION SELLS ITS OWN SHARE"},
"cap-pacelc":{C:PacelcFig,ar:640/284,title:()=>"THE PRICE WHEN NOTHING IS BROKEN"},
"cap-levels":{C:LevelsFig,ar:640/298,title:()=>"WHAT PRIYA'S SCREEN CAN PROMISE"},
"cap-quorum":{C:QuorumFig,ar:640/280,title:()=>"N = 3, W = 2, R = 2: THE SETS OVERLAP"},
"cap-recovery":{C:RecoveryFig,ar:640/336,title:()=>"19:33: THE LINK COMES BACK"},
};
