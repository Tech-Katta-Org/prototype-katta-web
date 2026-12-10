// Interview Questions › Design a URL shortener: the figures this article draws (its own module, like Networking's: the
// article is long). Shared drawing parts and conventions are in ../parts.jsx. FIGS maps each figure id to { C, ar, title }.
// The story: Priya (New York) taps her order 9101's tracking link zot.to/4fRk2QxT9mb; Uber Eats' promo link is
// zot.to/pizza-friday; Amara is in London, Arjun in Mumbai. 100 million links a day, 100 opens a link on average.
import{BG,SURFACE_2}from"../../theme/palette.js";import React from"react";import{Dot,Bx,Ar,Life,Msg,INK,GREY,RED,BLUE,LB,LR,T,Fig,X,OK,Glow,pace}from"../parts.jsx";

// a panel: a sunken card with a bold title
const Panel=({x,y,w,h,t,c=GREY})=><g><rect x={x} y={y} width={w} height={h} rx="8" fill={SURFACE_2} stroke={c}/>{t&&<T x={x+12} y={y+20} t={t} b/>}</g>;
// a code chip: a short code or URL in a light box
const Chip=({x,y,w,t,c=BLUE,fill=LB})=><g><rect x={x} y={y} width={w} height={22} rx="5" fill={fill} stroke={c}/><T x={x+w/2} y={y+15} t={t} a="middle" c={c===GREY?undefined:c}/></g>;

// ---------- 1 Two kinds of short link ----------

function TwoLinksFig({still,uid=""}){const D=pace(14);
const base=<g><Panel x={10} y={40} w={300} h={128} t="Tracking link"/><Panel x={330} y={40} w={300} h={128} t="Promo link"/></g>;
const s1=<g><Chip x={22} y={70} w={170} t="zot.to/4fRk2QxT9mb"/><T x={22} y={114} t="one for every order"/><T x={22} y={132} t="opened a few times, by one person"/><T x={22} y={150} t="private: it shows where the rider is" c={BLUE}/></g>;
const s2=<g><Chip x={342} y={70} w={170} t="zot.to/pizza-friday"/><T x={342} y={114} t="one per campaign"/><T x={342} y={132} t="opened by millions, in three regions"/><T x={342} y={150} t="public: meant to be shared" c={BLUE}/></g>;
const s3=<g><T x={10} y={196} t="opens per link"/><rect x={120} y={188} width={4} height={10} fill={INK}/><T x={132} y={197} t="tracking: about 3"/>
<rect x={120} y={206} width={380} height={10} fill={LB} stroke={BLUE}/><T x={508} y={215} t="promo: millions" c={BLUE}/>{!still&&<Dot x1={120} x2={496} y={211} t0={.52} t1={.7} dur={D}/>}</g>;
const s4=<g><T x={10} y={244} t="the average, 100 opens a link, hides both: design for each" b c={BLUE}/></g>;
const caps=[["1 · a tracking link: made for every order, opened a few times, and private",INK],["2 · a promo link: made once, opened by millions, and public",INK],["3 · most opens go to a few links; most links are opened only a few times",BLUE],["4 · so the codes, the cache and the counting must serve both",BLUE]];
return <Fig still={still} h={254} id={`u1t${uid}`} caps={caps} title="Uber Eats' two kinds of short link. A tracking link, such as zot.to/4fRk2QxT9mb, is made for every order, opened a few times by one person, and must stay private because it shows where the rider is. A promo link, such as zot.to/pizza-friday, is made once per campaign, opened by millions of people in three regions, and is meant to be shared. A tracking link gets about three opens; a promo link gets millions. The average of 100 opens a link hides both extremes, so the design must serve each."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 2 The numbers ----------

function NumbersFig({still,uid=""}){const M=`u2${uid}`;
const row=(y,f,r,s,c=BLUE)=><g><Bx x={10} y={y} w={280} h={34} t={f}/><Ar x1={292} y1={y+17} x2={326} y2={y+17} m={M}/><T x={334} y={y+14} t={r} b c={c}/>{s&&<T x={334} y={y+28} t={s}/>}</g>;
const s1=row(40,"100 million new links a day ÷ 86,400 s","≈ 1,200 writes a second","one database can take that");
const s2=row(86,"× 100 opens a link, on average","≈ 120,000 reads a second","about 350,000 at the evening peak");
const s3=row(132,"× 500 bytes a link","50 GB a day, about 18 TB a year","more than one machine: split the table");
const s4=<g><T x={10} y={196} t="6 characters"/><rect x={110} y={188} width={6} height={10} fill={LR} stroke={RED}/><T x={124} y={197} t="56.8 billion codes: gone in about 19 months" c={RED}/>
<T x={10} y={222} t="7 characters"/><rect x={110} y={214} width={376} height={10} fill={LB} stroke={BLUE}/><T x={494} y={223} t="3.5 trillion: 96 years" c={BLUE}/></g>;
const caps=[["1 · writes: 100 million links a day is about 1,200 a second",INK],["2 · reads: 100 opens a link, 120,000 a second on average, 350,000 at the peak",BLUE],["3 · storage: 50 GB a day, 18 TB a year",INK],["4 · codes: base 62, so 7 characters last 96 years; 6 would run out in 19 months",BLUE]];
return <Fig still={still} h={234} id={`u2t${uid}`} M={M} caps={caps} title="The estimates. 100 million new links a day divided by 86,400 seconds is about 1,200 writes a second, which one database can take. At 100 opens a link on average that is about 120,000 reads a second, and about 350,000 at the evening peak. At about 500 bytes a link, storage grows 50 gigabytes a day, about 18 terabytes a year, more than one machine should hold. Codes use 62 characters: 6 characters give 56.8 billion codes, used up in about 19 months; 7 characters give 3.5 trillion, enough for about 96 years."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 3 The table ----------

function RowFig({still,uid=""}){const M=`u3${uid}`,D=pace(14),R=[["4fRk2QxT9mb","…/track/9101?ref=sms","8 Dec 2026"],["pizza-friday","…/offers/pizza-friday","31 Dec 2026"],["2Bi81Kq","…/menu/42","never"]];
const ry=i=>72+i*28;
const base=<g><Bx x={10} y={92} w={150} h={40} t="GET /pizza-friday" s="from Priya's phone"/><rect x={196} y={44} width={434} height={112} rx="6" fill={BG} stroke={GREY}/>
<T x={208} y={62} t="code (key)" b/><T x={328} y={62} t="long_url" b/><T x={540} y={62} t="expires_at" b/>
{R.map(([c,u,e],i)=><g key={c}><line x1={196} y1={ry(i)} x2={630} y2={ry(i)} stroke={GREY} strokeDasharray="2 3"/><T x={208} y={ry(i)+18} t={c}/><T x={328} y={ry(i)+18} t={u}/><T x={540} y={ry(i)+18} t={e}/></g>)}</g>;
const s1=<g><Ar x1={162} y1={112} x2={192} y2={112} m={M} c={BLUE}/>{!still&&<Dot x1={162} x2={192} y={112} t0={.04} t1={.16} dur={D}/>}</g>;
const s2=<g><rect x={198} y={ry(1)+2} width={430} height={24} rx="4" fill="none" stroke={BLUE} strokeWidth="2"/>{!still&&<Glow x={198} y={ry(1)+2} w={430} h={24} t0={.27} t1={.45} dur={D}/>}</g>;
const s3=<g><OK x={618} y={ry(1)+14}/><T x={630} y={172} t="31 Dec: not expired" a="end" c={BLUE}/></g>;
const s4=<g><rect x={196} y={180} width={434} height={40} rx="6" fill={LB} stroke={BLUE}/><T x={208} y={196} t="302 Found" b c={BLUE}/><T x={208} y={212} t="Location: https://www.ubereats.example/offers/pizza-friday"/></g>;
const caps=[["1 · an open names exactly one code",INK],["2 · the code is the key: one lookup finds the row, no joins, no ranges",BLUE],["3 · the row says when the link expires: checked on every open",BLUE],["4 · the answer is a redirect to the long URL",BLUE]];
return <Fig still={still} h={228} id={`u3t${uid}`} M={M} caps={caps} title="One lookup by key. Priya's phone asks for GET /pizza-friday. The links table is keyed by code, so one lookup finds the row for pizza-friday, with its long URL and its expiry date, 31 December 2026. The link has not expired, so the answer is 302 Found with Location: https://www.ubereats.example/offers/pizza-friday. Other rows hold the tracking link 4fRk2QxT9mb for order 9101 and an older link that never expires."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 4 The whole design ----------

function FlowFig({still,uid=""}){const M=`u4${uid}`,D=pace(14);
const base=<g><T x={10} y={52} t="Make (1,200 a second)" b/>
<Bx x={10} y={62} w={120} h={36} t="Marketing tool"/><Ar x1={132} y1={80} x2={206} y2={80} m={M}/><T x={169} y={74} t="POST /links" a="middle"/>
<Bx x={210} y={62} w={130} h={36} t="Links service" c={BLUE} fill={LB}/><Ar x1={342} y1={80} x2={466} y2={80} m={M}/><T x={404} y={74} t="insert if absent" a="middle"/>
<Bx x={470} y={62} w={160} h={36} t="Links table" s="code → long URL"/>
<line x1={10} y1={124} x2={630} y2={124} stroke={GREY} strokeDasharray="2 4"/>
<T x={10} y={146} t="Open (350,000 a second at the peak)" b/>
<Bx x={10} y={164} w={120} h={36} t="Priya's phone"/><Ar x1={132} y1={176} x2={206} y2={176} m={M}/><T x={169} y={170} t="GET /4fRk…" a="middle"/>
<Ar x1={206} y1={190} x2={134} y2={190} m={M} dash/><T x={169} y={206} t="302" a="middle"/>
<Bx x={210} y={164} w={130} h={36} t="Redirect service" c={BLUE} fill={LB}/>
<Ar x1={342} y1={172} x2={466} y2={160} m={M}/><Bx x={470} y={144} w={160} h={32} t="Cache (Redis)"/>
<Ar x1={342} y1={194} x2={466} y2={208} m={M} c={GREY}/><Bx x={470} y={192} w={160} h={32} t="Links table, on a miss"/>
<Ar x1={275} y1={202} x2={275} y2={244} m={M} c={GREY}/><Bx x={210} y={248} w={130} h={32} t="Click stream"/><T x={348} y={268} t="counted later, elsewhere"/></g>;
const s1=<g><T x={275} y={114} t="code: 2Bi81Kq" a="middle" c={BLUE}/>{!still&&<g><Dot x1={132} x2={206} y={80} t0={.02} t1={.1} dur={D}/><Dot x1={342} x2={466} y={80} t0={.12} t1={.2} dur={D}/></g>}</g>;
const s2=<g>{!still&&<g><Dot x1={132} x2={206} y={176} t0={.27} t1={.35} dur={D}/><Dot x1={342} x2={466} y={172} y2={160} t0={.37} t1={.45} dur={D}/><Glow x={470} y={144} w={160} h={32} t0={.42} t1={.5} dur={D}/></g>}<T x={630} y={135} t="hit: about 1 ms" a="end" c={BLUE}/></g>;
const s3=<g><T x={70} y={226} t="tracking page opens" a="middle" c={BLUE}/>{!still&&<Dot x1={206} x2={136} y={190} t0={.52} t1={.6} dur={D}/>}</g>;
const s4=<g>{!still&&<Dot x1={275} x2={275} y={204} y2={242} t0={.77} t1={.86} dur={D}/>}<T x={348} y={256} t="click event: code, time, country" c={BLUE}/></g>;
const caps=[["1 · make: the links service picks a code and stores the row, once",INK],["2 · open: the redirect service asks the cache first; the table only on a miss",BLUE],["3 · it answers 302 with the long URL, and the page opens",BLUE],["4 · the click goes into a stream and is counted later: the redirect never waits",BLUE]];
return <Fig still={still} h={288} id={`u4t${uid}`} M={M} caps={caps} title="The whole design, in two paths. Making a link, about 1,200 times a second: the marketing tool calls POST /links, the links service picks the code 2Bi81Kq and inserts the row into the links table only if no row has that code. Opening a link, up to 350,000 times a second: Priya's phone asks GET /4fRk2QxT9mb, the redirect service asks the Redis cache first, about a millisecond on a hit, and the links table only on a miss, then answers 302 and the tracking page opens. The redirect service also drops a click event with the code, time and country into a click stream, where it is counted later, so the redirect never waits."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 5 Making codes ----------

// hashing the long URL: two URLs share the first 7 characters of their hashes
function HashClashFig({still,uid=""}){const M=`u5${uid}`;
const url=(y,u)=><Bx x={10} y={y} w={230} h={34} t={u}/>;
const hash=(y,h,c)=><g><Ar x1={242} y1={y+17} x2={286} y2={y+17} m={M}/><T x={264} y={y+11} t="hash" a="middle"/><rect x={290} y={y+4} width={160} height={26} rx="5" fill={BG} stroke={GREY}/><rect x={292} y={y+6} width={64} height={22} rx="4" fill={c===RED?LR:LB} stroke={c}/><T x={324} y={y+21} t="a3F9kQ2" a="middle" c={c}/><T x={362} y={y+21} t={h}/></g>;
const s1=<g>{url(44,"…/offers/pizza-friday")}{hash(44,"xR8vLmPq…",BLUE)}<Ar x1={452} y1={61} x2={496} y2={61} m={M}/><Chip x={500} y={50} w={130} t="zot.to/a3F9kQ2"/></g>;
const s2=<g>{url(96,"…/menu/42?ref=app")}{hash(96,"Tp4cWnZe…",RED)}</g>;
const s3=<g><Ar x1={452} y1={113} x2={496} y2={113} m={M} c={RED}/><rect x={500} y={102} width={130} height={22} rx="5" fill={LR} stroke={RED}/><T x={565} y={117} t="taken!" a="middle" c={RED}/><T x={630} y={152} t="unchecked, it would open the pizza offer" a="end" c={RED}/></g>;
const s4=<g><rect x={10} y={168} width={620} height={46} rx="6" fill={LB} stroke={BLUE}/><T x={22} y={186} t="the fix: check the table on every create, and try again on a clash" b c={BLUE}/><T x={22} y={204} t="one more read per link, and more clashes as the table fills"/></g>;
const caps=[["1 · hash the long URL and keep the first 7 characters: no coordination needed",INK],["2 · a different URL can hash to the same first 7 characters",RED],["3 · without a check, the second link would silently open the first one's page",RED],["4 · so every create must check and retry, and clashes grow as the table fills",BLUE]];
return <Fig still={still} h={222} id={`u5t${uid}`} M={M} caps={caps} title="Why hashing the long URL clashes. The pizza-friday offer URL is hashed, the hash is written in base 62, and its first 7 characters, a3F9kQ2, become the code zot.to/a3F9kQ2. A different URL, the menu of restaurant 42, happens to hash to a value starting with the same 7 characters. The code is already taken: without a check the second link would silently send people to the pizza offer. So every create must check the table and try again on a clash, which costs a read per link and gets worse as the table fills."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// a counter in Virginia hands out blocks of 10,000 numbers; each server writes its next number in base 62
function BlocksFig({still,uid=""}){const M=`u6${uid}`,D=pace(14);
// blocks start at 62^6 (base 62 "1000000"); 10,000 is "2Bi" in base 62
const S=[["Links server, Virginia","1000000 – 10002Bh","100000G"],["Links server, Frankfurt","10002Bi – 10005cz","10002BY"],["Links server, Mumbai","10005cA – 10007NR","10005dg"]];
const ys=[52,112,172];
const base=<g><Bx x={10} y={100} w={140} h={48} t="Counter" s="in Virginia"/><T x={80} y={166} t="next block: 10007NS" a="middle"/><T x={80} y={180} t="(10,000 numbers each)" a="middle"/>
{S.map(([n],i)=><g key={n}><Ar x1={152} y1={124} x2={236} y2={ys[i]+18} m={M} c={GREY}/><Bx x={240} y={ys[i]} w={170} h={36} t={n}/></g>)}</g>;
const blk=(i)=><g><T x={420} y={ys[i]+13} t={S[i][1]}/>{!still&&<Dot x1={152} x2={236} y={124} y2={ys[i]+18} t0={.04+i*.25} t1={.14+i*.25} dur={D}/>}</g>;
const s1=blk(0),s2=blk(1),s3=blk(2);
const s4=<g>{S.map(([,,c],i)=><g key={c}><T x={420} y={ys[i]+30} t="next →"/><Chip x={466} y={ys[i]+16} w={92} t={c}/></g>)}<T x={10} y={240} t="no two servers can make the same code; the counter is asked once per 10,000 links" b c={BLUE}/></g>;
const caps=[["1 · Virginia's links server takes a block of 10,000 numbers from the counter",INK],["2 · Frankfurt's takes the next block; asking Virginia once per 10,000 links is cheap",INK],["3 · Mumbai's the next: the blocks never overlap",BLUE],["4 · each server writes its next number in base 62: 7 characters, never a clash",BLUE]];
return <Fig still={still} h={250} id={`u6t${uid}`} M={M} caps={caps} title="Blocks of a counter. A counter in Virginia hands out blocks of 10,000 numbers, written here in base 62 and starting at 1000000, so every code has 7 characters. Virginia's links server takes 1000000 to 10002Bh, Frankfurt's the next block, 10002Bi to 10005cz, and Mumbai's the next, 10005cA to 10007NR. Each server writes its next number as a code: 100000G, 10002BY, 10005dg. The blocks never overlap, so no two servers can make the same code, and the counter is asked only once per 10,000 links."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// guessing codes: in order, shuffled, and with a random tail
function GuessFig({still,uid=""}){const w=118,x0=150;
const cell=(y,i,t,c,fill)=><g key={`${y}${i}`}><rect x={x0+i*(w+4)} y={y} width={w} height={24} rx="5" fill={fill} stroke={c}/><T x={x0+i*(w+4)+w/2} y={y+16} t={t} a="middle" c={c===GREY?undefined:c}/></g>;
const s1=<g><T x={10} y={58} t="counter, in order" b/>{["100000G","100000H","100000I","100000J"].map((t,i)=>cell(44,i,t+"  live",RED,LR))}<T x={630} y={86} t="a guesser walks from one link to the next" a="end" c={RED}/></g>;
const s2=<g><T x={10} y={118} t="shuffled with a key" b/>{["4fRk2Qx","Zp09aLm","c7TqW1e","Hh3uB8s"].map((t,i)=>cell(104,i,t,GREY,BG))}<T x={630} y={146} t="neighbours look unrelated; nobody can count the links" a="end"/></g>;
const s3=<g><T x={10} y={178} t="private: + 4 random" b/>{cell(164,0,"4fRk2QxT9mb",BLUE,LB)}{["4fRk2QxAAAA","4fRk2Qx0001","4fRk2QxzzZz"].map((t,i)=><g key={t}>{cell(164,i+1,t,GREY,BG)}<X x={x0+(i+1)*(w+4)+w-10} y={176} r={4}/></g>)}<T x={630} y={206} t="each guess: 1 chance in 14.8 million" a="end" c={BLUE}/></g>;
const s4=<g><T x={10} y={236} t="public links: shuffled, 7 characters · private links: shuffled + random, 11 characters" b c={BLUE}/></g>;
const caps=[["1 · counter codes in order: every guess finds a live link",RED],["2 · shuffle the number with a secret key: neighbours no longer look alike",INK],["3 · private links add 4 random characters: guesses find nothing",BLUE],["4 · public links stay short; private ones are tapped, not typed, so 11 is fine",BLUE]];
return <Fig still={still} h={246} id={`u7t${uid}`} caps={caps} title="Codes nobody can guess. Counter codes in order, 100000G, 100000H, 100000I, 100000J, are all live links, so a guesser can walk from one to the next. Shuffled with a secret key before being written in base 62, neighbouring numbers become unrelated codes such as 4fRk2Qx and Zp09aLm, and nobody can count the links. Private tracking links add 4 random characters, as in 4fRk2QxT9mb: guesses with other endings find nothing, one chance in 14.8 million each. Public links stay 7 characters; private links are 11, which costs nothing because they are tapped, not typed."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 6 301 or 302 ----------

function RedirectFig({still,uid=""}){const M=`u8${uid}`;
const path=(y,skip,c)=><g><Bx x={60} y={y} w={110} h={24} t="Priya's phone"/>
{skip?<g><Ar x1={172} y1={y+12} x2={406} y2={y+12} m={M} c={RED}/><T x={291} y={y+5} t="zot.to never asked" a="middle" c={RED}/></g>
:<g><Ar x1={172} y1={y+12} x2={224} y2={y+12} m={M} c={c}/><Bx x={228} y={y} w={126} h={24} t="zot.to  +1 click" c={c} fill={c===BLUE?LB:BG}/><Ar x1={356} y1={y+12} x2={406} y2={y+12} m={M} c={c}/></g>}
<Bx x={410} y={y} w={130} h={24} t="ubereats.example"/></g>;
const base=<g><T x={10} y={50} t="301 Moved Permanently" b/><T x={10} y={150} t="302 Found" b/></g>;
const s1=<g><T x={10} y={76} t="tap 1"/>{path(62,0,INK)}</g>;
const s2=<g><T x={10} y={112} t="tap 2"/>{path(98,1)}<T x={630} y={82} t="counted:" a="end"/><T x={630} y={104} t="1" a="end" b c={RED}/><T x={630} y={136} t="the browser remembered the 301" a="end" c={RED}/></g>;
const s3=<g><T x={10} y={176} t="tap 1"/>{path(162,0,BLUE)}<T x={10} y={212} t="tap 2"/>{path(198,0,BLUE)}</g>;
const s4=<g><T x={630} y={182} t="counted:" a="end"/><T x={630} y={204} t="2" a="end" b c={BLUE}/><T x={10} y={246} t="302: every tap comes back, so links can be counted, changed and expired" b c={BLUE}/></g>;
const caps=[["1 · with 301, the first tap goes through zot.to and is counted",INK],["2 · the browser remembers the 301: the second tap goes straight to ubereats.example",RED],["3 · with 302, every tap comes back through zot.to",BLUE],["4 · 302: every click counted, and the link can still be changed or expired",BLUE]];
return <Fig still={still} h={256} id={`u8t${uid}`} M={M} caps={caps} title="301 or 302. Priya taps the promo link twice. With 301 Moved Permanently, the first tap goes through zot.to, is counted, and is sent on to ubereats.example; her browser remembers the permanent redirect, so the second tap goes straight to ubereats.example and zot.to is never asked: one click counted. With 302 Found, both taps come back through zot.to: two clicks counted, and the link can still be changed or expired."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 7 Caching ----------

function CacheFig({still,uid=""}){const M=`u9${uid}`,D=pace(14);
const base=<g><Bx x={10} y={56} w={150} h={40} t="Redirect service" c={BLUE} fill={LB}/><Bx x={250} y={56} w={150} h={40} t="Cache (Redis)" s="code → long URL, 1 h"/><Bx x={480} y={56} w={150} h={40} t="Links table"/>
<Ar x1={162} y1={76} x2={246} y2={76} m={M}/><path d="M85 98 V126 H555 V100" fill="none" stroke={GREY} strokeDasharray="4 3" markerEnd={`url(#${M})`}/><T x={320} y={120} t="on a miss only" a="middle"/></g>;
const log=(y,t,s,c)=><g><T x={10} y={y} t={t} b c={c}/><T x={250} y={y} t={s}/></g>;
const s1=<g>{log(156,"open 1: miss","table read, cache filled · about 6 ms",INK)}{!still&&<g><Dot x1={162} x2={246} y={76} t0={.03} t1={.09} dur={D}/><Dot x1={85} x2={555} y={126} t0={.1} t1={.2} dur={D}/></g>}</g>;
const s2=<g>{log(178,"open 2: hit","answered from memory · about 1 ms",BLUE)}{!still&&<g><Dot x1={162} x2={246} y={76} t0={.28} t1={.34} dur={D}/><Glow x={250} y={56} w={150} h={40} t0={.34} t1={.46} dur={D}/></g>}</g>;
const s3=<g>{log(200,"open 3 … 3,000,000: hit","the table: about once an hour",BLUE)}{!still&&<g><Dot x1={162} x2={246} y={76} t0={.53} t1={.59} dur={D}/><Dot x1={162} x2={246} y={76} t0={.62} t1={.68} dur={D}/></g>}</g>;
const s4=<g><rect x={10} y={212} width={620} height={30} rx="6" fill={LB} stroke={BLUE}/><T x={20} y={232} t="hottest 20% of a day's links: 20 million rows, about 10 GB · allkeys-lru drops the coldest" c={BLUE}/></g>;
const caps=[["1 · the first open misses: read the table, then keep the row in Redis for an hour",INK],["2 · the next open of the same link is answered from memory",BLUE],["3 · a popular link is read from the table about once an hour, otherwise from memory",BLUE],["4 · 10 GB of hot links answers most opens; Redis drops the least recently used",BLUE]];
return <Fig still={still} h={250} id={`u9t${uid}`} M={M} caps={caps} title="A cache in front of the table. The first open of pizza-friday misses the Redis cache, so the redirect service reads the links table and stores the row in Redis for an hour: about 6 milliseconds. The second open is answered from memory in about a millisecond, and so are the millions after it, until the row expires an hour later and is read once more. Keeping the hottest 20 percent of a day's links is 20 million rows, about 10 gigabytes, and answers most opens; with allkeys-lru, Redis drops the least recently used links when memory is full."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

function EdgeFig({still,uid=""}){const M=`ue${uid}`,D=pace(14),C=["New York","London","Mumbai"],ys=[52,104,156];
const base=<g>{C.map((c,i)=><g key={c}><Bx x={10} y={ys[i]} w={110} h={32} t={c}/><Ar x1={122} y1={ys[i]+16} x2={196} y2={ys[i]+16} m={M}/><Bx x={200} y={ys[i]} w={130} h={32} t={`CDN edge, ${c}`}/></g>)}
<Bx x={480} y={90} w={150} h={48} t="Redirect service" s="in each region" c={BLUE} fill={LB}/></g>;
const s1=<g>{ys.map((y,i)=><Ar key={i} x1={332} y1={y+16} x2={476} y2={114} m={M} c={GREY}/>)}<T x={555} y={158} t="first open per edge:" a="middle"/><T x={555} y={172} t="302, max-age=0," a="middle"/><T x={555} y={186} t="s-maxage=60" a="middle"/>{!still&&<Dot x1={332} x2={476} y={68} y2={114} t0={.03} t1={.13} dur={D}/>}</g>;
const s2=<g>{ys.map((y,i)=><g key={i}><rect x={200} y={y} width={130} height={32} rx="7" fill="none" stroke={BLUE} strokeWidth="2"/>{!still&&<Glow x={200} y={y} w={130} h={32} t0={.3} t1={.48} dur={D}/>}</g>)}<T x={265} y={206} t="the next 60 s end at the edge" a="middle" c={BLUE}/></g>;
const s3=<g><Ar x1={332} y1={176} x2={476} y2={130} m={M} c={BLUE}/><T x={10} y={230} t="tracking link: private, passes through every time" c={BLUE}/>{!still&&<Dot x1={332} x2={476} y={176} y2={130} t0={.55} t1={.67} dur={D}/>}</g>;
const s4=<g><T x={10} y={252} t="clicks answered at the edge are counted from the CDN's logs" b c={BLUE}/></g>;
const caps=[["1 · the first open of the promo link at each edge goes to the redirect service",INK],["2 · the edge keeps the 302 for 60 seconds and answers the rest itself, nearby",BLUE],["3 · a tracking link is marked private, so the edge always passes it through",BLUE],["4 · the edges' logs feed the same click counts",BLUE]];
return <Fig still={still} h={260} id={`uet${uid}`} M={M} caps={caps} title="The promo link at the edge. Customers in New York, London and Mumbai open the promo link through a CDN edge in their city. The first open at each edge goes on to the redirect service, which answers 302 with Cache-Control max-age=0, s-maxage=60, so shared caches such as the CDN keep it and the phone does not. For the next 60 seconds each edge answers the promo link itself, near the customer. A tracking link is marked private, so the edges pass it through to the redirect service every time. Opens answered at the edge are counted from the CDN's logs."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// ---------- 8 Three regions ----------

function RegionsFig({still,uid=""}){const D=pace(14),M=`ur${uid}`;
const reg=(x,n)=><g><rect x={x} y={70} width={196} height={104} rx="8" fill={SURFACE_2} stroke={GREY}/><T x={x+10} y={88} t={n} b/><Bx x={x+12} y={96} w={172} h={28} t="Redirect service"/><Bx x={x+12} y={136} w={172} h={28} t="Links copy"/></g>;
const X0=[10,222,434],who=[["Priya, New York","4 × 60 ms"],["Amara, London","4 × 70 ms"],["Arjun, Mumbai","4 × 60 ms"]];
const base=<g>{reg(10,"US East · Virginia")}{reg(222,"Europe · Frankfurt")}{reg(434,"Asia · Mumbai")}</g>;
const user=i=><g><T x={X0[i]+150} y={44} t={who[i][0]} a="middle" b/><Ar x1={X0[i]+150} y1={50} x2={X0[i]+150} y2={68} m={M} c={BLUE}/><T x={X0[i]+144} y={64} t={who[i][1]} a="end" c={BLUE}/>{!still&&<Dot x1={X0[i]+150} x2={X0[i]+150} y={50} y2={68} t0={.03+i*.25} t1={.13+i*.25} dur={D}/>}</g>;
const s1=user(0),s2=user(1);
const s3=<g>{user(2)}<T x={520} y={194} t="from Virginia: 3 × 200 ms, phone delay, DNS ≈ 800 ms" a="end" c={RED}/></g>;
const s4=<g><Ar x1={198} y1={150} x2={230} y2={150} m={M} c={BLUE}/><path d={`M110 166 V204 H532 V168`} fill="none" stroke={BLUE} markerEnd={`url(#${M})`}/><T x={320} y={222} t="new links: written in Virginia, copied to Frankfurt and Mumbai" a="middle" c={BLUE}/>{!still&&<Dot x1={110} x2={532} y={204} t0={.8} t1={.94} dur={D}/>}</g>;
const caps=[["1 · Priya's taps in New York are answered in Virginia",BLUE],["2 · Amara's in London, in Frankfurt",BLUE],["3 · Arjun's in Mumbai, in Mumbai: from Virginia they would cost about 800 ms",BLUE],["4 · new links are written once, in Virginia, and copied to the other two",BLUE]];
return <Fig still={still} h={232} id={`urt${uid}`} M={M} caps={caps} title="Three regions. Each region has its own redirect service and its own copy of the links table. Priya's taps in New York are answered in Virginia, Amara's in London in Frankfurt, and Arjun's in Mumbai in Mumbai, each in four round trips of about 60 to 70 milliseconds on a phone. Answered from Virginia instead, three of Arjun's round trips (TCP, TLS and the request) would cross to the US and back at about 200 milliseconds each; with the DNS lookup and his phone network, about 800 milliseconds. New links are written once, in Virginia, and copied to Frankfurt and Mumbai."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

function NewLinkFig({still,uid=""}){const M=`un${uid}`,A=80,MU=320,V=560;
const base=<g><Life x={A} t="Arjun's phone" s="Mumbai" y0={44} y1={240}/><Life x={MU} t="Mumbai region" s="redirect + copy" y0={44} y1={240}/><Life x={V} t="Virginia" s="links table" y0={44} y1={240}/></g>;
const s1=<g><T x={630} y={92} t="t = 0: link made, text sent" a="end" c={BLUE}/><line x1={V} y1={100} x2={MU+3} y2={196} stroke={GREY} strokeDasharray="4 3" markerEnd={`url(#${M})`}/><T x={508} y={120} t="copy on its way" a="end"/></g>;
const s2=<g><Msg x1={A} x2={MU} y={110} t="t = 100 ms: GET /4fRk…" m={M}/><rect x={MU-46} y={118} width={92} height={22} rx="5" fill={LR} stroke={RED}/><T x={MU} y={133} t="not here yet" a="middle" c={RED}/></g>;
const s3=<g><Msg x1={MU} x2={V} y={152} t="have it?" tx={400} m={M} c={BLUE}/><Msg x1={V} x2={MU} y={170} t="yes: long URL" tx={480} m={M} c={BLUE}/><Msg x1={MU} x2={A} y={188} t="302" m={M} c={BLUE}/></g>;
const s4=<g><rect x={MU-46} y={204} width={92} height={22} rx="5" fill={LB} stroke={BLUE}/><T x={MU} y={219} t="copy arrives" a="middle" c={BLUE}/><T x={10} y={258} t="ask the home region before answering 404, and cache a 404 for seconds at most" b c={BLUE}/></g>;
const caps=[["1 · a link is made in Virginia; its copy to Mumbai is on its way",INK],["2 · Arjun taps it 100 ms later: Mumbai's copy doesn't have it yet",RED],["3 · Mumbai asks Virginia once, gets the long URL, and answers 302",BLUE],["4 · the copy arrives; every later tap is answered locally",BLUE]];
return <Fig still={still} h={266} id={`unt${uid}`} M={M} caps={caps} title="A link opened before its copy arrives. At time zero a link is made in Virginia and the text is sent; its copy to the Mumbai region is on its way. Arjun taps it 100 milliseconds later and Mumbai's copy doesn't have the code yet. Instead of answering 404, Mumbai asks Virginia, gets the long URL and answers 302. The copy then arrives and every later tap is answered in Mumbai. So: ask the home region before answering 404, and cache a 404 for a few seconds at most."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

function ShardsFig({still,uid=""}){const M=`us${uid}`,D=pace(14),C=[["pizza-friday",2],["4fRk2QxT9mb",0],["2Bi81Kq",3]],cy=[56,104,152],sy=i=>40+i*46;
const base=<g><Bx x={220} y={86} w={140} h={48} t="hash(code)" s="picks the shard"/>{[0,1,2,3].map(i=><g key={i}><Bx x={460} y={sy(i)} w={170} h={34} t={`Shard ${i}`} s="+ standby, other zone"/></g>)}</g>;
const go=k=>{const [c,s]=C[k];return <g><Bx x={10} y={cy[k]} w={150} h={30} t={c} c={BLUE} fill={LB}/><Ar x1={162} y1={cy[k]+15} x2={216} y2={98+k*12} m={M} c={GREY}/><Ar x1={362} y1={110} x2={456} y2={sy(s)+17} m={M} c={BLUE}/><rect x={460} y={sy(s)} width={170} height={34} rx="7" fill="none" stroke={BLUE} strokeWidth="2"/>{!still&&<Dot x1={362} x2={456} y={110} y2={sy(s)+17} t0={.1+k*.25} t1={.2+k*.25} dur={D}/>}</g>};
const s4=<g><T x={10} y={236} t="every open names one code, so every lookup touches exactly one shard" b c={BLUE}/></g>;
const caps=[["1 · pizza-friday hashes to shard 2",BLUE],["2 · 4fRk2QxT9mb, to shard 0",BLUE],["3 · 2Bi81Kq, to shard 3: new links spread evenly",BLUE],["4 · one lookup, one shard; each shard has a standby in another zone",BLUE]];
return <Fig still={still} h={246} id={`ust${uid}`} M={M} caps={caps} title="Splitting the links table by a hash of the code. The code pizza-friday hashes to shard 2, the tracking code 4fRk2QxT9mb to shard 0, and 2Bi81Kq to shard 3, so new links spread evenly across four shards. Every open names exactly one code, so every lookup touches exactly one shard. Each shard has a standby in another zone."
base={base} g={[go(0),go(1),go(2),s4]} last={<g>{go(0)}{go(1)}{go(2)}{s4}</g>}/>}

// ---------- 9 Counting clicks ----------

function ClicksFig({still,uid=""}){const M=`uc${uid}`,D=pace(14);
const base=<g><Bx x={10} y={50} w={110} h={34} t="Priya's phone"/><Bx x={180} y={50} w={140} h={34} t="Redirect service" c={BLUE} fill={LB}/>
<Bx x={180} y={130} w={140} h={34} t="Click stream" s="Kafka"/><Bx x={400} y={130} w={110} h={34} t="Counter"/><Bx x={400} y={50} w={230} h={34} t="Counts table" s="per link, per minute"/><Bx x={10} y={130} w={110} h={34} t="CDN edge logs"/>
<Ar x1={250} y1={86} x2={250} y2={126} m={M}/><Ar x1={322} y1={147} x2={396} y2={147} m={M}/><Ar x1={455} y1={128} x2={455} y2={88} m={M}/><Ar x1={122} y1={147} x2={176} y2={147} m={M} c={GREY}/></g>;
const s1=<g><Ar x1={178} y1={67} x2={124} y2={67} m={M} c={BLUE}/><T x={150} y={46} t="302 at once" a="middle" c={BLUE}/>{!still&&<Dot x1={178} x2={124} y={67} t0={.03} t1={.12} dur={D}/>}</g>;
const s2=<g><T x={258} y={112} t="code, time, country, device"/>{!still&&<Dot x1={250} x2={250} y={86} y2={126} t0={.28} t1={.38} dur={D}/>}</g>;
const s3=<g>{!still&&<Dot x1={322} x2={396} y={147} t0={.53} t1={.62} dur={D}/>}<rect x={400} y={176} width={230} height={52} rx="6" fill={BG} stroke={GREY}/><T x={410} y={194} t="pizza-friday · 18:01" b/><T x={410} y={212} t="US 4,210 · UK 1,980 · IN 3,305"/></g>;
const s4=<g><T x={630} y={44} t="read by the dashboard" a="end" c={BLUE}/><T x={10} y={248} t="about a minute late, and the redirect never waits; link previews are counted apart" b c={BLUE}/></g>;
const caps=[["1 · the redirect answers Priya at once",BLUE],["2 · then drops a small click event into a stream, without waiting",INK],["3 · a counter adds up clicks per link, per minute, per country",BLUE],["4 · the dashboard reads the counts, about a minute behind",BLUE]];
return <Fig still={still} h={256} id={`uct${uid}`} M={M} caps={caps} title="Counting clicks without slowing redirects. The redirect service answers Priya's phone with a 302 at once, then drops a small click event with the code, time, country and device into a click stream such as Kafka, without waiting. The CDN edges' logs feed the same stream. A counter reads the stream and adds up clicks per link, per minute and per country, for example pizza-friday at 18:01: 4,210 from the US, 1,980 from the UK and 3,305 from India, into a counts table that the dashboard reads, about a minute behind. Opens made by apps drawing link previews are counted separately."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

export const FIGS={
"us-two-links":{C:TwoLinksFig,ar:640/254,title:()=>"TWO KINDS OF SHORT LINK"},
"us-numbers":{C:NumbersFig,ar:640/234,title:()=>"FROM 100 MILLION LINKS A DAY TO THE DESIGN"},
"us-row":{C:RowFig,ar:640/228,title:()=>"EVERY OPEN IS ONE LOOKUP BY KEY"},
"us-flow":{C:FlowFig,ar:640/288,title:n=>`${n}${/s$/i.test(n)?"'":"'S"} SHORT LINKS, MADE AND OPENED`},
"us-hash-clash":{C:HashClashFig,ar:640/222,title:()=>"TWO URLS, ONE HASH PREFIX"},
"us-blocks":{C:BlocksFig,ar:640/250,title:()=>"A COUNTER, HANDED OUT IN BLOCKS"},
"us-guess":{C:GuessFig,ar:640/246,title:()=>"CODES NOBODY CAN GUESS"},
"us-301-302":{C:RedirectFig,ar:640/256,title:()=>"THE SAME TWO TAPS, 301 AND 302"},
"us-cache":{C:CacheFig,ar:640/250,title:()=>"READ ONCE AN HOUR, THEN FROM MEMORY"},
"us-edge":{C:EdgeFig,ar:640/260,title:()=>"THE PROMO LINK, ANSWERED NEARBY"},
"us-regions":{C:RegionsFig,ar:640/232,title:()=>"EACH REGION ANSWERS ITS OWN CITIES"},
"us-new-link":{C:NewLinkFig,ar:640/266,title:()=>"A LINK OPENED BEFORE ITS COPY ARRIVES"},
"us-shards":{C:ShardsFig,ar:640/246,title:()=>"THE CODE PICKS THE SHARD"},
"us-clicks":{C:ClicksFig,ar:640/256,title:()=>"COUNTED LATER, NEVER IN THE WAY"},
};
