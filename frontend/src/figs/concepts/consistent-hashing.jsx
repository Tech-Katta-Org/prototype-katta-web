// Concepts › Consistent hashing: the figures for this article (site.json dashboard.groups.concepts; ids listed in the API's backend/src/services/content/figs/concepts/consistent-hashing.js),
// told through one Uber Eats dinner rush: the Redis tier in Virginia (nodes A–D, 40 million keys) gets a fifth node, E, at 17:00,
// before the 18:00 promo peak; Priya's order:9101 and the menu:42 of Casa Verde (restaurant 42) are the keys we follow.
// Ring positions run 0–99 clockwise from the top (real rings run 0 to 2³² − 1). Shared drawing parts and conventions are in ../parts.jsx.
// FIGS maps each figure id to { C, ar, title }. Figures with `Fig` are four-step loops; ch-playground has state and is not a loop.
import{BG,CAT_AMBER,CAT_PINK,CAT_TEAL,CAT_VIOLET,LINE,ON_ACCENT,SUCCESS,SUCCESS_TINT,SURFACE,SURFACE_2}from"../../theme/palette.js";import React from"react";import{Bx,Ar,INK,GREY,RED,BLUE,LB,LR,T,Fig,X,OK,Dot,Glow,Line,pace}from"../parts.jsx";

const D=pace(14);
const NODES="ABCDE";

// ---- ring helpers: position p runs 0..99 clockwise from the top ----
const pt=(cx,cy,r,p)=>{const a=p/100*2*Math.PI-Math.PI/2;return[cx+r*Math.cos(a),cy+r*Math.sin(a)]};
const Ring=({cx,cy,r})=><circle cx={cx} cy={cy} r={r} fill="none" stroke={GREY} strokeWidth="1.5"/>;
// an arc from p1 clockwise to p2 (wrapping past 99 to 0)
const Arc=({cx,cy,r,p1,p2,c=BLUE,w=6,o=.6,dash})=>{const q=p2<=p1?p2+100:p2,[x1,y1]=pt(cx,cy,r,p1),[x2,y2]=pt(cx,cy,r,q);return <path d={`M${x1} ${y1}A${r} ${r} 0 ${q-p1>50?1:0} 1 ${x2} ${y2}`} fill="none" stroke={c} strokeWidth={w} strokeOpacity={o} strokeDasharray={dash?"4 3":undefined}/>};
// a node on the ring: a circle with its letter
const Nd=({cx,cy,r,p,t,c=INK,fill=BG,nr=12})=>{const[x,y]=pt(cx,cy,r,p);return <g><circle cx={x} cy={y} r={nr} fill={fill} stroke={c} strokeWidth="1.5"/><text x={x} y={y+4} textAnchor="middle" className="fb" style={{fill:c}}>{t}</text></g>};
// a hash position written outside the ring
const Pl=({cx,cy,r,p,t,d=30})=>{const[x,y]=pt(cx,cy,r+d,p);return <text x={x} y={y+3} textAnchor="middle" className="fl">{t}</text>};
// a key: a dot on the ring and its name just inside it
const Ky=({cx,cy,r,p,t,c=INK})=>{const[x,y]=pt(cx,cy,r,p),[lx,ly]=pt(cx,cy,r-16,p);return <g><circle cx={x} cy={y} r="5" fill={c}/>{t&&<text x={lx} y={ly+3} textAnchor={p>50?"start":"end"} className="fl" style={{fill:INK}}>{t}</text>}</g>};
const Xs=({cx,cy,r,p,c=RED,d=17})=>{const[x,y]=pt(cx,cy,r,p);return <X x={x+d} y={y-d+2} c={c} r={5}/>};
// a load row: the node's letter, a bar `v` million keys long, the number after it
const Bar=({x,y,v,sc=10,c=GREY,fill=SURFACE_2,lab,w})=>{const bw=Math.max(2,w??v*sc);return <g><rect x={x} y={y} width={bw} height="16" rx="3" fill={fill} stroke={c}/><text x={x+bw+6} y={y+12} className="fl">{lab??`${Math.round(v)} M`}</text></g>};
const Lt=({x,y,t,c})=><text x={x} y={y+12} className="fb" style={c?{fill:c}:undefined}>{t}</text>;

// ---- FIG 1 (section 1): the cache tier in front of the database ----
function TierFig({still,uid=""}){const M=`ct${uid}`,ny=i=>52+i*44;
const node=(i,c=GREY,fill=BG,s="10 M keys")=><Bx key={`${i}${c}`} x={250} y={ny(i)} w={140} h={34} t={`Redis node ${"ABCD"[i]}`} s={s} c={c} fill={fill}/>;
const base=<g><T x={320} y={42} t="Redis tier · Virginia" a="middle"/>{[0,1,2,3].map(i=>node(i))}<Bx x={10} y={118} w={150} h={44} t="App servers" s="menus, order status"/><Bx x={496} y={118} w={134} h={44} t="Database" s="limit ~20,000/s"/></g>;
const s1=<g>{[0,1,2,3].map(i=><Ar key={i} x1={162} y1={140} x2={248} y2={ny(i)+17} m={M}/>)}
{[0,1,2,3].map(i=><Line key={i} x1={390} y1={ny(i)+17} x2={418} y2={ny(i)+17} dash/>)}<Line x1={418} y1={69} x2={418} y2={201} dash/><Line x1={418} y1={140} x2={494} y2={140} m={M} dash/></g>;
const s2=<g><Ar x1={162} y1={140} x2={248} y2={157} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={166} x2={244} y={141} y2={156} t0={.28} t1={.4} dur={D}/>}{node(2,BLUE,LB,"hit · ~1 ms")}<Glow x={250} y={ny(2)} w={140} h={34} t0={.27} t1={.48} dur={D}/></g>;
const s3=<g><Line x1={390} y1={157} x2={418} y2={157} c={RED}/><Line x1={418} y1={157} x2={418} y2={140} c={RED}/><Line x1={418} y1={140} x2={494} y2={140} m={M} c={RED} dash={false}/>{!still&&<Dot x1={422} x2={490} y={140} t0={.53} t1={.66} dur={D}/>}<rect x="496" y="118" width="134" height="44" rx="8" fill={BG}/><Bx x={496} y={118} w={134} h={44} t="Database" s="miss · ~10 ms" c={RED} fill={LR}/></g>;
const s4=<g><T x={320} y={240} t="40 million keys, about 10 million per node: a miss costs ten times a hit" a="middle" b/><T x={320} y={258} t="the database can take about 20,000 reads/s, so the tier must keep the misses few" a="middle"/></g>;
const caps=[["1 · app servers read menus and order statuses from four Redis nodes in Virginia",INK],["2 · a hit: the node has the key and answers in about 1 ms",BLUE],["3 · a miss: the node does not, and the database answers, in about 10 ms",RED],["4 · the tier shields a database that takes only about 20,000 reads/s",INK]];
return <Fig still={still} h={270} id={`ctt${uid}`} M={M} caps={caps} title="The cache tier. Uber Eats' app servers in Virginia read restaurant menus and order statuses from a tier of four Redis nodes, A to D, which together hold 40 million keys, about 10 million each. A hit, where the node has the key, is answered in about 1 millisecond. A miss, where it does not, goes to the database and takes about 10 milliseconds. The database can take only about 20,000 reads a second, so the tier has to keep misses few."
base={base} g={[s1,s2,s3,s4]} only={[1,2]} last={<g>{s1}{s4}</g>}/>}

// ---- FIG 2 (section 2): hash % 4 against hash % 5 ----
function ModMoveFig({still,uid=""}){const K=Array.from({length:20},(_,i)=>i),X0=i=>70+i*28;
const cell=(i,y,t,c=GREY,fill=BG,cls="fb")=><g key={`${i}${y}${c}`}><rect x={X0(i)} y={y} width="25" height="24" rx="4" fill={fill} stroke={c}/><text x={X0(i)+12.5} y={y+16} textAnchor="middle" className={cls}>{t}</text></g>;
const lab=(y,t,s)=><g><T x={10} y={y+11} t={t} b/>{s&&<T x={10} y={y+23} t={s}/>}</g>;
const base=<g>{lab(44,"key hash")}{K.map(i=>cell(i,44,i,GREY,BG,"fl"))}</g>;
const s1=<g>{lab(86,"% 4","4 nodes")}{K.map(i=>cell(i,86,NODES[i%4]))}</g>;
const s2=<g>{lab(128,"% 5","5 nodes")}{K.map(i=>cell(i,128,NODES[i%5],i<4?GREY:RED,i<4?BG:LR))}
<path d="M70 158v4h106v-4" fill="none" stroke={INK}/><path d="M182 158v4h444v-4" fill="none" stroke={RED}/><T x={70} y={178} t="4 stay" b/><T x={182} y={178} t="16 land on a different node" b c={RED}/></g>;
const s3=<g><text x="70" y="236" className="fb" style={{fill:RED,fontSize:32}}>80%</text><T x={152} y={220} t="of the keys change node: 16 of these 20" b/><T x={152} y={238} t="a key stays only if k % 4 and k % 5 agree: keys 0 to 3"/></g>;
const s4=<g><T x={10} y={272} t="40 M keys" /><rect x="70" y="256" width="448" height="24" rx="4" fill={LR} stroke={RED}/><text x="294" y="272" textAnchor="middle" className="fb">32 M move: every one a miss</text><rect x="518" y="256" width="112" height="24" rx="4" fill={SURFACE_2} stroke={GREY}/><text x="574" y="272" textAnchor="middle" className="fb">8 M stay</text></g>;
const caps=[["1 · 20 keys, each with a hash; with 4 nodes, key k lives on node k % 4",INK],["2 · add E and the rule becomes k % 5: only keys 0 to 3 keep their node",RED],["3 · 16 of 20 keys now belong to a different node: 80%",RED],["4 · on Uber Eats' 40 million keys that is 32 million cache misses",RED]];
return <Fig still={still} h={296} id={`cmt${uid}`} caps={caps} title="Why hash modulo N moves almost everything. Twenty keys with hashes 0 to 19. With four nodes, key k lives on node A, B, C or D according to k mod 4. Add a fifth node and the rule becomes k mod 5. Only keys 0 to 3 give the same answer under both rules and stay put; the other 16 land on a different node, 80 percent. On the real 40 million keys that is 32 million moved and 8 million staying, and every moved key is a cache miss."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---- FIG 3 (section 2): what the moved keys do to the database at 17:00 ----
function MissStormFig({still,uid=""}){const X0=130,sc=470/50000,lx=X0+20000*sc;
const base=<g><T x={10} y={59} t="reads" b/><T x={10} y={71} t="at 17:00"/></g>;
const s1=<g><rect x={X0} y="48" width="470" height="26" rx="4" fill={SURFACE_2} stroke={GREY}/><text x={X0+235} y="65" textAnchor="middle" className="fb">50,000 reads/s</text>
<line x1={lx} y1="98" x2={lx} y2="212" stroke={INK} strokeDasharray="5 4"/><T x={lx} y={92} t="database limit: 20,000 misses/s" a="middle" b/></g>;
const s2=<g><T x={10} y={117} t="hash % N" b/><T x={10} y={129} t="80% miss"/><rect x={X0} y="104" width={40000*sc} height="28" rx="4" fill={LR} stroke={RED}/><text x={X0+10} y="123" className="fb">40,000 misses/s</text>
<path d={`M${lx} 138v4h${20000*sc}v-4`} fill="none" stroke={RED}/><T x={lx+20000*sc/2} y={158} t="20,000/s over the limit" a="middle" b c={RED}/></g>;
const s3=<g><T x={10} y={187} t="ring" b/><T x={10} y={199} t="20% miss"/><rect x={X0} y="174" width={10000*sc} height="28" rx="4" fill={SUCCESS_TINT} stroke={SUCCESS}/><text x={X0+10000*sc/2} y="193" textAnchor="middle" className="fb">10,000/s</text><OK x={X0+10000*sc+16} y={191} c={SUCCESS}/><T x={X0+10000*sc+30} y={194} t="fits" b c={SUCCESS}/></g>;
const s4=<g><T x={320} y={238} t="same new node, same 50,000 reads/s: four times the misses with hash % N" a="middle" b/><T x={320} y={256} t="the ring moves only the keys the new node takes over" a="middle"/></g>;
const caps=[["1 · 17:00: the tier serves 50,000 reads/s; the database can take 20,000 misses/s",INK],["2 · hash % N: 80% of reads now miss: 40,000 a second, twice the limit",RED],["3 · on a ring only a fifth miss: 10,000 a second, under the limit",SUCCESS],["4 · same resize, same traffic: the difference is how many keys move",INK]];
return <Fig still={still} h={268} id={`cst${uid}`} caps={caps} c={INK} title="The miss storm at 17:00. The tier serves 50,000 reads a second and the database can take 20,000 misses a second. With hash modulo N, adding the fifth node makes 80 percent of reads miss: 40,000 misses a second, twice the database's limit. On a ring only about a fifth of the keys move, so about 10,000 reads a second miss, under the limit. Same resize, same traffic, four times the misses."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---- the four-node ring of figures 4, 5 and 6: A at 10, B at 35, C at 60, D at 85 ----
const R4={cx:170,cy:170,r:92};
const NP=[[10,"A"],[35,"B"],[60,"C"],[85,"D"]];
const nodes4=(skip,mark)=><g>{NP.map(([p,t])=>t!==skip&&<g key={t}><Pl {...R4} p={p} t={String(p)}/><Nd {...R4} p={p} t={t} {...(mark&&mark[t]?{c:mark[t][0],fill:mark[t][1]}:{})}/></g>)}</g>;

// ---- FIG 4 (section 3): keys walk clockwise to the next node ----
function RingFig({still,uid=""}){const A=R4;
const ky=<g><Ky {...A} p={72} t="order:9101"/><Ky {...A} p={20} t="menu:42"/></g>;
const s1=<g>{nodes4()}<T x={350} y={74} t="the hash values form a circle" b/><T x={350} y={92} t="0–99 here; real rings: 0 to 2³² − 1"/><T x={350} y={108} t="each Redis node sits at hash(its name)"/></g>;
const s2=<g><Arc {...A} p1={72} p2={85}/><Ky {...A} p={72} t="order:9101" c={BLUE}/><Nd {...A} p={85} t="D" c={BLUE} fill={LB}/><T x={350} y={150} t="order:9101 hashes to 72" b/><T x={350} y={166} t="walk clockwise: the first node is D (85)" c={BLUE}/></g>;
const s3=<g><Arc {...A} p1={72} p2={85} c={INK} o={.5}/><Arc {...A} p1={20} p2={35}/><Ky {...A} p={72} t="order:9101"/><Ky {...A} p={20} t="menu:42" c={BLUE}/><Nd {...A} p={35} t="B" c={BLUE} fill={LB}/><T x={350} y={150} t="order:9101 (72) → D (85)" b/><T x={350} y={190} t="menu:42 hashes to 20" b/><T x={350} y={206} t="the first node clockwise is B (35)" c={BLUE}/></g>;
const s4=<g>{ky}{NP.map(([p,t],i)=><Arc key={t} {...A} p1={NP[(i+3)%4][0]+1.5} p2={p-1.5} w={7} o={.5}/>)}<T x={350} y={150} t="each node owns the arc just behind it" b/><T x={350} y={166} t="B: 11–35 · C: 36–60 · D: 61–85 · A: 86–10"/><T x={350} y={190} t="a key belongs to the first node clockwise" c={BLUE}/></g>;
const caps=[["1 · the hash values form a circle; each Redis node sits at one point on it",INK],["2 · order:9101 hashes to 72 and walks clockwise to the first node: D at 85",BLUE],["3 · menu:42 hashes to 20: the first node clockwise is B at 35",BLUE],["4 · so each node owns the arc just behind it, and every key has one home",INK]];
return <Fig still={still} h={298} id={`crt${uid}`} caps={caps} title="The ring. Hash values 0 to 99 form a circle, and the four Redis nodes sit on it: A at 10, B at 35, C at 60 and D at 85. A key goes to the first node clockwise from its own hash. Priya's order:9101 hashes to 72 and walks clockwise to D at 85. The menu:42 key hashes to 20 and walks on to B at 35. So each node owns the arc just behind it, and every key has exactly one home."
base={<Ring {...A}/>} g={[s1,s2,s3,s4]} only={[1,2]} last={<g>{s1}{s4}</g>}/>}

// ---- FIG 5 (section 3): E joins and takes only the arc just behind it ----
function RingAddFig({still,uid=""}){const A=R4;
const s1=<g>{nodes4()}<Ky {...A} p={72} t="order:9101"/><T x={350} y={64} t="17:00 · four nodes, 10 M keys each" b/><T x={350} y={80} t="order:9101 (hash 72) lives on D"/></g>;
const s2=<g><Pl {...A} p={80} t="80"/><Nd {...A} p={80} t="E" c={BLUE} fill={LB}/><T x={350} y={108} t="E joins at hash(E) = 80" b c={BLUE}/></g>;
const s3=<g><Arc {...A} p1={62.5} p2={77.5}/><Ky {...A} p={72} t="order:9101" c={BLUE}/><T x={350} y={136} t="E takes the arc just behind it: 61–80" b/><T x={350} y={152} t="20 of 100 positions, so about a fifth" c={BLUE}/><T x={350} y={168} t="order:9101 now stops at E, not D"/></g>;
const rows=[["A",10,GREY,SURFACE_2],["B",10,GREY,SURFACE_2],["C",10,GREY,SURFACE_2],["D",2,GREY,SURFACE_2],["E",8,BLUE,LB]];
const s4=<g><T x={350} y={202} t="keys per node after the move" b/>{rows.map(([t,v,c,f],i)=><g key={t}><Lt x={350} y={212+i*22} t={t}/><Bar x={372} y={212+i*22} v={v} sc={11} c={c} fill={f}/></g>)}<T x={530} y={266} t="8 M keys moved" b c={BLUE}/><T x={530} y={282} t="a fifth of 40 M"/></g>;
const caps=[["1 · 17:00: four nodes on the ring; order:9101 (hash 72) is on D",INK],["2 · add E: it hashes to 80, between C and D",BLUE],["3 · E takes only the keys between 60 and 80 from D, including order:9101",BLUE],["4 · 8 M of the 40 M keys move, all from D to E: a fifth, not 80%",INK]];
return <Fig still={still} h={330} id={`cat${uid}`} caps={caps} title="Adding E to the ring at 17:00. E hashes to position 80, between C at 60 and D at 85. It takes over only the arc just behind it, positions 61 to 80, from D. That is 20 of the 100 positions, about a fifth, so about 8 million of the 40 million keys move, all from D to E; order:9101 is one of them. A, B and C keep every key, where hash modulo 5 would have moved 80 percent."
base={<Ring {...A}/>} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---- FIG 6 (section 4): five evenly spaced nodes (E is on the ring since 17:00); C fails and its whole arc lands on D ----
const NP5=[[10,"A"],[30,"B"],[50,"C"],[70,"D"],[90,"E"]];
function RingRemoveFig({still,uid=""}){const A=R4,ry=i=>80+i*26;
const base=<g><Ring {...A}/>{NP5.map(([p,t])=><g key={t}><Pl {...A} p={p} t={String(p)}/><Nd {...A} p={p} t={t}/></g>)}<T x={350} y={68} t="keys per node (M)" b/>{NODES.split("").map((t,i)=><g key={t}><Lt x={350} y={ry(i)} t={t}/><Bar x={372} y={ry(i)} v={8} sc={10}/></g>)}</g>;
const s1=<g><Arc {...A} p1={32.5} p2={47.5} c={INK} o={.5}/><T x={170} y={166} t="18:20" a="middle" b/><T x={170} y={182} t="C owns 31–50" a="middle"/></g>;
const s2=<g><Nd {...A} p={50} t="C" c={RED} fill={LR}/><Xs {...A} p={50}/><T x={350} y={228} t="18:20 · C fails" b c={RED}/></g>;
const s3=<g><Arc {...A} p1={33} p2={67.5} c={RED} o={.7}/><Nd {...A} p={50} t="C" c={RED} fill={LR}/><Xs {...A} p={50}/><T x={350} y={248} t="its keys walk on to D, the next node"/><T x={350} y={264} t="no key owned by A, B or E moves"/></g>;
const s4=<g><Nd {...A} p={70} t="D" c={RED} fill={LR}/><Bar x={372} y={ry(3)} v={16} sc={10} c={RED} fill={LR}/><rect x="372" y={ry(2)-1} width="150" height="18" fill={BG}/><rect x="372" y={ry(2)} width="80" height="16" rx="3" fill="none" stroke={RED} strokeDasharray="4 3"/><text x="458" y={ry(2)+12} className="fl" style={{fill:RED}}>0 M</text>
<T x={350} y={294} t="D now holds 16 M keys: double its share" b c={RED}/></g>;
const caps=[["1 · 18:20: five nodes, 8 M keys each; C owns the arc from B to C",INK],["2 · C fails",RED],["3 · its keys walk clockwise, past dead C, to the next node: D",INK],["4 · D now holds 16 M keys, twice its share, and takes twice the reads",RED]];
return <Fig still={still} h={314} id={`crmt${uid}`} caps={caps} c={RED} title="When a node leaves. Five evenly spaced nodes, A to E, hold 8 million keys each. At 18:20 node C fails. The keys it owned, positions 31 to 50, walk clockwise past the dead node to the next one, D, and no key owned by A, B or E moves. But D now owns 31 to 70 and holds 16 million keys, twice its 8 million share, and takes twice the reads. With one point per node the whole arc lands on one neighbour."
base={base} g={[s1,s2,s3,s4]} only={[1]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---- FIGS 7, 8 (section 5): virtual nodes. 5 nodes × 8 points from a fixed seed; the bars are what this layout gives ----
const lcg=s=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
const VP=(()=>{const r=lcg(3782),a=[];for(let n=0;n<5;n++)for(let k=0;k<8;k++)a.push({n,k,p:+(r()*100).toFixed(1)});return a.sort((x,y)=>x.p-y.p)})();
// the arcs of a set of points: the arc ending at point i is owned by point i
const arcsOf=L=>L.map((q,i)=>({n:q.n,p1:L[(i+L.length-1)%L.length].p,p2:q.p}));
const len=a=>((a.p2-a.p1)%100+100)%100||100;
const share=L=>{const s=[0,0,0,0,0];arcsOf(L).forEach(a=>{s[a.n]+=len(a)});return s.map(v=>v*.4)};   // millions of the 40 M keys
const ONE=VP.filter(q=>q.k===0),LIVE=VP.filter(q=>q.n!==2);
const MB=share(VP),M1=share(ONE),MA=share(LIVE);
// when C (node 2) fails, each of its arcs goes to the first live point clockwise
const heir=i=>{let j=i;do{j=(j+1)%VP.length}while(VP[j].n===2);return VP[j].n};
const NC=[CAT_TEAL,CAT_AMBER,CAT_VIOLET,CAT_PINK,INK];
const RV={cx:170,cy:176,r:98};
const Arcs=({list,col})=><g>{arcsOf(list).map((a,i)=><Arc key={i} {...RV} p1={a.p1} p2={a.p2} c={col?col(a,i):NC[a.n]} w={10} o={.9}/>)}</g>;
const Ticks=({list})=><g>{list.map((q,i)=>{const[x1,y1]=pt(RV.cx,RV.cy,RV.r-8,q.p),[x2,y2]=pt(RV.cx,RV.cy,RV.r+8,q.p);return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={BG} strokeWidth="2"/>})}</g>;
const Legend=({vals,y0=86,sc=11,note})=><g>{vals.map((v,i)=><g key={i}><rect x="360" y={y0+i*26} width="14" height="16" rx="3" fill={NC[i]}/><Lt x={382} y={y0+i*26} t={NODES[i]}/><Bar x={402} y={y0+i*26} v={v} sc={sc} c={NC[i]} fill={NC[i]}/></g>)}</g>;

function VnodesFig({still,uid=""}){
const big=<g>{ONE.map(q=><Nd key={q.n} {...RV} p={q.p} t={NODES[q.n]} c={NC[q.n]} nr={13}/>)}</g>;
const s1=<g><Arcs list={ONE}/><Ticks list={ONE}/>{big}<T x={360} y={70} t="keys per node (M)" /><Legend vals={M1}/><T x={360} y={238} t="one point per node: the arcs come out uneven" b/></g>;
const s2=<g><Arcs list={VP}/><Ticks list={VP}/><T x={360} y={70} t="keys per node (M)"/><Legend vals={MB}/><T x={360} y={238} t="8 points per node: A#0 … A#7, 40 in all" b/><T x={360} y={254} t="the arcs interleave, so the loads come"/><T x={360} y={268} t="closer to even"/></g>;
const cs=VP.map((q,i)=>({q,a:arcsOf(VP)[i]})).filter(({q})=>q.n===2);
const s3=<g>{cs.map(({a},i)=>{const m=a.p1+len(a)/2,[x,y]=pt(RV.cx,RV.cy,RV.r+22,m%100);return <text key={i} x={x} y={y+3} textAnchor="middle" className="fl" style={{fill:NC[2]}}>C</text>})}<T x={360} y={294} t="C's 8 slices are spread all round the ring" c={NC[2]}/></g>;
const s4=<g><T x={360} y={320} t="a bigger machine can take more points;"/><T x={360} y={336} t="real systems use more than 8 per node"/></g>;
const caps=[["1 · one point per node: the arcs, and so the loads, come out uneven",INK],["2 · hash each node 8 times: 40 points, and the arcs interleave",INK],["3 · each node owns 8 small slices from all round the ring, not one big one",INK],["4 · the loads come closer to even; a bigger machine can take more points",INK]];
return <Fig still={still} h={354} id={`cvt${uid}`} caps={caps} title={`Virtual nodes. With one point per node on the ring, the five nodes' arcs come out uneven, with loads from about ${Math.round(Math.min(...M1))} to ${Math.round(Math.max(...M1))} million keys. If each node is hashed eight times, as A#0 to A#7, there are 40 points and the arcs interleave, so each node owns eight small slices from all round the ring and the loads come closer to even, about ${Math.round(Math.min(...MB))} to ${Math.round(Math.max(...MB))} million keys each in this run. A bigger machine can be given more points; real systems use more than eight per node.`}
base={<Ring {...RV}/>} g={[s1,s2,s3,s4]} only={[0]} last={<g>{s2}{s3}{s4}</g>}/>}

function VnodesFailFig({still,uid=""}){
const dead=VP.map((q,i)=>({q,i})).filter(({q})=>q.n===2),arcs=arcsOf(VP);
const base=<g><Ring {...RV}/><Arcs list={VP}/><Ticks list={VP}/><T x={360} y={70} t="keys per node (M)"/><Legend vals={MB}/></g>;
const s1=<g><T x={170} y={172} t="18:20" a="middle" b/><T x={170} y={188} t="5 nodes, 8 points each" a="middle"/></g>;
const s2=<g>{dead.map(({i})=><Arc key={i} {...RV} p1={arcs[i].p1} p2={arcs[i].p2} c={RED} w={10} o={.9}/>)}{dead.map(({q},k)=>{const[x,y]=pt(RV.cx,RV.cy,RV.r+19,q.p);return <X key={k} x={x} y={y} c={RED} r={4}/>})}<T x={360} y={238} t="C fails: all 8 of its points go" b c={RED}/></g>;
const s3=<g>{dead.map(({i})=><Arc key={i} {...RV} p1={arcs[i].p1} p2={arcs[i].p2} c={NC[heir(i)]} w={10} o={.9}/>)}<Ticks list={VP.filter(q=>q.n!==2)}/><T x={360} y={256} t="each small arc joins the next live point:"/><T x={360} y={272} t="A, B, D and E all take a share"/></g>;
const y2=86+2*26,after=[0,1,3,4].map(n=>({n,v:MA[n]}));
const s4=<g>{after.map(({n,v})=><g key={n}><rect x="402" y={86+n*26-1} width="150" height="18" fill={BG}/><Bar x={402} y={86+n*26} v={v} sc={11} c={NC[n]} fill={NC[n]}/></g>)}
<rect x="402" y={y2-1} width="150" height="18" fill={BG}/><rect x="402" y={y2} width="78" height="16" rx="3" fill="none" stroke={RED} strokeDasharray="4 3"/><text x="486" y={y2+12} className="fl" style={{fill:RED}}>0 M</text>
<T x={360} y={300} t={`C's ${Math.round(MB[2])} M keys are shared by four nodes:`} b/><T x={360} y={316} t="no survivor doubles"/></g>;
const caps=[["1 · 18:20: five nodes, 8 points each, loads closer to even",INK],["2 · C fails: all 8 of its points leave the ring",RED],["3 · each of its small arcs joins the next live point: A, B, D or E",INK],["4 · C's keys are shared by the four others; nobody doubles",INK]];
return <Fig still={still} h={344} id={`cvft${uid}`} caps={caps} title={`A node fails with virtual nodes. At 18:20 node C fails and its eight points leave the ring. Each of its small arcs passes to the next live point clockwise, which belongs to A, B, D or E, so C's roughly ${Math.round(MB[2])} million keys are shared among the four survivors and none of them doubles.`}
base={base} g={[s1,s2,s3,s4]} only={[1]} last={<g>{s1}{s3}{s4}</g>}/>}

// ---- FIG 9 (section 6): copies on the next distinct machines ----
function ReplicasFig({still,uid=""}){const A={cx:190,cy:176,r:108};
const PT=[[6,"C"],[20,"E"],[33,"B"],[47,"A"],[56,"C"],[64,"E"],[76,"D"],[83,"B"],[89,"D"],[95,"A"]];
const nd=(p,t,c=INK,fill=BG,ring)=><Nd key={p} {...A} p={p} t={t} c={c} fill={fill} nr={12}/>;
const lb=(p,t,c)=>{const[x,y]=pt(A.cx,A.cy,A.r+22,p);return <text x={x} y={y+3} textAnchor={p>50?"end":"start"} className="fl" style={c?{fill:c}:undefined}>{t}</text>};
const cp=(p,t,n)=><g key={p}>{nd(p,t,BLUE,LB)}{lb(p,`copy ${n}`)}</g>;
const base=<g><Ring {...A}/>{PT.map(([p,t])=>nd(p,t))}<Ky {...A} p={72} t="order:9101"/><T x={10} y={316} t="two points per node here, to keep it readable"/></g>;
const row=(y,a,b,c)=><g><T x={350} y={y} t={a} b c={c}/><T x={350} y={y+16} t={b}/></g>;
const s1=<g><Arc {...A} p1={72.8} p2={74.2}/>{cp(76,"D",1)}{row(80,"copy 1 · D (76)","the first point clockwise: the owner",BLUE)}</g>;
const s2=<g><Arc {...A} p1={77.8} p2={81.2}/>{cp(83,"B",2)}{row(128,"copy 2 · B (83)","the next point, on another machine",BLUE)}</g>;
const s3=<g><Arc {...A} p1={84.8} p2={87.2}/><Arc {...A} p1={90.8} p2={93.2}/>{nd(89,"D")}<circle cx={pt(A.cx,A.cy,A.r,89)[0]} cy={pt(A.cx,A.cy,A.r,89)[1]} r="15" fill="none" stroke={GREY} strokeDasharray="3 3"/>{cp(95,"A",3)}{lb(89,"skip D")}
{row(176,"skip D (89)","the same machine again: no use as a copy")}{row(224,"copy 3 · A (95)","the next point on a different machine",BLUE)}</g>;
const s4=<g><T x={350} y={276} t="3 copies on 3 machines: D, B, A" b/><T x={350} y={292} t="if D fails, B and A already hold order:9101"/></g>;
const caps=[["1 · order:9101 hashes to 72; the first point clockwise is on D: copy 1",BLUE],["2 · the next point is on B: copy 2",BLUE],["3 · the next, D again, is skipped; the one after, on A, is copy 3",BLUE],["4 · three copies on three different machines: a failure cannot take all",INK]];
return <Fig still={still} h={326} id={`crpt${uid}`} caps={caps} title="Copies on the next machines. A key is stored on the next three distinct machines clockwise, as in Dynamo's preference list. Here each node has two points on the ring. order:9101 hashes to 72. The first point clockwise, at 76, is on D: copy 1. The next, at 83, is on B: copy 2. The point at 89 is D again, the same machine, so it is skipped, and the one at 95, on A, holds copy 3. Three copies on three different machines, so one failure cannot take them all."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---- FIG 10 (section 7): a hot key, and the two fixes ----
function HotKeyFig({still,uid=""}){const M=`chk${uid}`,P=[10,223,436],nx=(x0,i)=>x0+9+i*36;
const panel=(x0,t,s)=><g><rect x={x0} y="40" width="194" height="244" rx="9" fill="none" stroke={LINE}/><T x={x0+10} y={60} t={t} b/><T x={x0+10} y={76} t={s}/></g>;
const nodes=(x0,hot,chips)=><g>{NODES.split("").map((n,i)=><g key={n}><rect x={nx(x0,i)} y="156" width="30" height="30" rx="6" fill={hot===i?LR:BG} stroke={hot===i?RED:GREY}/><text x={nx(x0,i)+15} y="175" textAnchor="middle" className="fb">{n}</text>{chips&&<text x={nx(x0,i)+15} y="203" textAnchor="middle" className="fl">{chips[i]}</text>}</g>)}</g>;
const bar=(x0,i,h,c,f)=><rect x={nx(x0,i)+8} y={256-h} width="14" height={Math.max(2,h)} rx="2" fill={f} stroke={c}/>;
const foot=(x0,t,c)=><T x={x0+97} y={274} t={t} a="middle" c={c}/>;
// panel 1: all 30,000 reads/s land on the node that owns menu:42 (node B)
const s1=<g>{panel(P[0],"one hot key","menu:42 · 30,000 reads/s")}<Bx x={P[0]+10} y={88} w={174} h={30} t="app servers"/>{nodes(P[0],1)}
<Ar x1={P[0]+97} y1={119} x2={nx(P[0],1)+15} y2={154} m={M} c={RED} w={2}/>{!still&&<Dot x1={P[0]+97} x2={nx(P[0],1)+15} y={121} y2={152} t0={.03} t1={.12} dur={D}/>}<T x={P[0]+104} y={140} t="30,000/s" b c={RED}/>{bar(P[0],1,60,RED,LR)}{foot(P[0],"one node takes all of it",RED)}</g>;
// panel 2: a copy in each app server for 2 seconds
const s2=<g>{panel(P[1],"copy in each server","kept in process for 2 s")}<Bx x={P[1]+10} y={86} w={174} h={34} t="app servers" s="local copy · 2 s" c={SUCCESS} fill={SUCCESS_TINT}/>{nodes(P[1],-1)}
<Ar x1={P[1]+97} y1={121} x2={nx(P[1],1)+15} y2={154} m={M} dash/>{!still&&<Dot x1={P[1]+97} x2={nx(P[1],1)+15} y={123} y2={152} t0={.28} t1={.36} dur={D}/>}<T x={P[1]+104} y={140} t="1 per 2 s" c={SUCCESS}/>{bar(P[1],1,3,SUCCESS,SUCCESS_TINT)}{foot(P[1],"one read per server per 2 s",SUCCESS)}</g>;
// panel 3: 8 copies menu:42#0 … #7, a read picks one at random: 3,750 reads/s each
const chips=["#0 #5","#1 #6","#2 #7","#3","#4"],hs=[15,15,15,7.5,7.5];
const s3=<g>{panel(P[2],"8 copies of the key","menu:42#0 … #7, random pick")}<Bx x={P[2]+10} y={88} w={174} h={30} t="app servers"/>{nodes(P[2],-1,chips)}
{NODES.split("").map((n,i)=><Ar key={n} x1={P[2]+97} y1={119} x2={nx(P[2],i)+15} y2={154} m={M} c={SUCCESS}/>)}{!still&&<Dot x1={P[2]+97} x2={nx(P[2],3)+15} y={121} y2={152} t0={.53} t1={.62} dur={D}/>}{hs.map((h,i)=>bar(P[2],i,h,SUCCESS,SUCCESS_TINT))}{foot(P[2],"3,750 reads/s per copy",SUCCESS)}</g>;
const s4=<g><T x={320} y={306} t="hashing spreads keys, not reads: one hot key needs a fix of its own" a="middle" b/></g>;
const caps=[["1 · menu:42 is hot: 30,000 reads/s, all on the one node that owns it",RED],["2 · fix one: each app server keeps a copy in process for 2 seconds",SUCCESS],["3 · fix two: 8 copies, menu:42#0 … #7; a read picks one at random",SUCCESS],["4 · either way the node's load drops; each costs some freshness or writes",INK]];
return <Fig still={still} h={320} id={`chkt${uid}`} M={M} caps={caps} c={INK} title="A hot key. Casa Verde, restaurant 42, is in the Friday promo, so the menu:42 key gets 30,000 reads a second, all on the one node that owns it; hashing spreads keys, not reads. Fix one: each app server keeps a copy of the menu in its own process for 2 seconds, so a node sees about one read per server every 2 seconds. Fix two: store 8 copies, menu:42#0 to menu:42#7, spread over the nodes, and a read picks one at random, about 3,750 reads a second per copy."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---- FIG 11 (section 8): Redis Cluster's 16,384 hash slots ----
function SlotsFig({still,uid=""}){const M=`csl${uid}`,x0=20,k=600/16384,sx=s=>x0+s*k,SL=12802;
const seg=(a,b,t,c=GREY,fill=BG,y=104,al)=><g key={`${a}${y}${c}`}><rect x={sx(a)} y={y} width={(b-a+1)*k} height="28" fill={fill} stroke={c}/><text x={al?sx(a)+al:sx(a)+(b-a+1)*k/2} y={y+18} textAnchor={al?"start":"middle"} className="fl" style={{fill:INK}}>{t}</text></g>;
const f=n=>n.toLocaleString("en-US");
const R=[[0,4095],[4096,8191],[8192,12287],[12288,16383]];
const base=<g>{R.map(([a,b],i)=>seg(a,b,`${NODES[i]} · ${f(a)}–${f(b)}`,GREY,BG,104,36))}<T x={20} y={98} t="4 nodes · 4,096 slots each"/></g>;
const s1=<g><T x={20} y={152} t="16,384 slots, owned in ranges: not a ring"/></g>;
const s2=<g><Bx x={20} y={40} w={120} h={34} t="order:9101"/><Ar x1={142} y1={57} x2={168} y2={57} m={M}/><Bx x={170} y={40} w={96} h={34} t="CRC16"/><Ar x1={268} y1={57} x2={294} y2={57} m={M}/><Bx x={296} y={40} w={130} h={34} t="mod 16,384"/><Ar x1={428} y1={57} x2={454} y2={57} m={M}/><Bx x={456} y={40} w={174} h={34} t={`slot ${f(SL)}`} c={BLUE} fill={LB}/>
<Ar x1={sx(SL)} y1={76} x2={sx(SL)} y2={102} m={M} c={BLUE}/>{!still&&<Dot x1={sx(SL)} x2={sx(SL)} y={78} y2={100} t0={.28} t1={.38} dur={D}/>}{seg(12288,16383,`D · ${f(12288)}–${f(16383)}`,BLUE,LB,104,36)}<T x={620} y={152} t={`slot ${f(SL)} is in D's range: order:9101 lives on D`} a="end" c={BLUE}/></g>;
const mv=(a,i)=>[a+0,a+818],B2=y=>R.map(([a,b],i)=>[seg(a,a+818,"E",BLUE,LB,y),seg(a+819,b,`${NODES[i]} · ${f(a+819)}–${f(b)}`,GREY,BG,y)]);
const s3=<g>{R.map(([a],i)=>seg(a,a+818,"",BLUE,LB,104))}<T x={20} y={190} t="17:00 · E joins: it takes the first 819 slots of each node"/>{B2(198)}<T x={20} y={250} t="3,276 slots move, a fifth of 16,384; the other keys stay" b/><T x={20} y={266} t="a slot moves key by key; clients are told MOVED or ASK"/></g>;
const s4=<g><T x={20} y={296} t="hash tags: only the text inside { } is hashed" b/><Bx x={20} y={306} w={190} h={34} t="{order:9101}:status"/><Bx x={222} y={306} w={190} h={34} t="{order:9101}:items"/><Ar x1={414} y1={323} x2={452} y2={323} m={M} c={BLUE}/><Bx x={456} y={306} w={174} h={34} t={`slot ${f(SL)} · E`} c={BLUE} fill={LB}/><T x={20} y={360} t="related keys share one slot, so one node: multi-key commands still work"/></g>;
const caps=[["1 · Redis Cluster cuts the key space into 16,384 slots; each node owns ranges",INK],["2 · a key's slot is CRC16(key) mod 16,384: order:9101 → slot 12,802, on D",BLUE],["3 · E joins: slots move to it, a range at a time; keys follow their slot",BLUE],["4 · {order:9101} hash tags put related keys in one slot, on one node",INK]];
return <Fig still={still} h={374} id={`cslt${uid}`} M={M} caps={caps} title="Redis Cluster's hash slots. The key space is cut into 16,384 hash slots and each node owns ranges of them, 4,096 slots each for four nodes. A key's slot is CRC16 of the key mod 16,384: order:9101 gives slot 12,802, which is in D's range. When E joins at 17:00 it takes the first 819 slots of each node, 3,276 in all, a fifth of the slots, and the keys in those slots follow; clients are redirected with MOVED or ASK. A hash tag in braces, as in {order:9101}:status, makes only the tagged text count, so related keys share a slot and a node. It is not a ring: a key's slot never changes, only the slot's owner."
base={base} g={[s1,s2,s3,s4]} only={[1]} last={<g>{s1}{s3}{s4}</g>}/>}

// ---- FIG 12 (section 9): adding E safely, 17:00 to 18:00 ----
function ResizePlanFig({still,uid=""}){const tx=(h,m)=>30+((h*60+m)-(16*60+50))*7.25,Y0=216,sc=8,ys=v=>Y0-v/1000*sc;
const base=<g><line x1="30" y1={Y0} x2="610" y2={Y0} stroke={GREY}/>{[[17,0],[17,15],[17,30],[17,45],[18,0]].map(([h,m])=><g key={m+h}><line x1={tx(h,m)} y1={Y0} x2={tx(h,m)} y2={Y0+4} stroke={GREY}/><T x={tx(h,m)} y={Y0+16} t={`${h}:${String(m).padStart(2,"0")}`} a="middle"/></g>)}</g>;
const seg=(a,b,t,c=GREY,fill=BG)=><g key={t}><rect x={a} y="246" width={b-a} height="30" rx="5" fill={fill} stroke={c}/><text x={(a+b)/2} y="265" textAnchor="middle" className="fb">{t}</text></g>;
const H1=1250*sc/1000,spike=x=><path key={x} d={`M${x} ${Y0}V${Y0-H1}C${x+6} ${Y0-H1*.5} ${x+20} ${Y0-2} ${x+34} ${Y0}Z`} fill={LB} stroke={BLUE}/>;
const s1=<g><line x1={tx(17,0)} y1="66" x2={tx(17,0)} y2={Y0} stroke={BLUE} strokeDasharray="4 3"/><T x={tx(17,0)+6} y={80} t="17:00 · E's 8 points go in, one every 5 minutes" b c={BLUE}/>{seg(30,tx(17,0),"4 nodes")}{seg(tx(17,0),tx(17,40),"E joins: 8 points, one per 5 min",BLUE,LB)}</g>;
const s2=<g>{[0,5,10,15,20,25,30,35].map(m=>spike(tx(17,m)))}<T x={tx(17,0)+6} y={176} t="each point adds about 1,250 misses/s"/></g>;
const s3=<g><line x1="30" y1={ys(20000)} x2="610" y2={ys(20000)} stroke={INK} strokeDasharray="5 4"/><T x={606} y={ys(20000)-6} t="database limit: 20,000 misses/s" a="end" b/><line x1="30" y1={ys(10000)} x2="610" y2={ys(10000)} stroke={GREY} strokeDasharray="2 4"/><T x={110} y={ys(10000)-6} t="all of E at once: 10,000/s"/><T x={380} y={104} t="the miss rate stays far under the limit" a="middle" b/></g>;
const s4=<g><line x1={tx(17,40)} y1="150" x2={tx(17,40)} y2={Y0} stroke={SUCCESS} strokeDasharray="4 3"/><T x={tx(17,40)+6} y={160} t="17:40 · E complete" b c={SUCCESS}/>{seg(tx(17,40),tx(18,0),"20 min to spare")}{seg(tx(18,0),610,"peak",SUCCESS,SUCCESS_TINT)}<T x={320} y={304} t="18:00 · 200,000 reads/s on five nodes, 8 M keys each" a="middle" b/></g>;
const caps=[["1 · 17:00: add E to the ring one point at a time: E has 8 points",BLUE],["2 · one more point every 5 minutes: each adds about 1,250 misses a second",BLUE],["3 · watch the miss rate against the database's 20,000 a second limit",INK],["4 · E is complete at 17:40, 20 minutes before the peak on five nodes",SUCCESS]];
return <Fig still={still} h={320} id={`crzt${uid}`} caps={caps} c={INK} title="Adding E safely. At 17:00, with 50,000 reads a second and an hour before the 18:00 peak, start adding E to the ring one point at a time: E has 8 points, one goes in every 5 minutes from 17:00, and E is complete at 17:40. Each point is about one fortieth of the keys, so it adds about 1,250 misses a second that fade as E warms up, far below the 10,000 a second that adding all of E at once would cause, and far below the database's limit of 20,000 a second. That leaves 20 minutes to spare before the 18:00 peak of 200,000 reads a second, which runs on five nodes holding 8 million keys each."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---- ch-playground: a ring you can change. Not a captioned loop; it has state. ----
const fnv=str=>{let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0};
const PAL=[INK,BLUE,CAT_TEAL,CAT_AMBER,CAT_PINK];
const NK=40,KNAME=i=>i===0?"order:9101":i===1?"menu:42":i%2?`menu:${42+i*3}`:`order:${9101+i*7}`;
const KEYS=Array.from({length:NK},(_,i)=>{const h=fnv(KNAME(i));return{h,p:(h%10000)/100}});
const place=(servers,v)=>{const pts=[];servers.forEach(s=>{for(let k=0;k<(v?8:1);k++){const h=fnv(`ubereats-6834:${NODES[s-1]}#${k}`);pts.push({s,p:(h%10000)/100})}});pts.sort((a,b)=>a.p-b.p);
return{pts,own:KEYS.map(k=>(pts.find(x=>x.p>=k.p)||pts[0]).s)}};
const START={servers:[1,2,3,4],v:false,prev:null,msg:"Four nodes, one point each. Change something.",mod:null};
const Btn=({x,y,w,t,on,off,act})=>{const go=e=>{if(off)return;if(e.type==="click"||e.key==="Enter"||e.key===" "){e.preventDefault();on()}};
return <g role="button" tabIndex={off?-1:0} aria-disabled={off||undefined} aria-pressed={act===undefined?undefined:act} onClick={go} onKeyDown={go} style={{cursor:off?"default":"pointer"}}>
<rect x={x} y={y} width={w} height={26} rx={3} fill={off?SURFACE:act?BLUE:LB} stroke={off?LINE:BLUE}/><text x={x+w/2} y={y+17} textAnchor="middle" className="fb" style={{fill:off?GREY:act?ON_ACCENT:BLUE}}>{t}</text></g>};

function PlaygroundFig({uid=""}){const[st,set]=React.useState(START);const cur=place(st.servers,st.v);const R={cx:150,cy:162,r:104};
const L=s=>NODES[s-1];
const change=(servers,v,what)=>{const nx=place(servers,v);const moved=nx.own.reduce((n,o,i)=>n+(o!==cur.own[i]?1:0),0);
const mod=v===st.v&&servers.length!==st.servers.length?KEYS.reduce((n,k)=>n+(st.servers[k.h%st.servers.length]!==servers[k.h%servers.length]?1:0),0):null;
set({servers,v,prev:cur.own,msg:`${what}: ${moved} of ${NK} keys moved (${Math.round(moved*100/NK)}%)`,mod})};
const next=[1,2,3,4,5].find(n=>!st.servers.includes(n));
const add=()=>change([...st.servers,next],st.v,`${L(next)} added`),drop=()=>{const s=st.servers[st.servers.length-1];change(st.servers.slice(0,-1),st.v,`${L(s)} removed`)},
fail=()=>change(st.servers.filter(n=>n!==3),st.v,"C failed"),vn=()=>change(st.servers,!st.v,st.v?"virtual nodes off":"virtual nodes on");
const count=s=>cur.own.filter(o=>o===s).length;
return <svg viewBox="0 0 640 300" role="group" aria-labelledby={`cpg${uid}`}><title id={`cpg${uid}`}>An interactive hash ring with forty keys, including order:9101 and menu:42, and Redis nodes A to E for Uber Eats. Add or remove nodes, make node C fail, or switch virtual nodes on, and see how many keys move compared with hash modulo N.</title>
<text x="10" y="26" className="fb" style={{fill:BLUE}}>Try it: change the nodes and watch which keys move</text>
<Ring {...R}/>
{KEYS.map((k,i)=>{const[x,y]=pt(R.cx,R.cy,R.r-14,k.p);const mv=st.prev&&st.prev[i]!==cur.own[i];return <g key={i}>{mv&&<circle cx={x} cy={y} r={7.5} fill="none" stroke={RED} strokeWidth="2"/>}<circle cx={x} cy={y} r={4} fill={PAL[cur.own[i]-1]}/></g>})}
{cur.pts.map((q,i)=>{const[x,y]=pt(R.cx,R.cy,R.r+4,q.p);return <g key={i}><circle cx={x} cy={y} r={st.v?7:10} fill={PAL[q.s-1]}/><text x={x} y={y+(st.v?3:4)} textAnchor="middle" className="fb" style={{fill:ON_ACCENT,fontSize:st.v?8:10}}>{L(q.s)}</text></g>})}
<Btn x={310} y={48} w={100} t="+ add node" on={add} off={!next}/><Btn x={416} y={48} w={100} t="− remove last" on={drop} off={st.servers.length<=2}/><Btn x={522} y={48} w={108} t="C fails" on={fail} off={!st.servers.includes(3)||st.servers.length<=2}/>
<Btn x={310} y={82} w={190} t={st.v?"virtual nodes: on (8 each)":"virtual nodes: off"} on={vn} act={st.v}/><Btn x={506} y={82} w={80} t="reset" on={()=>set(START)}/>
<g aria-live="polite"><text x="310" y="134" className="fb">{st.msg}</text>
<text x="310" y="152" className="fl" style={{fill:st.mod!==null?RED:GREY}}>{st.mod!==null?`hash % N would have moved ${st.mod} of ${NK} (${Math.round(st.mod*100/NK)}%)`:"red rings mark the keys that moved"}</text></g>
<text x="310" y="174" className="fl">{`${st.servers.length} nodes · ${st.v?"8 points":"1 point"} each · keys per node:`}</text>
{st.servers.map((s,i)=><g key={s}><text x="310" y={196+i*13} className="fl">{L(s)}</text><rect x={336} y={188+i*13} width={Math.max(1,count(s)*7)} height={9} fill={PAL[s-1]}/><text x={342+count(s)*7} y={196+i*13} className="fl">{count(s)}</text></g>)}
<text x="310" y="282" className="fl">{`order:9101 → ${L(cur.own[0])} · menu:42 → ${L(cur.own[1])}`}</text>
</svg>}

export const FIGS={
"ch-tier":{C:TierFig,ar:640/270,title:()=>"FOUR REDIS NODES IN FRONT OF THE DATABASE"},
"ch-mod-move":{C:ModMoveFig,ar:640/296,title:()=>"HASH % 4 → % 5: 16 OF 20 KEYS MOVE"},
"ch-miss-storm":{C:MissStormFig,ar:640/268,title:()=>"17:00: THE MISS STORM, AND THE RING'S"},
"ch-ring":{C:RingFig,ar:640/298,title:()=>"WALK CLOCKWISE TO THE NEXT NODE"},
"ch-ring-add":{C:RingAddFig,ar:640/330,title:()=>"E TAKES ONLY THE ARC BEHIND IT"},
"ch-playground":{C:PlaygroundFig,ar:640/300,title:()=>"TRY IT: A RING YOU CAN CHANGE"},
"ch-ring-remove":{C:RingRemoveFig,ar:640/314,title:()=>"18:20: C FAILS, ALL ITS KEYS LAND ON D"},
"ch-vnodes":{C:VnodesFig,ar:640/354,title:()=>"VIRTUAL NODES: 8 POINTS PER NODE"},
"ch-vnodes-fail":{C:VnodesFailFig,ar:640/344,title:()=>"WITH VIRTUAL NODES, A FAILURE IS SHARED"},
"ch-replicas":{C:ReplicasFig,ar:640/326,title:()=>"THREE COPIES, THREE MACHINES"},
"ch-hot-key":{C:HotKeyFig,ar:640/320,title:()=>"ONE HOT KEY, TWO FIXES"},
"ch-slots":{C:SlotsFig,ar:640/374,title:()=>"REDIS CLUSTER: 16,384 HASH SLOTS"},
"ch-resize-plan":{C:ResizePlanFig,ar:640/320,title:()=>"ADDING E SAFELY, 17:00 TO 18:00"},
};
