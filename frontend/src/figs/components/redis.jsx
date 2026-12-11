// Components › Redis: the figures of the Redis article (content/articles/components/redis.json), one module for the
// article, like each Concepts topic. Told through Zotato: Priya (user 77) in New York, her rider Leo, restaurant 42,
// order 9101, and the three regions Virginia, Frankfurt and Mumbai.
// Shared drawing parts and conventions are in ../parts.jsx. FIGS maps each figure id to { C, ar, title }.
import{BG}from"../../theme/palette.js";import React from"react";import{Dot,Glow,Bx,Ar,Life,Msg,T,Fig,Show,X,SBox,INK,GREY,RED,BLUE,LB,LR,pace}from"../parts.jsx";

const D=pace(14);

// FIG 1: commands from every client wait in one line for one thread; a slow command holds everyone up; SCAN doesn't.
function OneThreadFig({still,uid=""}){const M=`ro${uid}`,QX=[178,242,306,370],QY=112;
const chips=(c,fill,t=["INCR","HGET","ZRANGE","GET"])=>t.map((x,i)=><g key={i}><rect x={QX[i]} y={QY} width={58} height={24} rx="6" fill={fill} stroke={c}/><T x={QX[i]+29} y={QY+16} t={x} a="middle" c={c===GREY?undefined:c}/></g>);
const base=<g>{[0,1,2,3].map(i=><g key={i}><SBox x={10} y={70+i*34} w={100} t={`API ${i+1}`}/><line x1={112} y1={70+i*34} x2={170} y2={QY+12} stroke={GREY}/></g>)}
<T x={176} y={QY-12} t="one line, first come first served"/>{chips(GREY,BG)}<Ar x1={432} y1={QY+12} x2={466} y2={QY+12} m={M}/>
<Bx x={470} y={92} w={160} h={44} t="Redis: one thread" s="one command at a time"/></g>;
const s1=<g>{!still&&<g><Dot x1={112} x2={176} y={70} y2={QY+12} t0={.02} t1={.1} dur={D}/><Dot x1={112} x2={176} y={172} y2={QY+12} t0={.08} t1={.16} dur={D}/><Dot x1={432} x2={466} y={QY+12} t0={.17} t1={.23} dur={D}/></g>}</g>;
const s2=<g><Bx x={470} y={92} w={160} h={44} t="INCR orders:today" s="41, then 42" c={BLUE} fill={LB}/><T x={470} y={160} t="each command: microseconds" c={BLUE}/><T x={470} y={174} t="two INCRs never interleave,"/><T x={470} y={188} t="so the app needs no lock"/>
{!still&&<g><Glow x={470} y={92} w={160} h={44} t0={.27} t1={.47} dur={D}/><Dot x1={432} x2={466} y={QY+12} t0={.3} t1={.36} dur={D}/><Dot x1={432} x2={466} y={QY+12} t0={.4} t1={.46} dur={D}/></g>}</g>;
const s3=<g>{chips(RED,LR)}<Bx x={470} y={92} w={160} h={44} t="KEYS *" s="runs for seconds" c={RED} fill={LR}/><T x={176} y={160} t="everyone behind it waits" c={RED}/><X x={448} y={QY+12}/></g>;
const s4=<g><Bx x={470} y={92} w={160} h={44} t="SCAN 0 COUNT 100" s="100 keys, then the next" c={BLUE} fill={LB}/><T x={176} y={160} t="other commands run between SCAN steps" c={BLUE}/><T x={176} y={180} t="UNLINK frees a big key on another thread"/>
{!still&&<Dot x1={432} x2={466} y={QY+12} t0={.8} t1={.86} dur={D}/>}</g>;
const caps=[["1 · commands from every client wait in one line for Redis's one thread",INK],["2 · each runs alone, in microseconds: two INCRs can't interleave, so no locks",BLUE],["3 · one slow command, KEYS * over millions of keys, holds the thread: all wait",RED],["4 · SCAN walks the keys a few at a time, so other commands run in between",BLUE]];
return <Fig still={still} h={204} id={`rot${uid}`} M={M} caps={caps} title="Redis runs commands one at a time. Four of Zotato's API servers send commands, INCR, HGET, ZRANGE and GET, which wait in one line for Redis's single thread. Each command runs alone and takes microseconds, so two INCR commands on the same counter can't interleave and give 41, then 42, with no lock in the app. One slow command, KEYS star over millions of keys, holds the thread for seconds and every command behind it waits. SCAN walks the keys a hundred at a time, so other commands run in between, and UNLINK frees a big key's memory on another thread."
base={base} g={[s1,s2,s3,s4]} only={[1,2]} last={<g>{s4}</g>}/>}

// FIG 2: five data structures, each with one command and the Zotato job it does.
function TypesFig({still,uid=""}){
const R=[["String","SET menu:42 '{…}' EX 300","restaurant 42's menu, gone in 5 min","INCR otp:user:77 · EXPIRE 3600 NX","and a rate limit: 5 codes an hour"],["Hash","HINCRBY cart:77 dish:9 1","Priya's cart, one field per dish"],["Sorted set","ZINCRBY top:nyc 1 r42","top restaurants in New York tonight"],["Stream","XADD rider:leo * lat 40.75 …","Leo's last positions, many readers"],["Geo","GEOSEARCH rest:nyc … 3 km","restaurants within 3 km of Priya"]];
const row=(i,hi)=>{const y=44+i*40;return <g key={i}><Bx x={10} y={y} w={110} h={30} t={R[i][0]} c={hi?BLUE:GREY} fill={hi?LB:BG}/>{R[i][3]?<g><T x={134} y={y+13} t={R[i][1]} c={hi?BLUE:undefined}/><T x={134} y={y+25} t={R[i][3]} c={hi?BLUE:undefined}/><T x={398} y={y+13} t={R[i][2]}/><T x={398} y={y+25} t={R[i][4]}/></g>:<g><T x={134} y={y+19} t={R[i][1]} c={hi?BLUE:undefined}/><T x={398} y={y+19} t={R[i][2]}/></g>}</g>};
const glow=(i,a,b)=>!still&&<Glow x={10} y={44+i*40} w={110} h={30} t0={a} t1={b} dur={D}/>;
const caps=[["1 · strings: a cached menu and a rate-limit counter; hashes: a cart kept field by field",INK],["2 · a sorted set keeps a live ranking: add to a score, read the top 10 in order",BLUE],["3 · a stream is an append-only log that several readers share",BLUE],["4 · geo keeps points in a sorted set and finds the ones within a radius",BLUE]];
const g=[<g>{row(0,1)}{row(1,1)}{glow(0,.02,.12)}{glow(1,.12,.24)}</g>,<g>{row(2,1)}{glow(2,.26,.48)}</g>,<g>{row(3,1)}{glow(3,.51,.73)}</g>,<g>{row(4,1)}{glow(4,.76,.98)}</g>];
return <Fig still={still} h={248} id={`rtt${uid}`} caps={caps} title="Five Redis data structures and one job each at Zotato. A string holds restaurant 42's menu with a 5-minute expiry, and a string used as a counter, with INCR and EXPIRE, limits each account to 5 sign-in codes an hour. A hash holds Priya's cart, cart:77, one field per dish. A sorted set ranks New York's restaurants by tonight's orders. A stream keeps the last positions of Leo, her rider, for several readers. A geo set finds the restaurants within 3 kilometres of Priya."
base={<g>{R.map((r,i)=>row(i))}</g>} g={g} only={[0,1,2,3]} last={<g>{[0,1,2,3,4].map(i=>row(i,true))}</g>}/>}

// FIG 3: cache-aside. A miss reads the database once and fills Redis; the next reads hit; a change deletes the key.
function CacheFig({still,uid=""}){const M=`rc${uid}`,A=80,R=330,B=560;
const base=<g><Life x={A} t="Menu API" s="Virginia" y0={50} y1={250}/><Life x={R} t="Redis" s="the copy" y0={50} y1={250}/><Life x={B} t="Database" s="source of truth" y0={50} y1={250}/></g>;
const s1=<g><Msg x1={A} x2={R} y={90} t="GET menu:42" m={M}/><Msg x1={R} x2={A} y={106} t="nil: a miss" m={M} c={RED}/>{!still&&<Dot x1={A} x2={R} y={90} t0={.03} t1={.12} dur={D}/>}</g>;
const s2=<g><Msg x1={A} x2={B} y={130} t="read the menu (a few joins, ms)" tx={200} m={M}/><Msg x1={B} x2={A} y={146} t="restaurant 42's menu" tx={200} m={M}/><Msg x1={A} x2={R} y={166} t="SET menu:42 … EX 300" m={M} c={BLUE}/>{!still&&<Dot x1={A} x2={B} y={130} t0={.27} t1={.37} dur={D}/>}</g>;
const s3=<g><Msg x1={A} x2={R} y={190} t="GET menu:42 (the next readers)" m={M} c={BLUE}/><Msg x1={R} x2={A} y={206} t="hit, well under 1 ms" m={M} c={BLUE}/>{!still&&<g><Dot x1={A} x2={R} y={190} t0={.52} t1={.6} dur={D}/><Dot x1={R} x2={A} y={206} t0={.61} t1={.69} dur={D}/></g>}</g>;
const s4=<g><Msg x1={A} x2={B} y={228} t="price changes: UPDATE" tx={445} m={M}/><Msg x1={A} x2={R} y={244} t="DEL menu:42" m={M}/><T x={634} y={262} t="the next read refills it" a="end" c={BLUE}/></g>;
const caps=[["1 · Priya opens restaurant 42: the API asks Redis first, and misses",RED],["2 · it reads the database once and stores the menu in Redis for 5 minutes",BLUE],["3 · everyone after her hits Redis: well under a millisecond",BLUE],["4 · when the restaurant changes a price, the API updates the database and deletes the key",INK]];
return <Fig still={still} h={270} id={`rct${uid}`} M={M} caps={caps} title="Cache-aside, between Zotato's Menu API, Redis and the database. Priya opens restaurant 42: the API asks Redis for menu:42 and misses. It reads the menu from the database, which takes a few joins and several milliseconds, and stores it in Redis with a 5-minute expiry. Everyone after her gets the menu from Redis in well under a millisecond. When the restaurant changes a price, the API updates the database and deletes menu:42, so the next read fetches the new menu and fills the cache again."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 4: memory fills to maxmemory; allkeys-lru removes the key used longest ago; noeviction refuses the write.
function EvictFig({still,uid=""}){const M=`re${uid}`,X0=120,W=55,Y=62;
const K=[["cart:77","1 s"],["menu:42","2 s"],["menu:7","40 min"],["top:nyc","0 s"],["menu:19","3 min"],["sess:77","5 s"],["menu:3","25 min"],["cart:12","9 min"]];
const blk=(i,c=GREY,fill=BG,k=K[i])=><g key={i}><rect x={X0+i*W} y={Y} width={W-3} height={40} rx="5" fill={fill} stroke={c}/><T x={X0+i*W+(W-3)/2} y={Y+17} t={k[0]} a="middle" c={c===GREY?undefined:c}/><T x={X0+i*W+(W-3)/2} y={Y+32} t={k[1]} a="middle" c={c===GREY?undefined:c}/></g>;
const base=<g><T x={10} y={Y+17} t="memory" b/><T x={10} y={Y+32} t="last used:"/><rect x={X0-4} y={Y-4} width={8*W+5} height={48} rx="8" fill="none" stroke={GREY} strokeDasharray="3 3"/><line x1={X0+8*W+4} y1={Y-12} x2={X0+8*W+4} y2={Y+54} stroke={RED} strokeWidth="2"/><T x={X0+8*W+4} y={Y+68} t="maxmemory" a="middle" c={RED}/></g>;
const s1=<g>{K.map((_,i)=>blk(i))}</g>;
const s2=<g><Bx x={10} y={140} w={130} h={34} t="SET menu:88 …" c={BLUE} fill={LB}/><Ar x1={142} y1={157} x2={220} y2={157} m={M}/><T x={228} y={161} t="a new key, but memory is full"/>{!still&&<Dot x1={142} x2={220} y={157} t0={.3} t1={.4} dur={D}/>}</g>;
const s3=<g>{[0,2,4,6,7].map(i=><rect key={i} x={X0+i*W-2} y={Y-2} width={W+1} height={44} rx="6" fill="none" stroke={BLUE} strokeWidth="1.5"/>)}{!still&&<g><Show t0={.5} t1={.64} dur={D}><g>{blk(2,RED,LR)}<X x={X0+2*W+26} y={Y+52}/></g></Show><Show t0={.64} t1={.75} dur={D}>{blk(2,BLUE,LB,["menu:88","0 s"])}</Show></g>}
<T x={240} y={196} t="allkeys-lru: sample 5 keys, remove the one used longest ago" c={BLUE}/><T x={240} y={212} t="menu:7 (40 min) goes; the new key menu:88 takes its place" c={BLUE}/></g>;
const s4=<g><T x={240} y={196} t="noeviction: nothing is removed" c={RED}/><T x={240} y={212} t="OOM command not allowed when used memory > 'maxmemory'" c={RED}/><T x={240} y={228} t="reads still work"/><X x={181} y={157}/></g>;
const caps=[["1 · Redis fills up to maxmemory; each key remembers when it was last used",INK],["2 · a new write arrives, but there is no room",INK],["3 · allkeys-lru samples a few keys and removes the one used longest ago",BLUE],["4 · noeviction, the default, removes nothing: the write fails, reads still work",RED]];
return <Fig still={still} h={238} id={`ret${uid}`} M={M} caps={caps} title="What Redis does when memory is full. Redis holds keys up to its maxmemory limit, and each key remembers when it was last used: Priya's cart a second ago, restaurant 7's menu 40 minutes ago. A new write, SET menu:88, arrives with no room left. With the allkeys-lru policy Redis samples five keys, removes the one used longest ago, menu:7, and writes the new key. With noeviction, the default, nothing is removed: the write fails with an out-of-memory error, while reads still work."
base={base} g={[s1,s2,s3,s4]} only={[2,3]} last={<g>{s1}{s2}{s4}</g>}/>}

// FIG 5: the same crash under three persistence settings.
function PersistFig({still,uid=""}){const X0=130,X1=610,x=s=>X0+(X1-X0)*s/60,CR=x(50),RY=[96,146,196];
const axis=<g><line x1={X0} y1={60} x2={X1} y2={60} stroke={GREY}/>{[0,15,30,45,60].map(s=><g key={s}><line x1={x(s)} y1={56} x2={x(s)} y2={64} stroke={GREY}/><T x={x(s)} y={52} t={`0:${String(s%60).padStart(2,"0")}`.replace("0:00",s?"1:00":"0:00")} a="middle"/></g>)}</g>;
const lane=(i,a,b)=><g key={i}><T x={10} y={RY[i]+11} t={a} b/><T x={10} y={RY[i]+24} t={b}/><rect x={X0} y={RY[i]} width={CR-X0} height={26} rx="4" fill={BG} stroke={GREY}/></g>;
const base=<g>{axis}{lane(0,"Snapshots","every 60 s")}{lane(1,"Append-only","everysec")}{lane(2,"None","memory only")}</g>;
const s1=<g>{Array.from({length:24},(_,i)=><circle key={i} cx={x(1+i*2.05)} cy={74} r="2.5" fill={INK}/>)}<line x1={CR} y1={44} x2={CR} y2={228} stroke={RED} strokeWidth="2"/><T x={CR+6} y={78} t="crash at 0:50" c={RED} b/>
{!still&&<Dot x1={X0} x2={CR} y={74} t0={.02} t1={.2} dur={D}/>}</g>;
const lost=(i,a,t)=><g><rect x={x(a)} y={RY[i]} width={CR-x(a)} height={26} rx="4" fill={LR} stroke={RED}/><T x={CR+6} y={RY[i]+17} t={t} c={RED} b/></g>;
const s2=<g><path d={`M${X0} ${RY[0]-4}l5 5-5 5-5-5z`} fill={BLUE}/><T x={X0+8} y={RY[0]-4} t="last snapshot, 0:00" c={BLUE}/>{lost(0,0,"50 s lost")}</g>;
const s3=<g><rect x={X0} y={RY[1]} width={x(49)-X0} height={26} rx="4" fill={LB} stroke={BLUE}/>{Array.from({length:50},(_,i)=><line key={i} x1={x(i+1)} y1={RY[1]+4} x2={x(i+1)} y2={RY[1]+22} stroke={BLUE}/>)}<T x={X0+6} y={RY[1]-4} t="flushed to disk every second" c={BLUE}/>{lost(1,49,"~1 s lost")}</g>;
const s4=lost(2,0,"all lost");
const caps=[["1 · Zotato writes carts and counters all the time; at 0:50 the server crashes",RED],["2 · snapshots every 60 s: the restart loads 0:00's file, and 50 s of writes are gone",RED],["3 · the append-only file is flushed every second: about the last second is gone",BLUE],["4 · no persistence: memory was all there was; fine only for a cache that refills",RED]];
return <Fig still={still} h={236} id={`rpt${uid}`} caps={caps} title="The same crash under three persistence settings. Zotato writes carts and counters all the time, and at 50 seconds the server crashes. With a snapshot every 60 seconds, the restart loads the snapshot taken at 0 seconds, so 50 seconds of writes are lost. With the append-only file flushed to disk every second, about the last second of writes is lost. With no persistence, memory was all there was, so everything is lost: fine only for a cache that refills from the database."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 6: asynchronous replication. The primary acknowledges a write, dies before copying it, and the replica is promoted without it.
function FailoverFig({still,uid=""}){const M=`rf${uid}`,A=80,P=330,R=570;
const base=<g><Life x={A} t="Cart API" y0={50} y1={262}/><Life x={P} t="Primary" y0={50} y1={262}/><Life x={R} t="Replica" y0={50} y1={262}/></g>;
const s1=<g><Msg x1={A} x2={P} y={88} t="HSET cart:77 dish:9 1" m={M}/><Msg x1={P} x2={A} y={104} t="OK" m={M}/><Msg x1={P} x2={R} y={120} t="copied a moment later" m={M} c={BLUE} dash/>{!still&&<Dot x1={P} x2={R} y={120} t0={.12} t1={.22} dur={D}/>}</g>;
const s2=<g><Msg x1={A} x2={P} y={146} t="HSET cart:77 dish:4 1" m={M}/><Msg x1={P} x2={A} y={162} t="OK: Priya sees 2 dishes" m={M} c={BLUE}/></g>;
const s3=<g><rect x={P-46} y={172} width={92} height={22} rx="5" fill={LR} stroke={RED}/><T x={P} y={187} t="crashes" a="middle" c={RED} b/><line x1={P+48} y1={184} x2={R-90} y2={184} stroke={RED} strokeDasharray="4 3"/><X x={R-82} y={184}/><T x={P+56} y={204} t="dish 4 never copied" c={RED}/></g>;
const s4=<g><rect x={R-62} y={198} width={124} height={22} rx="5" fill={LB} stroke={BLUE}/><T x={R} y={213} t="promoted" a="middle" c={BLUE} b/><Msg x1={A} x2={R} y={238} t="HGETALL cart:77" tx={200} m={M}/><Msg x1={R} x2={A} y={258} t="1 dish: the write is lost" tx={200} m={M} c={RED}/></g>;
const caps=[["1 · the primary answers each write first, then copies it to the replica",INK],["2 · Priya adds a second dish: the primary says OK",BLUE],["3 · the primary crashes before copying that write",RED],["4 · the replica is promoted without it: an acknowledged write is lost",RED]];
return <Fig still={still} h={268} id={`rft${uid}`} M={M} caps={caps} title="Asynchronous replication and failover. The Cart API writes to the Redis primary, which answers OK at once and copies each write to its replica a moment later. Priya adds a second dish to cart:77 and the primary answers OK. The primary crashes before copying that write. The replica is promoted to primary without it, so reading the cart now shows one dish: a write that was acknowledged is lost. WAIT makes this rarer but not impossible."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 7: Redis Cluster. Keys map to 16,384 slots (CRC16 mod 16384); three primaries own a third each, each with a
// replica; the client routes cart:77 (slot 14,451) to C; C fails and its replica is promoted; a slot moves: MOVED.
function SlotsFig({still,uid=""}){const M=`rs${uid}`;
const N=[["A","0–5,460",54],["B","5,461–10,922",124],["C","10,923–16,383",194]];
const base=<g><Bx x={10} y={110} w={130} h={44} t="API, Virginia" s="key cart:77"/><T x={10} y={180} t="slot = CRC16(key) mod 16384"/>
{N.map(([n,s,y])=><g key={n}><Bx x={300} y={y} w={150} h={44} t={`Primary ${n}`} s={`slots ${s}`}/><Bx x={490} y={y} w={140} h={44} t={`Replica of ${n}`} s="copies everything"/><line x1={452} y1={y+22} x2={488} y2={y+22} stroke={GREY} strokeDasharray="3 3"/></g>)}</g>;
const s1=<g><T x={10} y={196} t="cart:77 → slot 14,451" c={BLUE} b/></g>;
const s2=<g><Ar x1={142} y1={140} x2={296} y2={212} m={M} c={BLUE}/><Bx x={300} y={194} w={150} h={44} t="Primary C" s="slots 10,923–16,383" c={BLUE} fill={LB}/>{!still&&<Dot x1={142} x2={296} y={140} y2={212} t0={.3} t1={.42} dur={D}/>}</g>;
const s3=<g><Bx x={300} y={194} w={150} h={44} t="C: down" s="no answer" c={RED} fill={LR}/><Bx x={490} y={194} w={140} h={44} t="Now primary" s="serves C's slots" c={BLUE} fill={LB}/></g>;
const s4=<g><path d="M560 194V181H220L146 155" fill="none" stroke={INK} strokeDasharray="4 3" markerEnd={`url(#${M})`}/><T x={200} y={194} t="MOVED 14451" c={BLUE}/></g>;
const caps=[["1 · every key belongs to one of 16,384 slots: CRC16 of the key, mod 16,384",INK],["2 · each primary owns a range; the client keeps the map and goes straight to C",BLUE],["3 · C fails: after the node timeout its replica is promoted and serves C's slots",RED],["4 · a node asked for a slot it no longer owns answers MOVED; the client updates its map",BLUE]];
return <Fig still={still} h={256} id={`rst${uid}`} M={M} caps={caps} title="Redis Cluster. Every key belongs to one of 16,384 slots, computed as CRC16 of the key modulo 16,384; cart:77 is in slot 14,451. Three primaries own the slots in thirds, 0 to 5,460, 5,461 to 10,922 and 10,923 to 16,383, and each has a replica. The API in Virginia keeps the slot map and sends cart:77 straight to primary C. When C fails, after the node timeout its replica is promoted and serves C's slots. When a slot moves to another node, the old owner answers MOVED and the client updates its map."
base={base} g={[s1,s2,s3,s4]} only={[1]} last={<g>{s1}{s3}{s4}</g>}/>}

// FIG 8: one Redis per region. Reads stay inside the region; across the Atlantic a call costs ~80 ms; a change every
// region needs is published and each region deletes its own copy.
function RegionsFig({still,uid=""}){const M=`rg${uid}`,RX=[10,220,430],L=[["Virginia","New York"],["Frankfurt","London, Paris"],["Mumbai","Mumbai, Bengaluru"]];
const reg=(i)=>{const x=RX[i];return <g key={i}><rect x={x} y={48} width={200} height={150} rx="10" fill="none" stroke={GREY} strokeDasharray="4 3"/><T x={x+10} y={66} t={L[i][0]} b/><T x={x+190} y={66} t={L[i][1]} a="end"/>
<Bx x={x+10} y={80} w={80} h={40} t="API" s="servers"/><Bx x={x+112} y={80} w={78} h={40} t="Redis"/><Bx x={x+58} y={144} w={84} h={40} t="Database"/><line x1={x+50} y1={122} x2={x+80} y2={142} stroke={GREY}/></g>};
const base=<g>{[0,1,2].map(reg)}</g>;
const s2=<g>{RX.map((x,i)=><g key={i}><Ar x1={x+92} y1={100} x2={x+110} y2={100} m={M} c={BLUE}/><T x={x+151} y={136} t="< 1 ms" a="middle" c={BLUE}/>{!still&&<Glow x={x+112} y={80} w={78} h={40} t0={.27+i*.06} t1={.45+i*.03} dur={D}/>}</g>)}</g>;
const s3=<g><path d={`M${RX[1]+30} 122 C ${RX[1]+20} 236, ${RX[0]+180} 236, ${RX[0]+176} 122`} fill="none" stroke={RED} strokeDasharray="4 3" markerEnd={`url(#${M})`}/><T x={RX[1]-5} y={226} t="Frankfurt → Virginia's Redis: ~80 ms a call" a="middle" c={RED} b/></g>;
const s4=<g><T x={10} y={226} t="feature switch off: published once," c={BLUE} b/><T x={10} y={240} t="each region deletes its own copy" c={BLUE}/>{RX.map((x,i)=><g key={i}><rect x={x+112} y={80} width={78} height={40} rx="7" fill={LB} stroke={BLUE}/><T x={x+151} y={97} t="DEL" a="middle" c={BLUE} b/><T x={x+151} y={111} t="config" a="middle" c={BLUE}/></g>)}{!still&&<g><Dot x1={RX[0]+148} x2={RX[1]+148} y={74} t0={.78} t1={.88} dur={D}/><Dot x1={RX[0]+148} x2={RX[2]+148} y={74} t0={.78} t1={.94} dur={D}/></g>}</g>;
const caps=[["1 · Zotato runs three regions, each with its own API servers, Redis and database",INK],["2 · every read stays inside its region: under a millisecond",BLUE],["3 · reading Virginia's Redis from Frankfurt would cost about 80 ms a call",RED],["4 · a change every region needs is published; each region deletes its own copy",BLUE]];
return <Fig still={still} h={250} id={`rgt${uid}`} M={M} caps={caps} title="One Redis per region. Zotato runs three regions: Virginia serves New York, Frankfurt serves London and Paris, Mumbai serves Mumbai and Bengaluru. Each region has its own API servers, its own Redis and its own database, and every read stays inside its region, in under a millisecond. Reading Virginia's Redis from Frankfurt would cross the Atlantic and cost about 80 milliseconds a call. A change every region needs, such as switching a feature off, is published once, and each region deletes its own cached copy."
base={base} g={[null,s2,s3,s4]} only={[2]} last={<g>{s2}{s4}</g>}/>}

export const FIGS={
"redis-onethread":{C:OneThreadFig,ar:640/204,title:()=>"ONE THREAD, ONE COMMAND AT A TIME"},
"redis-types":{C:TypesFig,ar:640/248,title:()=>"ONE SERVER, FIVE SHAPES OF DATA"},
"redis-cache":{C:CacheFig,ar:640/270,title:()=>"READ THROUGH THE CACHE"},
"redis-evict":{C:EvictFig,ar:640/238,title:()=>"WHEN MEMORY IS FULL"},
"redis-persist":{C:PersistFig,ar:640/236,title:()=>"ONE CRASH, THREE SETTINGS"},
"redis-failover":{C:FailoverFig,ar:640/268,title:()=>"AN ACKNOWLEDGED WRITE, LOST"},
"redis-slots":{C:SlotsFig,ar:640/256,title:()=>"16,384 SLOTS, THREE PRIMARIES"},
"redis-regions":{C:RegionsFig,ar:640/250,title:()=>"ONE REDIS PER REGION"},
};
