// Components › Redis: the figures of the Redis article (content/articles/components/redis.json), one module for the
// article, like each Concepts topic. Told through FoodApp: Priya (user 77) in New York, her rider Leo, restaurant 42,
// order 9101.
// Shared drawing parts and conventions are in ../parts.jsx. FIGS maps each figure id to { C, ar, title }.
import{BG}from"../palette.js";import React from"react";import{Dot,Glow,Bx,Ar,Life,Msg,T,Fig,X,SBox,INK,GREY,RED,BLUE,LB,LR,pace}from"../parts.jsx";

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
return <Fig still={still} h={204} id={`rot${uid}`} M={M} caps={caps} title="Redis runs commands one at a time. Four of FoodApp's API servers send commands, INCR, HGET, ZRANGE and GET, which wait in one line for Redis's single thread. Each command runs alone and takes microseconds, so two INCR commands on the same counter can't interleave and give 41, then 42, with no lock in the app. One slow command, KEYS star over millions of keys, holds the thread for seconds and every command behind it waits. SCAN walks the keys a hundred at a time, so other commands run in between, and UNLINK frees a big key's memory on another thread."
base={base} g={[s1,s2,s3,s4]} only={[1,2]} last={<g>{s4}</g>}/>}

// FIG 2: memory fills to maxmemory; allkeys-lru removes the key read longest ago; noeviction refuses the write.
function EvictFig({still,uid=""}){const M=`re${uid}`,X0=120,W=55,Y=62;
const K=[["cart:77","1 s"],["menu:42","2 s"],["menu:7","40 min"],["top:nyc","0 s"],["menu:19","3 min"],["sess:77","5 s"],["menu:3","25 min"],["cart:12","9 min"]];
const blk=(i,c=GREY,fill=BG,k=K[i])=><g key={i}><rect x={X0+i*W} y={Y} width={W-3} height={40} rx="5" fill={fill} stroke={c}/><T x={X0+i*W+(W-3)/2} y={Y+17} t={k[0]} a="middle" c={c===GREY?undefined:c}/><T x={X0+i*W+(W-3)/2} y={Y+32} t={k[1]} a="middle" c={c===GREY?undefined:c}/></g>;
const base=<g><T x={10} y={Y+17} t="memory" b/><T x={10} y={Y+32} t="last read:"/><rect x={X0-4} y={Y-4} width={8*W+5} height={48} rx="8" fill="none" stroke={GREY} strokeDasharray="3 3"/><line x1={X0+8*W+4} y1={Y-12} x2={X0+8*W+4} y2={Y+54} stroke={RED} strokeWidth="2"/><T x={X0+8*W+4} y={Y+68} t="maxmemory" a="middle" c={RED}/></g>;
const s1=<g>{K.map((_,i)=>blk(i))}</g>;
const s2=<g><Bx x={10} y={140} w={130} h={34} t="SET menu:88 …" c={BLUE} fill={LB}/><Ar x1={142} y1={157} x2={220} y2={157} m={M}/><T x={228} y={161} t="a new key, but memory is full"/>{!still&&<Dot x1={142} x2={220} y={157} t0={.3} t1={.4} dur={D}/>}</g>;
const s3=<g>{[0,2,4,6,7].map(i=><rect key={i} x={X0+i*W-2} y={Y-2} width={W+1} height={44} rx="6" fill="none" stroke={BLUE} strokeWidth="1.5"/>)}{blk(2,RED,LR)}<X x={X0+2*W+26} y={Y+52}/>
<T x={240} y={196} t="allkeys-lru: sample 5 keys, remove the one read longest ago" c={BLUE}/><T x={240} y={212} t="menu:7 (40 min) goes; menu:88 is written" c={BLUE}/></g>;
const s4=<g><T x={240} y={196} t="noeviction: nothing is removed" c={RED}/><T x={240} y={212} t="OOM command not allowed when used memory > 'maxmemory'" c={RED}/><T x={240} y={228} t="reads still work"/><X x={181} y={157}/></g>;
const caps=[["1 · Redis fills up to maxmemory; each key remembers when it was last read",INK],["2 · a new write arrives, but there is no room",INK],["3 · allkeys-lru samples a few keys and removes the one read longest ago",BLUE],["4 · noeviction, the default, removes nothing: the write fails, reads still work",RED]];
return <Fig still={still} h={238} id={`ret${uid}`} M={M} caps={caps} title="What Redis does when memory is full. Redis holds keys up to its maxmemory limit, and each key remembers when it was last read: Priya's cart a second ago, restaurant 7's menu 40 minutes ago. A new write, SET menu:88, arrives with no room left. With the allkeys-lru policy Redis samples five keys, removes the one read longest ago, menu:7, and writes the new key. With noeviction, the default, nothing is removed: the write fails with an out-of-memory error, while reads still work."
base={base} g={[s1,s2,s3,s4]} only={[2,3]} last={<g>{s1}{s2}{s4}</g>}/>}

// FIG 3: asynchronous replication. The primary acknowledges a write, dies before copying it, and the replica is promoted without it.
function FailoverFig({still,uid=""}){const M=`rf${uid}`,A=80,P=330,R=570;
const base=<g><Life x={A} t="Cart API" y0={50} y1={262}/><Life x={P} t="Primary" y0={50} y1={262}/><Life x={R} t="Replica" y0={50} y1={262}/></g>;
const s1=<g><Msg x1={A} x2={P} y={88} t="HSET cart:77 dish:9 1" m={M}/><Msg x1={P} x2={A} y={104} t="OK" m={M}/><Msg x1={P} x2={R} y={120} t="copied a moment later" m={M} c={BLUE} dash/>{!still&&<Dot x1={P} x2={R} y={120} t0={.12} t1={.22} dur={D}/>}</g>;
const s2=<g><Msg x1={A} x2={P} y={146} t="HSET cart:77 dish:4 1" m={M}/><Msg x1={P} x2={A} y={162} t="OK: Priya sees 2 dishes" m={M} c={BLUE}/></g>;
const s3=<g><rect x={P-46} y={172} width={92} height={22} rx="5" fill={LR} stroke={RED}/><T x={P} y={187} t="crashes" a="middle" c={RED} b/><line x1={P+48} y1={184} x2={R-90} y2={184} stroke={RED} strokeDasharray="4 3"/><X x={R-82} y={184}/><T x={P+56} y={204} t="dish 4 never copied" c={RED}/></g>;
const s4=<g><rect x={R-62} y={198} width={124} height={22} rx="5" fill={LB} stroke={BLUE}/><T x={R} y={213} t="promoted" a="middle" c={BLUE} b/><Msg x1={A} x2={R} y={238} t="HGETALL cart:77" tx={200} m={M}/><Msg x1={R} x2={A} y={258} t="1 dish: the write is lost" tx={200} m={M} c={RED}/></g>;
const caps=[["1 · the primary answers each write first, then copies it to the replica",INK],["2 · Priya adds a second dish: the primary says OK",BLUE],["3 · the primary crashes before copying that write",RED],["4 · the replica is promoted without it: an acknowledged write is lost",RED]];
return <Fig still={still} h={268} id={`rft${uid}`} M={M} caps={caps} title="Asynchronous replication and failover. The Cart API writes to the Redis primary, which answers OK at once and copies each write to its replica a moment later. Priya adds a second dish to cart:77 and the primary answers OK. The primary crashes before copying that write. The replica is promoted to primary without it, so reading the cart now shows one dish: a write that was acknowledged is lost. WAIT makes this rarer but not impossible."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// FIG 4: Redis Cluster. Keys map to 16,384 slots (CRC16 mod 16384); three primaries own a third each, each with a
// replica; the client routes cart:77 (slot 14,451) to C; C fails and its replica is promoted; a slot moves: MOVED.
function SlotsFig({still,uid=""}){const M=`rs${uid}`;
const N=[["A","0–5,460",54],["B","5,461–10,922",124],["C","10,923–16,383",194]];
const base=<g><Bx x={10} y={110} w={130} h={44} t="API, Virginia" s="key cart:77"/><T x={10} y={180} t="slot = CRC16(key) mod 16384"/>
{N.map(([n,s,y])=><g key={n}><Bx x={300} y={y} w={150} h={44} t={`Primary ${n}`} s={`slots ${s}`}/><Bx x={490} y={y} w={140} h={44} t={`Replica of ${n}`} s="copies everything"/><line x1={452} y1={y+22} x2={488} y2={y+22} stroke={GREY} strokeDasharray="3 3"/></g>)}</g>;
const s1=<g><T x={10} y={196} t="cart:77 → slot 14,451" c={BLUE} b/></g>;
const s2=<g><Ar x1={142} y1={140} x2={296} y2={212} m={M} c={BLUE}/><Bx x={300} y={194} w={150} h={44} t="Primary C" s="slots 10,923–16,383" c={BLUE} fill={LB}/>{!still&&<Dot x1={142} x2={296} y={140} y2={212} t0={.3} t1={.42} dur={D}/>}</g>;
const s3=<g><Bx x={300} y={194} w={150} h={44} t="C: down" s="no answer" c={RED} fill={LR}/><Bx x={490} y={194} w={140} h={44} t="Now primary" s="serves C's slots" c={BLUE} fill={LB}/></g>;
const s4=<g><Ar x1={298} y1={226} x2={144} y2={150} m={M} dash/><T x={150} y={246} t="slot moved: MOVED 14451 → new node" c={BLUE}/></g>;
const caps=[["1 · every key belongs to one of 16,384 slots: CRC16 of the key, mod 16,384",INK],["2 · each primary owns a range; the client keeps the map and goes straight to C",BLUE],["3 · C fails: after the node timeout its replica is promoted and serves C's slots",RED],["4 · when a slot moves, the old owner answers MOVED and the client updates its map",BLUE]];
return <Fig still={still} h={256} id={`rst${uid}`} M={M} caps={caps} title="Redis Cluster. Every key belongs to one of 16,384 slots, computed as CRC16 of the key modulo 16,384; cart:77 is in slot 14,451. Three primaries own the slots in thirds, 0 to 5,460, 5,461 to 10,922 and 10,923 to 16,383, and each has a replica. The API in Virginia keeps the slot map and sends cart:77 straight to primary C. When C fails, after the node timeout its replica is promoted and serves C's slots. When a slot moves to another node, the old owner answers MOVED and the client updates its map."
base={base} g={[s1,s2,s3,s4]} only={[1,2]} last={<g>{s1}{s3}{s4}</g>}/>}

export const FIGS={
"redis-onethread":{C:OneThreadFig,ar:640/204,title:()=>"ONE THREAD, ONE COMMAND AT A TIME"},
"redis-evict":{C:EvictFig,ar:640/238,title:()=>"WHEN MEMORY IS FULL"},
"redis-failover":{C:FailoverFig,ar:640/268,title:()=>"AN ACKNOWLEDGED WRITE, LOST"},
"redis-slots":{C:SlotsFig,ar:640/256,title:()=>"16,384 SLOTS, THREE PRIMARIES"},
};
