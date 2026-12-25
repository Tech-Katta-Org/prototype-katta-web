// Concepts › Networking for system design: the figures this sub-tab's articles draw (site.json dashboard.groups.concepts, "networking").
// Shared drawing parts and conventions are in ../parts.jsx. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Life,Msg,INK,GREY,RED,BLUE,T,Fig,X}from"../parts.jsx";

// FIG: why a sequence: the four round trips happen one after another, and that is what takes the time
function JourneyFig({still,uid=""}){const M=`nj${uid}`,P=80,DN=300,S=540;
const base=<g><Life x={P} t="Phone" y0={44} y1={312}/><Life x={DN} t="DNS resolver" y0={44} y1={312}/><Life x={S} t="FoodApp server" y0={44} y1={312}/></g>;
const ph=(y,t)=><T x={630} y={y} t={t} a="end" c={BLUE}/>;
const s1=<g><Msg x1={P} x2={DN} y={84} t="api.foodapp.example?" m={M}/><Msg x1={DN} x2={P} y={102} t="203.0.113.20" m={M} c={BLUE}/>{ph(96,"DNS 60 ms")}</g>;
const s2=<g><Msg x1={P} x2={S} y={126} t="SYN" tx={420} m={M}/><Msg x1={S} x2={P} y={142} t="SYN-ACK" tx={420} m={M}/><Msg x1={P} x2={S} y={158} t="ACK" tx={420} m={M}/><Msg x1={P} x2={S} y={180} t="TLS hello" tx={420} m={M}/><Msg x1={S} x2={P} y={196} t="TLS keys, certificate" tx={420} m={M}/>{ph(140,"TCP 60 ms")}{ph(190,"TLS 60 ms")}</g>;
const s3=<g><Msg x1={P} x2={S} y={220} t="GET /restaurants" tx={420} m={M} c={BLUE}/><rect x={S-4} y={224} width={8} height={18} fill={BLUE}/><T x={S-10} y={238} t="builds the list: 40 ms" a="end"/><Msg x1={S} x2={P} y={254} t="200 OK: the list" tx={190} m={M} c={BLUE}/>{ph(246,"HTTP 60 ms")}</g>;
// why a sum and not the closing messages: the article's point is the 280 ms she waits
const s4=<g><T x={420} y={292} t="4 × 60 ms + 40 ms of work = 280 ms" a="middle" b c={BLUE}/></g>;
const caps=[["1 · DNS: the phone asks for api.foodapp.example's address, then caches the answer",INK],["2 · TCP's three-way handshake, then TLS 1.3 agrees keys: two more round trips",INK],["3 · only now does the request go out; the server works and answers",BLUE],["4 · four round trips and 40 ms of work: she waits 280 ms",BLUE]];
return <Fig still={still} h={320} id={`njt${uid}`} M={M} caps={caps} c={INK} title="The first request of the day, between the phone, a DNS resolver and FoodApp's server, in four round trips of 60 milliseconds each. DNS answers with the address 203.0.113.20. TCP opens a connection. TLS agrees on keys. Only then does the request for the list of restaurants go out; the server spends 40 milliseconds building it. Sofia waits 280 milliseconds."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// why only three tries each: the article says to stop after two or three
function BackoffFig({still,uid=""}){const x=t=>170+t*56,base=y=><g><line x1={x(0)} y1={y} x2={x(8)} y2={y} stroke={GREY}/><line x1={x(0)} y1={y-18} x2={x(8)} y2={y-18} stroke={RED} strokeDasharray="3 3"/></g>;
// why a fixed formula and not random: the jitter looks the same on every draw
const bar=(y,t,h,c,key)=><rect key={key} x={x(t)-2} y={y-h} width={4} height={h} fill={c}/>,rnd=i=>((i*7919)%97)/97;
const r1=<g><T x={10} y={76} t="retry every 1 s"/>{base(96)}{[1,2,3].map(t=>bar(96,t,44,RED,t))}</g>;
const r2=<g><T x={10} y={146} t="backoff: wait 1, 2, 4 s"/>{base(166)}{[1,3,7].map(t=>bar(166,t,44,RED,t))}</g>;
const r3=<g><T x={10} y={216} t="backoff + jitter"/>{base(236)}{[[0.5,1],[2,2],[4.5,3]].flatMap(([from,w],k)=>Array.from({length:14},(_,i)=>bar(236,from+w*(i/14+rnd(i+k*14)/20),6+rnd(i+k+3)*9,BLUE,`${k}-${i}`)))}</g>;
const r4=<g><T x={x(8)} y={256} t="dashed line: what the service can take while it recovers" a="end" c={RED}/></g>;
const caps=[["1 · 1,000 phones retry after exactly 1 s: they arrive together",RED],["2 · longer waits after each failure thin them out, but they still arrive together",RED],["3 · jitter, a random part of each wait, spreads them",BLUE],["4 · spread out, they stay under what the recovering service can take",BLUE]];
return <Fig still={still} h={264} id={`nxt${uid}`} caps={caps} title="Three tries from 1,000 phones whose call failed. Retrying every second hits the service with all of them at once each time. Waiting 1, 2 and 4 seconds thins the tries out, but the phones still arrive together. A random part of each wait spreads them, so the load stays under the dashed line: what the recovering service can take."
base={null} g={[r1,r2,r3,r4]} last={<g>{r1}{r2}{r3}{r4}</g>}/>}

// FIG 2: an idempotency key makes a retried payment charge once.
function IdemFig({still,uid=""}){const M=`nk${uid}`,A=70,P=330,K=560;
const base=<g><Life x={A} t="Customer app" y0={44} y1={226}/><Life x={P} t="Payments" y0={44} y1={226}/><Life x={K} t="Keys table" y0={44} y1={226}/></g>;
const s1=<g><Msg x1={A} x2={P} y={84} t="POST /payments  $24.90  key: o9101-1" m={M}/><Msg x1={P} x2={K} y={100} t="o9101-1: charging" m={M}/><T x={P+8} y={120} t="charges $24.90 once"/></g>;
const s2=<g><line x1={P} y1={138} x2={208} y2={138} stroke={RED} strokeDasharray="4 3"/><X x={200} y={138}/><T x={210} y={132} t="reply lost" c={RED}/><T x={A+6} y={158} t="no answer in 2 s" c={RED}/></g>;
const s3=<g><Msg x1={A} x2={P} y={178} t="retry: same key o9101-1" m={M} c={BLUE}/><Msg x1={P} x2={K} y={190} t="o9101-1?" m={M}/><Msg x1={K} x2={P} y={204} t="done: p_77" m={M} c={BLUE}/></g>;
const s4=<g><Msg x1={P} x2={A} y={220} t="200: payment p_77 (no second charge)" m={M} c={BLUE}/></g>;
const caps=[["1 · the app pays with a key that names this attempt; Payments records it and charges",INK],["2 · the charge worked, but the reply is lost: the app can't tell",RED],["3 · it retries with the same key, and Payments finds it already done",BLUE],["4 · so it returns the first result: the customer is charged once",BLUE]];
return <Fig still={still} h={232} id={`nkt${uid}`} M={M} caps={caps} title="A retried payment with an idempotency key. The customer app posts a payment of $24.90 with the key o9101-1. Payments records the key in its keys table and charges once. The charge worked but the reply is lost, so after 2 seconds the app can't tell what happened. It retries with the same key. Payments finds the key already done, with payment p_77, and returns that result instead of charging again."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

export const FIGS={
"nw-journey":{C:JourneyFig,ar:640/320,title:()=>"ONE MENU REQUEST, ON THE WIRE"},
"nw-backoff":{C:BackoffFig,ar:640/264,title:()=>"RETRIES THAT DON'T ARRIVE TOGETHER"},
"nw-idem":{C:IdemFig,ar:640/232,title:()=>"THE SAME PAYMENT, SENT TWICE"},
};
