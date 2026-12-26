// AWS › When DynamoDB: the figure of content/learn-aws/aws-dynamodb.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,GREY,BLUE,LB}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why the same four orders on both sides: the index reads as a copy of the rows, only grouped another way
const BY_CUSTOMER=[["Arjun",["order 12 · Dosa Hut","order 15 · Pizza Co"]],["Meera",["order 13 · Pizza Co","order 14 · Dosa Hut"]]];
const BY_RESTAURANT=[["Dosa Hut",["order 12 · Arjun","order 14 · Meera"]],["Pizza Co",["order 13 · Meera","order 15 · Arjun"]]];

// why only the first group is blue: one question gets one group, and the other is never touched
const Groups=({x,groups})=>groups.map(([key,rows],i)=>{const y=34+i*78,hit=i===0;
return <g key={key}><rect x={x} y={y} width={164} height={68} rx="7" fill={hit?LB:BG} stroke={hit?BLUE:GREY} strokeWidth={hit?1.5:1}/>
<Words x={x+10} y={y+18} t={key} a="start" b/>
<line x1={x} y1={y+26} x2={x+164} y2={y+26} stroke={GREY}/>
{rows.map((row,n)=><Words key={row} x={x+10} y={y+43+n*17} t={row} a="start"/>)}</g>});

// why the askers stand outside, one on each side: each asks its own copy, by its own key
function KeysFig({uid=""}){const M=`ad${uid}`;
return <Art h={222} id={`adt${uid}`} label="The table groups rows by customer. The app asks for customer Arjun and gets one group. The index is a second copy of the same rows, grouped by restaurant. The kitchen asks there for Dosa Hut.">
<Mk m={M}/>
<Words x={190} y={20} t="Table: by customer" b/><Words x={450} y={20} t="Index: by restaurant" b/>
<Groups x={108} groups={BY_CUSTOMER}/><Groups x={368} groups={BY_RESTAURANT}/>
<Node x={6} y={48} w={66} h={40} t="App"/><Ar x1={72} y1={68} x2={106} y2={68} m={M}/><Words x={6} y={106} t="Arjun?" a="start" c={BLUE}/>
<Node x={568} y={48} w={66} h={40} t="Kitchen"/><Ar x1={568} y1={68} x2={534} y2={68} m={M}/><Words x={634} y={106} t="Dosa Hut?" a="end" c={BLUE}/>
<Ar x1={272} y1={145} x2={366} y2={145} m={M} c={GREY} dash/><Words x={320} y={136} t="copy"/>
<Words x={320} y={212} t="The same rows, kept twice, with another key"/></Art>}

export const FIGS={
"aws-dynamodb-keys":{C:KeysFig,ar:640/222,title:()=>"ONE KEY, ONE GROUP OF ROWS"},
};
