// Concepts › API design: the figures of content/articles/concepts/api-design.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why the same columns in all three rows: an order keeps its place on the page, so the shift by one new order is seen
const IDS=["66","65","…","47","46","45","44"],at=i=>170+i*56;
// why one chip helper: the three rows differ only in which orders are marked
const Row=({y,show,look})=><g>{show.map(i=>{const k=look(i);return <Node key={i} x={at(i)} y={y} w={50} h={28} t={IDS[i]} c={k==="red"?RED:k==="blue"?BLUE:GREY} fill={k==="red"?LR:k==="blue"?LB:undefined} dash={k==="off"}/>})}</g>;

// why three rows: before the new order, then the two ways of asking for page 2 after it
function PagesFig({uid=""}){
return <Art h={222} id={`apt${uid}`} label="Page 1 holds 20 orders, ending with order 46. Then order 66 arrives. Counting with offset 20 skips orders 66 to 47, so page 2 starts with order 46 again. A cursor asks for orders older than 46, so page 2 starts with order 45.">
<Words x={10} y={44} t="page 1, newest first" a="start" b/><Row y={26} show={[1,2,3,4]} look={()=>""}/><Words x={460} y={44} t="cursor: 46" a="start" c={BLUE}/>
<Words x={10} y={82} t="then order 66 arrives" a="start"/>
<Words x={10} y={106} t="counting" a="start" b/><Words x={10} y={121} t="offset=20&limit=20" a="start"/><Row y={96} show={[0,1,2,3,4,5,6]} look={i=>i<4?"off":i===4?"red":""}/>
<Words x={at(0)+106} y={140} t="skips 20"/><Words x={at(4)} y={140} t="page 2: 46 again" a="start" c={RED}/>
<Words x={10} y={178} t="cursor" a="start" b/><Words x={10} y={193} t="older than 46" a="start"/><Row y={168} show={[0,1,2,3,4,5,6]} look={i=>i<5?"off":"blue"}/>
<Words x={at(5)} y={212} t="page 2: from 45" a="start" c={BLUE}/></Art>}

export const FIGS={
"api-pages":{C:PagesFig,ar:640/222,title:()=>"A NEW ORDER BETWEEN TWO PAGES"},
};
