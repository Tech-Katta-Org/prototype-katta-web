// Concepts › Data modelling: the figures of concepts/data-modelling, told through Priya's Uber Eats order 9101
// (Casa Verde, restaurant 42; Leo, rider 12; regions Virginia, Frankfurt and Mumbai).
// Shared drawing parts and conventions are in ../parts.jsx. FIGS maps each figure id to { C, ar, title }.
import{BG,SURFACE}from"../../theme/palette.js";import React from"react";import{Bx,Ar,Life,Msg,INK,GREY,RED,BLUE,LB,LR,T,Fig,X,OK,Dot,Show,pace}from"../parts.jsx";

const HEAD=SURFACE;
// the steps of a Fig loop (Steps in parts.jsx shows step i during [i/4, 1) of a pace(14) loop)
const D=pace(14);

// A table: a name bar and one mono line per column. Line i's baseline is y+33+14i.
const Tbl=({x,y,w,name,cols,c=GREY,fill=BG})=><g><rect x={x} y={y} width={w} height={26+cols.length*14} fill={fill} stroke={c}/><rect x={x} y={y} width={w} height={20} fill={HEAD} stroke={c}/><T x={x+8} y={y+14} t={name} b/>{cols.map((k,i)=><T key={i} x={x+8} y={y+33+i*14} t={k}/>)}</g>;
const Tag=({x,y,i,t})=><T x={x} y={y+33+i*14} t={t} a="end" c={BLUE}/>;

// The data outlives the code, FIG 1: what to decide at each moment of the interview.
function WhenFig({still,uid=""}){const M=`dw${uid}`;
const C=[["Requirements","entities",["customers, restaurants,","dishes, orders,","riders, deliveries"]],["API","access patterns",["POST /v1/orders","GET …/42/orders","GET …/42/menu"]],["High-level design","database + tables",["PostgreSQL: an order","and its payment change","together · tables, keys"]],["Deep dives","the details",["indexes for busy queries","copies kept on purpose","how orders split"]]];
const col=(i,on)=>{const[t,s,lines]=C[i],x=10+i*158;return <g key={i+(on?"on":"")}><Bx x={x} y={66} w={148} h={40} t={t} s={s} c={on?BLUE:GREY} fill={on?LB:BG}/>{on&&lines.map((l,j)=><T key={j} x={x+4} y={130+j*16} t={l} c={j===0?INK:undefined}/>)}</g>};
const base=<g><line x1={10} y1={54} x2={622} y2={54} stroke={GREY}/><Ar x1={560} y1={54} x2={630} y2={54} m={M}/><T x={630} y={48} t="the interview, start to end" a="end"/>{[0,1,2,3].map(i=>col(i))}</g>;
const g=[0,1,2,3].map(i=><g key={i}>{col(i,1)}{!still&&<Dot x1={10+i*158} x2={158+i*158} y={54} t0={i/4+.02} t1={i/4+.12} dur={D}/>}</g>);
const caps=[["1 · with the requirements: name the entities, nouns only",BLUE],["2 · with the API: each endpoint names the data it reads or writes",BLUE],["3 · in the design: the database, one reason, and the main tables",BLUE],["4 · in the deep dives: indexes, copies, and how the data splits",BLUE]];
return <Fig still={still} h={190} id={`dwn${uid}`} M={M} caps={caps} title="What to decide about the data at each moment of an interview. With the requirements, name the entities: customers, restaurants, dishes, orders, riders, deliveries. With the API, each endpoint names its data: placing an order, a restaurant's orders, a menu. In the high-level design, choose the database with one reason (PostgreSQL, because an order and its payment change together) and sketch the tables and keys. In the deep dives: indexes for the busy queries, the copies kept on purpose, and how the orders would split."
base={base} g={g} last={<g>{g}</g>}/>}

// The data outlives the code, FIG 2: the finished whiteboard.
function WhiteboardFig({still,uid=""}){const M=`db${uid}`;
const tables=<g><Tbl x={10} y={44} w={130} name="customers" cols={["id","name","email"]}/><Tbl x={10} y={170} w={180} name="payments" cols={["id","order_id","kind","provider_ref","amount_cents"]}/><Tbl x={200} y={44} w={180} name="orders" cols={["id","customer_id","restaurant_id","status","total_cents","created_at"]}/><Tbl x={450} y={44} w={180} name="restaurants" cols={["id","name","city"]}/><Tbl x={200} y={184} w={180} name="order_items" cols={["order_id","dish_id","qty","price_cents"]}/><Tbl x={450} y={170} w={180} name="dishes" cols={["id","restaurant_id","name","price_cents"]}/></g>;
const keys=<g><Tag x={132} y={44} i={0} t="PK"/><Tag x={132} y={44} i={2} t="UNIQUE"/>{[["PK",0],["FK",1],["FK",2]].map(([t,i])=><Tag key={i} x={372} y={44} i={i} t={t}/>)}<Tag x={622} y={44} i={0} t="PK"/>{[["PK, FK",0],["PK, FK",1]].map(([t,i])=><Tag key={i} x={372} y={184} i={i} t={t}/>)}{[["PK",0],["FK",1],["CHECK > 0",3]].map(([t,i])=><Tag key={i} x={622} y={170} i={i} t={t}/>)}
<Ar x1={198} y1={88} x2={142} y2={88} m={M} c={BLUE}/><Ar x1={382} y1={102} x2={448} y2={102} m={M} c={BLUE}/><Ar x1={230} y1={184} x2={230} y2={156} m={M} c={BLUE}/>{[["PK",0],["FK",1],["UNIQUE",3]].map(([t,i])=><Tag key={"p"+i} x={182} y={170} i={i} t={t}/>)}<Ar x1={160} y1={168} x2={198} y2={140} m={M} c={BLUE}/><Ar x1={382} y1={228} x2={448} y2={214} m={M} c={BLUE}/><Ar x1={600} y1={170} x2={600} y2={114} m={M} c={BLUE}/></g>;
const idx=<g><T x={10} y={290} t="indexes" b/><T x={80} y={290} t="orders (customer_id, created_at) · orders (restaurant_id, status) · dishes (restaurant_id)"/></g>;
const shard=<g><T x={10} y={310} t="split" b/><T x={80} y={310} t="orders, items, payments by restaurant_id (added to each), if one primary can't keep up" c={BLUE}/></g>;
const caps=[["1 · the core entities become tables, with the columns their screens need",INK],["2 · primary keys name each row; foreign keys link the tables",BLUE],["3 · an index for each busy screen: history, live orders, the menu",INK],["4 · and one line on how the orders would split if they outgrow one machine",BLUE]];
return <Fig still={still} h={322} id={`dbt${uid}`} M={M} caps={caps} title="The data model on the whiteboard at the end of an interview. Six tables: customers (id, name, email), orders (id, customer_id, restaurant_id, status, total_cents, created_at), restaurants (id, name, city), order_items (order_id, dish_id, qty, price_cents), dishes (id, restaurant_id, name, price_cents) and payments (id, order_id, kind, provider_ref, amount_cents). Primary keys name each row, email and the payment provider's reference are unique, prices must be above zero, and foreign keys link orders to customers and restaurants, order items to orders and dishes, payments to orders, and dishes to restaurants. Indexes: orders by customer and time, orders by restaurant and status, dishes by restaurant. And one line on splitting: orders, their items and their payments by restaurant_id, a column added to each, only if one primary can't keep up."
base={null} g={[tables,keys,idx,shard]} last={<g>{tables}{keys}{idx}{shard}</g>}/>}

// Choosing a database model, FIG 1: order 9101 as rows, as a document, as a value under a key.
function ShapesFig({still,uid=""}){
const tb=(x,y,t,rows,c=GREY)=><g><rect x={x} y={y} width={196} height={24+rows.length*15} fill={BG} stroke={c}/><rect x={x} y={y} width={196} height={20} fill={HEAD} stroke={c}/><T x={x+8} y={y+14} t={t} b/>{rows.map((r,i)=><T key={i} x={x+8} y={y+34+i*15} t={r}/>)}</g>;
const doc=['{ "_id": 9101,','  "customer": 77,','  "restaurant": 42,','  "status": "cooking",','  "items": [','    { "dish": 9, "qty": 2 },','    { "dish": 14, "qty": 1 } ],','  "total_cents": 2490 }'];
const base=<g><T x={10} y={52} t="AS TABLES" b/><T x={222} y={52} t="AS ONE DOCUMENT" b/><T x={434} y={52} t="AS A VALUE UNDER A KEY" b/>
{tb(10,62,"orders",["9101 · cust 77 · rest 42","cooking · 2490"])}{tb(10,120,"order_items",["9101 · dish 9 × 2 · 1090","9101 · dish 14 × 1 · 310"])}{tb(10,178,"payments",["501 · 9101 · capture · 2490","877 · 9101 · refund · 310"])}
<rect x={222} y={62} width={196} height={170} fill={BG} stroke={GREY}/>{doc.map((l,i)=><text key={i} x={230+(l.length-l.trimStart().length)*5} y={82+i*18} className="fl">{l.trim()}</text>)}
<Bx x={434} y={62} w={196} h={34} t="order:9101" s="key"/><rect x={434} y={110} width={196} height={122} rx={7} fill={BG} stroke={GREY}/>{[0,1,2,3,4].map(i=><rect key={i} x={446} y={124+i*18} width={[150,120,166,98,140][i]} height={8} rx={3} fill={GREY} opacity=".45"/>)}<T x={532} y={225} t="bytes only the app reads" a="middle"/></g>;
const s1=<g><rect x={8} y={60} width={200} height={176} fill="none" stroke={BLUE} strokeWidth="2"/><T x={10} y={252} t="the screen joins 3 tables" c={BLUE}/></g>;
const s2=<g><rect x={220} y={60} width={200} height={176} fill="none" stroke={BLUE} strokeWidth="2"/><T x={222} y={252} t="one read, items inside" c={BLUE}/></g>;
const s3=<g><rect x={432} y={60} width={200} height={176} fill="none" stroke={BLUE} strokeWidth="2"/><T x={434} y={252} t="GET order:9101, very fast" c={BLUE}/></g>;
const s4=<g><T x={10} y={274} t="restaurant 42's cooking orders?" b/><OK x={16} y={288}/><T x={30} y={292} t="WHERE, with an index"/><OK x={228} y={288}/><T x={242} y={292} t="an index on a field"/><X x={440} y={288}/><T x={454} y={292} t="only by its key" c={RED}/></g>;
const caps=[["1 · as tables: each fact once; the order screen joins three tables",BLUE],["2 · as one document: the order comes back with its items in one read",BLUE],["3 · as a value under a key: one very fast GET, and nothing else",BLUE],["4 · restaurant 42's cooking orders? tables and documents can say; the key can't",RED]];
return <Fig still={still} h={304} id={`dst${uid}`} caps={caps} title="Order 9101 stored three ways. As tables: an orders row (customer 77, restaurant 42, cooking, 2490 cents), two order_items rows (dish 9 twice at 1090 cents, dish 14 once at 310) and payments rows keyed by their own ids (501 captures 2490 cents, 877 refunds 310); the order screen joins the three. As one document: the order with its items nested inside, returned in one read. As a value under the key order:9101: bytes only the app understands, fetched with one very fast GET. Asked for restaurant 42's cooking orders, the tables and the document store can answer with an index on those fields; the key-value store can find a value only by its key."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// Choosing a database model, FIG 2: Redis in front of the relational database.
function KvCacheFig({still,uid=""}){const M=`dk${uid}`;
const base=<g><Life x={80} t="API server" y1={288}/><Life x={320} t="Redis" s="key-value, in memory" y1={288}/><Life x={560} t="PostgreSQL" s="source of truth" y1={288}/></g>;
const s1=<g><Msg x1={80} x2={320} y={92} t="GET menu:42" m={M}/><Msg x1={320} x2={80} y={112} t="hit: from memory" m={M} c={BLUE}/></g>;
const s2=<g><Msg x1={80} x2={320} y={138} t="GET menu:17" m={M}/><Msg x1={320} x2={80} y={156} t="miss" m={M} c={RED}/><Msg x1={80} x2={560} y={176} t="SELECT dishes of restaurant 17" tx={440} m={M}/><Msg x1={560} x2={80} y={194} t="rows" tx={440} m={M}/><Msg x1={80} x2={320} y={212} t="SET menu:17" m={M} c={BLUE}/></g>;
const s3=<g><Msg x1={80} x2={560} y={238} t="UPDATE dish 9: $10.90 → $11.50" tx={440} m={M}/><Msg x1={80} x2={320} y={256} t="DEL menu:42" m={M} c={RED}/></g>;
const s4=<g><Msg x1={80} x2={320} y={280} t="GET menu:42" m={M}/><T x={332} y={284} t="miss: read again, now $11.50" c={BLUE}/></g>;
const caps=[["1 · the busiest read, Casa Verde's menu, is answered from memory by key",BLUE],["2 · on a miss, read PostgreSQL once and keep the answer in Redis",INK],["3 · Sofia's price change goes to the database, and the cached menu is deleted",RED],["4 · the next read misses and fills the cache with the new price",BLUE]];
return <Fig still={still} h={296} id={`dkt${uid}`} M={M} caps={caps} title="Redis as a key-value cache in front of PostgreSQL. The API server asks Redis for menu:42, Casa Verde's menu, and gets it from memory. For menu:17 Redis misses, so the server reads the dishes of restaurant 17 from PostgreSQL and stores the answer under menu:17. When Sofia changes dish 9 from $10.90 to $11.50, the server updates PostgreSQL and deletes menu:42 from Redis. The next read of menu:42 misses and is read again from the database, with the new price."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// Choosing a database model, FIG 3: Leo's location pings in a wide-column partition.
function WideFig({still,uid=""}){const M=`dc${uid}`;
const cell=(i,y,t,s,c,fill)=><Bx key={`${i}${y}${c}`} x={120+i*86} y={y} w={82} h={40} t={t} s={s} c={c} fill={fill}/>;
const r7=["00:50:12","00:50:16","00:50:20","00:50:24"],r12=["01:02:04","01:02:08","…","01:11:56","01:12:00"];
const s1=<g><T x={10} y={56} t="partition key: (rider, day)"/><Bx x={10} y={66} w={102} h={40} t="rider 7" s="2026-12-04" c={BLUE} fill={LB}/>{r7.map((t,i)=>cell(i,66,t,"40.75,-73.98"))}<Bx x={10} y={136} w={102} h={40} t="Leo · rider 12" s="2026-12-04" c={BLUE} fill={LB}/>{r12.map((t,i)=>cell(i,136,t,"40.74,-73.99"))}</g>;
const s2=<g><T x={120} y={124} t="clustering column: time (UTC), oldest → newest" c={BLUE}/><Ar x1={410} y1={120} x2={630} y2={120} m={M} c={BLUE}/></g>;
const s3=<g>{cell(5,136,"01:12:04","40.74,-73.99",BLUE,LB)}<T x={10} y={200} t="a ping every 4 s; the new one is written at the end" c={BLUE}/><T x={10} y={214} t="of Leo's partition for today" c={BLUE}/></g>;
const s4=<g><rect x={202} y={131} width={432} height={50} fill="none" stroke={BLUE} strokeWidth="2"/><T x={630} y={200} t="WHERE rider_id = 12 AND day = '2026-12-04'" a="end" c={BLUE}/><T x={630} y={214} t="AND time > 01:02:04 · one slice, in order" a="end" c={BLUE}/></g>;
const caps=[["1 · rows are grouped by a partition key: one rider, one day",BLUE],["2 · inside a partition they stay in order of a clustering column: time",BLUE],["3 · a new ping is a cheap write at the end of Leo's partition",BLUE],["4 · \"Leo's last ten minutes\" is one ordered slice; across midnight UTC it is two",BLUE]];
return <Fig still={still} h={224} id={`dct${uid}`} M={M} caps={caps} title="Rider location pings in a wide-column database such as Cassandra. Rows are grouped by the partition key, rider and day, so rider 7's pings on 4 December and Leo's (rider 12) each sit together. Inside a partition they are kept in time order by the clustering column. Leo's app sends a ping every 4 seconds, and the new one, at 01:12:04 UTC, is written at the end of his partition for the day. The query for Leo's last ten minutes, rider 12 on 4 December after 01:02:04, reads one ordered slice, from 01:02:08 to 01:12:04. A window that crosses midnight UTC, 7 pm in New York, reads the end of one day's partition and the start of the next."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// Choosing a database model, FIG 4: "customers who order here also order from…" as a graph and as a table of edges.
function GraphFig({still,uid=""}){const M=`dg${uid}`;
const N={cv:[110,62,"Casa Verde"],pr:[40,130,"Priya"],tm:[180,130,"Tom"],ph:[40,198,"Pho 88"],gb:[180,198,"Green Bowl"]};
const node=(k,c=GREY,fill=BG)=>{const[x,y,t]=N[k];return <Bx key={k+c} x={x-45} y={y-13} w={90} h={26} t={t} c={c} fill={fill}/>};
const edge=(a,b,c=INK)=>{const[x1,y1]=N[a],[x2,y2]=N[b],up=y2<y1;return <Ar key={a+b+c} x1={x1} y1={up?y1-14:y1+14} x2={x2} y2={up?y2+16:y2-16} m={M} c={c} w={c===INK?undefined:2}/>};
const R=[["Priya","Casa Verde"],["Tom","Casa Verde"],["Priya","Pho 88"],["Tom","Pho 88"],["Tom","Green Bowl"]];
const row=(i,c=GREY,fill=BG)=><g key={i+c}><rect x={330} y={76+i*22} width={150} height={22} fill={fill} stroke={c}/><rect x={480} y={76+i*22} width={150} height={22} fill={fill} stroke={c}/><T x={340} y={91+i*22} t={R[i][0]}/><T x={490} y={91+i*22} t={R[i][1]}/></g>;
const E=[["pr","cv"],["tm","cv"],["pr","ph"],["tm","ph"],["tm","gb"]];
const s1=<g>{E.map(([a,b])=>edge(a,b))}{Object.keys(N).map(k=>node(k))}<T x={110} y={234} t="each arrow: ordered from" a="middle"/></g>;
const s2=<g><T x={330} y={46} t="ordered_from" b/><rect x={330} y={54} width={150} height={22} fill={HEAD} stroke={GREY}/><rect x={480} y={54} width={150} height={22} fill={HEAD} stroke={GREY}/><T x={340} y={69} t="customer_id"/><T x={490} y={69} t="restaurant_id"/>{R.map((_,i)=>row(i))}</g>;
const s3=<g>{edge("pr","cv",BLUE)}{edge("tm","cv",BLUE)}{node("cv",BLUE,LB)}{row(0,BLUE,LB)}{row(1,BLUE,LB)}<T x={330} y={204} t="hop 1: index on restaurant_id → Priya, Tom" c={BLUE}/></g>;
const s4=<g>{edge("pr","ph",BLUE)}{edge("tm","ph",BLUE)}{edge("tm","gb",BLUE)}{node("ph",BLUE,LB)}{row(2,BLUE,LB)}{row(3,BLUE,LB)}{row(4,BLUE,LB)}<T x={330} y={220} t="hop 2: index on customer_id → Pho 88 twice" c={BLUE}/><T x={330} y={236} t="only walks many hops deep need a graph database"/></g>;
const caps=[["1 · customers and the restaurants they order from, as a graph",INK],["2 · the same links as an ordinary table of edges",INK],["3 · hop 1: who ordered from Casa Verde? one index lookup",BLUE],["4 · hop 2: what else do they order? a second lookup; Pho 88 comes first",BLUE]];
return <Fig still={still} h={246} id={`dgt${uid}`} M={M} caps={caps} title="Customers who order from Casa Verde also order from… as a graph and as a table. Priya and Tom both order from Casa Verde; Priya also orders from Pho 88, and Tom from Pho 88 and Green Bowl. As a table, ordered_from has a customer_id and a restaurant_id, one row per link. With an index on each column, the first hop (who ordered from Casa Verde: Priya and Tom) is one lookup, and the second (their other restaurants: Pho 88 twice, Green Bowl once) is another. Only walks many hops deep need a graph database."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// Relationships and constraints, FIG 1: one-to-many, many-to-many through a table, one-to-one.
function RelationsFig({still,uid=""}){const M=`dr${uid}`;
const s1=<g><T x={10} y={74} t="one-to-many" b/><Bx x={120} y={50} w={150} h={40} t="Casa Verde" s="restaurant 42"/><Bx x={330} y={50} w={140} h={40} t="dish 9 · Margherita" s="restaurant_id = 42" c={BLUE} fill={LB}/><Bx x={490} y={50} w={140} h={40} t="dish 14 · Tiramisu" s="restaurant_id = 42" c={BLUE} fill={LB}/><Ar x1={328} y1={70} x2={272} y2={70} m={M} c={BLUE}/><path d="M560 50V42H230V48" fill="none" stroke={BLUE} markerEnd={`url(#${M})`}/></g>;
const s2=<g><T x={10} y={150} t="many-to-many" b/><Bx x={120} y={116} w={120} h={34} t="order 9101"/><Bx x={120} y={174} w={120} h={26} t="order 9102"/><Bx x={530} y={116} w={100} h={26} t="dish 9"/><Bx x={530} y={148} w={100} h={26} t="dish 14"/></g>;
const it=(y,t)=><Bx x={290} y={y} w={200} h={26} t={t} c={BLUE} fill={LB}/>;
const s3=<g><T x={390} y={110} t="order_items" a="middle" c={BLUE}/>{it(116,"9101 · dish 9 · qty 2")}{it(146,"9101 · dish 14 · qty 1")}{it(176,"9102 · dish 9 · qty 1")}
<Ar x1={288} y1={129} x2={242} y2={129} m={M} c={BLUE}/><Ar x1={288} y1={153} x2={242} y2={140} m={M} c={BLUE}/><Ar x1={288} y1={189} x2={242} y2={187} m={M} c={BLUE}/><Ar x1={492} y1={129} x2={528} y2={129} m={M} c={BLUE}/><Ar x1={492} y1={159} x2={528} y2={161} m={M} c={BLUE}/><Ar x1={492} y1={186} x2={528} y2={138} m={M} c={BLUE}/></g>;
const s4=<g><T x={10} y={244} t="one-to-one" b/><Bx x={120} y={222} w={120} h={34} t="order 9101"/><Bx x={330} y={222} w={220} h={34} t="delivery · rider 12" s="order_id = 9101, also its key"/><Ar x1={328} y1={239} x2={242} y2={239} m={M}/><T x={120} y={276} t="kept apart: Dispatch writes it later, and pickups have none"/></g>;
const caps=[["1 · one-to-many: each dish holds its restaurant's id",BLUE],["2 · many-to-many: an order has many dishes; a dish is in many orders",INK],["3 · that needs a table of its own: one order_items row per order and dish",BLUE],["4 · one-to-one is rare: deliveries stay apart because another service writes them",INK]];
return <Fig still={still} h={284} id={`drt${uid}`} M={M} caps={caps} title="Three kinds of relationship. One-to-many: Casa Verde's dishes, 9 (Margherita) and 14 (Tiramisu), each hold restaurant_id 42, so the key sits on the many side. Many-to-many: order 9101 has dishes 9 and 14, and dish 9 is also in order 9102, so a table of its own, order_items, holds one row per order and dish with the quantity. One-to-one: the delivery of order 9101, by rider 12, is keyed by order_id; it is kept apart from orders because the Dispatch service writes it later, and pickup orders have none."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// Relationships and constraints, FIG 2: constraints refuse bad writes.
function ConstraintsFig({still,uid=""}){const M=`dn${uid}`;
const row=(y,w,from,r,why,ok)=><g><Bx x={10} y={y} w={330} h={40} t={w} s={from}/><Ar x1={342} y1={y+20} x2={396} y2={y+20} m={M} c={ok?BLUE:RED}/><Bx x={400} y={y} w={230} h={40} t={r} s={why} c={ok?BLUE:RED} fill={ok?LB:LR}/>{ok?<OK x={414} y={y+16}/>:<X x={414} y={y+14}/>}</g>;
const s1=row(44,"INSERT order, restaurant_id = 999","from the Orders service","rejected: foreign key","there is no restaurant 999");
const s2=row(94,"INSERT payment, provider_ref = pay_8Kq2…","the provider's notice, arriving twice","rejected: UNIQUE","that payment is already recorded");
const s3=row(144,"UPDATE dish 9, price_cents = -1090","an admin tool with a bug","rejected: CHECK > 0","a price must be above zero");
const s4=row(194,"INSERT order 9101, restaurant_id = 42","from the Orders service","accepted","every rule holds",1);
const caps=[["1 · foreign key: no order for a restaurant that doesn't exist",RED],["2 · UNIQUE: one payment per provider reference, even when the notice comes twice",RED],["3 · CHECK: a price below zero is refused, whichever service sent it",RED],["4 · a write that keeps every rule goes through as normal",BLUE]];
return <Fig still={still} h={244} id={`dnt${uid}`} M={M} caps={caps} title="Constraints reject bad writes at the database. An order for restaurant 999, which doesn't exist, fails the foreign key. The payment provider's notice for the same payment arriving a second time fails the unique constraint on the provider reference. An admin tool setting dish 9's price to minus 1090 cents fails the check that prices are above zero. Order 9101 for restaurant 42, which keeps every rule, is accepted."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// Indexes follow the endpoints, FIG 1: each endpoint's query names its index.
function EndpointIndexFig({still,uid=""}){const M=`de${uid}`;
const row=(y,e,q,ix,on)=><g><T x={10} y={y+14} t={e} b/>{[].concat(q).map((x,i)=><T key={i} x={10} y={y+29+i*12} t={x}/>)}<Ar x1={340} y1={y+19} x2={436} y2={y+19} m={M} c={BLUE}/><Bx x={440} y={y} w={190} h={38} t={ix} s={on} c={BLUE} fill={LB}/></g>;
const s1=row(46,"GET /v1/customers/77/orders","WHERE customer_id = 77 ORDER BY created_at DESC","(customer_id, created_at)","on orders");
const s2=row(96,"GET /v1/restaurants/42/orders?status=live",["WHERE restaurant_id = 42","AND status IN ('placed', 'cooking', 'ready')"],"(restaurant_id, status)","on orders");
const s3=row(146,"GET /v1/restaurants/42/menu","WHERE restaurant_id = 42","(restaurant_id)","on dishes");
const K=[["76","Dec 2"],["77","Nov 28"],["77","Dec 1"],["77","Dec 4"],["78","Dec 3"],["79","Dec 4"]];
const s4=<g><T x={10} y={210} t="inside (customer_id, created_at), in order:" b/>{K.map(([u,d],i)=>{const on=u==="77";return <Bx key={i} x={10+i*103} y={218} w={99} h={30} t={`${u} · ${d}`} c={on?BLUE:GREY} fill={on?LB:BG}/>})}<Ar x1={414} y1={258} x2={116} y2={258} m={M} c={BLUE}/><T x={116} y={274} t="Priya's orders: one range, read backwards, newest first" c={BLUE}/></g>;
const caps=[["1 · order history filters by customer and sorts by time: one index does both",BLUE],["2 · Casa Verde's live orders (placed, cooking or ready): by restaurant, then status",BLUE],["3 · the menu page: dishes by restaurant",BLUE],["4 · inside the index, Priya's orders sit together; read backwards, newest first",BLUE]];
return <Fig still={still} h={282} id={`det${uid}`} M={M} caps={caps} title="From each endpoint to the index it needs. GET /v1/customers/77/orders filters by customer_id and sorts by created_at, so it needs an index on orders over customer_id then created_at. Casa Verde's live orders filter by restaurant_id and a status of placed, cooking or ready, so an index on orders over restaurant_id then status. The menu reads dishes by restaurant_id. Inside the first index, Priya's orders (customer 77: 28 November, 1 December, 4 December) sit next to each other in time order, so the query reads one range backwards, newest first, and stops."
base={null} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// Each fact once, FIG 1: a rename, normalised and denormalised.
function AnomalyFig({still,uid=""}){
const L=(y,t,c=GREY,fill=BG)=><Bx x={10} y={y} w={290} h={y===66?30:24} t={t} c={c} fill={fill}/>;
const Rr=(i,t,c=GREY,fill=BG)=><Bx key={i+c} x={340} y={66+i*30} w={290} h={24} t={t} c={c} fill={fill}/>;
const ids=["9101","9102","9103","9104"];
const base=<g><T x={10} y={54} t="normalised: the name is stored once" b/><T x={340} y={54} t="denormalised: copied into every order" b/>{L(66,"restaurant 42 · Casa Verde")}{["9101","9102","9103"].map((o,i)=><g key={o}>{L(106+i*28,`order ${o} → restaurant 42`)}</g>)}{ids.map((o,i)=>Rr(i,`order ${o} · Casa Verde`))}</g>;
const s1=<g>{L(66,"restaurant 42 · Casa Verde Pizzeria",BLUE,LB)}<T x={10} y={210} t="one row updated; every order shows it" c={BLUE}/></g>;
const s2=<g>{[0,1,2].map(i=>Rr(i,`order ${ids[i]} · Casa Verde Pizzeria`,BLUE,LB))}<T x={340} y={196} t="every copy must change: 4 rows here," c={INK}/><T x={340} y={210} t="tens of thousands in real life" c={INK}/></g>;
const s3=<g>{Rr(3,"order 9104 · Casa Verde",RED,LR)}<T x={340} y={228} t="one missed: two names for one restaurant" c={RED}/></g>;
const s4=<g><rect x={7} y={63} width={296} height={36} fill="none" stroke={BLUE} strokeWidth="2"/><T x={10} y={228} t="one fact, one place: nothing to miss" c={BLUE}/></g>;
const caps=[["1 · normalised: Casa Verde renames itself, and one row changes",BLUE],["2 · denormalised: every order carrying the old name has to change too",INK],["3 · miss one, and the same restaurant now has two names",RED],["4 · so store each fact once, and copy it only where a read needs it",BLUE]];
return <Fig still={still} h={240} id={`dat${uid}`} caps={caps} title="A rename, normalised and denormalised. Normalised, restaurant 42's name is stored once in restaurants, and orders refer to it by id; renaming Casa Verde to Casa Verde Pizzeria changes one row and every order shows the new name. Denormalised, the name is copied into every order, so every copy must change; three are updated but order 9104 is missed and still says Casa Verde, so the same restaurant now has two names. Store each fact once, and copy it only where a read needs it."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// Each fact once, FIG 2: pay when reading, or when writing. Casa Verde's page shows its average rating and is
// opened 2,000 times a minute; working it out on each view reads all 6,000 reviews every time.
function ModelCopyFig({still,uid=""}){const M=`mc${uid}`;
const top=<g><text x="10" y="50" className="fk">WORK IT OUT ON EVERY VIEW</text><Bx x={10} y={62} w={150} h={40} t="Casa Verde's page" s="2,000 views a minute"/><Ar x1={162} y1={82} x2={296} y2={82} m={M}/><Bx x={300} y={62} w={180} h={40} t="reviews" s="6,000 rows for restaurant 42"/></g>;
const s2=<g><text x="229" y="74" textAnchor="middle" className="fl" style={{fill:RED}}>average, every time</text><text x="496" y="78" className="fl" style={{fill:RED}}>12 million rows</text><text x="496" y="94" className="fl" style={{fill:RED}}>read a minute</text>{!still&&[0,1,2].map(i=><Dot key={i} x1={164} x2={294} y={82} t0={.27+i*.07} t1={.33+i*.07} dur={D}/>)}</g>;
const s3=<g><text x="10" y="150" className="fk">KEEP THE ANSWER ON THE RESTAURANT ROW</text><Bx x={10} y={162} w={150} h={40} t="Casa Verde's page" s="2,000 views a minute"/><Ar x1={162} y1={182} x2={296} y2={182} m={M} c={BLUE}/><text x="229" y="174" textAnchor="middle" className="fl" style={{fill:BLUE}}>read 1 row</text>
<Bx x={300} y={162} w={180} h={40} t="restaurants · id 42" s="rating 4.6 · 6,000 reviews" c={BLUE} fill={LB}/><text x="496" y="178" className="fl" style={{fill:BLUE}}>2,000 rows read</text><text x="496" y="194" className="fl" style={{fill:BLUE}}>a minute</text>{!still&&<Dot x1={164} x2={294} y={182} t0={.53} t1={.6} dur={D}/>}</g>;
const s4=<g><Bx x={10} y={222} w={150} h={40} t="Reviews service" s="a new review"/><Ar x1={162} y1={236} x2={330} y2={205} m={M}/><text x="172" y="262" className="fl">adds the review and updates the rating, together</text><text x="496" y="238" className="fl" style={{fill:BLUE}}>+1 update</text><text x="496" y="254" className="fl" style={{fill:BLUE}}>per review</text>{!still&&<Dot x1={164} x2={326} y={236} y2={206} t0={.78} t1={.86} dur={D}/>}</g>;
const caps=[["1 · Casa Verde's page shows its average rating; it is opened 2,000 times a minute",INK],["2 · working it out on each view reads all 6,000 reviews, every single time",RED],["3 · keep the rating on the restaurant's row instead: each view reads one row",BLUE],["4 · each new review updates that row in the same transaction: a little more work per write",BLUE]];
return <Fig still={still} h={270} id={`mct${uid}`} M={M} caps={caps} title="Two ways to show Casa Verde's average rating on a page opened 2,000 times a minute. Working it out on every view averages all 6,000 of its reviews each time: 12 million rows read a minute. Keeping the rating on the restaurant's own row means each view reads one row, 2,000 rows a minute. The price is paid on writes: each new review is added and the restaurant's rating updated in the same transaction."
base={top} g={[null,s2,s3,s4]} last={<g>{s2}{s3}{s4}</g>}/>}

// When one database isn't enough, FIG 1: the first split is by region.
function RegionsFig({still,uid=""}){const M=`dz${uid}`;
const reg=(x,t,sub)=><g key={t}><rect x={x} y={44} width={196} height={132} rx={9} fill={BG} stroke={GREY}/><T x={x+10} y={62} t={t} b/><T x={x+10} y={76} t={sub}/></g>;
const item=(x,y,t,on)=><Bx key={t+(on?1:0)} x={x+8} y={y} w={180} h={22} t={t} c={on?BLUE:GREY} fill={on?LB:BG}/>;
const base=<g>{reg(10,"Virginia","serves New York and the US")}{reg(222,"Frankfurt","serves London and Paris")}{reg(434,"Mumbai","serves Mumbai, Bengaluru")}
{item(10,86,"Casa Verde + its orders")}{item(10,114,"Priya's account")}{item(10,142,"Priya's order history")}{item(222,86,"London restaurants + orders")}{item(434,86,"Mumbai restaurants + orders")}
<Ar x1={300} y1={192} x2={112} y2={192} m={M}/><Ar x1={112} y1={192} x2={300} y2={192} m={M}/><T x={206} y={208} t="about 80 ms a round trip" a="middle"/></g>;
const s1=<g>{item(10,86,"Casa Verde + its orders",1)}{item(222,86,"London restaurants + orders",1)}{item(434,86,"Mumbai restaurants + orders",1)}</g>;
const s2=<g><Bx x={440} y={222} w={180} h={34} t="Priya, in London" s="orders from Bramble"/><Ar x1={500} y1={220} x2={380} y2={140} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={500} x2={382} y={220} y2={142} t0={.27} t1={.37} dur={D}/>}{item(222,114,"order 9230 · Bramble",1)}</g>;
const s3=<g><T x={10} y={238} t="tracking reads Frankfurt, a few ms from London;" c={BLUE}/><T x={10} y={252} t="nothing on the busy path crosses the Atlantic" c={BLUE}/></g>;
const s4=<g><path d="M230 125 C 210 125, 214 153, 200 153" fill="none" stroke={BLUE} strokeDasharray="4 3" markerEnd={`url(#${M})`}/>{item(10,142,"Priya's order history",1)}<T x={10} y={272} t="afterwards, a copy for her history; nobody waits for it" c={BLUE}/></g>;
const caps=[["1 · each region holds the orders of the restaurants it serves",BLUE],["2 · Priya, on a trip to London, orders from a London restaurant: it lives in Frankfurt",BLUE],["3 · the busy reads stay near the restaurant, rider and customer",BLUE],["4 · only a copy for her history crosses the Atlantic, afterwards",BLUE]];
return <Fig still={still} h={282} id={`dzt${uid}`} M={M} caps={caps} title="Uber Eats' data is split first by region. Virginia, serving New York and the US, holds Casa Verde and its orders, Priya's account and her order history. Frankfurt, serving London and Paris, holds the London restaurants and their orders; Mumbai, serving Mumbai and Bengaluru, holds its own. A round trip between Virginia and Frankfurt is about 80 ms. On a trip to London, Priya orders from Bramble, a London restaurant: order 9230 lives in Frankfurt, and her app tracks it there, a few milliseconds away. Afterwards a copy goes to Virginia for her history; nobody waits for it."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// When one database isn't enough, FIG 2: Virginia's orders sharded by restaurant_id.
function ShardKeyFig({still,uid=""}){const M=`dy${uid}`;
const S=[["shard 1","restaurants 42, 17",46],["shard 2","restaurants 8, 63",120],["shard 3","restaurants 91, 5",194]];
const sh=([t,s,y],c=GREY,fill=BG)=><g key={t+c}><rect x={420} y={y} width={210} height={62} rx={7} fill={fill} stroke={c}/><T x={430} y={y+17} t={t} b/><T x={430} y={y+32} t={s}/></g>;
const base=<g><Bx x={10} y={126} w={150} h={44} t="API server" s="Virginia"/><T x={200} y={58} t="shard = hash(restaurant_id)" c={BLUE}/>{S.map(s=>sh(s))}</g>;
const s1=<g><T x={10} y={100} t="Casa Verde's live orders" c={BLUE}/><Ar x1={162} y1={136} x2={416} y2={78} m={M} c={BLUE} w={2}/>{!still&&<Dot x1={162} x2={414} y={136} y2={78} t0={.05} t1={.17} dur={D}/>}{sh(S[0],BLUE,LB)}</g>;
const s2=<g><T x={430} y={93} t="order 9101 · 2 items · payment" c={BLUE}/><T x={10} y={212} t="order, items, payments all carry" c={BLUE}/><T x={10} y={226} t="restaurant_id: one transaction, one shard" c={BLUE}/></g>;
const s3=<g><T x={10} y={250} t="every order in the last hour?" c={RED}/>{S.map(([,,y])=><Ar key={y} x1={162} y1={156} x2={416} y2={y+40} m={M} c={RED}/>)}</g>;
const s4=<g><T x={10} y={268} t="no shard key: every shard asked, answers merged" c={RED}/></g>;
const caps=[["1 · sharded by restaurant: Casa Verde's live orders are on one shard",BLUE],["2 · the order, its items and its payments each carry restaurant_id: one transaction, one shard",BLUE],["3 · a query without the shard key has to ask every shard",RED],["4 · fine for rare reports; a busy query like that needs its own copy",RED]];
return <Fig still={still} h={278} id={`dyt${uid}`} M={M} caps={caps} title="Virginia's orders split across three shards by a hash of restaurant_id: restaurants 42 and 17 on shard 1, 8 and 63 on shard 2, 91 and 5 on shard 3. Casa Verde's live orders name restaurant 42, so one shard answers. Order 9101, its two items and its payment each carry restaurant id 42 in their own columns and keys, so placing the order is one transaction on one shard. A query without the shard key, such as every order in the last hour, has to ask every shard and merge the answers."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

// When one database isn't enough, FIG 3: a query across shards, and a copy keyed the other way.
function CrossShardFig({still,uid=""}){const M=`ds${uid}`;
const S=[["shard 1",44,["9101 · rest 42 · cust 77","9107 · rest 42 · cust 12"]],["shard 2",112,["8810 · rest 63 · cust 77","8815 · rest 63 · cust 30"]],["shard 3",180,["7702 · rest 91 · cust 77","7710 · rest 91 · cust 5"]]];
const shard=([t,y,r],c=GREY,fill=BG)=><g key={t+c}><rect x={230} y={y} width={180} height={58} fill={fill} stroke={c}/><T x={240} y={y+16} t={t} b/>{r.map((l,i)=><T key={i} x={240} y={y+32+i*14} t={l}/>)}</g>;
const mark=(y,c)=><rect key={y+c} x={236} y={y+22} width={168} height={14} fill="none" stroke={c} strokeWidth="1.5"/>;
const base=<g><Bx x={10} y={110} w={130} h={44} t="Priya's app" s="past orders"/>{S.map(s=>shard(s))}</g>;
const fan=<g>{S.map(([,y])=><Ar key={y} x1={142} y1={132} x2={226} y2={y+28} m={M} c={RED}/>)}{S.map(([,y])=>mark(y,RED))}<T x={10} y={172} t="customer 77 is on" c={RED}/><T x={10} y={186} t="every shard" c={RED}/></g>;
const s1=fan,s2=<g>{fan}<T x={10} y={206} t="ask all, wait for" c={RED}/><T x={10} y={220} t="the slowest, merge" c={RED}/></g>;
const s3=<g><rect x={460} y={92} width={170} height={74} fill={LB} stroke={BLUE}/><T x={470} y={108} t="orders_by_customer" b/><T x={470} y={124} t="77 · 9101 · Dec 4"/><T x={470} y={138} t="77 · 8810 · Nov 30"/><T x={470} y={152} t="77 · 7702 · Nov 21"/>{S.map(([,y])=><Ar key={y} x1={412} y1={y+29} x2={456} y2={128} m={M} c={BLUE} dash/>)}<T x={460} y={84} t="filled from the change stream" c={BLUE}/></g>;
const s4=<g><path d="M75 156 V252 H545 V170" fill="none" stroke={BLUE} strokeWidth="2" markerEnd={`url(#${M})`}/><T x={10} y={274} t="the history screen reads one place, a few seconds behind;" c={BLUE}/><T x={10} y={288} t="the tracking screen reads the order itself" c={BLUE}/></g>;
const caps=[["1 · sharded by restaurant, Priya's orders are spread over every shard",RED],["2 · her history would ask them all, wait for the slowest, and merge",RED],["3 · so keep a smaller copy keyed by customer, filled from the stream of changes",BLUE],["4 · her history now reads one place, a few seconds behind",BLUE]];
return <Fig still={still} h={296} id={`dsx${uid}`} M={M} caps={caps} title="Orders sharded by restaurant: Priya's orders (customer 77) are on all three shards, 9101 for restaurant 42 on shard 1, 8810 for restaurant 63 on shard 2 and 7702 for restaurant 91 on shard 3. Her order history would have to ask every shard, wait for the slowest and merge the answers. Instead Uber Eats keeps a smaller copy, orders_by_customer, keyed by customer and filled from the stream of changes; the history screen reads it in one place, a few seconds behind, while the tracking screen reads the order itself."
base={base} g={[s1,s2,s3,s4]} only={[0,1]} last={<g>{s3}{s4}</g>}/>}

// When one database isn't enough, FIG 4: a lumpy key makes a hot shard; a hash of many small keys spreads it.
function HotKeyFig({still,uid=""}){
const bar=(x,h,t,c=GREY,fill=BG)=><g key={t+c}><rect x={x} y={216-h} width={52} height={h} rx={4} fill={fill} stroke={c}/><T x={x+26} y={232} t={t} a="middle"/></g>;
const city=[["New York",150],["Chicago",34],["Atlanta",26],["Denver",18]],hash=[["shard 1",58],["shard 2",62],["shard 3",56]];
const base=<g><T x={10} y={52} t="by city" b/><T x={340} y={52} t="by hash(restaurant_id)" b/><line x1={10} y1={216} x2={300} y2={216} stroke={GREY}/><line x1={340} y1={216} x2={630} y2={216} stroke={GREY}/></g>;
const s1=<g>{city.map(([t,h],i)=>bar(14+i*72,h,t))}</g>;
const s2=<g>{bar(14,150,"New York",RED,LR)}<T x={80} y={80} t="most of Virginia's orders:" c={RED}/><T x={80} y={94} t="one shard at its limit," c={RED}/><T x={80} y={108} t="three nearly idle" c={RED}/></g>;
const s3=<g>{hash.map(([t,h],i)=>bar(344+i*96,h,t,BLUE,LB))}</g>;
const s4=<g><T x={340} y={252} t="many small keys spread evenly; one very" c={BLUE}/><T x={340} y={266} t="busy key still needs a cache or a split" c={BLUE}/></g>;
const caps=[["1 · sharded by city, the shards get very different shares",INK],["2 · at dinner, New York's shard is at its limit while the rest idle",RED],["3 · a hash of restaurant_id spreads thousands of restaurants evenly",BLUE],["4 · a single very busy key still lands on one shard: cache it, or split it",BLUE]];
return <Fig still={still} h={276} id={`dht${uid}`} caps={caps} title="Load on each shard. Sharded by city, New York's shard carries most of Virginia's orders and reaches its limit at dinner, while Chicago's, Atlanta's and Denver's sit nearly idle. Sharded by a hash of restaurant_id, thousands of restaurants spread evenly over the three shards. A single very busy key still lands on one shard, so it needs a cache for reads or a split for writes."
base={base} g={[s1,s2,s3,s4]} last={<g>{s1}{s2}{s3}{s4}</g>}/>}

export const FIGS={
"dm-when":{C:WhenFig,ar:640/190,title:()=>"WHAT TO DECIDE, AND WHEN"},
"dm-whiteboard":{C:WhiteboardFig,ar:640/322,title:()=>"THE DATA MODEL ON THE WHITEBOARD"},
"model-shapes":{C:ShapesFig,ar:640/304,title:()=>"ONE ORDER, THREE SHAPES"},
"dm-kv-cache":{C:KvCacheFig,ar:640/296,title:()=>"A KEY-VALUE CACHE IN FRONT OF THE DATABASE"},
"dm-wide":{C:WideFig,ar:640/224,title:()=>"ONE RIDER'S PINGS, IN ONE SORTED PARTITION"},
"dm-graph":{C:GraphFig,ar:640/246,title:()=>"A GRAPH, OR A TABLE OF EDGES"},
"dm-relations":{C:RelationsFig,ar:640/284,title:()=>"ONE-TO-MANY, MANY-TO-MANY, ONE-TO-ONE"},
"dm-constraints":{C:ConstraintsFig,ar:640/244,title:()=>"BAD WRITES, STOPPED AT THE DATABASE"},
"dm-endpoint-index":{C:EndpointIndexFig,ar:640/282,title:()=>"FROM ENDPOINT TO INDEX"},
"dm-anomaly":{C:AnomalyFig,ar:640/240,title:()=>"ONE RENAME: ONE ROW, OR MANY"},
"model-copy":{C:ModelCopyFig,ar:640/270,title:()=>"WORK IT OUT, OR KEEP THE ANSWER"},
"dm-regions":{C:RegionsFig,ar:640/282,title:()=>"THE FIRST SPLIT: REGIONS"},
"dm-shard-key":{C:ShardKeyFig,ar:640/278,title:()=>"ONE SHARD KEY, ONE SHARD"},
"dm-cross-shard":{C:CrossShardFig,ar:640/296,title:()=>"ONE SHARD, OR ALL OF THEM"},
"dm-hot-key":{C:HotKeyFig,ar:640/276,title:()=>"A HOT SHARD, AND AN EVEN ONE"},
};
