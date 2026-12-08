// Interview Questions › How to answer: the figures of the method guide (content/articles/interview-questions/how-to-answer.json),
// one module for the article. Told through one Zotato interview: Priya answers "Design order tracking for Zotato" for
// Kenji in 45 minutes; the order they follow is order 9101 ($24.90), Sofia's in New York, ridden by Leo; Zotato's regions
// are Virginia, Frankfurt and Mumbai. The method: promise, path, pressure (more, broken, racing, far), then land it.
// Shared drawing parts and conventions are in ../parts.jsx. FIGS maps each figure id to { C, ar, title }.
import{BG,SUCCESS,SUCCESS_TINT}from"../../theme/palette.js";import React from"react";import{Dot,Glow,Bx,Ar,Life,Msg,T,Fig,X,OK,SBox,INK,GREY,RED,BLUE,LB,LR,pace}from"../parts.jsx";

const D=pace(14);
// a tick in the fix colour, and a small chip
const Tick=({x,y})=><OK x={x} y={y} c={SUCCESS}/>;
const Chip=({x,y,w,t,on,c=BLUE,fill=LB})=><g><rect x={x} y={y} width={w} height={22} rx="11" fill={on?fill:BG} stroke={on?c:GREY}/><T x={x+w/2} y={y+15} t={t} a="middle" c={on?c:undefined}/></g>;

// FIG 1: the method on one line: promise, path, pressure, then land it against the promise; a checkpoint between parts.
function MethodFig({still,uid=""}){const M=`hm${uid}`,CX=[10,240,470],W=160,Y=48,H=112;
const card=(i,t,s,on)=><g key={i}><rect x={CX[i]} y={Y} width={W} height={H} rx="10" fill={on?LB:BG} stroke={on?BLUE:GREY} strokeWidth={on?1.5:1}/><T x={CX[i]+12} y={Y+22} t={t} b c={on?BLUE:undefined}/><T x={CX[i]+12} y={Y+37} t={s}/></g>;
const check=(x)=><g><path d={`M${x} ${Y+H/2-7}l7 7-7 7-7-7z`} fill={BG} stroke={GREY}/><T x={x} y={Y+H/2+26} t="check in" a="middle"/></g>;
const base=<g>{card(0,"Promise","in one sentence")}{card(1,"Path","follow one request")}{card(2,"Pressure","push on your design")}
<Ar x1={CX[0]+W+2} y1={Y+H/2} x2={CX[1]-4} y2={Y+H/2} m={M}/><Ar x1={CX[1]+W+2} y1={Y+H/2} x2={CX[2]-4} y2={Y+H/2} m={M}/>{check(CX[0]+W+35)}{check(CX[1]+W+35)}</g>;
const prom=<g><T x={CX[0]+12} y={Y+56} t="status within 2 s"/><T x={CX[0]+12} y={Y+70} t="rider within 5 s"/><T x={CX[0]+12} y={Y+84} t="never lost"/><T x={CX[0]+12} y={Y+98} t="never backwards"/></g>;
const s1=<g>{card(0,"Promise","in one sentence",1)}{prom}{!still&&<Glow x={CX[0]} y={Y} w={W} h={H} t0={.02} t1={.22} dur={D}/>}</g>;
const pathIn=<g><SBox x={CX[1]+6} y={Y+76} w={46} t="phone" blue/><SBox x={CX[1]+56} y={Y+76} w={52} t="service" blue/><SBox x={CX[1]+112} y={Y+76} w={42} t="data" blue/></g>;
const s2=<g>{card(1,"Path","follow one request",1)}{pathIn}{!still&&<Dot x1={CX[1]+14} x2={CX[1]+160} y={Y+58} t0={.27} t1={.45} dur={D}/>}</g>;
const P4=[["More",0,0],["Broken",1,0],["Racing",0,1],["Far",1,1]];
const s3=<g>{card(2,"Pressure","push on your design",1)}{P4.map(([t,cx,cy])=><Chip key={t} x={CX[2]+10+cx*74} y={Y+52+cy*28} w={66} t={t} on/>)}{!still&&<Glow x={CX[2]} y={Y} w={W} h={H} t0={.52} t1={.72} dur={D}/>}</g>;
const s4=<g><path d={`M${CX[2]+W/2} ${Y+H+2} C ${CX[2]+W/2} ${Y+H+75}, ${CX[0]+W/2} ${Y+H+75}, ${CX[0]+W/2} ${Y+H+6}`} fill="none" stroke={BLUE} strokeWidth="1.5" markerEnd={`url(#${M})`}/>
<T x={320} y={Y+H+36} t="land it: read the promise again, piece by piece" a="middle" c={BLUE} b/></g>;
const caps=[["1 · promise: ask until one sentence says what it must do, with numbers",BLUE],["2 · path: follow the request that carries the promise, end to end",BLUE],["3 · pressure: push on your own design: more, broken, racing, far",BLUE],["4 · land it: point to the part of the design that keeps each piece of the promise",BLUE]];
return <Fig still={still} h={228} id={`hmt${uid}`} M={M} caps={caps} title="The method in one line. First the promise: ask until one sentence says what the system must do, with numbers, such as a status within 2 seconds, the rider within 5 seconds, never lost and never backwards. Then the path: follow the one request that carries the promise from the phone, through a service, to the data. Then pressure: push on your own design four ways, more, broken, racing and far. Between the parts, check in with the interviewer. Finally land it: read the promise again and point to the part of the design that keeps each piece."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 2: four questions turn "design order tracking" into one promise.
function PromiseFig({still,uid=""}){const M=`hp${uid}`,QY=[78,108,138,168];
const Q=[["Who uses it?","customers, restaurants, support"],["How fresh?","a status: 2 s · the rider: 5 s"],["How much?","3 regions · 2M orders a day · 100,000 riders"],["What must never happen?","lost, backwards, someone else's rider"]];
const row=(i,on)=><g key={i}><Bx x={10} y={QY[i]-12} w={170} h={24} t={Q[i][0]} c={on?BLUE:GREY} fill={on?LB:BG}/>{on&&<><Ar x1={184} y1={QY[i]} x2={210} y2={QY[i]} m={M} c={BLUE}/><T x={216} y={QY[i]+4} t={Q[i][1]}/></>}</g>;
const base=<g><T x={10} y={56} t={'Kenji: "Design order tracking for Zotato."'} b/>{Q.map((_,i)=>row(i))}</g>;
const s1=<g>{row(0,1)}{row(1,1)}{!still&&<Glow x={10} y={QY[1]-12} w={170} h={24} t0={.12} t1={.24} dur={D}/>}</g>;
const s2=<g>{row(2,1)}{!still&&<Glow x={10} y={QY[2]-12} w={170} h={24} t0={.27} t1={.48} dur={D}/>}</g>;
const s3=<g>{row(3,1)}{!still&&<Glow x={10} y={QY[3]-12} w={170} h={24} t0={.52} t1={.73} dur={D}/>}</g>;
const s4=<g><rect x={10} y={190} width={620} height={50} rx="9" fill={LB} stroke={BLUE} strokeWidth="1.5"/><T x={22} y={210} t="A customer sees each new status within 2 s and her rider within 5 s, in all three regions;" b/><T x={22} y={228} t="a status is never lost and never goes backwards." b/>
{!still&&<g>{QY.map((y,i)=><Dot key={i} x1={300} x2={180+i*90} y={y+6} y2={200} t0={.76+i*.03} t1={.84+i*.03} dur={D}/>)}</g>}</g>;
const caps=[["1 · who uses it, and how fresh must it be? Each answer goes on the board",BLUE],["2 · how much: three regions, 2 million orders a day, 100,000 riders at the peak",BLUE],["3 · what must never happen: a lost status, a status going backwards",RED],["4 · the answers become one sentence: the promise every box must keep",BLUE]];
return <Fig still={still} h={248} id={`hpt${uid}`} M={M} caps={caps} title="Four questions turn a vague question into a promise. Kenji says: design order tracking for Zotato. Priya asks who uses it: customers, restaurants and support. How fresh: a new status within 2 seconds, the rider within 5. How much: three regions, 2 million orders a day, 100,000 riders at the peak. What must never happen: a status lost or going backwards, or someone following another person's rider. The answers become one sentence: a customer sees each new status within 2 seconds and her rider within 5 seconds, in all three regions; a status is never lost and never goes backwards."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 3: the path, drawn only as the requests reach each box.
function PathFig({still,uid=""}){const M=`ha${uid}`,R1=64,R2=144,XP=10,XS=150,XD=300,XT=470;
const lbl=(x,y,t,c)=><T x={x} y={y} t={t} c={c}/>;
const s1=<g><Bx x={XP} y={R1-17} w={116} h={34} t="Leo's phone" s="rider"/><Ar x1={128} y1={R1} x2={XS-4} y2={R1} m={M} c={BLUE}/><Bx x={XS} y={R1-17} w={120} h={34} t="Location service"/><Ar x1={272} y1={R1} x2={XD-4} y2={R1} m={M} c={BLUE}/><Bx x={XD} y={R1-17} w={140} h={34} t="Latest positions" s="in memory, 60 s"/>
{lbl(XP,R1+32,"POST /riders/me/location, every 4 s")}{!still&&<Dot x1={128} x2={XD-4} y={R1} t0={.03} t1={.18} dur={D}/>}</g>;
const s2=<g><Bx x={XP} y={R2-17} w={116} h={34} t="Restaurant" s="or Leo's phone"/><Ar x1={128} y1={R2} x2={XS-4} y2={R2} m={M} c={BLUE}/><Bx x={XS} y={R2-17} w={120} h={34} t="Orders service"/><Ar x1={272} y1={R2} x2={XD-4} y2={R2} m={M} c={BLUE}/><Bx x={XD} y={R2-17} w={140} h={34} t="Orders database" s="status, version"/>
{lbl(XP,R2+32,"POST /orders/9101/status")}{!still&&<Dot x1={128} x2={XD-4} y={R2} t0={.28} t1={.43} dur={D}/>}</g>;
const s3=<g><Bx x={XT} y={86} w={160} h={36} t="Tracking service" s="reads both"/><Ar x1={442} y1={R1+6} x2={XT-4} y2={96} m={M}/><Ar x1={442} y1={R2-6} x2={XT-4} y2={114} m={M}/>
<Bx x={XT+6} y={190} w={150} h={34} t="Sofia's phone" s="order 9101"/><Ar x1={550} y1={188} x2={550} y2={126} m={M} c={BLUE}/>{lbl(XT+4,238,"GET /orders/9101/track")}
{!still&&<g><Dot x1={550} x2={550} y={188} y2={126} t0={.52} t1={.6} dur={D}/><Dot x1={442} x2={XT} y={R1+6} y2={96} t0={.6} t1={.68} dur={D}/><Dot x1={442} x2={XT} y={R2-6} y2={114} t0={.6} t1={.68} dur={D}/></g>}</g>;
const s4=<g><Bx x={XT+6} y={190} w={150} h={34} t="Sofia's phone" s="picked up · Leo's dot" c={BLUE} fill={LB}/><T x={XT-4} y={211} t="answer: status + Leo's position" a="end" c={BLUE}/>{!still&&<Dot x1={530} x2={530} y={126} y2={188} t0={.78} t1={.88} dur={D}/>}</g>;
const caps=[["1 · Leo's phone sends his position; only the latest one is kept",BLUE],["2 · a status change is written to the orders database, with its version",BLUE],["3 · Sofia's phone asks the Tracking service, which reads both",BLUE],["4 · the answer: her order's status and Leo's last position. Every box carries a request",BLUE]];
return <Fig still={still} h={244} id={`hat${uid}`} M={M} caps={caps} title="The path, drawn only as the requests reach each box. Leo's phone posts his position every 4 seconds to a Location service, which keeps only his latest position, in memory, for 60 seconds. A status change, from the restaurant or Leo's phone, goes to the Orders service and is written to the orders database with a version number. Sofia's phone asks the Tracking service about order 9101; it reads the status from the database and Leo's latest position, and answers with both: picked up, and Leo's dot on the map. Every box is there because a request passes through it."
base={<g/>} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 4: the same sum for two streams: 25,000 position writes a second against about 400 status writes. Kept apart.
function NumbersFig({still,uid=""}){const M=`hn${uid}`,X0=120,XW=500,Y1=60,Y2=128,bw=n=>Math.max(3,XW*n/25000);
const bar=(y,n,c,fill)=><rect x={X0} y={y} width={bw(n)} height={22} rx="4" fill={fill} stroke={c}/>;
const base=<g><T x={10} y={Y1+15} t="Positions" b/><T x={10} y={Y2+15} t="Statuses" b/><line x1={X0} y1={44} x2={X0} y2={180} stroke={GREY}/></g>;
const s1=<g>{bar(Y1,25000,BLUE,LB)}<T x={X0+8} y={Y1+15} t="25,000 writes a second" b/><T x={X0} y={Y1+38} t="100,000 riders ÷ 4 s · 100 bytes each · useless after 5 s"/></g>;
const s2=<g>{bar(Y2,400,BLUE,LB)}<T x={X0+10} y={Y2+15} t="about 400 writes a second" b/><T x={X0} y={Y2+38} t="2M orders × 6 changes ÷ 86,400 s ≈ 140; 3 × at the peak · kept for good"/></g>;
const s3=<g><rect x={X0} y={Y2} width={XW} height={22} rx="4" fill="none" stroke={RED} strokeDasharray="4 3"/><T x={X0+XW} y={Y2-6} t="about 60 × apart" a="end" c={RED} b/></g>;
const s4=<g><Bx x={10} y={194} w={300} h={40} t="Latest position per rider: in memory" s="10 MB, overwritten, deleted after 60 s" c={BLUE} fill={LB}/><Bx x={330} y={194} w={300} h={40} t="Every status: the orders database" s="durable, in order, versioned" c={BLUE} fill={LB}/>
{!still&&<g><Dot x1={X0+60} x2={160} y={Y1+11} y2={192} t0={.78} t1={.88} dur={D}/><Dot x1={X0+4} x2={480} y={Y2+11} y2={192} t0={.8} t1={.9} dur={D}/></g>}</g>;
const caps=[["1 · positions: 100,000 riders, one every 4 s, is 25,000 writes a second",BLUE],["2 · statuses: 2 million orders, six changes each: about 400 a second at the peak",BLUE],["3 · about 60 times apart, and one is thrown away within seconds",RED],["4 · so they live apart: positions in memory, statuses in the orders database",BLUE]];
return <Fig still={still} h={244} id={`hnt${uid}`} M={M} caps={caps} title="The same sum for two streams. Positions: 100,000 riders sending one every 4 seconds is 25,000 writes a second, each about 100 bytes and useless after 5 seconds. Statuses: 2 million orders a day with six changes each, over 86,400 seconds, is about 140 a second, and about 400 at a peak three times the average, each kept for good. They are about 60 times apart, so they live apart: the latest position per rider in memory, about 10 MB, overwritten and deleted after 60 seconds; every status in the orders database, durable, in order and versioned."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 5: polling every second against pushing on change, for the same 2-second promise.
function PushFig({still,uid=""}){const M=`hu${uid}`,X0=130,X1=620,x=s=>X0+(X1-X0)*s/8,YP=76,YS=164,TC=3.3;
const base=<g><line x1={X0} y1={44} x2={X1} y2={44} stroke={GREY}/>{[0,2,4,6,8].map(s=><g key={s}><line x1={x(s)} y1={40} x2={x(s)} y2={48} stroke={GREY}/><T x={x(s)} y={58} t={`${s} s`} a="middle"/></g>)}
<T x={10} y={YP+4} t="Poll every second" b/><T x={10} y={YS+4} t="Push on change" b/></g>;
const polls=[1,2,3,4,5,6,7];
const s1=<g>{polls.filter(s=>s!==4).map(s=><g key={s}><line x1={x(s)} y1={YP-14} x2={x(s)} y2={YP+14} stroke={GREY}/><T x={x(s)} y={YP+28} t="no news" a="middle"/></g>)}{!still&&polls.map((s,i)=><Dot key={s} x1={x(s)} x2={x(s)} y={YP-14} y2={YP+14} t0={.02+i*.03} t1={.04+i*.03} dur={D}/>)}</g>;
const s2=<g><line x1={x(TC)} y1={44} x2={x(TC)} y2={200} stroke={RED} strokeDasharray="3 3"/><T x={x(TC)-6} y={YS+40} t="picked up, at 3.3 s" a="end" c={RED}/><line x1={x(4)} y1={YP-14} x2={x(4)} y2={YP+14} stroke={BLUE} strokeWidth="2"/><T x={x(4)} y={YP+28} t="news" a="middle" c={BLUE} b/>
<T x={X1} y={YP+46} t="× 100,000 phones: 100,000 requests a second, nearly all empty" a="end" c={RED}/></g>;
const s3=<g><line x1={x(0)} y1={YS} x2={x(8)} y2={YS} stroke={BLUE} strokeWidth="2"/><T x={X0} y={YS-12} t="one open connection" c={BLUE}/>{[0,4,8].map(s=><circle key={s} cx={x(s)} cy={YS} r="4" fill={BLUE}/>)}<path d={`M${x(TC)} ${YS-9}l6 9-6 9-6-9z`} fill={BLUE}/>
<T x={x(TC)+10} y={YS+18} t="sent at once" c={BLUE} b/><T x={x(4)+30} y={YS-12} t="positions every 4 s" c={BLUE}/>{!still&&<Dot x1={x(0)} x2={x(8)} y={YS} t0={.52} t1={.72} dur={D}/>}</g>;
const s4=<g><rect x={10} y={216} width={620} height={24} rx="6" fill={LB} stroke={BLUE}/><T x={320} y={232} t="The cost moves: 100,000 open connections ÷ 20,000 per server ≈ 5 servers, plus spares" a="middle" b/></g>;
const caps=[["1 · polling every second keeps the 2-second promise, but nearly every answer is empty",INK],["2 · times 100,000 phones: 100,000 requests a second, to deliver a few changes",RED],["3 · pushing: one open connection; the server sends the moment something changes",BLUE],["4 · the new cost is open connections: about 5 servers at 20,000 each",BLUE]];
return <Fig still={still} h={246} id={`hut${uid}`} M={M} caps={caps} title="Polling against pushing for the same 2-second promise. A phone polling every second asks seven times in 8 seconds; only one answer has news, the status picked up at 3.3 seconds, seen at 4 seconds. Across 100,000 phones that is 100,000 requests a second, nearly all empty. Pushing keeps one open connection per phone: the server sends the status the moment it changes and the rider's position every 4 seconds. The cost moves to open connections: 100,000 of them, about 5 servers at 20,000 each, plus spares."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 6: a Tracking server dies; 20,000 phones reconnect at once, or spread out with backoff and jitter.
function ReconnectFig({still,uid=""}){const M=`hr${uid}`,B=196,L=[10,330],W=300,CAP=B-70;
const axes=x=><g><line x1={x+20} y1={B} x2={x+W-10} y2={B} stroke={GREY}/><line x1={x+20} y1={60} x2={x+20} y2={B} stroke={GREY}/><line x1={x+20} y1={CAP} x2={x+W-10} y2={CAP} stroke={GREY} strokeDasharray="4 3"/><T x={x+W-10} y={CAP-5} t="what the others can take" a="end"/>
{[0,1,2,3,4,5].map(s=><T key={s} x={x+30+s*50} y={B+14} t={`${s} s`} a="middle"/>)}</g>;
const base=<g>{axes(L[0])}{axes(L[1])}<T x={L[0]+20} y={52} t="Everyone at once" b/><T x={L[1]+20} y={52} t="Backoff with jitter" b/></g>;
const s1=<g><rect x={L[0]+70} y={70} width={20} height={B-70} rx="3" fill={LR} stroke={RED}/><T x={L[0]+96} y={84} t="20,000 in one instant" c={RED} b/></g>;
const s2=<g><X x={L[0]+80} y={CAP-16}/><T x={L[0]+96} y={100} t="the next server falls over" c={RED}/></g>;
const H=[26,40,48,44,38,30,24,18,14,10];
const s3=<g>{H.map((h,i)=><rect key={i} x={L[1]+34+i*25} y={B-h} width={20} height={h} rx="3" fill={SUCCESS_TINT} stroke={SUCCESS}/>)}<T x={L[1]+24} y={84} t="random wait, longer after each failure" c={SUCCESS}/></g>;
const s4=<g><rect x={10} y={216} width={620} height={26} rx="6" fill={LB} stroke={BLUE}/><T x={320} y={233} t="Each phone first reads the status and version, then listens again (Last-Event-ID)" a="middle" b/></g>;
const caps=[["1 · a Tracking server dies: its 20,000 phones lose their connection together",RED],["2 · if they all reconnect at once, the burst knocks over the next server",RED],["3 · with a random wait that grows after each failure, they arrive spread out",SUCCESS],["4 · on reconnect, each phone reads the current status first, then listens",BLUE]];
return <Fig still={still} h={248} id={`hrt${uid}`} M={M} caps={caps} title="A Tracking server dies and its 20,000 phones lose their connection at the same moment. If they all reconnect at once, the burst is more than the other servers can take and the next one falls over. With backoff and jitter, each phone waits a random time that grows after each failed try, so the reconnects arrive spread over a few seconds, under what the other servers can take. On every reconnect a phone first reads the order's current status and version, then listens again, sending the id of the last event it saw."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 7: two updates to order 9101 race; each says which version it expects, so a late retry changes nothing.
function RaceFig({still,uid=""}){const M=`hc${uid}`,A=70,B=250,DB=500;
const base=<g><Life x={A} t="Restaurant" s="tablet" y0={46} y1={238}/><Life x={B} t="Leo's phone" y0={46} y1={238}/><Life x={DB} t="Orders database" s="order 9101" y0={46} y1={238}/></g>;
const st=(y,t,s,c=GREY,fill=BG)=><g><rect x={DB+10} y={y-12} width={118} height={24} rx="6" fill={fill} stroke={c}/><T x={DB+69} y={y+4} t={`${t} · v${s}`} a="middle" c={c===GREY?undefined:c}/></g>;
const s1=<g>{st(84,"cooking",6)}<Msg x1={A} x2={DB} y={96} t="ready, from v6" tx={300} m={M}/>{st(112,"ready",7,BLUE,LB)}<line x1={DB-4} y1={120} x2={A+80} y2={120} stroke={RED} strokeDasharray="4 3"/><X x={A+70} y={120}/><T x={A+90} y={136} t="the reply is lost" c={RED}/>{!still&&<Dot x1={A} x2={DB} y={96} t0={.03} t1={.15} dur={D}/>}</g>;
const s2=<g><Msg x1={B} x2={DB} y={160} t="picked up, from v7" tx={375} m={M} c={BLUE}/>{st(160,"picked up",8,BLUE,LB)}{!still&&<Dot x1={B} x2={DB} y={160} t0={.28} t1={.4} dur={D}/>}</g>;
const s3=<g><Msg x1={A} x2={DB} y={196} t="retry: ready, from v6" tx={300} m={M} c={RED}/>{!still&&<Dot x1={A} x2={DB} y={196} t0={.52} t1={.64} dur={D}/>}</g>;
const s4=<g>{st(196,"picked up",8,SUCCESS,SUCCESS_TINT)}<T x={DB-8} y={216} t="0 rows changed: v8, not v6" a="end" c={SUCCESS} b/><T x={DB-8} y={232} t="UPDATE … WHERE order_id = 9101 AND version = 6" a="end"/></g>;
const caps=[["1 · the restaurant marks 9101 ready: version 6 becomes 7, but the reply is lost",INK],["2 · Leo taps picked up, from version 7: it becomes version 8",BLUE],["3 · the restaurant's tablet retries ready, still expecting version 6",RED],["4 · the database finds version 8 and changes nothing: the status can't go backwards",SUCCESS]];
return <Fig still={still} h={244} id={`hct${uid}`} M={M} caps={caps} title="Two updates to order 9101 race. The restaurant's tablet marks it ready, expecting version 6; the database makes it version 7, but the reply is lost. Leo taps picked up, expecting version 7, and it becomes version 8. The tablet retries ready, still expecting version 6. The database finds version 8, so the conditional update changes no rows and the order stays picked up: the status only moves forward, and a retry of a change already made does nothing."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 8: each region tracks its own orders; nothing on the tracking path crosses an ocean.
function RegionsFig({still,uid=""}){const M=`hg${uid}`,RX=[10,222,434],W=196,L=[["Virginia","New York"],["Frankfurt","London"],["Mumbai","Mumbai"]];
const reg=(i,on)=>{const x=RX[i],c=on?BLUE:GREY;return <g key={i}><rect x={x} y={44} width={W} height={146} rx="10" fill={on?LB:"none"} stroke={c} strokeDasharray={on?undefined:"4 3"}/><T x={x+10} y={62} t={L[i][0]} b c={on?BLUE:undefined}/><T x={x+W-10} y={62} t={L[i][1]} a="end"/>
<SBox x={x+10} y={86} w={80} t="phones"/><SBox x={x+106} y={86} w={80} t="Tracking"/><SBox x={x+10} y={124} w={80} t="positions"/><SBox x={x+106} y={124} w={80} t="orders"/><line x1={x+92} y1={86} x2={x+104} y2={86} stroke={GREY}/><line x1={x+146} y1={98} x2={x+146} y2={112} stroke={GREY}/><line x1={x+104} y1={96} x2={x+60} y2={112} stroke={GREY}/></g>};
const base=<g>{[0,1,2].map(i=>reg(i))}</g>;
const s1=<g>{reg(0,1)}<T x={RX[0]+10} y={160} t="Sofia, Leo, restaurant 42" c={BLUE}/><T x={RX[0]+10} y={176} t="order 9101 lives here"/>{!still&&<Dot x1={RX[0]+52} x2={RX[0]+144} y={86} t0={.04} t1={.16} dur={D}/>}</g>;
const s2=<g>{reg(1,1)}{reg(2,1)}<T x={RX[1]+10} y={170} t="London's orders" c={BLUE}/><T x={RX[2]+10} y={170} t="Mumbai's orders" c={BLUE}/></g>;
const s3=<g><path d={`M${RX[1]+20} 192 C ${RX[1]} 226, ${RX[0]+190} 226, ${RX[0]+170} 192`} fill="none" stroke={RED} strokeDasharray="4 3"/><X x={RX[1]+6} y={214}/><T x={RX[1]+20} y={218} t="~80 ms a round trip: not on the tracking path" c={RED}/>
<T x={RX[2]+W} y={238} t="~200 ms to India" a="end" c={RED}/></g>;
const s4=<g><T x={10} y={238} t="Rare, and can wait: support lookups and daily reports cross regions" c={BLUE}/></g>;
const caps=[["1 · Sofia, Leo and restaurant 42 are all in New York: order 9101 lives in Virginia",BLUE],["2 · London's orders live in Frankfurt, Mumbai's in Mumbai: phones talk to their own region",BLUE],["3 · nothing on the tracking path crosses an ocean (80 ms, or 200 ms, a round trip)",RED],["4 · what crosses is rare and can wait: support lookups and daily reports",BLUE]];
return <Fig still={still} h={246} id={`hgt${uid}`} M={M} caps={caps} title="Each region tracks its own orders. Sofia, Leo and restaurant 42 are all in New York, so order 9101, its statuses and Leo's positions live in Virginia, next to the Tracking servers that New York's phones talk to. London's orders live in Frankfurt and Mumbai's in Mumbai. Nothing on the tracking path crosses an ocean, which would add about 80 milliseconds a round trip to London, or about 200 to India. What does cross is rare and can wait: a support agent reading an order from its home region, and daily reports copying finished orders."
base={base} g={[s1,s2,s3,s4]} only={[2]} last={<g>{s1}{s2}{s4}</g>}/>}

// FIG 9: a checkpoint: what Priya has, what she'll do next, a question; Kenji agrees or steers.
function CheckpointFig({still,uid=""}){const M=`hk${uid}`;
const line=(y,k,t,on)=><g><T x={24} y={y} t={k} c={on?BLUE:undefined} b/><T x={130} y={y} t={t}/></g>;
const base=<g><rect x={10} y={44} width={400} height={118} rx="12" fill={BG} stroke={GREY}/><T x={24} y={64} t="Priya, at minute 18"/></g>;
const s1=<g>{line(90,"So far","a working design: positions in memory,",1)}<T x={130} y={104} t="statuses in the database"/></g>;
const s2=<g>{line(126,"Next","push on it, starting with polling",1)}</g>;
const s3=<g>{line(150,"Ask","does that match what you want to see?",1)}</g>;
const s4=<g><rect x={430} y={44} width={200} height={50} rx="12" fill={LB} stroke={BLUE}/><T x={442} y={64} t={'Kenji: "Go ahead."'} b/><T x={442} y={82} t="she goes on" c={BLUE}/>
<rect x={430} y={112} width={200} height={50} rx="12" fill={BG} stroke={GREY}/><T x={442} y={132} t={'or: "Start with failures."'} b/><T x={442} y={150} t="she follows him"/><Ar x1={412} y1={100} x2={428} y2={72} m={M}/><Ar x1={412} y1={110} x2={428} y2={136} m={M}/>
<T x={10} y={190} t="Three checkpoints cost about a minute in all." /></g>;
const caps=[["1 · so far: what she has, in one line",BLUE],["2 · next: what she wants to do, and why",BLUE],["3 · a question: does that match what Kenji wants to see?",BLUE],["4 · he agrees, or steers her somewhere else, and she follows",BLUE]];
return <Fig still={still} h={200} id={`hkt${uid}`} M={M} caps={caps} title="A checkpoint at minute 18. Priya says what she has so far: a working design, with positions in memory and statuses in the database. Then what she will do next: push on it, starting with polling. Then she asks whether that matches what Kenji wants to see. He says go ahead and she goes on, or he steers her, for example to failures, and she follows. Three checkpoints cost about a minute in all."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 10: landing: each piece of the promise ticked against the part of the design that keeps it.
function LandFig({still,uid=""}){const M=`hl${uid}`,Y0=66,DY=24;
const R=[["status within 2 s","pushed over an open connection"],["rider within 5 s","positions in memory, sent every 4 s"],["never lost","orders database; reread on reconnect"],["never backwards","a version on every change"],["all three regions","each order in its home region"],["nobody else's rider","the order checked against the login"]];
const row=(i,on)=>{const y=Y0+i*DY;return <g key={i}><T x={10} y={y} t={R[i][0]} b c={on?BLUE:undefined}/><T x={300} y={y} t={R[i][1]}/>{on&&<><line x1={160} y1={y-4} x2={270} y2={y-4} stroke={BLUE} strokeDasharray="2 3"/><Tick x={282} y={y-4}/></>}</g>};
const base=<g><T x={10} y={46} t="THE PROMISE"/><T x={300} y={46} t="WHAT KEEPS IT"/>{R.map((_,i)=>row(i))}</g>;
const s1=<g>{row(0,1)}{row(1,1)}</g>;
const s2=<g>{row(2,1)}{row(3,1)}</g>;
const s3=<g>{row(4,1)}{row(5,1)}</g>;
const s4=<g><rect x={10} y={204} width={620} height={38} rx="8" fill={LR} stroke={RED}/><T x={22} y={219} t="Weak spot to watch: the time from Leo's phone to Sofia's screen" b/><T x={22} y={235} t="alert when 1% of updates take longer than 5 s"/></g>;
const caps=[["1 · the speeds: pushed statuses, positions in memory",BLUE],["2 · the nevers: the database, rereads on reconnect, versions",BLUE],["3 · the regions and the privacy check",BLUE],["4 · then the weak spot, and the number she'd watch on the live system",RED]];
return <Fig still={still} h={248} id={`hlt${uid}`} M={M} caps={caps} title="Landing the answer. Priya reads the promise piece by piece and ticks each against what keeps it: a status within 2 seconds, pushed over an open connection; the rider within 5 seconds, positions in memory sent every 4 seconds; never lost, the orders database and a reread on every reconnect; never backwards, a version on every change; all three regions, each order in its home region; nobody follows someone else's rider, the order checked against the signed-in customer. Then she names the weak spot to watch: the time from Leo's phone to Sofia's screen, with an alert when 1% of updates take longer than 5 seconds."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 11: the 45 minutes on one line, with the notes Kenji wrote as Priya went.
function ClockFig({still,uid=""}){const CD=pace(18),X0=14,W=612,Y=150,T45=45,x=m=>X0+W*m/T45;
const seg=[["Promise",0,6],["Path",6,18],["Pressure",18,38],["Land",38,42],["Qs",42,45]];
const notes=[[3,"asks before drawing",56],[6,"promise, with numbers",84],[14,"one sum, one decision",112],[22,"found the polling cost",56],[31,"never backwards: versions",84],[40,"checked against the promise",112]];
const base=<g>{seg.map(([n,a,b],i)=><g key={n}><rect x={x(a)} y={Y} width={x(b)-x(a)-2} height={32} rx="5" fill={i===2?LB:BG} stroke={i===2?BLUE:GREY}/><T x={(x(a)+x(b))/2} y={Y+20} t={n} a="middle" b={b-a>=4}/>{a<40&&<T x={x(a)} y={Y+50} t={`${a}`} a={a?"middle":"start"}/>}</g>)}<T x={x(45)} y={Y+50} t="45 min" a="end"/>
{[6,18,38].map(m=><path key={m} d={`M${x(m)-1} ${Y-8}l5 6-5 6-5-6z`} fill={BLUE}/>)}<T x={X0} y={Y+70} t="◆ a checkpoint with Kenji" c={BLUE}/></g>;
// each note: a dotted line down to its minute, then its words on a halo of the card colour, so a line never crosses them
const stem=([m,,y])=><g><line x1={x(m)} y1={y+6} x2={x(m)} y2={Y-10} stroke={GREY} strokeDasharray="2 3"/><circle cx={x(m)} cy={y+6} r="3" fill={BLUE}/></g>;
const words=([m,t,y],i)=><text x={i===0?x(m)-8:i===notes.length-1?x(m)+8:x(m)} y={y} textAnchor={i===0?"start":i===notes.length-1?"end":"middle"} className="fl" style={{fill:BLUE,stroke:BG,strokeWidth:5,paintOrder:"stroke"}}>{t}</text>;
const flag=(draw)=>(n,i)=>{const f=n[0]/T45;return still?<g key={i}>{draw(n,i)}</g>:<g key={i} opacity="0"><animate attributeName="opacity" values="0;0;1;1" keyTimes={`0;${f.toFixed(3)};${(f+.02).toFixed(3)};1`} dur={CD} repeatCount="indefinite"/>{draw(n,i)}</g>};
return <svg viewBox="0 0 640 240" role="img" aria-labelledby={`hot${uid}`}><title id={`hot${uid}`}>Priya's 45 minutes on one line, with the notes Kenji wrote. About 6 minutes on the promise, 12 on the path with the numbers inside it, 20 on pressure, 4 landing it and the last 3 for her own questions, with a checkpoint at minutes 6, 18 and 38. Kenji's notes: at 3, asked before drawing; at 6, the promise, with numbers; at 14, one sum, one decision; at 22, found the polling cost herself; at 31, versions so a status can't go backwards; at 40, checked the design against her promise.</title>
<text x={X0} y={26} className="fb">One 45-minute answer, and what Kenji wrote</text>{base}{notes.map(flag(stem))}{notes.map(flag(words))}
{!still&&<line x1={x(0)} y1={Y-4} x2={x(0)} y2={Y+36} stroke={RED} strokeWidth="2" aria-hidden="true"><animate attributeName="x1" values={`${x(0)};${x(T45)}`} dur={CD} repeatCount="indefinite"/><animate attributeName="x2" values={`${x(0)};${x(T45)}`} dur={CD} repeatCount="indefinite"/></line>}</svg>}

export const FIGS={
"hta-method":{C:MethodFig,ar:640/228,title:()=>"PROMISE, PATH, PRESSURE"},
"hta-promise":{C:PromiseFig,ar:640/248,title:()=>"FOUR QUESTIONS, ONE PROMISE"},
"hta-path":{C:PathFig,ar:640/244,title:()=>"FOLLOW ONE REQUEST"},
"hta-numbers":{C:NumbersFig,ar:640/244,title:()=>"ONE SUM, ONE DECISION"},
"hta-push":{C:PushFig,ar:640/246,title:()=>"POLLING OR PUSHING"},
"hta-reconnect":{C:ReconnectFig,ar:640/248,title:()=>"20,000 PHONES RECONNECT"},
"hta-race":{C:RaceFig,ar:640/244,title:()=>"A STATUS CAN'T GO BACKWARDS"},
"hta-regions":{C:RegionsFig,ar:640/246,title:n=>`${n} TRACKS EACH ORDER IN ITS OWN REGION`},
"hta-checkpoint":{C:CheckpointFig,ar:640/200,title:()=>"A CHECKPOINT"},
"hta-land":{C:LandFig,ar:640/248,title:()=>"LANDING IT AGAINST THE PROMISE"},
"hta-clock":{C:ClockFig,ar:640/240,title:()=>"THE 45 MINUTES, AND WHAT KENJI WROTE"},
};
