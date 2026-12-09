// Real systems › Discord's message store: the figures this article draws (content/articles/real-systems/discord-messages.json).
// Shared drawing parts and conventions are in ../parts.jsx. FIGS maps each figure id to { C, ar, title }.
// Every number comes from Discord's own engineering posts (the article's sources); ids such as channel 42 are ours.
import{BG}from"../../theme/palette.js";import React from"react";import{Bx,Ar,T,Fig,X,OK,Dot,Glow,INK,GREY,RED,BLUE,LB,LR,pace}from"../parts.jsx";

// Steps (parts.jsx) loops every pace(14); a step owns a quarter of it. Dots travel inside their step's quarter.
const D=pace(14),q=(i,a=.25,b=.75)=>[(i+a)/4,(i+b)/4];

// ---------- 01 Where things stood ----------

// FIG 1: 12 Cassandra nodes in 2017, 177 in early 2022, a copy planned for nine days in May 2022, 72 ScyllaDB nodes after.
function TimelineFig({still,uid=""}){const M=`dt${uid}`,Y=210,k=.55;
const bar=(x,n,c,fill,t,s)=><g><rect x={x-26} y={Y-n*k} width="52" height={n*k} rx="4" fill={fill} stroke={c}/><T x={x} y={Y-n*k-22} t={t} a="middle" b c={c===GREY?undefined:c}/><T x={x} y={Y-n*k-9} t={s} a="middle"/></g>;
const base=<g><line x1="20" y1={Y} x2="620" y2={Y} stroke={GREY}/>{[[110,"2017"],[300,"early 2022"],[440,"May 2022"],[570,"after"]].map(([x,t])=><g key={t}><line x1={x} y1={Y} x2={x} y2={Y+6} stroke={GREY}/><T x={x} y={Y+20} t={t} a="middle"/></g>)}</g>;
const s1=bar(110,12,GREY,BG,"12 nodes","billions of messages");
const s2=<g>{bar(300,177,RED,LR,"177 Cassandra nodes","trillions · paging on-call")}{!still&&<Glow x={274} y={Y-177*k} w={52} h={177*k} t0={.3} t1={.5} dur={D}/>}</g>;
const s3=<g><Ar x1={330} y1={150} x2={414} y2={150} m={M} c={BLUE}/><rect x="414" y="128" width="52" height="44" rx="6" fill={LB} stroke={BLUE}/><T x={440} y={147} t="copy" a="middle" b c={BLUE}/><T x={440} y={161} t="~9 days" a="middle" c={BLUE}/>{!still&&<Dot x1={330} x2={410} y={150} t0={q(2)[0]} t1={q(2)[1]} dur={D}/>}</g>;
const s4=<g><Ar x1={466} y1={150} x2={538} y2={170} m={M} c={BLUE}/>{bar(570,72,BLUE,LB,"72 ScyllaDB nodes","the same messages")}</g>;
const caps=[["1 · 2017: Discord's messages fit on 12 Cassandra nodes",INK],["2 · early 2022: 177 nodes, trillions of messages, and an on-call team often paged",RED],["3 · May 2022: everything is copied to ScyllaDB, a copy planned for nine days",BLUE],["4 · after the move, 72 ScyllaDB nodes hold the same messages",BLUE]];
return <Fig still={still} h={238} id={`dtt${uid}`} M={M} caps={caps} title="How Discord's message store grew. In 2017 the messages, billions of them, were on 12 Cassandra nodes. By early 2022 the cluster had 177 nodes holding trillions of messages, and it paged the on-call team often. In May 2022 everything was copied to ScyllaDB, in a copy planned to take nine days. Afterwards 72 ScyllaDB nodes held the same messages."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 02 How a message is stored ----------

// FIG 2: a Snowflake's 64 bits: 42 of time, then worker, process and a counter. Bigger ID, later message.
function SnowflakeFig({still,uid=""}){const M=`ds${uid}`,x0=20,W=600,u=W/64,y=64;
const seg=(b0,n,t,s,c=GREY,fill=BG)=><g><rect x={x0+b0*u} y={y} width={n*u} height="40" fill={fill} stroke={c}/><T x={x0+(b0+n/2)*u} y={y+18} t={t} a="middle" b/>{s&&<T x={x0+(b0+n/2)*u} y={y+32} t={s} a="middle"/>}</g>;
const base=<g><rect x={x0} y={y} width={W} height="40" fill={BG} stroke={GREY}/><T x={x0} y={y-8} t="bit 63"/><T x={x0+W} y={y-8} t="bit 0" a="end"/><T x={320} y={y+24} t="one 64-bit ID" a="middle" b/></g>;
const s1=<g>{seg(0,42,"timestamp","milliseconds since the start of 2015",BLUE,LB)}</g>;
const s2=<g>{seg(42,5,"worker","")}{seg(47,5,"process","")}{seg(52,12,"counter","")}<T x={x0+52*u} y={y+56} t="which machine made it, and a counter" a="middle"/></g>;
const row=(yy,t,ts,c)=><g><rect x={60} y={yy} width="200" height="26" fill={c===BLUE?LB:BG} stroke={c}/><T x={160} y={yy+17} t={t} a="middle" b/><T x={280} y={yy+17} t={ts}/></g>;
const s3=<g><T x={60} y={150} t="two messages in channel 42"/>{row(158,"message A","sent at 10:00:01",GREY)}{row(190,"message B","sent at 10:00:05",BLUE)}</g>;
const s4=<g><Ar x1={470} y1={170} x2={470} y2={206} m={M} c={BLUE}/><T x={484} y={184} t="B's ID is bigger" c={BLUE} b/><T x={484} y={198} t="later message, bigger ID" c={BLUE}/></g>;
const caps=[["1 · the top 42 bits are the time: milliseconds since the start of 2015",BLUE],["2 · the rest name the machine that made it, plus a counter",INK],["3 · so two IDs compare the way their send times do",INK],["4 · sorting by ID sorts by time; no separate timestamp column is needed",BLUE]];
return <Fig still={still} h={228} id={`dst${uid}`} M={M} caps={caps} title="A Discord Snowflake ID. It is 64 bits long. The top 42 bits are a timestamp, the milliseconds since the start of 2015. The remaining bits name the worker and process that made the ID, plus a counter. So of two messages, the one sent later has the bigger ID, and sorting messages by ID sorts them by time."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 3: channel 42's messages cut into time buckets; each (channel, bucket) is a partition on three of six nodes.
function PartitionFig({still,uid=""}){const M=`dp${uid}`,X0=20,DX=[30,62,90,104,150,176,240,262,280,330,350,372,394,410,426,470,488,500,512,524,536,548,560,572,584,596];
const nodes=hi=>[0,1,2,3,4,5].map(i=><Bx key={i} x={20+i*104} y={196} w={92} h={34} t={`node ${i+1}`} c={hi&&[1,3,4].includes(i)?BLUE:GREY} fill={hi&&[1,3,4].includes(i)?LB:BG}/>);
const base=<g><line x1={X0} y1={74} x2={620} y2={74} stroke={GREY}/><T x={X0} y={56} t="channel 42, every message, oldest to newest"/>{DX.map(x=><circle key={x} cx={x} cy={74} r="3.5" fill={INK}/>)}{nodes(0)}</g>;
const B=[[20,220,"bucket 1"],[220,420,"bucket 2"],[420,620,"bucket 3"]];
const s1=<g>{B.map(([a,b,t])=><g key={t}><rect x={a+2} y={86} width={b-a-4} height="30" rx="5" fill={BG} stroke={GREY}/><T x={(a+b)/2} y={98} t={t} a="middle" b/><T x={(a+b)/2} y={111} t="about 10 days" a="middle"/></g>)}</g>;
const s2=<g><rect x={422} y={86} width="196" height="30" rx="5" fill={LB} stroke={BLUE}/><T x={520} y={98} t="partition (42, bucket 3)" a="middle" b c={BLUE}/><T x={520} y={111} t="sorted by message ID" a="middle" c={BLUE}/></g>;
const s3=<g>{[1,3,4].map(i=><Ar key={i} x1={520} y1={118} x2={66+i*104} y2={176} m={M} c={BLUE}/>)}{nodes(1)}<T x={20} y={156} t="3 copies"/><T x={20} y={168} t="(replication factor 3)"/></g>;
const s4=<g><T x={620} y={56} t="opening it reads the newest, from the top" a="end" c={BLUE}/>{!still&&<Dot x1={610} x2={560} y={74} t0={q(3)[0]} t1={q(3)[1]} dur={D}/>}</g>;
const caps=[["1 · channel 42's messages are cut into fixed windows of time, about 10 days each",INK],["2 · the channel ID and the bucket together are the partition key",BLUE],["3 · each partition is kept on three of the cluster's nodes",BLUE],["4 · opening the channel reads one partition: the newest, from the top",BLUE]];
return <Fig still={still} h={240} id={`dpt${uid}`} M={M} caps={caps} title="How Discord partitions messages. Channel 42's messages, oldest to newest, are cut into fixed windows of time called buckets, about 10 days each. The channel ID and the bucket together form the partition key, and inside a partition messages are sorted by ID. Each partition is copied to three of the cluster's nodes, here nodes 2, 4 and 5. Opening the channel reads one partition, the newest, from the top."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 03 Why reads cost more than writes ----------

// FIG 4: a write goes to the commit log and the memtable; a read may open the memtable and every SSTable until
// compaction merges them.
function LsmFig({still,uid=""}){const M=`dl${uid}`,SX=[210,312,414,516];
const base=<g><Bx x={10} y={56} w={120} h={40} t="a write" s="new message"/><Bx x={210} y={56} w={150} h={40} t="commit log" s="appended, on disk"/><Bx x={420} y={56} w={200} h={40} t="memtable" s="sorted, in memory"/>
<Bx x={10} y={150} w={120} h={40} t="a read" s="channel 42, newest"/>{SX.slice(0,3).map((x,i)=><Bx key={i} x={x} y={150} w={94} h={40} t={`SSTable ${i+1}`} s="on disk"/>)}<T x={210} y={214} t="files on disk, never changed once written"/></g>;
const s1=<g><Ar x1={132} y1={70} x2={206} y2={70} m={M} c={BLUE}/><Ar x1={362} y1={84} x2={416} y2={84} m={M} c={BLUE}/><T x={10} y={112} t="done: one append, one insert in memory" c={BLUE}/>{!still&&<Dot x1={132} x2={416} y={76} t0={q(0)[0]} t1={q(0)[1]} dur={D}/>}</g>;
const s2=<g><Ar x1={560} y1={98} x2={560} y2={146} m={M} c={BLUE}/><Bx x={516} y={150} w={94} h={40} t="SSTable 4" s="just flushed" c={BLUE} fill={LB}/><T x={572} y={124} t="full: flush" c={BLUE}/></g>;
const s3=<g><Ar x1={132} y1={160} x2={416} y2={92} m={M} c={RED}/><line x1={132} y1={182} x2={140} y2={198} stroke={RED}/><line x1={140} y1={198} x2={563} y2={198} stroke={RED}/>{SX.map((x,i)=><line key={i} x1={x+47} y1={198} x2={x+47} y2={192} stroke={RED}/>)}<rect x={8} y={224} width={360} height="22" fill={LR} stroke={RED}/><T x={16} y={239} t="one read, five places to look, results merged" c={RED} b/></g>;
const s4=<g><rect x={204} y={140} width={420} height="62" fill={BG}/><Bx x={210} y={150} w={400} h={40} t="1 SSTable, after compaction" s="SSTables 1 to 4 merged; deleted rows dropped" c={BLUE} fill={LB}/><rect x={8} y={224} width={360} height="22" fill={LB} stroke={BLUE}/><T x={16} y={239} t="the next read opens two places, not five" c={BLUE} b/></g>;
const caps=[["1 · a write is cheap: append to the commit log, add to the memtable, done",BLUE],["2 · a full memtable is written out as a new file, an SSTable",INK],["3 · a read may check the memtable and every SSTable, then merge what it finds",RED],["4 · compaction merges the files, so reads stay cheap; when it lags, reads slow down",BLUE]];
return <Fig still={still} h={254} id={`dlt${uid}`} M={M} caps={caps} title="Why Cassandra reads cost more than writes. A write is appended to the commit log on disk and added to the memtable in memory, and it is done. When the memtable is full it is written out as a new file, an SSTable, that never changes. A read may have to check the memtable and every SSTable, here five places, and merge what it finds. Compaction merges the SSTables into one, dropping deleted rows, so the next read looks in two places instead of five. When compaction falls behind, reads get slower."
base={base} g={[s1,s2,s3,s4]} only={[2]} last={<g>{s1}{s2}{s4}</g>}/>}

// ---------- 04 One busy channel slows everyone ----------

// FIG 5: a burst on channel 42 overloads its three nodes; a quorum read for quiet channel 7, which shares two of
// those nodes, waits too.
function HotFig({still,uid=""}){const M=`dh${uid}`,NX=i=>20+i*104,HOT=[1,3,4],Q7=[3,4,5];
const node=(i,c,fill,s)=><Bx key={i} x={NX(i)} y={170} w={92} h={40} t={`node ${i+1}`} s={s} c={c} fill={fill}/>;
const base=<g>{[0,1,2,3,4,5].map(i=>node(i,GREY,BG,""))}</g>;
const s1=<g>{[0,1,2,3,4,5,6].map(i=><g key={i}><rect x={150+i*52} y={50} width="46" height="22" rx="4" fill={BG} stroke={GREY}/><T x={173+i*52} y={65} t="read 42" a="middle"/></g>)}<T x={20} y={64} t="thousands open" b/><T x={20} y={78} t="channel 42 at once"/>
{HOT.map(i=><Ar key={i} x1={320} y1={76} x2={NX(i)+46} y2={164} m={M} c={RED}/>)}{!still&&<Dot x1={320} x2={NX(3)+46} y={80} y2={164} t0={q(0)[0]} t1={q(0)[1]} dur={D}/>}</g>;
const s2=<g>{HOT.map(i=>node(i,RED,LR,"falling behind"))}<T x={NX(1)} y={232} t="channel 42's partition lives on nodes 2, 4 and 5" c={RED}/></g>;
const s3=<g><Bx x={500} y={96} w={130} h={34} t="read channel 7" s="quiet; needs 2 of 3" c={BLUE} fill={LB}/>{Q7.map(i=><Ar key={i} x1={565} y1={132} x2={NX(i)+46} y2={164} m={M} c={i===5?BLUE:RED} dash={i!==5}/>)}</g>;
const s4=<g><rect x={500} y={226} width={130} height="22" fill={LR} stroke={RED}/><T x={565} y={241} t="waits for node 4 or 5" a="middle" c={RED} b/>{node(5,BLUE,LB,"answers fast")}</g>;
const caps=[["1 · an @everyone ping: thousands of people open channel 42 at the same moment",INK],["2 · the three nodes holding its partition fall behind",RED],["3 · channel 7 is quiet, but two of its three copies are on those same nodes",INK],["4 · quorum needs two answers, so channel 7's read waits for a busy node",RED]];
return <Fig still={still} h={254} id={`dht${uid}`} M={M} caps={caps} title="How one hot partition slows other reads. After an @everyone ping, thousands of people open channel 42 at the same moment. Its partition lives on nodes 2, 4 and 5, which fall behind. Channel 7 is quiet, but two of its three copies are on nodes 4 and 5. Reads use quorum, so two of the three copies must answer: node 6 answers fast, but the read still waits for node 4 or 5."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 05 Data services ----------

// FIG 6: an @everyone ping. Seven reads of channel 42 all route to data service B, which sends one query to
// ScyllaDB and shares the one answer.
function CoalesceFig({still,uid=""}){const M=`dc${uid}`,Y=[52,82,112,142,172,202,232];
const req=y=><g key={y}><rect x="10" y={y} width="128" height="22" fill={BG} stroke={GREY}/><text x="74" y={y+15} textAnchor="middle" className="fl">read channel 42</text></g>;
const base=<g><Bx x={230} y={60} w={150} h={44} t="Data service A" s="other channels"/><Bx x={230} y={128} w={150} h={44} t="Data service B" s="channels incl. 42"/><Bx x={230} y={196} w={150} h={44} t="Data service C" s="other channels"/>
<Bx x={490} y={122} w={140} h={56} t="ScyllaDB" s="channel 42's partition"/></g>;
const s1=<g>{Y.map(req)}</g>;
const s2=<g>{Y.map(y=><line key={y} x1={138} y1={y+11} x2={228} y2={150} stroke={BLUE}/>)}<Bx x={230} y={128} w={150} h={44} t="Data service B" s="channels incl. 42" c={BLUE} fill={LB}/></g>;
const s3=<g><Ar x1={382} y1={142} x2={486} y2={142} m={M} c={BLUE}/><T x={434} y={134} t="1 query" a="middle" c={BLUE}/>{!still&&<Dot x1={382} x2={486} y={142} t0={q(2)[0]} t1={q(2)[1]} dur={D}/>}</g>;
const s4=<g><Ar x1={488} y1={160} x2={384} y2={160} m={M} c={BLUE} dash/><T x={434} y={176} t="1 answer" a="middle" c={BLUE}/><T x={230} y={268} t="shared by all 7 waiting reads: 1 query, not 7" c={BLUE}/>{!still&&<Dot x1={488} x2={384} y={160} t0={q(3,.1,.5)[0]} t1={q(3,.1,.5)[1]} dur={D}/>}</g>;
const caps=[["1 · an @everyone ping: thousands of people open the same channel at once",INK],["2 · routing by channel ID sends every one of those reads to data service B",BLUE],["3 · the first read starts one database query; the others wait for it",BLUE],["4 · one answer comes back and is shared by every waiting read",BLUE]];
return <Fig still={still} h={276} id={`dct${uid}`} M={M} caps={caps} title="Request coalescing at Discord. After an @everyone ping, seven readers at once ask for the latest messages in channel 42. Routing by channel ID sends all seven to data service B rather than A or C. The first request starts one query to ScyllaDB and the others wait for it. One answer comes back and is shared by all seven, so the database sees one query instead of seven."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 7: consistent hashing by channel ID: each key walks clockwise to the next instance; adding instance D moves
// only the keys on one arc.
function RouteFig({still,uid=""}){const M=`dr${uid}`,cx=150,cy=140,r=78;
const at=(deg,rr=r)=>{const a=deg*Math.PI/180;return[cx+rr*Math.sin(a),cy-rr*Math.cos(a)]};
const arc=(d0,d1,c,w=4)=>{const[x0,y0]=at(d0),[x1,y1]=at(d1);return <path d={`M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round"/>};
const inst=(deg,t,c=GREY,fill=BG)=>{const[x,y]=at(deg);return <g><circle cx={x} cy={y} r="15" fill={fill} stroke={c} strokeWidth="1.5"/><text x={x} y={y+4} textAnchor="middle" className="fb">{t}</text></g>};
const key=(deg,t,c=INK)=>{const[x,y]=at(deg),[lx,ly]=at(deg,r+26);return <g><circle cx={x} cy={y} r="4" fill={c}/><T x={lx} y={ly+4} t={t} a="middle" c={c===INK?undefined:c}/></g>};
const base=<g><circle cx={cx} cy={cy} r={r} fill="none" stroke={GREY}/>{inst(30,"A")}{inst(150,"B")}{inst(270,"C")}<T x={cx} y={cy+4} t="hash ring" a="middle"/></g>;
const line=(y,t,c)=><T x={330} y={y} t={t} c={c}/>;
const s1=<g>{key(110,"ch 42")}{key(200,"ch 7")}{key(330,"ch 99")}{line(70,"each request carries a routing key:",undefined)}{line(86,"its channel ID, hashed onto the ring",undefined)}</g>;
const s2=<g>{arc(110,150,BLUE)}{key(110,"ch 42",BLUE)}{inst(150,"B",BLUE,LB)}{line(116,"walk clockwise to the next instance:",undefined)}{line(132,"channel 42 → B",BLUE)}</g>;
const s3=<g>{[0,1,2].map(i=><T key={i} x={330} y={160+i*14} t="read channel 42 → B" c={BLUE}/>)}{line(204,"every copy of the same read meets at B",BLUE)}{!still&&<Dot x1={at(110)[0]} x2={at(150)[0]} y={at(110)[1]} y2={at(150)[1]} t0={q(2)[0]} t1={q(2)[1]} dur={D}/>}</g>;
const s4=<g>{arc(150,230,BLUE,6)}{inst(230,"D",BLUE,LB)}{key(200,"ch 7",BLUE)}{line(232,"add D: only channel 7's arc moves (C → D)",BLUE)}{line(246,"channels 42 and 99 stay where they are",undefined)}</g>;
const caps=[["1 · each request is tagged with a routing key: the channel ID",INK],["2 · the key's hash lands on a ring; the next instance clockwise owns it",BLUE],["3 · so every read of channel 42 goes to B, where duplicates can be merged",BLUE],["4 · adding an instance moves only the channels on one arc",BLUE]];
return <Fig still={still} h={256} id={`drt${uid}`} M={M} caps={caps} title="Routing by channel with consistent hashing. Every request carries a routing key, its channel ID. The key is hashed onto a ring that also holds the data service instances A, B and C, and the next instance clockwise owns it: channel 42 goes to B, channel 7 to C, channel 99 to A. So every read of channel 42 reaches B, where identical reads can be merged. Adding instance D moves only the channels on one arc, here channel 7 from C to D; channels 42 and 99 stay where they are."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 06 Why ScyllaDB ----------

// FIG 8: one JVM heap shared by every core pauses them all for garbage collection; one shard per core keeps a busy
// core's trouble to itself.
function ShardsFig({still,uid=""}){const x1=10,x2=330,W=300;
const core=(x,y,i,c=GREY,fill=BG)=><Bx key={i} x={x} y={y} w={64} h={30} t={`core ${i+1}`} c={c} fill={fill}/>;
const base=<g><rect x={x1} y={44} width={W} height={190} rx="10" fill="none" stroke={GREY} strokeDasharray="3 3"/><T x={x1+10} y={60} t="Cassandra node: one Java heap" b/>
<rect x={x2} y={44} width={W} height={190} rx="10" fill="none" stroke={GREY} strokeDasharray="3 3"/><T x={x2+10} y={60} t="ScyllaDB node: one shard per core" b/></g>;
const s1=<g>{[0,1,2,3].map(i=>core(x1+12+i*72,74,i))}<Bx x={x1+12} y={126} w={276} h={40} t="one shared heap" s="every core's objects"/>{[0,1,2,3].map(i=><line key={i} x1={x1+44+i*72} y1={106} x2={x1+44+i*72} y2={124} stroke={GREY}/>)}</g>;
const s2=<g><Bx x={x1+12} y={126} w={276} h={40} t="garbage collection: pause" s="every core stops and waits" c={RED} fill={LR}/>{[0,1,2,3].map(i=>core(x1+12+i*72,74,i,RED,LR))}<T x={x1+12} y={190} t="a long pause is a latency spike for every query" c={RED}/>{!still&&<Glow x={x1+12} y={126} w={276} h={40} t0={.3} t1={.5} dur={D}/>}</g>;
const shard=(i,c=BLUE,fill=LB)=><g key={i}>{core(x2+12+i*72,74,i,c,fill)}<Bx x={x2+12+i*72} y={126} w={64} h={40} t="memory" s="its own" c={c} fill={fill}/><Bx x={x2+12+i*72} y={178} w={64} h={30} t={`data ¼`} c={c} fill={fill}/></g>;
const s3=<g>{[0,1,2,3].map(i=>shard(i))}<T x={x2+12} y={224} t="each core owns its slice: no shared heap, no GC" c={BLUE}/></g>;
const s4=<g>{shard(1,RED,LR)}{[0,2,3].map(i=><OK key={i} x={x2+44+i*72} y={68}/>)}<T x={x2+12} y={224} t="core 2 is busy; cores 1, 3 and 4 carry on" c={BLUE}/></g>;
const caps=[["1 · Cassandra runs on the JVM: every core's objects live in one shared heap",INK],["2 · a garbage-collection pause stops them all: a latency spike for every query",RED],["3 · ScyllaDB is C++ with one shard per core: own memory, own slice of data",BLUE],["4 · one busy shard stays busy alone; the others keep answering",BLUE]];
return <Fig still={still} h={244} id={`dsh${uid}`} caps={caps} title="Why no garbage collector and one shard per core matter. A Cassandra node runs on the Java virtual machine, and every core's objects live in one shared heap. A garbage-collection pause stops every core, which is a latency spike for every query. ScyllaDB is written in C++ and gives each CPU core its own shard: its own memory and its own slice of the data. When one shard is busy, the other cores keep answering."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 07 Disks ----------

// FIG 9: the super-disk: local SSDs in RAID 0, mirrored (RAID 1) onto a write-mostly persistent disk. Reads come
// from the SSDs; writes land on both.
function SuperDiskFig({still,uid=""}){const M=`dd${uid}`;
const base=<g><Bx x={240} y={44} w={160} h={36} t="ScyllaDB node" s=""/><rect x={10} y={110} width={620} height={128} rx="10" fill="none" stroke={GREY} strokeDasharray="3 3"/><T x={20} y={126} t="the super-disk"/></g>;
const ssd=(i,c=GREY,fill=BG)=><Bx key={i} x={30+i*96} y={150} w={88} h={40} t="local SSD" s="375 GB" c={c} fill={fill}/>;
const s1=<g>{[0,1,2].map(i=>ssd(i))}<T x={30} y={210} t="about 0.5 ms; lost if the host dies"/><Bx x={430} y={150} w={180} h={40} t="persistent disk" s="network, survives the host"/><T x={430} y={210} t="a couple of ms"/></g>;
const s2=<g><rect x={24} y={142} width={296} height="56" rx="8" fill="none" stroke={BLUE} strokeWidth="1.5"/>{[0,1,2].map(i=>ssd(i,BLUE,LB))}<T x={30} y={226} t="RAID 0: the SSDs act as one fast disk" c={BLUE}/></g>;
const s3=<g><Ar x1={322} y1={170} x2={426} y2={170} m={M} c={BLUE}/><T x={374} y={162} t="RAID 1" a="middle" c={BLUE}/><T x={374} y={186} t="mirror" a="middle"/><Ar x1={300} y1={82} x2={176} y2={138} m={M} c={BLUE}/><Ar x1={340} y1={82} x2={500} y2={138} m={M} c={BLUE}/><T x={470} y={96} t="a write lands on both" c={BLUE}/><T x={430} y={226} t="write-mostly: never read" c={BLUE}/>
{!still&&<><Dot x1={300} x2={176} y={84} y2={138} t0={q(2)[0]} t1={q(2)[1]} dur={D}/><Dot x1={340} x2={500} y={84} y2={138} t0={q(2)[0]} t1={q(2)[1]} dur={D}/></>}</g>;
const s4=<g><Ar x1={150} y1={140} x2={262} y2={84} m={M} c={BLUE} dash/><T x={60} y={100} t="reads: local SSDs only" c={BLUE} b/>{!still&&<Dot x1={150} x2={262} y={140} y2={84} t0={q(3)[0]} t1={q(3)[1]} dur={D}/>}</g>;
const caps=[["1 · local SSDs are fast but die with the host; network disks survive but are slower",INK],["2 · RAID 0 joins the local SSDs into one fast disk",BLUE],["3 · RAID 1 mirrors it onto a persistent disk: every write lands on both",BLUE],["4 · reads come only from the SSDs: local speed, network durability",BLUE]];
return <Fig still={still} h={246} id={`ddt${uid}`} M={M} caps={caps} title="Discord's super-disk. Local SSDs answer in about half a millisecond but are lost if the host fails; a network persistent disk survives the host but takes a couple of milliseconds. RAID 0 joins the node's local SSDs, 375 GB each, into one fast disk. RAID 1 mirrors that onto a persistent disk marked write-mostly, so every write lands on both. Reads come only from the local SSDs, which gives the speed of local disks with the durability of a persistent disk."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 08 The migration ----------

// FIG 10: the Rust migrator copies token ranges in parallel, checkpoints each in SQLite, and stalls on the last
// range's tombstones until it is compacted.
function MigrateFig({still,uid=""}){const M=`dm${uid}`,R=[0,1,2,3,4,5,6,7],ry=i=>48+i*24;
const rng=(i,c=GREY,fill=BG,t)=><g key={i}>{t&&<rect x={10} y={ry(i)} width="130" height="20" rx="4" fill={BG}/>}<rect x={10} y={ry(i)} width="130" height="20" rx="4" fill={fill} stroke={c}/><T x={18} y={ry(i)+14} t={t||`token range ${i+1}`}/></g>;
const base=<g><T x={10} y={42} t="Cassandra" b/>{R.map(i=>rng(i))}<Bx x={236} y={110} w={140} h={50} t="Rust migrator" s="many ranges at once"/><Bx x={506} y={110} w={124} h={50} t="ScyllaDB" s="the new cluster"/><Bx x={236} y={200} w={140} h={36} t="SQLite file" s="ranges done"/></g>;
const s1=<g>{[0,1,2].map(i=><Ar key={i} x1={142} y1={ry(i)+10} x2={236} y2={124+i*8} m={M} c={BLUE}/>)}<Ar x1={378} y1={135} x2={502} y2={135} m={M} c={BLUE}/><T x={440} y={127} t="up to 3.2 M" a="middle" c={BLUE}/><T x={440} y={152} t="messages a second" a="middle" c={BLUE}/>
{!still&&<><Dot x1={142} x2={236} y={ry(0)+10} y2={124} t0={q(0)[0]} t1={q(0)[1]} dur={D}/><Dot x1={378} x2={502} y={135} t0={q(0,.5,.95)[0]} t1={q(0,.5,.95)[1]} dur={D}/></>}</g>;
const s2=<g><Ar x1={306} y1={162} x2={306} y2={196} m={M} c={BLUE}/>{R.slice(0,7).map(i=>rng(i,BLUE,LB,`token range ${i+1}  ✓`))}<T x={390} y={222} t="stops? resume from here" c={BLUE}/></g>;
const s3=<g>{rng(7,RED,LR,"range 8: tombstones")}<X x={170} y={ry(7)+10}/><T x={180} y={ry(7)+14} t="timeouts" c={RED}/><rect x={400} y={60} width={230} height="24" fill={LR} stroke={RED}/><T x={515} y={76} t="stuck at 99.9999%" a="middle" c={RED} b/></g>;
const s4=<g>{rng(7,BLUE,LB,"range 8 compacted  ✓")}<rect x={400} y={60} width={230} height="24" fill={LB} stroke={BLUE}/><T x={515} y={76} t="100%: done within seconds" a="middle" c={BLUE} b/></g>;
const caps=[["1 · the migrator reads Cassandra one token range at a time, many in parallel",BLUE],["2 · each finished range goes in a SQLite file, so a stopped copy resumes",BLUE],["3 · the last ranges were full of tombstones: reads timed out at 99.9999%",RED],["4 · compacting that range removed them, and the copy finished in seconds",BLUE]];
return <Fig still={still} h={244} id={`dmt${uid}`} M={M} caps={caps} title="How Discord copied its messages. A migrator written in Rust reads Cassandra one token range at a time, many ranges in parallel, and writes into ScyllaDB at up to 3.2 million messages a second. Each finished range is recorded in a local SQLite file, so a stopped copy can resume where it left off. The copy stuck at 99.9999 percent: the last token range held huge runs of tombstones and reading it timed out. Compacting that range removed them, and the copy finished within seconds."
base={base} g={[s1,s2,s3,s4]} only={[2]} last={<g>{s1}{s2}{s4}</g>}/>}

// FIG 11: before the switch, a small share of reads goes to both databases and the answers are compared.
function ShadowFig({still,uid=""}){const M=`dv${uid}`;
const base=<g><Bx x={10} y={110} w={110} h={40} t="API" s="reads"/><Bx x={190} y={110} w={140} h={40} t="data service" s=""/><Bx x={460} y={50} w={170} h={44} t="Cassandra" s="primary"/><Bx x={460} y={170} w={170} h={44} t="ScyllaDB" s="the copy"/><Ar x1={122} y1={130} x2={186} y2={130} m={M}/></g>;
const s1=<g><Ar x1={332} y1={122} x2={456} y2={76} m={M} c={BLUE}/><T x={360} y={76} t="every read" c={BLUE}/>{!still&&<Dot x1={332} x2={456} y={122} y2={76} t0={q(0)[0]} t1={q(0)[1]} dur={D}/>}</g>;
const s2=<g><Ar x1={332} y1={140} x2={456} y2={188} m={M} c={BLUE} dash/><T x={350} y={186} t="a small share" c={BLUE}/><T x={350} y={200} t="also goes here" c={BLUE}/>{!still&&<Dot x1={332} x2={456} y={140} y2={188} t0={q(1)[0]} t1={q(1)[1]} dur={D}/>}</g>;
const s3=<g><rect x={190} y={178} width={140} height="36" rx="7" fill={LB} stroke={BLUE}/><T x={260} y={193} t="compare answers" a="middle" b c={BLUE}/><OK x={212} y={204}/><T x={270} y={208} t="they match" a="middle"/></g>;
const s4=<g><Bx x={460} y={170} w={170} h={44} t="ScyllaDB" s="primary from May 2022" c={BLUE} fill={LB}/><T x={545} y={240} t="the switch: reads move over" a="middle" c={BLUE}/></g>;
const caps=[["1 · until the switch, every read is answered by Cassandra",INK],["2 · a small share of reads is also sent to ScyllaDB",BLUE],["3 · the two answers are compared; they match",BLUE],["4 · then ScyllaDB becomes the primary (May 2022)",BLUE]];
return <Fig still={still} h={248} id={`dvt${uid}`} M={M} caps={caps} title="Checking the copy before switching. Until the switch every read is answered by Cassandra, the primary. A small share of reads is also sent to ScyllaDB, and the two answers are compared. They match, and in May 2022 ScyllaDB becomes the primary."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 09 Results ----------

// FIG 12: before and after, as Discord reported them: nodes, disk per node, p99 reads and inserts.
function ResultsFig({still,uid=""}){const x0=200,ms=2.6;
const row=(y,t,s)=><g><T x={10} y={y+14} t={t} b/>{s&&<T x={10} y={y+28} t={s}/>}</g>;
const bar=(y,a,b,c,fill,lab)=><g><rect x={x0+a} y={y} width={Math.max(3,b-a)} height="16" rx="3" fill={fill} stroke={c}/><T x={x0+b+8} y={y+12} t={lab} c={c===GREY?undefined:c}/></g>;
const base=<g><T x={x0} y={44} t="Cassandra, then ScyllaDB" /></g>;
const s1=<g>{row(54,"Nodes")}{bar(54,0,177*1.4,RED,LR,"177")}{bar(74,0,72*1.4,BLUE,LB,"72")}</g>;
const s2=<g>{row(104,"Disk per node")}{bar(104,0,4*22,GREY,BG,"about 4 TB")}{bar(124,0,9*22,BLUE,LB,"9 TB")}</g>;
const s3=<g>{row(156,"p99 read","old messages")}{bar(156,40*ms,125*ms,RED,LR,"40–125 ms")}{bar(176,0,15*ms,BLUE,LB,"15 ms")}</g>;
const s4=<g>{row(208,"p99 insert")}{bar(208,5*ms,70*ms,RED,LR,"5–70 ms")}{bar(228,0,5*ms,BLUE,LB,"5 ms")}</g>;
const caps=[["1 · 177 Cassandra nodes became 72 ScyllaDB nodes",BLUE],["2 · each node holds more: 9 TB of disk, up from about 4 TB",BLUE],["3 · reading old messages: p99 from 40–125 ms to 15 ms",BLUE],["4 · inserting a message: p99 from 5–70 ms to a steady 5 ms",BLUE]];
return <Fig still={still} h={252} id={`drs${uid}`} caps={caps} title="What changed, as Discord reported it. The cluster went from 177 Cassandra nodes to 72 ScyllaDB nodes. Each node has 9 TB of disk, up from about 4 TB on average. The p99 latency of reading old messages went from between 40 and 125 milliseconds to 15 milliseconds, and the p99 of inserting a message from between 5 and 70 milliseconds to a steady 5 milliseconds."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

export const FIGS={
"discord-timeline":{C:TimelineFig,ar:640/238,title:()=>"177 NODES, THEN 72"},
"discord-snowflake":{C:SnowflakeFig,ar:640/228,title:()=>"AN ID THAT SORTS BY TIME"},
"discord-partition":{C:PartitionFig,ar:640/240,title:()=>"ONE PARTITION PER CHANNEL, PER WINDOW"},
"discord-lsm":{C:LsmFig,ar:640/254,title:()=>"CHEAP WRITES, COSTLIER READS"},
"discord-hot":{C:HotFig,ar:640/254,title:()=>"ONE BUSY CHANNEL, MANY SLOW READS"},
"discord-coalesce":{C:CoalesceFig,ar:640/276,title:()=>"MANY READS, ONE QUERY"},
"discord-route":{C:RouteFig,ar:640/256,title:()=>"THE SAME CHANNEL, THE SAME INSTANCE"},
"discord-shards":{C:ShardsFig,ar:640/244,title:()=>"NO PAUSES, NO SHARED HEAP"},
"discord-superdisk":{C:SuperDiskFig,ar:640/246,title:()=>"LOCAL SPEED, NETWORK DURABILITY"},
"discord-migrate":{C:MigrateFig,ar:640/244,title:()=>"TRILLIONS OF MESSAGES, A NINE-DAY PLAN"},
"discord-shadow":{C:ShadowFig,ar:640/248,title:()=>"COMPARE, THEN SWITCH"},
"discord-results":{C:ResultsFig,ar:640/252,title:()=>"BEFORE AND AFTER"},
};
