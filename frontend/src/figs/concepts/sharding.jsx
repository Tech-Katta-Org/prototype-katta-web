// Concepts › Sharding: the figures of content/articles/concepts/sharding.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,GREY,BLUE,LB}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why four boxes for sixteen shards: the article's number is kept in the last label, and four are enough to show "all" against "one"
const SHARDS=["1","2","3","16"];

// why side by side: the same screen and the same shards, so the only difference seen is the number of arrows
function TwoKeysFig({uid=""}){const M=`sk${uid}`;
const side=(x0,all)=>SHARDS.map((n,i)=>{const x=x0+i*74,hit=all||i===1;return <g key={i}><Node x={x} y={128} w={66} h={44} t={`shard ${n}`} s={hit?(all?"some":"all"):undefined} c={hit?BLUE:GREY} fill={hit?LB:BG}/>{hit&&<Ar x1={x0+(all?78+i*44:144)} y1={84} x2={x+33} y2={126} m={M}/>}</g>});
return <Art h={204} id={`skt${uid}`} label="The kitchen screen asks for restaurant 88's open orders. With orders stored by customer it must ask all 16 shards, because each holds some of them. With a second copy stored by restaurant it asks one shard, which holds them all.">
<Mk m={M}/><line x1={320} y1={12} x2={320} y2={196} stroke={GREY} strokeDasharray="3 3"/>
<Words x={158} y={22} t="stored by customer" b/><Words x={482} y={22} t="copy stored by restaurant" b/>
<Node x={68} y={48} w={180} t="Kitchen screen, no. 88"/><Node x={392} y={48} w={180} t="Kitchen screen, no. 88"/>
{side(14,true)}{side(338,false)}
<Words x={158} y={194} t="asks all 16" c={BLUE}/><Words x={482} y={194} t="asks one" c={BLUE}/></Art>}

// why the map stands alone in the middle: it is the one thing that changes when a server is added
function BucketsFig({uid=""}){const M=`sb${uid}`;
return <Art h={220} id={`sbt${uid}`} label="A customer is hashed into one of 1,024 buckets, and that number never changes. A map says which server holds which bucket. When a seventeenth server is added, about 60 whole buckets move to it and only the map changes.">
<Mk m={M}/>
<Node x={10} y={84} w={84} h={44} t="Customer"/><Ar x1={94} y1={106} x2={142} y2={106} m={M}/><Words x={118} y={99} t="hash"/>
<Node x={144} y={84} w={140} h={44} t="Bucket" s="1 of 1,024"/><Words x={214} y={148} t="never changes"/>
<Ar x1={284} y1={106} x2={326} y2={106} m={M}/>
<Node x={328} y={84} w={120} h={44} t="Map" s="bucket → server" c={BLUE} fill={LB}/><Words x={388} y={148} t="only this changes"/>
<Node x={502} y={20} w={128} h={44} t="Server 1" s="64 buckets"/><Words x={566} y={82} t="⋮"/><Node x={502} y={90} w={128} h={44} t="Server 16" s="64 buckets"/>
<Node x={502} y={164} w={128} h={46} t="Server 17 (new)" s="about 60 move in" c={BLUE} fill={LB}/>
<Ar x1={448} y1={100} x2={500} y2={44} m={M}/><Ar x1={448} y1={108} x2={500} y2={112} m={M}/><Ar x1={448} y1={118} x2={500} y2={184} m={M} c={BLUE} dash/></Art>}

export const FIGS={
"shard-two-keys":{C:TwoKeysFig,ar:640/204,title:()=>"TWO COPIES, TWO SHARD KEYS"},
"shard-buckets":{C:BucketsFig,ar:640/220,title:()=>"A FIXED STEP IN BETWEEN"},
};
