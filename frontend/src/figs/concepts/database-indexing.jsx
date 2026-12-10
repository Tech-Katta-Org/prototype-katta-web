// Concepts › Database indexing: the 14 figures of the article, told through Priya's Uber Eats "My orders" query
// (customer 77, New York; orders table in Virginia; Casa Verde, restaurant 42; Leo's pings; order 9101).
// Shared drawing parts and conventions are in ../parts.jsx. FIGS maps each figure id to { C, ar, title }.
// Every figure loops in 4 steps (pace(14), step i shown from i/4 of the loop); `still` is the finished frame.
import{BG,SURFACE_2,SUCCESS,SUCCESS_TINT,CAT_TEAL}from"../../theme/palette.js";import React from"react";import{Bx,Ar,INK,GREY,RED,BLUE,LB,LR,FB,T,Fig,Show,Dot,pace}from"../parts.jsx";

// The numbers the article gives, in one place so a change of the article is one change here.
const N={rows:"400 million",pages:"3.7 million",size:"30 GB",scan:"15 s",rowsPerPage:"100",keysPerPage:"250",indexSize:"12 GB",ping:"4 s",pings:"12,500"};
const D=pace(14);

// a window: its children are shown from t0 to t1 (fractions of the loop), with the same fade as a step. In the still frame
// nothing moves: a window that lasts to the end of the loop is drawn, a window in the middle of it is left out.
// two fixed components, so a re-render keeps the same component type and does not remount the subtree
const WinStill=({t1=1,children})=>t1>=1?<g>{children}</g>:null, WinLive=({t0=0,t1=1,children})=><Show t0={t0} t1={t1} dur={D}>{children}</Show>;
const wn=still=>still?WinStill:WinLive;
// fade a group down to `to` from `from` on (a finished idea steps back when the next one arrives); still = the end state
const Dim=({still,from,to=.35,children})=>still?<g opacity={to}>{children}</g>:<g><animate attributeName="opacity" values={`1;1;${to};${to}`} keyTimes={`0;${from};${+(from+.05).toFixed(3)};1`} dur={D} repeatCount="indefinite"/>{children}</g>;
// text that changes in steps: items[i] shows from its time to the next one's; the last stays to the end of the loop
const Count=({x,y,items,t0,t1,c,a,size,still})=>{const n=items.length,st={...(c?{fill:c}:{}),...(size?{fontSize:size,fontWeight:700}:{})};
if(still)return <text x={x} y={y} textAnchor={a} className="fb" style={st}>{items[n-1]}</text>;
return <g>{items.map((s,i)=>{const s0=+(t0+(t1-t0)*i/Math.max(1,n-1)).toFixed(4),s1=i<n-1?+(t0+(t1-t0)*(i+1)/(n-1)).toFixed(4):1;
return <text key={i} x={x} y={y} textAnchor={a} className="fb" style={st} opacity="0"><animate attributeName="opacity" calcMode="discrete" keyTimes={s1<1?`0;${s0};${s1}`:`0;${s0}`} values={s1<1?"0;1;0":"0;1"} dur={D} repeatCount="indefinite"/>{s}</text>})}</g>};
// a cell of a page (one key), and a page of cells whose centre is cx; `hi` marks the key the search follows
const Cell=({x,y,w,h,t,c=GREY,fill=BG,tc})=><g><rect x={x} y={y} width={w} height={h} fill={fill} stroke={c}/><text x={x+w/2} y={y+h/2+3.5} textAnchor="middle" className="fl" style={tc?{fill:tc}:undefined}>{t}</text></g>;
const Node=({cx,y,keys,w=46,h=24,hi=-1,lit,ghost})=>{const n=ghost?2:keys.length,x=cx-n*w/2;
return <g opacity={ghost?.55:undefined}>{Array.from({length:n},(_,i)=><Cell key={i} x={x+i*w} y={y} w={w} h={h} t={ghost?"…":keys[i]} c={lit?BLUE:GREY} fill={i===hi?FB:lit?LB:ghost?SURFACE_2:BG} tc={i===hi||lit?BLUE:undefined}/>)}</g>};
const cellX=(cx,n,w,i)=>cx-n*w/2+i*w+w/2;
const Pill=({x,y,w,h=22,t,c=GREY,fill=BG,tc,a="middle"})=><g><rect x={x} y={y} width={w} height={h} rx={5} fill={fill} stroke={c}/><text x={a==="middle"?x+w/2:x+8} y={y+h/2+3.5} textAnchor={a==="middle"?"middle":"start"} className="fl" style={tc?{fill:tc}:undefined}>{t}</text></g>;
// the user's phone is sky
const Phone=({x,y,w=96,h=44,t,s})=><g><rect x={x} y={y} width={w} height={h} rx={7} fill={BG} stroke={CAT_TEAL} strokeWidth="1.5"/><text x={x+w/2} y={y+(s?h/2-3:h/2+4)} textAnchor="middle" className="fb">{t}</text>{s&&<text x={x+w/2} y={y+h/2+12} textAnchor="middle" className="fl">{s}</text>}</g>;
const Big=({x,y,t,c,a,size=20})=><text x={x} y={y} textAnchor={a} className="fb" style={{fontSize:size,fontWeight:700,...(c?{fill:c}:{})}}>{t}</text>;

// ---------- 1 · every page, or four ----------
function ScanFig({still,uid=""}){const M=`ix1${uid}`,Win=wn(still);
const cols=12,rows=7,x0=14,y0=108,px=23,py=19,TA=.27,TB=.47,sl=(TB-TA)/rows;
const tile=(i,c,fill)=><rect key={i} x={x0+(i%cols)*px} y={y0+Math.floor(i/cols)*py} width={18} height={14} rx={2} fill={fill} stroke={c}/>;
const row=r=>Array.from({length:cols},(_,i)=>tile(r*cols+i,RED,LR));
// the read head: sweeps each row left to right, then back to the start of the next
const kt=[0],xs=[x0],ys=[y0],xE=x0+cols*px-6;for(let r=0;r<rows;r++){const s=TA+r*sl;kt.push(s,s+sl*.9);xs.push(x0,xE);ys.push(y0-2+r*py,y0-2+r*py)}kt.push(1);xs.push(xE);ys.push(y0-2+(rows-1)*py);
const f4=a=>a.map(v=>+v.toFixed(4)).join(";");
const head=!still&&<rect x={x0} y={y0-2} width={4} height={18} fill={RED} opacity="0"><animate attributeName="x" values={f4(xs)} keyTimes={f4(kt)} dur={D} repeatCount="indefinite"/><animate attributeName="y" values={f4(ys)} keyTimes={f4(kt)} dur={D} repeatCount="indefinite"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes={f4([0,TA,TA+.003,TB,TB+.01,1])} dur={D} repeatCount="indefinite"/></rect>;
const left=<Dim still={still} from={.5} to={.4}><T x={14} y={84} t="without an index" b/><T x={14} y={98} t={`the table: ${N.pages} pages, ~${N.rowsPerPage} rows each`}/>
{Array.from({length:cols*rows},(_,i)=>tile(i,GREY,BG))}
{still?<g>{Array.from({length:rows},(_,r)=>row(r))}</g>:Array.from({length:rows},(_,r)=><Win key={r} t0={+(TA+r*sl).toFixed(4)}>{row(r)}</Win>)}{head}
{!still&&<Win t0={0} t1={TA}><T x={14} y={262} t="her 140 orders: on which pages?"/></Win>}
<Count x={14} y={262} items={["0 s","3 s","6 s","9 s","12 s",`≈ ${N.scan}`]} t0={TA} t1={TB} c={RED} size={22} still={still}/>
<Win t0={TA}><T x={110} y={262} t="to read every page"/></Win></Dim>;
const R=[1,3,5,7],yR=r=>112+r*26,tp=34,cxR=486,lit=[0,2,3,5];
const tx=(r,i)=>cxR-(R[r]*tp-8)/2+i*tp,cl=r=>tx(r,lit[r])+13;
const tileR=(r,i,c,fill)=><rect key={`${r}-${i}`} x={tx(r,i)} y={yR(r)} width={26} height={14} rx={2} fill={fill} stroke={c}/>;
const tc=14,tpx=17,tx0=380,rowsT=[222,235],hit=[3,9,15,20,24,26];
const tileT=(i,c,fill)=><rect key={i} x={tx0+(i%tc)*tpx} y={rowsT[Math.floor(i/tc)]} width={13} height={9} rx={1.5} fill={fill} stroke={c}/>;
const hx=i=>tx0+(i%tc)*tpx+6.5,hy=i=>rowsT[Math.floor(i/tc)];
const tree=<g><T x={336} y={84} t="with an index on customer_id" b/><T x={336} y={98} t="a tree of pages, four levels deep"/>
{R.flatMap((n,r)=>Array.from({length:n},(_,i)=>tileR(r,i,GREY,BG)))}{["root","signpost","signpost","leaf"].map((t,r)=><T key={r} x={336} y={yR(r)+11} t={t}/>)}
<T x={336} y={232} t="table"/>{Array.from({length:28},(_,i)=>tileT(i,GREY,BG))}</g>;
const reads=[0,1,2,3].map(r=><g key={r}>{tileR(r,lit[r],BLUE,LB)}<T x={624} y={yR(r)+11} t={r+1} a="end" c={BLUE} b/>{r>0&&<Ar x1={cl(r-1)} y1={yR(r-1)+14} x2={cl(r)} y2={yR(r)-1} m={M} c={BLUE}/>}</g>);
const s3=<g><Win t0={.5}>{tree}</Win>{reads.map((g,r)=><Win key={r} t0={+(.52+r*.06).toFixed(3)}>{g}{!still&&r>0&&<Dot x1={cl(r-1)} x2={cl(r)} y={yR(r-1)+14} y2={yR(r)-1} t0={+(.52+r*.06).toFixed(3)} t1={+(.57+r*.06).toFixed(3)} dur={D}/>}</Win>)}</g>;
const s4=<g>{hit.map(i=><line key={i} x1={cl(3)} y1={yR(3)+14} x2={hx(i)} y2={hy(i)} stroke={SUCCESS}/>)}{hit.map(i=>tileT(i,SUCCESS,SUCCESS_TINT))}
<T x={336} y={266} t="4 index pages + her rows" b c={SUCCESS}/><T x={336} y={280} t="every other table page stays unread"/></g>;
const caps=[[`1 · the orders table is about ${N.pages} pages, and Priya's rows could be on any of them`,INK],["2 · with no index, the database reads page after page until it has seen them all",RED],["3 · with an index: four reads down a small tree find where customer 77's rows are",BLUE],["4 · then only the table pages that hold her rows",SUCCESS]];
const q=<g><Pill x={205} y={36} w={230} t="WHERE customer_id = 77"/></g>;
return <Fig still={still} h={290} id={`ix1t${uid}`} M={M} caps={caps} title={`Finding Priya's orders, customer 77, in an orders table of about ${N.pages} pages, some ${N.size}, about ${N.rowsPerPage} rows to a page. With no index the database reads every page, one after another: about ${N.scan} for one tap. With an index on customer_id (itself about ${N.indexSize}) it reads four index pages, a root, two signpost pages and a leaf, which name where her rows are, and then reads only the few table pages that hold them.`}
base={<g>{q}{left}</g>} g={[null,null,s3,s4]} last={<g>{s3}{s4}</g>}/>}

// ---------- 2 · a B-tree lookup ----------
function FindFig({still,uid=""}){const M=`ix2${uid}`;
const Y=[46,110,174,238],W=46;
const P={root:{cx:330,keys:["1","130","260"]},A:{cx:150,keys:["1","35","70","105"]},E:{cx:215,keys:["70","74","78","82"]},H:{cx:215,keys:["74","76","77","77"]}};
const cx=(p,i)=>cellX(p.cx,p.keys.length,W,i);
const lines=[[cx(P.root,0),Y[0],P.A.cx,Y[1]],[cx(P.root,1),Y[0],360,Y[1]],[cx(P.root,2),Y[0],520,Y[1]],[cx(P.A,1),Y[1],62,Y[2]],[cx(P.A,2),Y[1],P.E.cx,Y[2]],[cx(P.A,3),Y[1],372,Y[2]],[cx(P.E,0),Y[2],62,Y[3]],[cx(P.E,1),Y[2],P.H.cx,Y[3]]];
const base=<g>{lines.map(([a,b,c,d],i)=><line key={i} x1={a} y1={b+24} x2={c} y2={d} stroke={GREY}/>)}
<Node cx={330} y={Y[0]} keys={P.root.keys}/><Node cx={P.A.cx} y={Y[1]} keys={P.A.keys}/><Node cx={360} y={Y[1]} ghost/><Node cx={520} y={Y[1]} ghost/>
<Node cx={62} y={Y[2]} ghost/><Node cx={P.E.cx} y={Y[2]} keys={P.E.keys}/><Node cx={372} y={Y[2]} ghost/><Node cx={62} y={Y[3]} ghost/><Node cx={P.H.cx} y={Y[3]} keys={P.H.keys}/>
{["root","signposts","signposts","leaves"].map((t,i)=><T key={i} x={630} y={Y[i]+16} t={t} a="end"/>)}
<T x={470} y={196} t="page reads"/></g>;
const hop=(i,x1,y1,x2,y2)=>!still&&<Dot x1={x1} x2={x2} y={y1+24} y2={y2} t0={+(.02+i*.25).toFixed(3)} t1={+(.09+i*.25).toFixed(3)} dur={D}/>;
const s1=<g><Node cx={330} y={Y[0]} keys={P.root.keys} hi={0} lit/></g>;
const s2=<g><Ar x1={lines[0][0]} y1={Y[0]+24} x2={150+2} y2={Y[1]-1} m={M} c={BLUE}/><Node cx={P.A.cx} y={Y[1]} keys={P.A.keys} hi={2} lit/>{hop(1,...lines[0])}</g>;
const s3=<g><Ar x1={lines[4][0]} y1={Y[1]+24} x2={P.E.cx} y2={Y[2]-1} m={M} c={BLUE}/><Node cx={P.E.cx} y={Y[2]} keys={P.E.keys} hi={1} lit/>{hop(2,...lines[4])}</g>;
const s4=<g><Ar x1={lines[7][0]} y1={Y[2]+24} x2={P.H.cx} y2={Y[3]-1} m={M} c={BLUE}/><Node cx={P.H.cx} y={Y[3]} keys={P.H.keys} hi={2} lit/>{hop(3,...lines[7])}
<Ar x1={cellX(215,4,W,2)} y1={Y[3]+24} x2={cellX(215,4,W,2)} y2={Y[3]+38} m={M} c={BLUE}/><T x={cellX(215,4,W,2)} y={Y[3]+52} t="77's entries, each pointing to its table row" a="middle" c={BLUE}/>
<T x={630} y={284} t={`4 page reads for ${N.rows} rows;`} a="end" b/><T x={630} y={300} t="a table of a thousand rows would need 2" a="end"/></g>;
const counter=<Count x={470} y={236} items={["1","2","3","4"]} t0={.02} t1={.77} c={BLUE} size={34} still={still}/>;
const caps=[["1 · the root page says which child covers customer 77",BLUE],["2 · that signpost page narrows it down, and points on",BLUE],["3 · the next signpost page points to one leaf",BLUE],[`4 · the leaf holds 77's entries: 4 reads for ${N.rows} rows (a thousand rows: 2)`,BLUE]];
return <Fig still={still} h={312} id={`ix2t${uid}`} M={M} caps={caps} title={`Looking up customer 77 in a B-tree of four levels. The root page, with keys 1, 130 and 260, points to the signpost page for 1 to 129. That page, with keys 1, 35, 70 and 105, points to the next signpost page, for 70 to 104. That page, with keys 70, 74, 78 and 82, points to the leaf for 74 to 77. The leaf holds customer 77's entries, each pointing to its row in the table. Four page reads for ${N.rows} rows; a table of a thousand rows would need two.`}
base={<g>{base}{counter}</g>} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 3 · a range ----------
function RangeFig({still,uid=""}){const M=`ix3${uid}`,Win=wn(still);
const LX=i=>10+i*128,CW=36,CY=134,CH=26;
const L=[["17:40","18:12","18:34"],["18:51","19:03","19:15"],["19:28","19:41","19:52"],["19:58","20:04","20:17"],["20:33","20:41","20:56"]];
const PK=L.map(l=>l[0]),PW=52,PCX=330,PY=50;
const lc=(l,j)=>LX(l)+j*CW+CW/2;
const leaf=(l,j,c,fill,tc)=><Cell key={`${l}${j}`} x={LX(l)+j*CW} y={CY} w={CW} h={CH} t={L[l][j]} c={c} fill={fill} tc={tc}/>;
const base=<g>{PK.map((_,i)=><line key={i} x1={cellX(PCX,5,PW,i)} y1={PY+26} x2={LX(i)+54} y2={CY} stroke={GREY}/>)}<Node cx={PCX} y={PY} keys={PK} w={PW} h={26}/><Pill x={10} y={52} w={170} t="created_at ≥ 19:00" c={BLUE}/><Ar x1={182} y1={63} x2={197} y2={63} m={M}/>
{L.map((ls,l)=><g key={l} opacity={l===0||l===4?.6:undefined}>{ls.map((_,j)=>leaf(l,j,GREY,BG))}</g>)}
{[0,1,2,3].map(l=><Ar key={l} x1={LX(l)+108} y1={CY+13} x2={LX(l+1)-1} y2={CY+13} m={M}/>)}<T x={10} y={222} t="each leaf is linked to the next"/></g>;
const lit=(l,j,t0)=><Win key={`${l}${j}`} t0={t0}>{leaf(l,j,BLUE,LB,BLUE)}</Win>;
const link=(l,t0)=><Win t0={t0}><Ar x1={LX(l)+108} y1={CY+13} x2={LX(l+1)-1} y2={CY+13} m={M} c={BLUE}/></Win>;
const hopDot=(x1,x2,t0)=>!still&&<Dot x1={x1} x2={x2} y={CY+13} t0={t0} t1={+(t0+.05).toFixed(3)} dur={D}/>;
const s1=<g><Ar x1={cellX(PCX,5,PW,1)} y1={PY+26} x2={LX(1)+54} y2={CY-1} m={M} c={BLUE}/><Cell x={PCX-130+PW} y={PY} w={PW} h={26} t="18:51" c={BLUE} fill={FB} tc={BLUE}/>{!still&&<Dot x1={cellX(PCX,5,PW,1)} x2={LX(1)+54} y={PY+28} y2={CY-4} t0={.03} t1={.12} dur={D}/>}{lit(1,1,.13)}
<Win t0={0} t1={.25}><T x={lc(1,1)} y={CY+CH+16} t="first key ≥ 19:00" a="middle" c={BLUE}/></Win></g>;
const s2=<g>{lit(1,2,.3)}{hopDot(lc(1,1),lc(1,2),.29)}</g>;
const s3=<g>{link(1,.52)}{hopDot(lc(1,2),lc(2,0),.52)}{lit(2,0,.56)}{lit(2,1,.6)}{hopDot(lc(2,0),lc(2,1),.59)}{lit(2,2,.64)}{hopDot(lc(2,1),lc(2,2),.63)}{link(2,.68)}{hopDot(lc(2,2),lc(3,0),.68)}{lit(3,0,.72)}
<path d={`M${lc(1,1)-18} 168 V174 H${lc(3,0)+18} V168`} fill="none" stroke={BLUE}/><T x={(lc(1,1)+lc(3,0))/2} y={192} t="7 pm to 8 pm: 6 entries read" a="middle" c={BLUE} b/></g>;
const s4=<g>{hopDot(lc(3,0),lc(3,1),.77)}<rect x={LX(3)+CW-2} y={CY-3} width={4} height={CH+6} fill={INK}/><T x={lc(3,1)} y={CY+CH+34} t="20:04: past 8 pm," a="middle" b/><T x={lc(3,1)} y={CY+CH+48} t="stop" a="middle" b/>
<T x={10} y={252} t="one search down the tree, then only the entries in the range" b c={BLUE}/></g>;
const caps=[["1 · find the first key at or after 7 pm the usual way: down the tree to a leaf",BLUE],["2 · then read along the leaf, one entry after another, already in order",BLUE],["3 · at the end of a leaf, follow the link to the next leaf and keep going",BLUE],["4 · stop at the first key past 8 pm: nothing else is read",BLUE]];
return <Fig still={still} h={264} id={`ix3t${uid}`} M={M} caps={caps} title="A range search on created_at, 7 pm to 8 pm. A parent page holds the first key of each leaf: 17:40, 18:51, 19:28, 19:58 and 20:33. The search for 19:00 goes down the usual way to the leaf that starts at 18:51 and finds its first key at or after 19:00, 19:03. It reads along that leaf in order, follows the links to the next leaves, and keeps reading: six entries in all, up to 19:58. It stops at 20:04, the first key past 8 pm. Nothing else is read."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 4 · a split ----------
function SplitFig({still,uid=""}){const M=`ix4${uid}`,Win=wn(still);
const PY=56,LY=150,W=64,LW=40;
const newP=<g><Node cx={320} y={PY} keys={["1","61","70","130"]} w={W} h={26} hi={2} lit/></g>;
const gl=<g><Node cx={70} y={LY} ghost w={46} h={26}/><Node cx={570} y={LY} ghost w={46} h={26}/></g>;
const oc=i=>cellX(320,3,W,i),nc=i=>cellX(320,4,W,i);
const ln=(x1,x2,c=GREY)=><line x1={x1} y1={PY+26} x2={x2} y2={LY} stroke={c}/>;
const oldS=<g><Node cx={320} y={PY} keys={["1","61","130"]} w={W} h={26}/>{ln(oc(0),70)}{ln(oc(2),570)}<Win t0={0} t1={.5}>{ln(oc(1),320)}</Win><Win t0={.5} t1={.75}>{ln(oc(1),250)}</Win></g>;
const s1=<g><Win t0={0} t1={.75}>{oldS}</Win><Win t0={0} t1={.5}><Node cx={320} y={LY} keys={["61","66","70","74"]} w={LW} h={26}/><T x={320} y={LY+48} t={`full: 4 of 4 keys here (a real page holds about ${N.keysPerPage})`} a="middle"/></Win></g>;
const s2=<g><Win t0={.25} t1={.5}><Pill x={432} y={LY+2} w={86} t="insert 68" c={BLUE} fill={LB} tc={BLUE}/><Ar x1={430} y1={LY+13} x2={403} y2={LY+13} m={M} c={BLUE}/>{!still&&<Dot x1={430} x2={405} y={LY+13} t0={.3} t1={.45} dur={D}/>}</Win></g>;
const s3=<g><Cell x={190} y={LY} w={LW} h={26} t="61"/><Cell x={230} y={LY} w={LW} h={26} t="66"/><Cell x={270} y={LY} w={LW} h={26} t="68" c={BLUE} fill={FB} tc={BLUE}/><Cell x={330} y={LY} w={LW} h={26} t="70"/><Cell x={370} y={LY} w={LW} h={26} t="74"/>
<Ar x1={310} y1={LY+13} x2={328} y2={LY+13} m={M}/><T x={310} y={LY+48} t="two half-full leaves" a="middle"/></g>;
const s4=<g><Win t0={.75}>{newP}{ln(nc(0),70)}{ln(nc(1),250,BLUE)}{ln(nc(2),370,BLUE)}{ln(nc(3),570)}</Win>{!still&&<Dot x1={370} x2={nc(2)} y={LY-2} y2={PY+28} t0={.78} t1={.88} dur={D}/>}
<T x={320} y={236} t="the tree got wider, not taller" a="middle" b c={BLUE}/><T x={320} y={254} t="only a split of the root adds a level" a="middle"/></g>;
const caps=[["1 · a leaf holds as many keys as fit in its page: this one is full",INK],["2 · one more key arrives, 68, and it belongs in this leaf",BLUE],["3 · the leaf splits into two half-full leaves",BLUE],["4 · the parent gains one signpost, 70: the tree grows wider, almost never taller",BLUE]];
return <Fig still={still} h={266} id={`ix4t${uid}`} M={M} caps={caps} title="A B-tree leaf splits. Under a parent page with keys 1, 61 and 130 sits a full leaf holding 61, 66, 70 and 74 (a real page holds about 250 keys). The key 68 arrives, and the leaf splits into two half-full leaves, 61, 66 and 68, and 70 and 74. The parent gains one signpost, 70. The tree grows wider, not taller; only a split of the root adds a level."
base={gl} g={[s1,s2,s3,s4]} last={<g>{s3}{s4}</g>}/>}

// ---------- 5 · a composite index ----------
function CompositeFig({still,uid=""}){const M=`ix5${uid}`,Win=wn(still);
const RH=16,Y0=46,X=10,BW=312;
const B=[[75,["Dec 1 12:20","Dec 5 20:05","today 19:41"]],[76,["Nov 29 18:15","Dec 5 19:30","today 19:22"]],[77,["…120 older","…15 more","Nov 28 19:40","Dec 1 12:15","Dec 4 20:05","Dec 5 18:48","today 19:12"]],[78,["Dec 2 13:10","today 19:02","today 19:25"]]];
let y=Y0;const pos=B.map(([id,rs])=>{const b={id,rs,y,h:rs.length*RH+8};y+=b.h+6;return b});
const ry=(b,i)=>b.y+4+i*RH,txt=(b,i,c,t)=><T key={`${b.id}${i}`} x={112} y={ry(b,i)+12} t={t??`${b.id} · ${b.rs[i]}`} c={c}/>;
const b77=pos[2];
const base=<g>{pos.map(b=><g key={b.id}><rect x={X} y={b.y} width={BW} height={b.h} fill={BG} stroke={GREY}/><T x={X+10} y={b.y+16} t={`customer ${b.id}`} b/>
{b.rs.map((r,i)=>b.id===77&&i<2?txt(b,i,undefined,i===0?"… 120 older orders":"… 15 more"):txt(b,i))}</g>)}
<T x={340} y={Y0+8} t="SELECT … WHERE customer_id = 77"/><T x={340} y={Y0+22} t="ORDER BY created_at DESC LIMIT 20"/></g>;
const s1=<Win t0={0} t1={.25}><T x={340} y={Y0+54} t="sorted by customer_id, then by created_at:" b/><T x={340} y={Y0+70} t="each customer's orders are one block,"/><T x={340} y={Y0+84} t="oldest first, newest at the end of it"/></Win>;
const order=[6,5,4,3,2,1];
const litRow=(i,k)=><Win key={i} t0={+(.27+k*.03).toFixed(3)}><rect x={108} y={ry(b77,i)} width={206} height={RH-1} fill={LB} stroke={BLUE}/>{txt(b77,i,BLUE,i===1?"… 15 more":undefined)}</Win>;
const s2=<g><Dim still={still} from={.75} to={.4}>{order.map(litRow)}</Dim>
<Win t0={.25} t1={.5}><Ar x1={332} y1={ry(b77,6)+8} x2={332} y2={ry(b77,1)+8} m={M} c={BLUE}/><T x={342} y={ry(b77,6)+11} t="start: the end of 77's block" c={BLUE} b/><T x={342} y={ry(b77,3)+2} t="read backwards:" c={BLUE} b/><T x={342} y={ry(b77,3)+16} t="20 entries, newest first" c={BLUE}/></Win>
{!still&&<Dot x1={332} x2={332} y={ry(b77,6)+8} y2={ry(b77,1)+8} t0={.3} t1={.46} dur={D}/>}</g>;
const s3=<g><line x1={112} y1={ry(b77,1)-1} x2={X+BW} y2={ry(b77,1)-1} stroke={INK} strokeDasharray="4 3" strokeWidth="1.5"/>
<Win t0={.5} t1={.75}><T x={342} y={ry(b77,1)+2} t="20 entries read: stop" b/><T x={342} y={ry(b77,1)+18} t="the other 120 are never read"/><T x={342} y={ry(b77,1)+32} t="nothing to sort: already in order"/></Win></g>;
const today=[];pos.forEach(b=>b.rs.forEach((r,i)=>{if(r.startsWith("today"))today.push([b,i])}));
const s4=<g>{today.map(([b,i])=><g key={`${b.id}${i}`}><rect x={108} y={ry(b,i)} width={206} height={RH-1} fill={LR} stroke={RED}/>{txt(b,i,RED)}</g>)}
<T x={342} y={ry(b77,1)+2} t="WHERE created_at ≥ 7 pm today" c={RED}/><T x={342} y={ry(b77,1)+20} t="its matches sit in every block:" c={RED} b/><T x={342} y={ry(b77,1)+36} t="this index can't find them" c={RED} b/></g>;
const caps=[["1 · entries are sorted by customer, then by time inside each customer",INK],["2 · her latest 20: jump to the end of 77's block and read backwards",BLUE],["3 · after 20 entries, stop: no sort and no wasted reads",BLUE],["4 · orders since 7 pm sit in every block, so this index can't find them",RED]];
return <Fig still={still} h={356} id={`ix5t${uid}`} M={M} caps={caps} title="An index on customer_id and created_at, as a sorted list in blocks by customer: 75, 76, 77, 78, each in time order. For customer 77's latest 20 orders the database jumps to the end of 77's block and reads backwards, newest first, for 20 entries, then stops: the 120 older entries are never read and nothing needs sorting. Orders placed since 7 pm today are spread through every customer's block, so this index cannot find them."
base={base} g={[s1,s2,s3,s4]} last={<g>{s2}{s3}{s4}</g>}/>}

// ---------- 6 · a covering index ----------
function CoveringFig({still,uid=""}){const M=`ix6${uid}`,Win=wn(still);
const E=[["today 19:12","9101","cooking","2490"],["Dec 5 18:48","9033","delivered","1840"],["Dec 4 20:05","9012","cancelled","0"],["Dec 1 12:15","8977","delivered","3120"]];
const ey=i=>64+i*21,ty=i=>62+i*15,T2=i=>250+i*19;
const hit=[5,1,7,3,8];
const panel=(y,h,tag)=><g><rect x={10} y={y} width={620} height={h} rx={8} fill={SURFACE_2} stroke={GREY}/><text x={622} y={y+h-8} textAnchor="end" className="fk">{tag}</text></g>;
const lane1=<g><T x={20} y={54} t="index (customer_id, created_at)" b/><T x={450} y={54} t="orders table" b/>
{E.map(([t],i)=><g key={i}><rect x={20} y={ey(i)} width={290} height={17} fill={BG} stroke={GREY}/><T x={28} y={ey(i)+12} t={`77 · ${t}`}/></g>)}<rect x={20} y={ey(4)} width={290} height={17} fill={BG} stroke={GREY}/><T x={28} y={ey(4)+12} t="… 16 more entries"/>
{Array.from({length:9},(_,i)=><rect key={i} x={450} y={ty(i)} width={96} height={11} rx={2} fill={BG} stroke={GREY}/>)}</g>;
const arrows=hit.map((t,i)=><Ar key={i} x1={312} y1={ey(i)+8.5} x2={448} y2={ty(t)+5.5} m={M} c={RED}/>);
const s2=<g>{arrows}{hit.map(t=><rect key={t} x={450} y={ty(t)} width={96} height={11} rx={2} fill={LR} stroke={RED}/>)}{!still&&<g><Dot x1={312} x2={446} y={ey(0)+8.5} y2={ty(5)+5.5} t0={.06} t1={.15} dur={D}/><Dot x1={312} x2={446} y={ey(2)+8.5} y2={ty(7)+5.5} t0={.12} t1={.21} dur={D}/></g>}
<T x={20} y={200} t="20 entries: 20 table reads, one page each" c={RED} b/></g>;
const s3=<g>{panel(222,124,"WITH INCLUDE")}<T x={20} y={240} t="same index, INCLUDE (id, status, total_cents)" b/>{E.map(([t,id,st,tot],i)=><g key={i}><rect x={20} y={T2(i)} width={290} height={17} fill={SUCCESS_TINT} stroke={SUCCESS}/><T x={28} y={T2(i)+12} t={`77 · ${t}`}/><T x={130} y={T2(i)+12} t={`${id} · ${st} · ${tot}`} c={SUCCESS}/></g>)}<rect x={20} y={T2(4)} width={290} height={17} fill={SUCCESS_TINT} stroke={SUCCESS}/><T x={28} y={T2(4)+12} t="… 16 more entries"/></g>;
const s4=<g><Big x={340} y={292} t="0 table reads" c={SUCCESS} size={22}/><T x={340} y={310} t="the leaf already holds id, status and total"/><T x={340} y={324} t="an index-only scan"/></g>;
const caps=[["1 · the index finds Priya's 20 orders, newest first",INK],["2 · but each entry sends the database to a table page for id, status and total",RED],["3 · INCLUDE (id, status, total_cents) puts those columns in the leaf entries",SUCCESS],["4 · now the screen is answered from the index alone: no table reads",SUCCESS]];
return <Fig still={still} h={356} id={`ix6t${uid}`} M={M} caps={caps} title="A covering index. Top: the index on customer_id and created_at finds Priya's 20 newest orders, but each of the 20 entries sends the database to a different table page to fetch the id, status and total: 20 table reads. Bottom: the same index with INCLUDE (id, status, total_cents) holds those columns in its leaf entries, so the screen is answered from the index alone, with no table reads."
base={<g>{panel(36,176,"WITHOUT INCLUDE")}<Dim still={still} from={.5} to={.45}>{lane1}<Win t0={.25}>{s2}</Win></Dim></g>} g={[null,null,s3,s4]} last={<g>{s3}{s4}</g>}/>}

// ---------- 7 · the planner's choice ----------
function PlanFig({still,uid=""}){const M=`ix7${uid}`,Win=wn(still);
const X0=60,X1=600,YA=262;
const seq=x=>118-12*(x-60)/540,idx=x=>252-202*(x-60)/240;
const cx=223.5,cy=seq(cx);
const base=<g><line x1={X0} y1={YA} x2={X1} y2={YA} stroke={INK}/><line x1={X0} y1={YA} x2={X0} y2={44} stroke={INK}/><T x={X0-6} y={52} t="cost" a="end"/><T x={X0} y={278} t="0" a="middle"/><T x={X1} y={278} t="100%" a="middle"/><T x={330} y={316} t="share of the table the query returns" a="middle" b/></g>;
const s1=<g><line x1={X0} y1={seq(X0)} x2={X1} y2={seq(X1)} stroke={INK} strokeWidth="2.5"/><T x={X1} y={seq(X1)-10} t="sequential scan" a="end" b/><T x={X1} y={seq(X1)+22} t="reads every page, whatever the query returns" a="end"/></g>;
const s2=<g><line x1={X0} y1={idx(X0)} x2={300} y2={idx(300)} stroke={BLUE} strokeWidth="2.5"/><T x={308} y={56} t="index scan" b/><T x={308} y={70} t="each row can be another page, elsewhere"/><T x={308} y={84} t="the cost keeps climbing"/></g>;
const s3=<g><circle cx={cx} cy={cy} r={7} fill={FB} stroke={BLUE} strokeWidth="2"/><T x={cx-14} y={cy-14} t="the planner switches" a="end" b c={BLUE}/></g>;
const mk=(x,y,t,a)=><g><line x1={x} y1={y} x2={x} y2={YA} stroke={GREY} strokeDasharray="3 3"/><circle cx={x} cy={YA} r={4} fill={INK}/><T x={x} y={296} t={t} a={a}/></g>;
const idxLit=<g><rect x={304} y={46} width={72} height={14} rx={4} fill={LB} stroke={BLUE}/><T x={308} y={56} t="index scan" b c={BLUE}/></g>;
const seqLit=<g><rect x={X1-112} y={seq(X1)-24} width={116} height={17} rx={4} fill={LB} stroke={BLUE}/><T x={X1} y={seq(X1)-10} t="sequential scan" a="end" b c={BLUE}/></g>;
const path=`M80 ${idx(80).toFixed(1)} L${cx} ${cy.toFixed(1)} L560 ${seq(560).toFixed(1)}`;
const slide=!still&&<g opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.76;.78;.98;1" dur={D} repeatCount="indefinite"/><circle r={9} fill={FB} opacity=".5"/><circle r={5} fill={BLUE}/><animateMotion path={path} dur={D} repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;.76;.96;1"/></g>;
const s4=<g>{mk(80,idx(80),"cooking now: tens of thousands of rows","start")}{mk(560,seq(560),"delivered: nearly all","end")}
{!still&&<Win t0={.76} t1={.83}>{idxLit}</Win>}<Win t0={.83}>{seqLit}</Win>{slide}
<circle cx={80} cy={idx(80)} r={4} fill={BLUE}/><circle cx={560} cy={seq(560)} r={4} fill={BLUE}/></g>;
const caps=[["1 · a sequential scan costs the same however many rows are wanted: it reads the table",INK],["2 · an index scan costs more with every row it returns: each can be another page",BLUE],["3 · past a share of the table that depends on the data, the planner switches",BLUE],["4 · cooking now: tens of thousands of rows, use the index; delivered: nearly all, read the table",BLUE]];
return <Fig still={still} h={326} id={`ix7t${uid}`} M={M} caps={caps} title="The cost of each plan as the query returns more of the table. A sequential scan costs about the same whatever the share, because it reads every page. An index scan costs more with every row it returns. The lines cross at a share that depends on the data, and there the planner switches. Orders that are cooking now are tens of thousands of rows, so the index is cheaper; orders that were delivered are nearly the whole table, so reading the table is cheaper."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 8 · what an index costs ----------
function CostFig({still,uid=""}){const M=`ix8${uid}`,Win=wn(still);
const TG=[["orders table","the row itself"],["primary key index","(id)"],["index","(customer_id, created_at)"],["index","(restaurant_id, status)"]];
const ty=i=>46+i*62;
const base=<g><Bx x={10} y={126} w={160} h={46} t="INSERT order 9101" s="one new row"/>{TG.map(([t,s],i)=><Bx key={i} x={350} y={ty(i)} w={280} h={40} t={t} s={s}/>)}</g>;
const w=i=>{const t0=+(i*.25+.02).toFixed(3);return <g key={i}><Ar x1={172} y1={149} x2={346} y2={ty(i)+20} m={M} c={BLUE}/><Bx x={350} y={ty(i)} w={280} h={40} t={TG[i][0]} s={TG[i][1]} c={BLUE} fill={LB}/><T x={620} y={ty(i)+14} t={`write ${i+1}`} a="end" c={BLUE} b/>{!still&&<Dot x1={172} x2={346} y={149} y2={ty(i)+20} t0={t0} t1={+(t0+.1).toFixed(3)} dur={D}/>}</g>};
const cnt=i=><Win key={i} t0={i/4} t1={(i+1)/4}><Big x={90} y={226} t={`${i+1} write${i?"s":""}`} a="middle" c={BLUE} size={20}/></Win>;
const s4=<g><Big x={90} y={226} t="1 insert = 4 writes" a="middle" c={RED} size={15}/><T x={90} y={246} t="each one may split a page" a="middle"/><T x={90} y={260} t="and is logged for recovery" a="middle"/><T x={10} y={286} t="with 8 indexes: 9 writes for every order"/></g>;
const caps=[["1 · placing order 9101 writes the row into the orders table",INK],["2 · and an entry in the primary key's index",BLUE],["3 · and an entry in the (customer_id, created_at) index",BLUE],["4 · and (restaurant_id, status): one insert, four writes; eight indexes would make nine",RED]];
return <Fig still={still} h={298} id={`ix8t${uid}`} M={M} caps={caps} title="What indexes cost. Placing order 9101 is one insert, but it writes the row into the orders table, then an entry into the primary key index, then an entry into the index on customer and time, then an entry into the index on restaurant and status: four writes for one insert, each of which may split a page and each of which is logged for recovery. With eight indexes on the table, every order would be nine writes."
base={base} g={[<g key="a">{w(0)}{cnt(0)}</g>,<g key="b">{w(1)}{cnt(1)}</g>,<g key="c">{w(2)}{cnt(2)}</g>,<g key="d">{w(3)}{s4}</g>]} last={<g>{w(0)}{w(1)}{w(2)}{w(3)}{s4}</g>}/>}

// ---------- 9 · LSM write path ----------
function LsmWriteFig({still,uid=""}){const M=`ix9${uid}`,Win=wn(still);
const MY=58,RY=i=>MY+32+i*14;
const rows=[["rider 4 · 20:04",0],["rider 9 · 20:04",1]];
const r30=r=><T x={178} y={RY(r)} t="rider 30 · 20:05"/>;
const leo=<g><rect x={174} y={RY(2)-11} width={182} height={14} fill={LB} stroke={BLUE}/><T x={178} y={RY(2)} t="rider 12 · 20:05" c={BLUE} b/></g>;
const base=<g><rect x={150} y={36} width={480} height={118} rx={8} fill={SURFACE_2} stroke={GREY}/><rect x={150} y={166} width={480} height={192} rx={8} fill={SURFACE_2} stroke={GREY}/>
<text x={162} y={52} className="fk">MEMORY</text><text x={162} y={182} className="fk">DISK</text>
<Phone x={10} y={118} w={110} h={56} t="Leo's phone" s={`ping every ${N.ping}`}/>
<rect x={170} y={MY} width={190} height={84} fill={BG} stroke={GREY}/><T x={178} y={MY+14} t="memtable" b/><T x={246} y={MY+14} t="sorted, in memory"/>
<Bx x={170} y={190} w={190} h={44} t="commit log" s="on disk, appended in order"/><Bx x={392} y={190} w={104} h={44} t="SST 1" s="sorted file"/></g>;
const mem=(r,k)=><T key={k} x={178} y={RY(r[1])} t={r[0]}/>;
const s1=<g><Ar x1={122} y1={156} x2={168} y2={205} m={M} c={BLUE}/><Bx x={170} y={190} w={190} h={44} t="commit log" s="appended: sequential, fast" c={BLUE} fill={LB}/>{!still&&<Dot x1={122} x2={166} y={156} y2={204} t0={.03} t1={.12} dur={D}/>}</g>;
const s2=<g><Ar x1={122} y1={136} x2={168} y2={100} m={M} c={BLUE}/><Win t0={.35} t1={.75}>{leo}</Win>
{!still&&<Dot x1={122} x2={166} y={136} y2={101} t0={.28} t1={.37} dur={D}/>}<Win t0={.25} t1={.5}><T x={384} y={92} t="write done:" c={BLUE} b/><T x={384} y={106} t="in memory and on the log" c={BLUE}/></Win></g>;
const s3=<g><Win t0={.5} t1={.75}><T x={384} y={80} t="memtable full: written to disk" c={BLUE} b/><T x={384} y={94} t="in one go, as one sorted file" c={BLUE}/></Win><Ar x1={362} y1={122} x2={566} y2={186} m={M} c={BLUE}/>{!still&&<Dot x1={362} x2={564} y={122} y2={185} t0={.55} t1={.68} dur={D}/>}
<Win t0={.64}><Bx x={516} y={190} w={104} h={44} t="SST 2" s="sorted file" c={BLUE} fill={LB}/></Win></g>;
const s4=<g><rect x={392} y={190} width={228} height={44} fill={SURFACE_2} opacity=".6"/><Ar x1={444} y1={236} x2={490} y2={276} m={M} c={BLUE}/><Ar x1={568} y1={236} x2={532} y2={276} m={M} c={BLUE}/>{!still&&<g><Dot x1={444} x2={488} y={236} y2={275} t0={.78} t1={.86} dur={D}/><Dot x1={568} x2={534} y={236} y2={275} t0={.8} t1={.88} dur={D}/></g>}
<Bx x={436} y={278} w={150} h={46} t="SST 3" s="merged, newest wins" c={BLUE} fill={LB}/><T x={170} y={292} t="compaction, in the background:" c={BLUE} b/><T x={170} y={308} t="two files become one,"/><T x={170} y={322} t="the newest value per key kept"/></g>;
const caps=[[`1 · each ping from Leo's phone is appended to the commit log on disk`,BLUE],["2 · and put in the memtable in memory, kept sorted: the write is done",BLUE],["3 · a full memtable is written to disk as one sorted file",BLUE],["4 · in the background, compaction merges files, keeping the newest value per key",BLUE]];
return <Fig still={still} h={372} id={`ix9t${uid}`} M={M} caps={caps} title={`How an LSM tree takes Leo's pings, ${N.pings} writes a second across 50,000 riders. Each ping is appended to the commit log on disk and inserted into the memtable in memory, which keeps its entries sorted; the write is then done, and no page is rewritten. When the memtable is full it is written to disk in one go as a sorted file, SST 2. In the background, compaction merges SST 1 and SST 2 into SST 3, keeping only the newest value of each key.`}
base={base} g={[s1,<g key="2"><Win t0={.25} t1={.75}>{rows.map(mem)}</Win><Win t0={.25} t1={.35}>{r30(2)}</Win><Win t0={.35} t1={.75}>{r30(3)}</Win>{s2}</g>,s3,s4]} last={<g>{s1}{s3}{s4}</g>}/>}

// ---------- 10 · LSM read path ----------
function LsmReadFig({still,uid=""}){const M=`ix10${uid}`,Win=wn(still);
const Y=[44,92,140,188,236],H=34;
const names=["memtable","SST 4","SST 3","SST 2","SST 1"];
const base=<g><Bx x={10} y={122} w={140} h={44} t="get Leo's" s="latest location"/><line x1={176} y1={Y[0]+17} x2={176} y2={Y[4]+17} stroke={GREY}/>
{Y.map((y,i)=><Ar key={i} x1={176} y1={y+17} x2={194} y2={y+17} m={M}/>)}
<Bx x={196} y={Y[0]} w={96} h={H} t="memtable" s="in memory"/>
{[1,2,3,4].map(i=><g key={i}><Bx x={196} y={Y[i]} w={96} h={H} t={names[i]} s="Bloom filter"/><Bx x={384} y={Y[i]} w={110} h={H} t={names[i]} s="file on disk"/></g>)}</g>;
const s1=<g><Bx x={196} y={Y[0]} w={96} h={H} t="memtable" s="in memory" c={BLUE} fill={LB}/><T x={300} y={Y[0]+21} t="miss" b/>{!still&&<Dot x1={152} x2={192} y={144} y2={Y[0]+17} t0={.03} t1={.12} dur={D}/>}</g>;
const skip=(i,t0)=><Win key={i} t0={t0}><Bx x={196} y={Y[i]} w={96} h={H} t={names[i]} s="Bloom filter" c={BLUE} fill={LB}/><T x={300} y={Y[i]+21} t="no" b/><rect x={383} y={Y[i]-1} width={112} height={H+2} rx={7} fill={BG}/><rect x={384} y={Y[i]} width={110} height={H} rx={7} fill="none" stroke={GREY} strokeDasharray="4 3"/><T x={439} y={Y[i]+21} t="skipped" a="middle"/><T x={502} y={Y[i]+21} t="disk read saved" c={SUCCESS}/></Win>;
const s2=<g>{skip(1,.27)}{skip(2,.35)}{!still&&<Dot x1={176} x2={176} y={Y[0]+17} y2={Y[2]+17} t0={.27} t1={.4} dur={D}/>}</g>;
const s3=<g><Bx x={196} y={Y[3]} w={96} h={H} t="SST 2" s="Bloom filter" c={BLUE} fill={LB}/><T x={300} y={Y[3]+21} t="maybe" b c={BLUE}/><Ar x1={342} y1={Y[3]+17} x2={382} y2={Y[3]+17} m={M} c={BLUE}/><Bx x={384} y={Y[3]} w={110} h={H} t="SST 2" s="file opened" c={BLUE} fill={LB}/>
<Ar x1={496} y1={Y[3]+17} x2={516} y2={Y[3]+17} m={M} c={BLUE}/><Bx x={518} y={Y[3]} w={112} h={H} t="40.74, −73.99" s="found" c={BLUE} fill={FB}/>{!still&&<Dot x1={176} x2={192} y={Y[3]+17} t0={.52} t1={.58} dur={D}/>}</g>;
const s4=<g><rect x={196} y={Y[4]} width={298} height={H} rx={7} fill={BG} opacity=".6"/><T x={502} y={Y[4]+21} t="not needed"/><T x={196} y={286} t="one file opened, not four:" b c={SUCCESS}/><T x={196} y={302} t="the filters ruled the others out in memory"/></g>;
const caps=[["1 · a read for Leo's latest location checks the memtable first: not there",BLUE],["2 · the filters of SST 4 and SST 3 say 'definitely not here': no disk read for those",SUCCESS],["3 · one filter says 'maybe': only that file is opened, and the value is found",BLUE],["4 · the newest version wins, so the older files are never checked",BLUE]];
return <Fig still={still} h={316} id={`ix10t${uid}`} M={M} caps={caps} title="How an LSM tree finds Leo's latest location. The read checks the memtable first, which doesn't have it, then the files from newest to oldest, each through its Bloom filter. The filters of SST 4 and SST 3 say the key is definitely not there, so those files are skipped and two disk reads are saved. The filter of SST 2 says maybe, so only that file is opened and the location is found. SST 1 is never needed, because the newest version wins."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 11 · a hash index ----------
function HashFig({still,uid=""}){const M=`ix11${uid}`,Win=wn(still);
const K=["7f3a…","7f3b…","a01c…"],ky=i=>66+i*36,BY=i=>46+i*28,B={6:"7f3a…",1:"7f3b…",3:"a01c…"};
const bk=(i,c=GREY,fill=BG,tc)=><g key={i}><rect x={330} y={BY(i)} width={110} height={22} fill={fill} stroke={c}/><T x={338} y={BY(i)+15} t={`bucket ${i}`} c={tc}/>{B[i]&&<T x={432} y={BY(i)+15} t={B[i]} a="end" c={tc}/>}</g>;
const base=<g><T x={10} y={52} t="session tokens" b/>{K.map((k,i)=><Pill key={i} x={10} y={ky(i)} w={100} h={24} t={k}/>)}
<Bx x={170} y={76} w={84} h={68} t="hash()"/>{K.map((_,i)=><Ar key={i} x1={112} y1={ky(i)+12} x2={168} y2={[92,110,128][i]} m={M}/>)}</g>;
const s2=<g>{Array.from({length:8},(_,i)=>bk(i))}{[6,1,3].map((b,k)=><g key={b}><Ar x1={256} y1={110} x2={328} y2={BY(b)+11} m={M} c={GREY}/>{!still&&<Dot x1={256} x2={326} y={110} y2={BY(b)+11} t0={+(.27+k*.05).toFixed(3)} t1={+(.34+k*.05).toFixed(3)} dur={D}/>}</g>)}
<Win t0={.25} t1={.5}><T x={212} y={160} t="scrambled: neighbours" a="middle"/><T x={212} y={174} t="land far apart" a="middle"/></Win></g>;
const s3=<Win t0={.5} t1={.75}><Pill x={10} y={200} w={100} h={24} t="GET 7f3a…" c={SUCCESS} fill={SUCCESS_TINT} tc={SUCCESS}/><Ar x1={112} y1={206} x2={196} y2={146} m={M} c={SUCCESS}/>
<Ar x1={256} y1={110} x2={328} y2={BY(6)+11} m={M} c={SUCCESS}/>{bk(6,SUCCESS,SUCCESS_TINT,SUCCESS)}
<Ar x1={442} y1={BY(6)+11} x2={466} y2={BY(6)+11} m={M} c={SUCCESS}/><Bx x={468} y={BY(6)-6} w={162} h={34} t="Priya's session" s="customer 77" c={SUCCESS} fill={SUCCESS_TINT}/>
<T x={10} y={252} t="one hash, one bucket: one step" b c={SUCCESS}/>{!still&&<Dot x1={112} x2={194} y={207} y2={148} t0={.52} t1={.58} dur={D}/>}</Win>;
const s4=<g>{bk(1,RED,LR,RED)}{bk(6,RED,LR,RED)}<line x1={455} y1={BY(1)+11} x2={455} y2={BY(6)+11} stroke={RED} strokeDasharray="4 3"/>
<Pill x={10} y={262} w={150} h={24} t="tokens starting 7f?" c={RED} fill={LR} tc={RED}/><T x={470} y={110} t="the two 7f… tokens are" c={RED}/><T x={470} y={124} t="far apart: no ranges," c={RED} b/><T x={470} y={138} t="no order to walk" c={RED} b/></g>;
const caps=[["1 · session tokens go through a hash function",INK],["2 · the hash scrambles them into buckets: neighbours land far apart",INK],["3 · looking up one exact token is one hash and one bucket",SUCCESS],["4 · tokens starting with 7f? have no single bucket: hashing can't answer a range",RED]];
return <Fig still={still} h={298} id={`ix11t${uid}`} M={M} caps={caps} title="A hash index on session tokens. Each token goes through a hash function into a bucket: 7f3a… lands in bucket 6, 7f3b… in bucket 1 and a01c… in bucket 3, so neighbouring tokens end up far apart. Looking up 7f3a… is one hash and one bucket, which points straight at Priya's session: one step. A question like tokens starting with 7f has no single bucket, because the two 7f tokens are scattered, so a hash index can't answer ranges or prefixes."
base={base} g={[null,s2,s3,s4]} last={<g>{s2}{s4}</g>}/>}

// ---------- 12 · a band, or a few boxes ----------
function GeoBandFig({still,uid=""}){const M=`ix12${uid}`,Win=wn(still);
const MX=10,MY=44,MW=620,MH=204,CW=22,CH=17,pc=6,pr=6;
const px=MX+pc*CW+CW/2,py=MY+pr*CH+CH/2;
const bx0=MX+(pc-1)*CW,by0=MY+(pr-1)*CH,bw=3*CW,bh=3*CH;
let s=7;const rnd=()=>(s=(s*1103515245+12345)%2147483648)/2147483648;
const P=[];while(P.length<120){const x=MX+6+rnd()*(MW-12),y=MY+6+rnd()*(MH-12);if(x>bx0-8&&x<bx0+bw+8&&y>by0-8&&y<by0+bh+8)continue;P.push([x,y])}
const near=[[bx0+14,by0+12],[bx0+48,by0+20],[bx0+26,by0+38],[bx0+54,by0+44],[bx0+8,by0+44]];
const inBand=([,y])=>y>by0&&y<by0+bh;
const dots=(c,f)=>P.filter(f||(()=>true)).map(([x,y],i)=><circle key={i} cx={x} cy={y} r={2} fill={c}/>);
const grat=<g opacity=".35">{[1,2,3,4,5].map(i=><line key={"v"+i} x1={MX+i*MW/6} y1={MY} x2={MX+i*MW/6} y2={MY+MH} stroke={GREY} strokeDasharray="2 4"/>)}{[1,2,3].map(i=><line key={"h"+i} x1={MX} y1={MY+i*MH/4} x2={MX+MW} y2={MY+i*MH/4} stroke={GREY} strokeDasharray="2 4"/>)}</g>;
const base=<g><rect x={MX} y={MY} width={MW} height={MH} fill={SURFACE_2} stroke={GREY}/>{grat}{dots(GREY)}{near.map(([x,y],i)=><circle key={"n"+i} cx={x} cy={y} r={2} fill={GREY}/>)}
<circle cx={px} cy={py} r={14} fill="none" stroke={CAT_TEAL} strokeDasharray="3 3"/><circle cx={px} cy={py} r={5} fill={CAT_TEAL}/><Pill x={px-50} y={by0-34} w={100} h={18} t="Priya · New York" c={CAT_TEAL}/><line x1={px} y1={by0-16} x2={px} y2={py-6} stroke={CAT_TEAL}/></g>;
const s1=<Win t0={0} t1={.25}><T x={MX} y={268} t="restaurants within 3 km of Priya?" b/></Win>;
const s2=<g><Win t0={.25} t1={.5}><T x={MX} y={268} t="B-tree on latitude: every restaurant in the band is read, coast to coast" c={RED} b/>
<rect x={MX} y={by0} width={MW} height={bh} fill={RED} opacity=".14"/><line x1={MX} y1={by0} x2={MX+MW} y2={by0} stroke={RED}/><line x1={MX} y1={by0+bh} x2={MX+MW} y2={by0+bh} stroke={RED}/>{dots(RED,inBand)}<Pill x={400} y={py-10} w={210} h={20} t="a band around the planet" c={RED} fill={LR} tc={RED}/></Win></g>;
const cells=[0,1,2].flatMap(r=>[0,1,2].map(c=><rect key={`${r}${c}`} x={bx0+c*CW} y={by0+r*CH} width={CW} height={CH} fill={LB} stroke={BLUE}/>));
const s3=<g>{cells}{near.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={3} fill={BLUE}/>)}<circle cx={px} cy={py} r={5} fill={CAT_TEAL}/><Win t0={.5} t1={.75}><T x={MX} y={268} t="spatial index: only the boxes around Priya are read" c={BLUE} b/></Win></g>;
const s4=<g><T x={MX} y={268} t="9 boxes and 5 restaurants, instead of a band across the map" c={BLUE} b/></g>;
const caps=[["1 · 'restaurants within 3 km of Priya' is a question about two numbers at once",INK],["2 · an index on latitude finds a band that runs around the whole planet",RED],["3 · a spatial index finds the boxes around Priya, and only those",BLUE],["4 · so it reads a few nearby restaurants, not a strip of the map",BLUE]];
return <Fig still={still} h={288} id={`ix12t${uid}`} caps={caps} title="Why places need a spatial index. Finding restaurants within 3 km of Priya, in New York, is a question about two numbers, latitude and longitude. A B-tree on latitude finds a band across the whole map, nearly all of it far from Priya, and every restaurant in it must be read. A spatial index splits the map into boxes and reads only the nine boxes around Priya, with the five restaurants in them."
base={base} g={[s1,s2,s3,s4]} last={<g>{s3}{s4}</g>}/>}

// ---------- 13 · an inverted index ----------
function InvertedFig({still,uid=""}){const M=`ix13${uid}`;
const D4=["Margherita pizza","Margherita flatbread","Tiramisu","Caesar salad"],dy=i=>72+i*52;
const W=[["caesar","4"],["flatbread","2"],["margherita","1, 2"],["pizza","1"],["salad","4"],["tiramisu","3"]],wy=i=>84+i*32;
const E=[[0,2],[0,3],[1,2],[1,1],[2,5],[3,0],[3,4]];
const dish=(i,c,fill,tc)=><g key={i}><rect x={10} y={dy(i)} width={220} height={34} rx={7} fill={fill} stroke={c}/><T x={20} y={dy(i)+21} t={`${i+1}`} b c={tc}/><text x={42} y={dy(i)+21} className="fb" style={tc?{fill:tc}:undefined}>{D4[i]}</text></g>;
const word=(i,c,fill,tc)=><g key={i}><rect x={380} y={wy(i)} width={230} height={26} rx={6} fill={fill} stroke={c}/><text x={392} y={wy(i)+17} className="fb" style={tc?{fill:tc}:undefined}>{W[i][0]}</text><text x={600} y={wy(i)+17} textAnchor="end" className="fl" style={tc?{fill:tc}:undefined}>{W[i][1]}</text></g>;
const base=<g><T x={10} y={56} t="menus: the dishes" b/>{D4.map((_,i)=>dish(i,GREY,BG))}</g>;
const s2=<g><T x={380} y={78} t="word list, sorted: word → dishes"/>{E.map(([d,w],i)=><line key={i} x1={232} y1={dy(d)+17} x2={378} y2={wy(w)+13} stroke={GREY}/>)}{W.map((_,i)=>word(i,GREY,BG))}</g>;
const s3=<g><Pill x={380} y={36} w={230} t="search: margherita" c={BLUE} fill={LB} tc={BLUE}/><path d={`M622 47 H628 V${wy(2)+13} H614`} fill="none" stroke={BLUE} markerEnd={`url(#${M})`}/>{word(2,BLUE,FB,BLUE)}</g>;
const s4=<g><Ar x1={378} y1={wy(2)+13} x2={232} y2={dy(0)+17} m={M} c={BLUE}/><Ar x1={378} y1={wy(2)+13} x2={232} y2={dy(1)+17} m={M} c={BLUE}/>{dish(0,BLUE,LB,BLUE)}{dish(1,BLUE,LB,BLUE)}
<rect x={10} y={dy(2)-2} width={220} height={38} fill={BG} opacity=".6"/><rect x={10} y={dy(3)-2} width={220} height={38} fill={BG} opacity=".6"/><T x={10} y={292} t="one short list, then two dishes: no other menu is read" b c={BLUE}/></g>;
const caps=[["1 · a search for a word inside a dish name can't use a B-tree on the name",INK],["2 · an inverted index turns it around: for each word, the dishes that contain it",INK],["3 · searching for margherita reads one word's list: dishes 1 and 2",BLUE],["4 · so it reads one short list instead of every menu",BLUE]];
return <Fig still={still} h={306} id={`ix13t${uid}`} M={M} caps={caps} title="An inverted index on dish names. Four dishes: 1 Margherita pizza, 2 Margherita flatbread, 3 Tiramisu, 4 Caesar salad. The index turns them around into a sorted word list: caesar points to dish 4, flatbread to 2, margherita to 1 and 2, pizza to 1, salad to 4 and tiramisu to 3. A search for margherita reads one word's short list, finds dishes 1 and 2, and reads no other menu."
base={base} g={[null,s2,s3,s4]} last={<g>{s2}{s3}{s4}</g>}/>}

// ---------- 14 · a local index, or a global one ----------
function GsiFig({still,uid=""}){const M=`ix14${uid}`,Win=wn(still);
const SX=[10,225,440],SW=190,names=["shard 1 · Casa Verde 42","shard 2 · restaurants 8, 63","shard 3 · restaurants 91, 5"];
const BAR=[44,66,190];
const RY=[262,310,358],H=40;
const topFixed=<g><text x={10} y={50} className="fk">LOCAL INDEX · ONE ON EACH SHARD</text><Bx x={235} y={60} w={170} h={36} t="My orders" s="customer 77"/>
{SX.map((x,i)=><Bx key={i} x={x} y={128} w={SW} h={H} t={names[i]} s="local index on customer_id"/>)}</g>;
const topFan=<Win t0={.25}>{SX.map((x,i)=><g key={i}><Ar x1={320} y1={98} x2={x+SW/2} y2={126} m={M} c={RED}/>{!still&&<Dot x1={320} x2={x+SW/2} y={98} y2={125} t0={+(.27+i*.03).toFixed(3)} t1={+(.37+i*.03).toFixed(3)} dur={D}/>}
<rect x={x} y={178} width={SW} height={8} fill={BG} stroke={GREY}/><rect x={x} y={178} width={BAR[i]} height={8} fill={i===2?RED:GREY}/>{i===2&&<T x={x} y={202} t="the slowest shard sets the time" c={RED}/>}</g>)}
<T x={320} y={220} t="customer 77's orders are on every shard: ask all 3" a="middle" c={RED} b/></Win>;
const bottom=<g><line x1={10} y1={232} x2={630} y2={232} stroke={GREY} strokeDasharray="2 4"/><text x={10} y={250} className="fk">GLOBAL INDEX · SHARDED BY customer_id</text><Bx x={10} y={RY[0]} w={130} h={H} t="My orders" s="customer 77"/>
{RY.map((y,i)=><Bx key={i} x={210} y={y} w={150} h={H} t={`index shard ${i+1}`} s={i===0?"customer 77 is here":"other customers"} c={i===0?SUCCESS:GREY} fill={i===0?SUCCESS_TINT:BG}/>)}
<Ar x1={142} y1={RY[0]+20} x2={208} y2={RY[0]+20} m={M} c={SUCCESS}/>{!still&&<Dot x1={142} x2={206} y={RY[0]+20} t0={.52} t1={.62} dur={D}/>}<T x={10} y={RY[0]+58} t="one arrow: one lookup" c={SUCCESS} b/></g>;
const s4=<g>{["Casa Verde · order 9101","orders by restaurant","orders by restaurant"].map((s,i)=><Bx key={i} x={470} y={RY[i]} w={160} h={H} t={`shard ${i+1}`} s={s} c={i===0?BLUE:GREY} fill={i===0?LB:BG}/>)}
<Ar x1={468} y1={RY[0]+20} x2={362} y2={RY[0]+20} m={M} c={BLUE} dash/>{!still&&<Dot x1={468} x2={364} y={RY[0]+20} t0={.78} t1={.9} dur={D}/>}
<rect x={372} y={RY[0]-20} width={94} height={30} rx={6} fill={BG} stroke={BLUE}/><T x={419} y={RY[0]-7} t="updated a few" a="middle" c={BLUE}/><T x={419} y={RY[0]+5} t="seconds later" a="middle" c={BLUE}/>
<T x={10} y={414} t="the price: each order writes two shards, the row and its entry in the index"/></g>;
const caps=[["1 · sharded by restaurant, each shard keeps a local index on its own rows",BLUE],["2 · Priya's orders are on every shard: My orders asks all of them, and waits for the slowest",RED],["3 · a global index, sharded by customer_id, keeps all of customer 77 in one place",SUCCESS],["4 · but each order now writes two shards, and the index is updated a few seconds later",BLUE]];
return <Fig still={still} h={426} id={`ix14t${uid}`} M={M} caps={caps} title="Orders sharded by restaurant, with a local or a global index on customer_id. Top: each shard has its own local index, so Priya's My orders query must be sent to all three shards and waits for the slowest. Bottom: a global index sharded by customer puts all of customer 77's entries on one index shard, so My orders is one lookup. The price is that each new order, such as 9101 for Casa Verde on shard 1, also writes the index shard, which is updated a few seconds later."
base={<g><Dim still={still} from={.5} to={.45}>{topFixed}{topFan}</Dim></g>} g={[null,null,bottom,s4]} last={<g>{bottom}{s4}</g>}/>}

export const FIGS={
"ix-scan":{C:ScanFig,ar:640/290,title:ex=>`${ex}${/s$/i.test(ex)?"'":"'S"} ORDERS: EVERY PAGE, OR FOUR`},
"ix-btree-find":{C:FindFig,ar:640/312,title:()=>"FOUR PAGE READS TO CUSTOMER 77"},
"ix-range":{C:RangeFig,ar:640/264,title:()=>"A RANGE: FIND THE START, THEN WALK THE LEAVES"},
"ix-btree-split":{C:SplitFig,ar:640/266,title:()=>"A FULL LEAF SPLITS: WIDER, NOT TALLER"},
"ix-composite":{C:CompositeFig,ar:640/356,title:()=>"SORTED BY CUSTOMER, THEN BY TIME"},
"ix-covering":{C:CoveringFig,ar:640/356,title:()=>"ANSWERED FROM THE INDEX ALONE"},
"ix-plan":{C:PlanFig,ar:640/326,title:()=>"THE PLANNER CHOOSES THE CHEAPER PLAN"},
"ix-cost":{C:CostFig,ar:640/298,title:()=>"ONE INSERT, FOUR WRITES"},
"ix-lsm-write":{C:LsmWriteFig,ar:640/372,title:()=>"HOW AN LSM TREE TAKES LEO'S PINGS"},
"ix-lsm-read":{C:LsmReadFig,ar:640/316,title:()=>"HOW AN LSM TREE FINDS LEO'S LOCATION"},
"ix-hash":{C:HashFig,ar:640/298,title:()=>"ONE STEP, BUT ONLY FOR EXACT KEYS"},
"ix-geo-band":{C:GeoBandFig,ar:640/288,title:()=>"A BAND AROUND THE PLANET, OR NINE BOXES"},
"ix-inverted":{C:InvertedFig,ar:640/306,title:()=>"EACH WORD POINTS TO ITS DISHES"},
"ix-gsi":{C:GsiFig,ar:640/426,title:ex=>`${ex}${/s$/i.test(ex)?"'":"'S"} ORDERS: LOCAL INDEX, OR GLOBAL`},
};
