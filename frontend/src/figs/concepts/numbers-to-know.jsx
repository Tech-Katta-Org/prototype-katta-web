// Concepts › Numbers to know: the 12 figures of the article, told through Uber Eats' Friday dinner peak in Virginia
// (Priya, customer 77, New York; Leo, one of 50,000 riders; Casa Verde, restaurant 42; the tracking links of order 9101).
// Shared drawing parts and conventions are in ../parts.jsx. FIGS maps each figure id to { C, ar, title }.
// Every figure loops in 4 steps (pace(14), step i shown from i/4 of the loop); `still` is the finished frame.
// Log scales label every gridline (10, 100, 1,000 … or ns, µs, ms) so each step reads as ten times the one before.
import{BG,LINE_SOFT,SUCCESS,SUCCESS_TINT,CAT_TEAL}from"../../theme/palette.js";import React from"react";import{Bx,Ar,INK,GREY,RED,BLUE,LB,LR,FB,T,Fig,Show,Dot,OK,pace}from"../parts.jsx";

// The numbers the article gives, in one place so a change of the article is one change here.
const N={
 // the Friday dinner peak in Virginia, a second
 orders:50, myOrders:500, tablets:4000, pings:12500, menu:30000, links:350000,
 // how long things take
 memory:"≈ 100 ns", sameZone:"≈ 0.05 ms", nvme:"≈ 0.1 ms", io2:"< 0.5 ms", otherZone:"single-digit ms", disk:"≥ 4 ms", atlantic:"80–95 ms", india:"≈ 200 ms",
 // old and new disks
 diskReads:170, ssdReads:"1,000,000", ratio:"6,000",
 // one machine
 vcpu:192, mem:"768 GiB", net:"50 Gbit/s", bigMem:"48 TiB", bigMemTimes:"64", nvmeStore:"120 TB", storeNet:"200 Gbit/s",
 // Uber Eats' data
 ordersTable:"30 GB", ordersIndex:"12 GB", yearOfOrders:"365 GB", volume:"64 TiB",
 // the database at the peak: 4 rows for each of 50 orders, then 5 status changes each; My orders 500 + tablets 4,000
 dbWrites:450, dbReads:4500,
 // one indexed read
 pageReads:4, memPages:3,
 // the cache and the log
 cacheNode:"≈ 1 million req/s", misses:"3,500", logRate:"1–2 MB/s", brokerRate:"63–200 MB/s",
 // downtime in a 30-day month
 nines:[["99%","7.2 hours",25920],["99.9%","43 min",2592],["99.95%","22 min",1296],["99.99%","4.3 min",259],["99.999%","26 s",26]],
};
const D=pace(14);
const f4=a=>a.map(v=>+(+v).toFixed(4)).join(";");
const num=n=>n.toLocaleString("en-US");

// `still` reaches the helpers through a context, so a finished frame never draws a window that has already closed
const St=React.createContext(false);
const useSt=()=>React.useContext(St);
// shown from t0 to t1 (fractions of the loop); in the finished frame only what stays to the end is drawn
const Win=({t0,t1=1,children})=>{const s=useSt();if(s)return t1>=1?<g>{children}</g>:null;return <Show t0={t0} t1={t1} dur={D}>{children}</Show>};
// a packet travelling between two points (never drawn in the finished frame)
const Dt=p=>useSt()?null:<Dot dur={D} {...p}/>;
// a finished idea steps back to `to` from the moment `from` on (the finished frame shows the stepped-back state)
const Dim=({from,to=.72,children})=>{const s=useSt();if(s)return <g opacity={to}>{children}</g>;
return <g><animate attributeName="opacity" values={`1;1;${to};${to}`} keyTimes={`0;${from};${+(from+.05).toFixed(3)};1`} dur={D} repeatCount="indefinite"/>{children}</g>};
// a bar that grows (or, with `from`, shrinks) from t0 to t1, and is not drawn before t0
const Grow=({x,y,w,h,t0,t1,c=BLUE,fill=LB,from=0,o=1,rx=0})=>{const s=useSt();
if(s)return <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke={c} opacity={o}/>;
return <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke={c} opacity="0"><animate attributeName="width" values={`${from};${from};${w};${w}`} keyTimes={`0;${t0};${t1};1`} calcMode="spline" keySplines="0 0 1 1;.25 .6 .35 1;0 0 1 1" dur={D} repeatCount="indefinite"/>
<animate attributeName="opacity" values={`0;${o};${o}`} keyTimes={`0;${t0};1`} calcMode="discrete" dur={D} repeatCount="indefinite"/></rect>};
// text that changes in steps: items[i] shows from its time to the next one's; the last stays to the end of the loop
const Count=({x,y,items,t0,t1,c,a,size})=>{const s=useSt(),n=items.length,st={...(c?{fill:c}:{}),...(size?{fontSize:size,fontWeight:700}:{})};
if(s)return <text x={x} y={y} textAnchor={a} className="fb" style={st}>{items[n-1]}</text>;
return <g>{items.map((it,i)=>{const s0=+(t0+(t1-t0)*i/Math.max(1,n-1)).toFixed(4),s1=i<n-1?+(t0+(t1-t0)*(i+1)/(n-1)).toFixed(4):1;
return <text key={i} x={x} y={y} textAnchor={a} className="fb" style={st} opacity="0"><animate attributeName="opacity" calcMode="discrete" keyTimes={s1<1?`0;${s0};${s1}`:`0;${s0}`} values={s1<1?"0;1;0":"0;1"} dur={D} repeatCount="indefinite"/>{it}</text>})}</g>};
const Big=({x,y,t,c,a,size=20})=><text x={x} y={y} textAnchor={a} className="fb" style={{fontSize:size,fontWeight:700,...(c?{fill:c}:{})}}>{t}</text>;
// the user's phone is sky
const Phone=({x,y,w=96,h=44,t,s})=><g><rect x={x} y={y} width={w} height={h} rx={7} fill={BG} stroke={CAT_TEAL} strokeWidth="1.5"/><text x={x+w/2} y={y+(s?h/2-3:h/2+4)} textAnchor="middle" className="fb">{t}</text>{s&&<text x={x+w/2} y={y+h/2+12} textAnchor="middle" className="fl">{s}</text>}</g>;
// a log-scale axis: gridlines with a label on each, so every step reads as ten times
const Grid=({sx,ticks,y1,y2})=><g>{ticks.map(([v,t])=><g key={t}><line x1={sx(v)} y1={y1} x2={sx(v)} y2={y2} stroke={LINE_SOFT}/><T x={sx(v)} y={y2+14} t={t} a="middle"/></g>)}</g>;
const wrap=(still,fig)=><St.Provider value={still}>{fig}</St.Provider>;

// ---------- 1 · nm-peak: the questions of the dinner peak ----------
function PeakFig({still,uid=""}){
const x0=216,per=68.8,sx=v=>x0+(Math.log10(v)-1)*per,y=i=>52+i*30;
const R=[["orders placed",N.orders,"≈ 50/s"],["My orders",N.myOrders,"≈ 500/s"],["restaurant tablets",N.tablets,"≈ 4,000/s"],["Leo's pings",N.pings,"12,500/s"],["menu pages",N.menu,"≈ 30,000/s"],["link opens",N.links,"350,000/s"]];
const T0=[.03,.15,.28,.42,.57,.75],GD=.09;
const row=i=>{const[l,v,t]=R[i],e=+(T0[i]+GD).toFixed(3),g=<g key={i}><T x={10} y={y(i)+13} t={l} b/><Grow x={x0} y={y(i)} w={sx(v)-x0} h={18} t0={T0[i]} t1={e} c={BLUE} fill={FB}/><Win t0={e}><T x={sx(v)+7} y={y(i)+13} t={t} c={BLUE} b/></Win></g>;
return i===5?g:<Dim key={i} from={T0[i+1]}>{g}</Dim>};
const base=<g><Grid sx={sx} y1={44} y2={232} ticks={[[10,"10"],[100,"100"],[1e3,"1,000"],[1e4,"10,000"],[1e5,"100,000"],[1e6,"1,000,000"]]}/><T x={10} y={262} t="requests a second at the peak, log scale: each line is ten times the one before"/></g>;
const s1=<g>{row(0)}{row(1)}</g>,s2=<g>{row(2)}{row(3)}</g>,s3=row(4),s4=row(5);
const caps=[["1 · placing an order and My orders: tens to hundreds of requests a second",INK],["2 · tablets and Leo's pings: thousands to over ten thousand a second",INK],["3 · menu pages: about 30,000 reads a second",INK],["4 · link opens: 350,000 a second, seven thousand times the orders placed",BLUE]];
return wrap(still,<Fig still={still} h={274} id={`nm1t${uid}`} caps={caps} title="The questions of Uber Eats' Friday dinner peak in Virginia, one bar each on a log scale where every gridline is ten times the one before. Orders placed: about 50 a second. My orders: about 500 a second. Restaurant tablets: about 4,000 a second. Leo's location pings: 12,500 a second. Menu pages: about 30,000 a second. Link opens: 350,000 a second, seven thousand times the orders placed."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>)}

// ---------- 2 · nm-latency: the ladder, from nanoseconds to milliseconds ----------
function LatencyFig({still,uid=""}){
const x0=160,per=45.5,sx=t=>x0+(Math.log10(t)+8)*per,Y=i=>46+i*24;
const R=[["main memory",1e-7,0,N.memory,BLUE],["call, same zone",5e-5,0,N.sameZone,BLUE],["local NVMe SSD",1e-4,0,N.nvme,BLUE],["network SSD (io2)",5e-4,0,N.io2,BLUE],["call, another zone",1e-3,9e-3,N.otherZone,BLUE],["spinning disk",4e-3,0,N.disk,RED],["across the Atlantic",8e-2,9.5e-2,N.atlantic,RED],["US east ↔ India",2e-1,0,N.india,RED]];
const A=[.03,.14,.26,.37,.52,.62,.76,.88];
const row=i=>{const[l,lo,hi,t,c]=R[i],fill=c===RED?LR:LB,e=+(A[i]+.07).toFixed(3),end=sx(hi||lo),g=<g key={i}><T x={10} y={Y(i)+12} t={l} b/>
<Grow x={x0} y={Y(i)} w={sx(lo)-x0} h={16} t0={A[i]} t1={e} c={c} fill={fill}/>
{hi>0&&<Grow x={sx(lo)} y={Y(i)} w={sx(hi)-sx(lo)} h={16} t0={+(e-.01).toFixed(3)} t1={+(e+.05).toFixed(3)} c={c} fill={fill} o={.4}/>}
<Win t0={e}><T x={end+7} y={Y(i)+12} t={t} c={c} b/></Win></g>;
return i===7?g:<Dim key={i} from={A[i+1]}>{g}</Dim>};
const ticks=[[1e-8,"10 ns"],[1e-7,"100 ns"],[1e-6,"1 µs"],[1e-5,"10 µs"],[1e-4,"100 µs"],[1e-3,"1 ms"],[1e-2,"10 ms"],[1e-1,"100 ms"],[1,"1 s"]];
const base=<g><Grid sx={sx} y1={40} y2={238} ticks={ticks}/><T x={x0} y={270} t="how long one operation takes, log scale: each line is ten times the one before"/></g>;
// the dot that travels down the ladder, in the gutter between the names and the bars
const hops=<g>{R.map((_,i)=><Dt key={i} x1={148} x2={148} y={i?Y(i-1)+9:36} y2={Y(i)+9} t0={+(A[i]-.07).toFixed(3)} t1={+(A[i]-.005).toFixed(3)}/>)}</g>;
const s1=<g>{row(0)}{row(1)}</g>,s2=<g>{row(2)}{row(3)}</g>,s3=<g>{row(4)}{row(5)}</g>,s4=<g>{row(6)}{row(7)}</g>;
const caps=[["1 · memory, and a call inside one zone: nanoseconds to tens of microseconds",INK],["2 · an SSD: about a tenth of a millisecond; a network SSD, under half a millisecond",BLUE],["3 · another zone, or a spinning disk: milliseconds",RED],["4 · across the Atlantic 80 to 95 ms; US east to India about 200 ms",RED]];
return wrap(still,<Fig still={still} h={282} id={`nm2t${uid}`} caps={caps} title="The latency ladder on a log time axis from nanoseconds to milliseconds, where each gridline is ten times the one before. Main memory about 100 nanoseconds. A call inside one zone about 0.05 milliseconds. A local NVMe SSD read about 0.1 milliseconds. A network SSD (io2) under 0.5 milliseconds. A call to another zone single-digit milliseconds. A spinning disk at least 4 milliseconds. Across the Atlantic 80 to 95 milliseconds. US east to India about 200 milliseconds."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>} top={hops}/>)}

// ---------- 3 · nm-old-new: the same read on a spinning disk and on an SSD ----------
function OldNewFig({still,uid=""}){
const Y0=44,Y1=148,TX=88,TW=392;
const disk=(y0)=><g><circle cx={44} cy={y0+36} r={25} fill={BG} stroke={GREY}/><circle cx={44} cy={y0+36} r={15} fill="none" stroke={GREY} strokeDasharray="2 3"/><circle cx={44} cy={y0+36} r={3.5} fill={GREY}/>
<g>{!still&&<animateTransform attributeName="transform" type="rotate" from={`0 44 ${y0+36}`} to={`360 44 ${y0+36}`} dur="3s" repeatCount="indefinite"/>}<line x1={44} y1={y0+36} x2={44} y2={y0+14} stroke={RED} strokeWidth="2"/></g></g>;
const chip=(y0)=><g>{[28,36,44,52,60].map(x=><g key={x}><line x1={x} y1={y0+18} x2={x} y2={y0+24} stroke={BLUE}/><line x1={x} y1={y0+54} x2={x} y2={y0+60} stroke={BLUE}/></g>)}<rect x={22} y={y0+24} width={44} height={30} rx={4} fill={LB} stroke={BLUE}/><rect x={32} y={y0+31} width={24} height={16} rx={2} fill={FB} stroke={BLUE}/></g>;
const lane=(y0,icon,name,each,c,fill)=><g>{icon}<T x={TX} y={y0+22} t={name} b/><T x={TX} y={y0+40} t={each} c={c} b/><rect x={TX} y={y0+56} width={TW} height={14} fill={BG} stroke={GREY}/></g>;
const s1=<g>{lane(Y0,disk(Y0),"spinning disk","≥ 4 ms each",RED)}</g>;
const s2=<g>{lane(Y1,chip(Y1),"NVMe SSD","≈ 0.1 ms each",BLUE)}</g>;
const race=<g><Win t0={.5}><T x={630} y={Y0+8} t="random reads in one second" a="end"/><T x={630} y={Y1+8} t="random reads in one second" a="end"/></Win>
<Grow x={TX} y={Y0+56} w={2} h={14} t0={.52} t1={.85} c={RED} fill={LR}/>
<Grow x={TX} y={Y1+56} w={TW} h={14} t0={.52} t1={.85} c={BLUE} fill={FB}/>
<Count x={630} y={Y0+34} a="end" size={22} c={RED} t0={.52} t1={.85} items={["0","40","80","120",String(N.diskReads)]}/>
<Count x={630} y={Y1+34} a="end" size={22} c={BLUE} t0={.52} t1={.85} items={["0","110,000","260,000","410,000","560,000","700,000","820,000","910,000","970,000",N.ssdReads]}/></g>;
const s4=<g><T x={TX} y={Y1+98} t={`about ${N.ratio} times as many random reads: a table of numbers from the disk era misleads`} b c={BLUE}/></g>;
const caps=[["1 · a spinning disk moves a head to the data: 4 ms or more for each random read",RED],["2 · an NVMe SSD has no head to move: about 0.1 ms for each read",BLUE],["3 · in one second: about 170 random reads on the disk, a million on the SSD",BLUE],["4 · so numbers from the disk era are far too pessimistic today",INK]];
return wrap(still,<Fig still={still} h={268} id={`nm3t${uid}`} caps={caps} title="The same job on two kinds of disk. A spinning disk takes 4 milliseconds or more for each random read and manages about 170 random reads a second. An NVMe SSD takes about 0.1 milliseconds for each random read and manages about a million random reads a second, about 6,000 times as many. Tables of numbers written in the spinning-disk era mislead today."
base={null} g={[s1,s2,race,s4]} last={<g>{s1}{s2}{race}{s4}</g>}/>)}

// ---------- 4 · nm-machine: three machines, one box each ----------
function MachineFig({still,uid=""}){
const W=194,Y=44,H=176,X=[10,223,436];
const card=(i,t,name)=><g><rect x={X[i]} y={Y} width={W} height={H} rx={8} fill={BG} stroke={GREY}/><T x={X[i]+12} y={Y+22} t={t} b/><T x={X[i]+12} y={Y+37} t={name}/></g>;
const stat=(i,j,big,label,items,t0,c=BLUE)=>{const y=Y+70+j*40;return <g><Count x={X[i]+12} y={y} size={22} c={c} t0={t0} t1={+(t0+.08).toFixed(3)} items={items}/><T x={X[i]+12} y={y+15} t={label}/></g>};
const c1=[.02,.06,.1],c2=[.27,.31],c3=[.52,.56];
const s1=<g>{card(0,"general purpose","m7i.48xlarge")}{stat(0,0,0,"vCPUs",["0","48","96","144","192"],c1[0])}{stat(0,1,0,"of memory",["0","256 GiB","512 GiB",N.mem],c1[1])}{stat(0,2,0,"of network",["0","10","25",N.net.split(" ")[0]+" Gbit/s"],c1[2])}</g>;
const s2=<g>{card(1,"memory-optimised","u8inh-48tb.516xlarge")}{stat(1,0,0,"of memory, in one machine",["0","12 TiB","24 TiB","36 TiB","up to "+N.bigMem],c2[0])}<Win t0={.35}><T x={X[1]+12} y={Y+120} t={`${N.bigMemTimes} times the memory`} c={BLUE} b/><T x={X[1]+12} y={Y+135} t="of the general machine"/></Win></g>;
const s3=<g>{card(2,"storage-optimised","i7ie.48xlarge")}{stat(2,0,0,"of local NVMe SSD",["0","30 TB","60 TB","90 TB",N.nvmeStore],c3[0])}{stat(2,1,0,"of network",["0","50","100","150",N.storeNet],c3[1])}</g>;
const s4=<g><T x={10} y={248} t="limits that once forced a cluster now fit on one machine" b c={BLUE}/></g>;
const caps=[["1 · a general-purpose machine: 192 vCPUs, 768 GiB of memory, 50 Gbit/s",INK],["2 · a memory-optimised machine: up to 48 TiB of memory",INK],["3 · a storage-optimised machine: 120 TB of local NVMe and 200 Gbit/s",INK],["4 · limits that once forced a cluster now fit on one machine",BLUE]];
return wrap(still,<Fig still={still} h={262} id={`nm4t${uid}`} caps={caps} title="What one cloud machine offers today, as three cards. A general-purpose machine, m7i.48xlarge: 192 vCPUs, 768 GiB of memory and 50 Gbit/s of network. A memory-optimised machine, u8inh-48tb.516xlarge: up to 48 TiB of memory, 64 times the general machine. A storage-optimised machine, i7ie.48xlarge: 120 TB of local NVMe SSD and 200 Gbit/s of network. Limits that once forced a cluster now fit on one machine."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>)}

// ---------- 5 · nm-fit: Uber Eats' data inside one machine (drawn to scale) ----------
function FitFig({still,uid=""}){
const X=10,W=620,Ym=62,Yv=168,H=40;
// memory: 768 GiB is about 825 GB; the volume: 64 TiB is about 70 TB (the article's units); widths are to scale
const wT=Math.max(3,W*30/825),wI=Math.max(3,W*12/825),wYm=W*365/825,wYv=Math.max(3,W*365/70400);
const s1=<g><T x={X} y={Ym-9} t={`memory: ${N.mem} (about 825 GB)`} b/><rect x={X} y={Ym} width={W} height={H} rx={5} fill={BG} stroke={GREY}/></g>;
const s2=<g><Grow x={X} y={Ym} w={wT} h={H} t0={.27} t1={.34} c={BLUE} fill={FB}/><Grow x={X+wT} y={Ym} w={wI} h={H} t0={.31} t1={.38} c={BLUE} fill={LB}/>
<Win t0={.36}><rect x={X} y={Ym+H+10} width={9} height={9} fill={FB} stroke={BLUE}/><T x={X+14} y={Ym+H+18} t={`orders table ≈ ${N.ordersTable}`}/><rect x={X+190} y={Ym+H+10} width={9} height={9} fill={LB} stroke={BLUE}/><T x={X+204} y={Ym+H+18} t={`its index ≈ ${N.ordersIndex}`}/></Win></g>;
const s3=<g><Grow x={X+wT+wI} y={Ym} w={wYm} h={H} t0={.52} t1={.6} c={BLUE} fill={FB}/>
<Win t0={.58}><T x={X+wT+wI+10} y={Ym+H/2+3} t={`a year of orders ≈ ${N.yearOfOrders}`} b/><T x={X+W-8} y={Ym+H/2+3} t="room to spare" a="end"/></Win>
<Win t0={.6}><T x={X} y={Yv-9} t={`one volume: ${N.volume} (about 70 TB)`} b/><rect x={X} y={Yv} width={W} height={H} rx={5} fill={BG} stroke={GREY}/></Win>
<Grow x={X} y={Yv} w={wYv} h={H} t0={.64} t1={.7} c={BLUE} fill={FB}/><Win t0={.7}><T x={X+wYv+10} y={Yv+H/2+3} t={`a year of orders ≈ ${N.yearOfOrders}: a sliver`}/><T x={X+W-8} y={Yv+H/2+3} t="room to spare" a="end"/></Win></g>;
const s4=<g><rect x={X} y={224} width={W} height={30} rx={6} fill={SUCCESS_TINT} stroke={SUCCESS}/><OK x={26} y={238} c={SUCCESS}/><T x={40} y={243} t="fits, with room to spare" b c={SUCCESS}/><T x={X+W-10} y={243} t="drawn to scale" a="end"/></g>;
const caps=[["1 · one machine: 768 GiB of memory to start with",INK],["2 · the orders table, about 30 GB, and its index, about 12 GB, are small blocks of it",BLUE],["3 · a whole year of orders, 365 GB, is under half of it and a sliver of a 64 TiB volume",BLUE],["4 · Uber Eats' data fits one machine, with room to spare",SUCCESS]];
return wrap(still,<Fig still={still} h={268} id={`nm5t${uid}`} caps={caps} title="Uber Eats' data as blocks inside one machine, drawn to scale. One machine has 768 GiB of memory, about 825 GB. The orders table, about 30 GB, and its index, about 12 GB, are small blocks of it. A whole year of orders, about 365 GB, is under half of the memory and a sliver of a 64 TiB volume, about 70 TB. All of it fits, with room to spare."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>)}

// ---------- 6 · nm-db-read: one indexed read for Priya ----------
function DbReadFig({still,uid=""}){const M=`nm6${uid}`;
const bx=[140,252,364,476],BW=92,BY=64,BH=40,nm=["root","signpost","signpost","leaf"],A=[.04,.16,.3,.52];
const page=(i,lit)=><g key={i+"p"}><rect x={bx[i]} y={BY} width={BW} height={BH} rx={7} fill={lit?(i===3?FB:LB):BG} stroke={lit?BLUE:GREY} strokeWidth={lit?1.5:1}/><T x={bx[i]+BW/2} y={BY+17} t={`page ${i+1}`} a="middle" b/><T x={bx[i]+BW/2} y={BY+31} t={nm[i]} a="middle"/></g>;
const arrow=i=>i===0?<Ar x1={112} y1={BY+BH/2} x2={bx[0]-2} y2={BY+BH/2} m={M} c={BLUE}/>:<Ar x1={bx[i-1]+BW+1} y1={BY+BH/2} x2={bx[i]-2} y2={BY+BH/2} m={M} c={BLUE}/>;
const read=i=><g key={i}><Win t0={A[i]}>{page(i,true)}{arrow(i)}<T x={bx[i]+BW/2} y={BY+BH+18} t={i===3?"SSD ≈ 0.1 ms":"memory ≈ 100 ns"} a="middle" c={BLUE} b/><T x={bx[i]+BW/2} y={BY-8} t={`read ${i+1}`} a="middle" c={BLUE}/></Win></g>;
const base=<g><Phone x={10} y={BY-2} w={100} h={44} t="Priya" s="My orders"/><T x={60} y={BY+58} t="customer_id = 77" a="middle"/>{[0,1,2,3].map(i=>page(i,false))}</g>;
const sx=us=>170+us*4;   // microseconds to pixels, linear on purpose: the memory reads are a sliver
const s4=<g><T x={10} y={178} t="time spent, to scale" b/>
<T x={10} y={204} t={`${N.memPages} memory reads`}/><Grow x={170} y={193} w={2} h={14} t0={.76} t1={.8} c={BLUE} fill={FB}/><Win t0={.8}><T x={180} y={204} t="3 × 100 ns = 0.3 µs"/></Win>
<T x={10} y={228} t="1 SSD read"/><Grow x={170} y={217} w={sx(100)-170} h={14} t0={.8} t1={.9} c={BLUE} fill={FB}/><Win t0={.9}><T x={sx(100)+8} y={228} t="0.1 ms"/></Win>
<Win t0={.9}><T x={10} y={256} t="about a tenth of a millisecond in all: the one SSD read is the whole bill" b c={BLUE}/></Win></g>;
const caps=[["1 · Priya's My orders starts at the root page of the index, kept in memory",BLUE],["2 · two signpost pages, also in memory, each about 100 ns",BLUE],["3 · the leaf page is on the SSD: about 0.1 ms",BLUE],["4 · three of the four page reads come from memory: about a tenth of a millisecond in all",BLUE]];
return wrap(still,<Fig still={still} h={268} id={`nm6t${uid}`} M={M} caps={caps} title="One indexed read for Priya, customer 77. The database reads four pages down a small tree: the root and two signpost pages are in memory, about 100 nanoseconds each, and the leaf is on the SSD, about 0.1 milliseconds. Drawn to scale, the three memory reads are a sliver next to the SSD read. In all, about a tenth of a millisecond."
base={base} g={[read(0),<g>{read(1)}{read(2)}</g>,read(3),s4]} last={<g>{[0,1,2,3].map(read)}{s4}</g>} top={<g>{[0,1,2,3].map(i=><Dt key={i} x1={i?bx[i-1]+BW:112} x2={bx[i]} y={BY+BH/2} t0={+(A[i]-.05).toFixed(3)} t1={+(A[i]-.005).toFixed(3)}/>)}</g>}/>)}

// ---------- 7 · nm-db-load: Uber Eats' database work against one primary ----------
function DbLoadFig({still,uid=""}){
const x0=150,per=92,sx=v=>x0+(Math.log10(v)-1)*per,Ya=70,Yb=120;
const band=<g><rect x={sx(1e4)} y={46} width={sx(1e5)-sx(1e4)} height={100} fill={LB} stroke={GREY} strokeDasharray="4 3" opacity=".8"/></g>;
const base=<g><Grid sx={sx} y1={46} y2={150} ticks={[[10,"10"],[100,"100"],[1e3,"1,000"],[1e4,"10,000"],[1e5,"100,000"],[1e6,"1,000,000"]]}/><T x={10} y={182} t="a second, log scale: each line is ten times the one before"/></g>;
const s1=<g><T x={10} y={Ya+13} t="row writes" b/><Win t0={.2}><T x={x0} y={Ya-6} t={`about ${N.dbWrites} a second: a few hundred`} c={BLUE}/></Win><Grow x={x0} y={Ya} w={sx(N.dbWrites)-x0} h={18} t0={.04} t1={.16} c={BLUE} fill={FB}/></g>;
const s2=<g><T x={10} y={Yb+13} t="reads" b/><Win t0={.45}><T x={x0} y={Yb-6} t={`My orders + tablets: ${num(N.dbReads)} a second`} c={BLUE}/></Win><Grow x={x0} y={Yb} w={sx(N.dbReads)-x0} h={18} t0={.29} t1={.41} c={BLUE} fill={FB}/></g>;
const s3=<g><Win t0={.52}>{band}</Win><Win t0={.56}><line x1={sx(3e4)} y1={146} x2={sx(3e4)} y2={196} stroke={GREY}/><T x={630} y={208} t="one large primary: tens of thousands of simple queries a second" a="end" b/><T x={630} y={224} t="an order of magnitude, not a promise: measure with pgbench" a="end"/></Win></g>;
const s4=<g><OK x={14} y={254} c={SUCCESS}/><T x={28} y={258} t="Uber Eats' peak work sits below what one primary takes" b c={SUCCESS}/></g>;
const caps=[["1 · writes at the peak: a few hundred row writes a second",INK],["2 · reads at the peak: a few thousand a second, from My orders and the tablets",INK],["3 · one large primary takes tens of thousands of simple queries a second",BLUE],["4 · Uber Eats' peak sits below that: measure with pgbench before adding more",SUCCESS]];
return wrap(still,<Fig still={still} h={270} id={`nm7t${uid}`} caps={caps} title="Uber Eats' peak database work against what one primary takes, on a log scale where each gridline is ten times the one before. Row writes: a few hundred a second. Reads from My orders and the restaurant tablets: a few thousand a second. One large primary takes tens of thousands of simple queries a second, an order of magnitude to be measured with pgbench, not a promise. Uber Eats' peak sits below it."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>)}

// ---------- 8 · nm-cache: link opens into one cache node ----------
function CacheFig({still,uid=""}){const M=`nm8${uid}`;
const s1=<g><Phone x={10} y={84} w={112} h={44} t="link opens" s="350,000/s"/><Ar x1={126} y1={106} x2={236} y2={106} m={M} c={BLUE} w={2}/></g>;
const s2=<g><rect x={240} y={56} width={216} height={100} rx={8} fill={LB} stroke={BLUE} strokeWidth="1.5"/><T x={254} y={78} t="cache node" b/><T x={254} y={94} t={`${N.cacheNode} per node`}/><T x={254} y={108} t="(ElastiCache documentation)"/></g>;
const GX=254,GW=188,fillW=GW*N.links/1e6;
const s3=<g><rect x={GX} y={120} width={GW} height={12} rx={3} fill={BG} stroke={GREY}/><Grow x={GX} y={120} w={fillW} h={12} t0={.52} t1={.66} c={BLUE} fill={FB} rx={3}/>
<Win t0={.62}><T x={GX} y={148} t="about a third of its capacity" c={BLUE} b/></Win>
<Win t0={.54}><Bx x={484} y={72} w={146} h={68} t="replica" s="a copy to take over"/><Ar x1={458} y1={106} x2={482} y2={106} m={M} dash/></Win></g>;
const s4=<g><Ar x1={348} y1={158} x2={348} y2={204} m={M} dash/><T x={358} y={186} t={`misses: about ${N.misses}/s, a trickle`}/><Bx x={240} y={206} w={216} h={36} t="database"/></g>;
const caps=[["1 · at the peak, Uber Eats' link opens arrive at 350,000 a second",INK],["2 · one cache node answers about a million requests a second",BLUE],["3 · the opens use about a third of it; a replica sits beside it",BLUE],["4 · only the misses go on to the database, a trickle",BLUE]];
const dots=<g>{Array.from({length:8},(_,i)=><Dt key={i} x1={126} x2={236} y={106} t0={+(.12+i*.06).toFixed(3)} t1={+(.19+i*.06).toFixed(3)}/>)}{[0,1].map(i=><Dt key={"m"+i} x1={348} x2={348} y={160} y2={202} t0={+(.78+i*.08).toFixed(3)} t1={+(.86+i*.08).toFixed(3)}/>)}</g>;
return wrap(still,<Fig still={still} h={256} id={`nm8t${uid}`} M={M} caps={caps} title="The cache in front of the database. Link opens arrive at 350,000 a second at the peak. One cache node takes about a million requests a second, according to the ElastiCache documentation, so the opens use about a third of it. A replica sits beside the node as a copy that can take over. Only the misses go on to the database, a trickle."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>} top={dots}/>)}

// ---------- 9 · nm-app: a stateless app tier, add one ----------
function AppFig({still,uid=""}){const M=`nm9${uid}`;
const SX=300,SW=110,SH=34,sy=[52,104,156,208],LX=130,LY=118,LW=100,LH=48,MX=424,MW=136;
const server=(i,lit)=><Bx key={i} x={SX} y={sy[i]} w={SW} h={SH} t={`app server ${i+1}`} c={lit?BLUE:GREY} fill={lit?LB:BG}/>;
const lbAr=i=><Ar key={i} x1={LX+LW+2} y1={LY+LH/2} x2={SX-2} y2={sy[i]+SH/2} m={M} c={i===3?BLUE:GREY}/>;
// load meters: 40% a server, then 80% when requests rise, then 60% once a fourth server takes its share
const w=p=>+(MW*p).toFixed(1);
const meter=(i)=>{const y=sy[i]+SH/2-6,four=i===3,ks=four?[0,.76,.88,1]:[0,.27,.4,.76,.88,1],vs=four?[0,0,w(.6),w(.6)]:[w(.4),w(.4),w(.8),w(.8),w(.6),w(.6)];
const track=<rect x={MX} y={y} width={MW} height={12} fill={BG} stroke={GREY}/>;
if(still)return <g key={i}>{track}<rect x={MX} y={y} width={w(.6)} height={12} fill={LB} stroke={BLUE}/></g>;
const grow=<animate attributeName="width" values={vs.join(";")} keyTimes={f4(ks)} dur={D} repeatCount="indefinite"/>;
// the bar turns red while it is nearly full: a second bar of the same width fades in over it (colours are never animated)
return <g key={i}>{track}<rect x={MX} y={y} width={vs[0]} height={12} fill={LB} stroke={BLUE}>{grow}</rect>
{!four&&<rect x={MX} y={y} width={vs[0]} height={12} fill={LR} stroke={RED} opacity="0">{grow}<animate attributeName="opacity" calcMode="discrete" values="0;1;0" keyTimes="0;.27;.76" dur={D} repeatCount="indefinite"/></rect>}</g>};
const s1=<g><Phone x={10} y={LY+2} w={84} h={44} t="users"/><Ar x1={96} y1={LY+LH/2} x2={LX-2} y2={LY+LH/2} m={M} c={BLUE}/><Bx x={LX} y={LY} w={LW} h={LH} t="load balancer"/>{[0,1,2].map(i=>server(i))}{[0,1,2].map(lbAr)}{[0,1,2].map(meter)}</g>;
const s3=<g>{server(3,true)}{lbAr(3)}{meter(3)}</g>;
const notes=<g><Win t0={.27} t1={.5}><T x={SX} y={276} t="requests rise: every server is nearly full" c={RED} b/></Win><Win t0={.5} t1={.75}><T x={SX} y={276} t="stateless: add one" c={BLUE} b/></Win><Win t0={.75}><T x={SX} y={276} t="the load per server drops: a quarter each" c={BLUE} b/></Win></g>;
const caps=[["1 · a load balancer spreads requests over three stateless app servers",INK],["2 · the evening rush: each server is nearly full",RED],["3 · stateless servers keep nothing between requests, so add a fourth",BLUE],["4 · each server now takes a quarter of the load",BLUE]];
const dots=<g>{[0,1,2].map(i=><Dt key={i} x1={LX+LW} x2={SX} y={LY+LH/2} y2={sy[i]+SH/2} t0={+(.05+i*.05).toFixed(3)} t1={+(.12+i*.05).toFixed(3)}/>)}<Dt x1={LX+LW} x2={SX} y={LY+LH/2} y2={sy[3]+SH/2} t0={.56} t1={.64}/></g>;
return wrap(still,<Fig still={still} h={290} id={`nm9t${uid}`} M={M} caps={caps} title="App servers behind a load balancer. A load balancer spreads requests over three stateless app servers. When the evening rush raises the load, every server is nearly full. Because the servers keep nothing between requests, a fourth can simply be added, and each server then takes a quarter of the load."
base={null} g={[s1,null,s3,null]} last={<g>{s1}{s3}</g>} top={<g>{notes}{dots}</g>}/>)}

// ---------- 10 · nm-log: pings into a log, then Cassandra ----------
function LogFig({still,uid=""}){const M=`nmA${uid}`;
const log=<g><rect x={218} y={56} width={130} height={80} rx={8} fill={LB} stroke={BLUE} strokeWidth="1.5"/><T x={232} y={76} t="log" b/><T x={232} y={90} t="append only"/>{[0,1,2,3].map(i=><rect key={i} x={232} y={98+i*9} width={102-i*10} height={5} rx={2} fill={FB} stroke={BLUE}/>)}</g>;
const s1=<g><Phone x={10} y={40} w={104} h={44} t="Leo's phone" s="a ping every 4 s"/><Ar x1={118} y1={62} x2={214} y2={90} m={M} c={BLUE}/>{log}</g>;
const crowd=<g>{Array.from({length:44},(_,i)=><circle key={i} cx={16+(i%11)*9} cy={104+Math.floor(i/11)*9} r={2.5} fill={CAT_TEAL}/>)}<T x={10} y={150} t="50,000 riders"/><Ar x1={118} y1={112} x2={214} y2={96} m={M} c={BLUE}/></g>;
const s2=<g><Win t0={.27}>{crowd}</Win><Win t0={.3}><T x={283} y={48} t="all riders: 12,500 pings/s" a="middle" c={BLUE} b/></Win></g>;
const s3=<g><Win t0={.52}><Ar x1={350} y1={96} x2={408} y2={96} m={M} c={BLUE}/><Bx x={410} y={66} w={150} h={60} t="Cassandra" s="Leo's pings, by rider"/></Win></g>;
const MX=10,MW=620,mb=MW*1.5/200;
const s4=<g><T x={MX} y={186} t={`12,500 pings/s ≈ ${N.logRate}`} b/><rect x={MX} y={196} width={MW} height={16} fill={BG} stroke={GREY}/>
<rect x={MX+MW*63/200} y={196} width={MW*137/200} height={16} fill={LB} stroke={BLUE} strokeDasharray="4 3" opacity=".8"/><T x={MX+MW*63/200+MW*137/400} y={208} t={`one broker: ${N.brokerRate} recommended (MSK)`} a="middle" c={BLUE}/>
<Grow x={MX} y={196} w={Math.max(4,mb)} h={16} t0={.78} t1={.86} c={BLUE} fill={FB}/>
<T x={MX} y={230} t="0" /><T x={MX+MW*63/200} y={230} t="63" a="middle"/><T x={MX+MW} y={230} t="200 MB/s" a="end"/>
<Win t0={.88}><T x={MX} y={254} t="the pings barely move the meter: the log is not the bottleneck" b c={BLUE}/></Win></g>;
const caps=[["1 · Leo's phone sends a ping every 4 seconds, into a log",INK],["2 · 50,000 riders together: 12,500 pings a second",INK],["3 · a log takes them in order and Cassandra keeps them by rider",BLUE],["4 · about 1 to 2 MB a second, against 63 to 200 MB a second a broker takes",BLUE]];
const dots=<g>{Array.from({length:7},(_,i)=><Dt key={i} x1={118} x2={214} y={i%2?112:62} y2={i%2?96:90} t0={+(.04+i*.07).toFixed(3)} t1={+(.11+i*.07).toFixed(3)}/>)}{Array.from({length:3},(_,i)=><Dt key={"c"+i} x1={350} x2={408} y={96} t0={+(.54+i*.07).toFixed(3)} t1={+(.61+i*.07).toFixed(3)}/>)}</g>;
return wrap(still,<Fig still={still} h={268} id={`nmAt${uid}`} M={M} caps={caps} title="Leo's pings into a log. Leo's phone sends a ping every 4 seconds. All 50,000 riders together send 12,500 pings a second into a log, which Cassandra keeps by rider. That is about 1 to 2 megabytes a second, a barely visible mark against the 63 to 200 megabytes a second that one broker is recommended to take (Amazon MSK)."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>} top={dots}/>)}

// ---------- 11 · nm-decide: estimate, compare, decide ----------
function DecideFig({still,uid=""}){const M=`nmB${uid}`;
const BX=[10,225,440],BW=190,BY=40,BH=44,L=[["Estimate","rates and sizes"],["Compare","with one machine"],["Decide","a design that fits"]];
const box=(i,lit)=><g key={i+"b"}><rect x={BX[i]} y={BY} width={BW} height={BH} rx={8} fill={lit?LB:BG} stroke={lit?BLUE:GREY} strokeWidth={lit?2:1}/><T x={BX[i]+BW/2} y={BY+19} t={L[i][0]} a="middle" b c={lit?BLUE:undefined}/><T x={BX[i]+BW/2} y={BY+34} t={L[i][1]} a="middle"/></g>;
const base=<g>{[0,1,2].map(i=>box(i,false))}<Ar x1={BX[0]+BW+2} y1={BY+22} x2={BX[1]-2} y2={BY+22} m={M}/><Ar x1={BX[1]+BW+2} y1={BY+22} x2={BX[2]-2} y2={BY+22} m={M}/></g>;
const lit=<g><Win t0={0} t1={.25}>{box(0,true)}</Win><Win t0={.25} t1={.5}>{box(1,true)}</Win><Win t0={.5}>{box(2,true)}</Win></g>;
// one row for each question: what it needs, what one part takes, what Uber Eats picks
const V=[["orders","1,000 writes · 5,000 reads/s","a primary takes","tens of thousands/s","PostgreSQL primary","and a replica"],
["menu pages","30,000 reads/s","a Redis node takes","180,000+ requests/s","Redis","in front of the database"],
["Leo's pings",`12,500 writes · ${N.logRate}`,"a broker takes",N.brokerRate,"Cassandra","its own store, off orders"],
["link opens","350,000 reads/s","a cache node takes",N.cacheNode,"a cache tier","a node and a replica"]];
const T1=[.03,.08,.13,.18],T2=[.27,.32,.37,.42],T3=[.52,.58,.77,.83],ry=i=>104+i*46,RH=38;
const cell=(i,t,s,x,c,fill)=><g><rect x={x} y={ry(i)} width={BW} height={RH} rx={7} fill={fill??BG} stroke={c??GREY} strokeWidth={c?1.5:1}/><T x={x+BW/2} y={ry(i)+16} t={t} a="middle" b/><T x={x+BW/2} y={ry(i)+30} t={s} a="middle"/></g>;
const left=<g>{V.map(([a,b],i)=><Win key={i} t0={T1[i]}>{cell(i,a,b,BX[0])}</Win>)}</g>;
const mid=<g>{V.map(([,,a,b],i)=><Win key={i} t0={T2[i]}><Ar x1={BX[0]+BW+2} y1={ry(i)+RH/2} x2={BX[1]-2} y2={ry(i)+RH/2} m={M}/>{cell(i,a,b,BX[1])}</Win>)}</g>;
const rows=<g>{V.map(([,,,,a,b],i)=><Win key={i} t0={T3[i]}><Ar x1={BX[1]+BW+2} y1={ry(i)+RH/2} x2={BX[2]-2} y2={ry(i)+RH/2} m={M} c={BLUE}/>{cell(i,a,b,BX[2],BLUE,LB)}</Win>)}</g>;
const caps=[["1 · estimate: each question's rate a second and size, from the story",INK],["2 · compare each with what one machine, or one part, takes",INK],["3 · decide: orders go to one PostgreSQL primary and a replica; menu pages to Redis",BLUE],["4 · pings go to Cassandra; link opens to a cache tier",BLUE]];
const dots=<g>{V.map((_,i)=><Dt key={i} x1={BX[0]+BW} x2={BX[1]} y={ry(i)+RH/2} t0={+(T2[i]+.02).toFixed(3)} t1={+(T2[i]+.07).toFixed(3)}/>)}{V.map((_,i)=><Dt key={"d"+i} x1={BX[1]+BW} x2={BX[2]} y={ry(i)+RH/2} t0={+(T3[i]+.02).toFixed(3)} t1={+(T3[i]+.07).toFixed(3)}/>)}</g>;
return wrap(still,<Fig still={still} h={292} id={`nmBt${uid}`} M={M} caps={caps} title="Using the numbers without over-building, in three steps: estimate each question's rate and size, compare it with what one machine or part takes, and decide. Uber Eats' four verdicts. Orders, about 1,000 writes and 5,000 reads a second against a primary that takes tens of thousands: one PostgreSQL primary and a replica. Menu pages, 30,000 reads a second against a Redis node's 180,000 and more: Redis in front of the database. Leo's pings, 12,500 writes a second, 1 to 2 megabytes a second: Cassandra, its own store. Link opens, 350,000 a second against a cache node's about a million: a cache tier, a node and a replica."
base={<g>{base}{lit}</g>} g={[<g>{left}</g>,<g>{mid}</g>,<g>{rows}</g>,null]} last={<g>{left}{mid}{rows}</g>} top={dots}/>)}

// ---------- 12 · nm-nines: downtime in a 30-day month ----------
function NinesFig({still,uid=""}){
const x0=96,per=106,sx=s=>x0+(Math.log10(s)-1)*per,Y=i=>52+i*34,T0=[.03,.27,.37,.52,.76];
const row=i=>{const[l,t,s]=N.nines[i],w=sx(s)-x0,full=sx(1e5)-x0,e=+(T0[i]+.1).toFixed(3);
return <g key={i}><T x={10} y={Y(i)+16} t={l} b/><Grow x={x0} y={Y(i)} w={w} h={22} t0={T0[i]} t1={e} from={full} c={RED} fill={LR}/><Win t0={+(T0[i]+.06).toFixed(3)}><T x={sx(s)+8} y={Y(i)+16} t={t} c={RED} b/></Win></g>};
const base=<g><Grid sx={sx} y1={44} y2={226} ticks={[[10,"10 s"],[100,"100 s"],[1e3,"1,000 s"],[1e4,"10,000 s"],[1e5,"100,000 s"]]}/><T x={x0} y={256} t="downtime in a 30-day month, log scale: each line is ten times the one before"/></g>;
const s1=row(0),s2=<g>{row(1)}{row(2)}</g>,s3=row(3),s4=row(4);
const caps=[["1 · 99%: more than seven hours down in a month",RED],["2 · 99.9% and 99.95%: under an hour",RED],["3 · 99.99%: about four minutes",RED],["4 · 99.999%: 26 seconds; each extra nine is ten times less downtime",BLUE]];
return wrap(still,<Fig still={still} h={268} id={`nmCt${uid}`} caps={caps} title="Downtime in a 30-day month for each level of availability, on a log scale where each gridline is ten times the one before. 99 percent: 7.2 hours. 99.9 percent: 43 minutes. 99.95 percent: 22 minutes. 99.99 percent: 4.3 minutes. 99.999 percent: 26 seconds. Each extra nine is ten times less downtime."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>)}

export const FIGS={
"nm-peak":{C:PeakFig,ar:640/274,title:()=>"THE QUESTIONS OF THE DINNER PEAK"},
"nm-latency":{C:LatencyFig,ar:640/282,title:()=>"THE LATENCY LADDER"},
"nm-old-new":{C:OldNewFig,ar:640/268,title:()=>"THE SAME READ: A SPINNING DISK, AN SSD"},
"nm-machine":{C:MachineFig,ar:640/262,title:()=>"ONE MACHINE, TODAY"},
"nm-fit":{C:FitFig,ar:640/268,title:()=>"UBER EATS' DATA, ON ONE MACHINE"},
"nm-db-read":{C:DbReadFig,ar:640/268,title:()=>"ONE INDEXED READ FOR PRIYA"},
"nm-db-load":{C:DbLoadFig,ar:640/270,title:()=>"THE PEAK, AGAINST ONE PRIMARY"},
"nm-cache":{C:CacheFig,ar:640/256,title:()=>"LINK OPENS, IN FRONT OF THE DATABASE"},
"nm-app":{C:AppFig,ar:640/290,title:()=>"STATELESS APP SERVERS: ADD ONE"},
"nm-log":{C:LogFig,ar:640/268,title:()=>"LEO'S PINGS, INTO A LOG"},
"nm-decide":{C:DecideFig,ar:640/292,title:()=>"ESTIMATE, COMPARE, DECIDE"},
"nm-nines":{C:NinesFig,ar:640/268,title:()=>"DOWNTIME IN A 30-DAY MONTH"},
};
