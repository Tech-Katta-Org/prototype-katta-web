// Components › Cassandra: the figures of content/articles/components/cassandra.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why the same six nodes twice: with a key some are asked, without one all are
function ModelFig({uid=""}){const M=`cm${uid}`;
// why one helper: the two halves differ only in the question and in the nodes it reaches
const half=(y,q,asked,c,note)=><g><Node x={200} y={y} w={240} h={34} t={q} c={c}/><Words x={450} y={y+21} t={note} a="start" c={c}/>
{[0,1,2,3,4,5].map(i=>{const x=30+i*104,hit=asked.includes(i);return <g key={i}><Node x={x} y={y+70} w={60} h={30} t="node" c={hit?c:GREY} fill={hit?(c===RED?LR:LB):BG}/>{hit&&<Ar x1={245+i*30} y1={y+34} x2={x+30} y2={y+68} m={M} c={c} dash={c===BLUE}/>}</g>})}</g>;
return <Art h={250} id={`cmt${uid}`} label="With the partition key, order 812, the question goes to the three nodes that hold the answer. Without it, as in where was rider Leo yesterday, every node has to search.">
<Mk m={M}/>{half(14,"path of order 812?",[1,2,3],BLUE,"has the key")}
<line x1={10} y1={128} x2={630} y2={128} stroke={GREY} strokeDasharray="3 3"/>
{half(142,"where was Leo yesterday?",[0,1,2,3,4,5],RED,"no key")}</Art>}

// why C in the middle: the copy runs from it, or to it, on both sides without crossing a box
function TombFig({uid=""}){const M=`ct${uid}`;
// why one helper: the two cases differ only in what A and B hold, and so in which way the news runs
const row=(y,marked)=>{const c=marked?BLUE:RED,side=marked?"delete marker":"no row";return <g>
<Node x={20} y={y} w={140} h={46} t="Node A" s={side} c={c}/><Node x={480} y={y} w={140} h={46} t="Node B" s={side} c={c}/>
<Node x={250} y={y} w={140} h={46} t="Node C" s={marked?"learns: gone":"old row"} c={c} fill={marked?LB:LR}/>
{marked?<g><Ar x1={160} y1={y+23} x2={248} y2={y+23} m={M} c={c} dash/><Ar x1={480} y1={y+23} x2={392} y2={y+23} m={M} c={c} dash/></g>
:<g><Ar x1={250} y1={y+23} x2={162} y2={y+23} m={M} c={c}/><Ar x1={390} y1={y+23} x2={478} y2={y+23} m={M} c={c}/></g>}
<Words x={205} y={y+16} t={marked?"deleted":"copy"}/><Words x={435} y={y+16} t={marked?"deleted":"copy"}/></g>};
return <Art h={220} id={`ctt${uid}`} label="Node C was down and missed a delete. With no marker, A and B have nothing and repair copies C's old row back to them. With a delete marker on A and B, C learns that the row is gone.">
<Mk m={M}/><Words x={20} y={20} t="without a marker: the old row comes back" a="start" b/>{row(36,false)}
<line x1={10} y1={108} x2={630} y2={108} stroke={GREY} strokeDasharray="3 3"/>
<Words x={20} y={134} t="with a marker (tombstone): C deletes it too" a="start" b/>{row(152,true)}</Art>}

export const FIGS={
"cass-model":{C:ModelFig,ar:640/250,title:()=>"WITH THE KEY, AND WITHOUT"},
"cass-tombstone":{C:TombFig,ar:640/220,title:()=>"THE DELETE NODE C MISSED"},
};
