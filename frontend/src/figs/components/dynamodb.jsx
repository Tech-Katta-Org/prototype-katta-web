// Components › DynamoDB: the figures of content/articles/components/dynamodb.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why two partitions side by side with one row the same: two copies, each read by its own question
function KeysFig({uid=""}){const M=`dk${uid}`;
// why one helper: both partitions are drawn alike, and only the key and the other orders differ
const part=(x,name,key,rows)=><g><rect x={x} y={74} width={230} height={146} rx="8" fill={BG} stroke={GREY}/><Words x={x+115} y={94} t={name} b/><Words x={x+115} y={110} t={key}/>
{rows.map((t,i)=><Node key={t} x={x+12} y={120+i*32} w={206} h={26} t={t} c={i===1?BLUE:GREY} fill={i===1?LB:BG}/>)}</g>;
return <Art h={230} id={`dkt${uid}`} label="The same order is stored twice: in the table under the customer, Sofia, and in the index under the restaurant and the day. Sofia's newest orders are read from one partition of the table, the restaurant's orders of today from one partition of the index.">
<Mk m={M}/><Node x={20} y={10} w={230} h={36} t="Sofia's newest orders?"/><Ar x1={135} y1={46} x2={135} y2={72} m={M}/>
<Node x={390} y={10} w={230} h={36} t="Mina's orders today?"/><Ar x1={505} y1={46} x2={505} y2={72} m={M}/>
{part(20,"Table","key: customer (Sofia)",["another of Sofia's","this order","another of Sofia's"])}
{part(390,"Index","key: restaurant + day",["someone else's order","this order","someone else's order"])}
<Ar x1={238} y1={165} x2={400} y2={165} m={M} c={BLUE} dash/><Words x={320} y={156} t="copied"/></Art>}

// why one against ten: the same 4,000 writes, and the limit stays with the partition
function HotFig({uid=""}){const M=`dh${uid}`;
return <Art h={232} id={`dht${uid}`} label="Left, 4,000 writes a second reach one item, coupon#FINAL, and its partition accepts only 1,000. Right, ten items, coupon#FINAL#0 to #9, take about 400 writes a second each.">
<Mk m={M}/><line x1={320} y1={10} x2={320} y2={224} stroke={GREY} strokeDasharray="3 3"/>
<Node x={65} y={14} w={180} h={36} t="4,000 writes/s"/><Ar x1={155} y1={50} x2={155} y2={108} m={M} c={RED}/>
<Node x={65} y={110} w={180} h={50} t="coupon#FINAL" s="one item" c={RED} fill={LR}/><Words x={155} y={188} t="its partition accepts 1,000" c={RED}/><Words x={155} y={206} t="3 of 4 get an error" c={RED}/>
<Node x={390} y={14} w={180} h={36} t="4,000 writes/s"/><Ar x1={480} y1={50} x2={480} y2={88} m={M} c={BLUE} dash/>
{Array.from({length:10},(_,i)=>{const x=344+(i%5)*56,y=90+Math.floor(i/5)*48;return <Node key={i} x={x} y={y} w={48} h={40} t={`#${i}`} s="400/s" c={BLUE} fill={LB}/>})}
<Words x={480} y={206} t="coupon#FINAL#0 … #9"/><Words x={480} y={224} t="about 400 each" c={BLUE}/></Art>}

export const FIGS={
"ddb-keys":{C:KeysFig,ar:640/230,title:()=>"ONE ORDER, TWO KEYS"},
"ddb-hot":{C:HotFig,ar:640/232,title:()=>"ONE HOT ITEM, OR TEN"},
};
