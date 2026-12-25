// Concepts › Caching: the figures of content/articles/concepts/caching.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words,Say,Lane,InTurn}from"../quiet.jsx";

// why two stacked sheets: "a copy" is then seen without a word in every box
const Copy=({x,y})=><g stroke={BLUE} fill={LB}><rect x={x+5} y={y} width={14} height={17} rx="2"/><rect x={x} y={y+5} width={14} height={17} rx="2"/></g>;

// why left to right with the database last: it is the way a request travels, and the order in which each place may answer it
function PlacesFig({uid=""}){const M=`cp${uid}`;
const places=[["Phone or","browser"],["CDN"],["App server","memory"],["Shared","cache"],["Database"]];
return <Art h={160} id={`cpt${uid}`} label="Four places for a copy of a menu, in the order a request meets them: the phone or browser, a CDN, the app server's memory and a shared cache. The database, which holds the original, comes last.">
<Mk m={M}/>{places.map((p,i)=>{const x=10+i*129,db=i===4;return <g key={i}><rect x={x} y={36} width={104} height={80} rx="7" fill={BG} stroke={db?INK:GREY}/>
{p.map((t,k)=><Words key={k} x={x+52} y={(p.length>1?54:61)+k*15} t={t} b/>)}
{db?<Words x={x+52} y={102} t="original"/>:<Copy x={x+43} y={85}/>}
{i<4&&<Ar x1={x+104} y1={76} x2={x+127} y2={76} m={M}/>}</g>})}
<Words x={10} y={20} t="a request travels right" a="start"/>
<Ar x1={500} y1={136} x2={14} y2={136} m={M}/><Words x={257} y={153} t="closer to the customer: faster, and harder to correct"/></Art>}

// why animated: the fault is only in the order of the four steps, so they arrive in that order
function RaceFig({still,uid=""}){const M=`cr${uid}`,R=80,C=240,D=410,W=570;
const steps=[<g><Say x1={R} x2={C} y={66} t="get: a miss" m={M}/></g>,
<g><Say x1={D} x2={R} y={96} t="reads $12" tx={325} m={M}/></g>,
<g><Say x1={W} x2={D} y={130} t="saves $14" m={M}/></g>,
<g><Say x1={W} x2={C} y={164} t="deletes key" tx={490} m={M}/></g>,
<g><Say x1={R} x2={C} y={202} t="stores $12" m={M} c={RED}/></g>,
<g><Node x={C-78} y={218} w={156} h={40} t="$12" s="old price stays" c={RED} fill={LR}/></g>];
return <Art h={270} id={`crt${uid}`} label="Four steps in an unlucky order. A reader misses the cache and reads the price, $12, from the database. A writer saves $14 and deletes the key, which is empty. The slow reader then stores $12 in the cache, where the old price stays.">
<Mk m={M}/><Lane x={R} t="Reader" y1={260}/><Lane x={C} t="Cache" y1={212}/><Lane x={D} t="Database" y1={260}/><Lane x={W} t="Writer" y1={260}/>
<Words x={10} y={240} t="time ↓" a="start"/><InTurn still={still} steps={steps}/></Art>}

export const FIGS={
"cache-places":{C:PlacesFig,ar:640/160,title:()=>"FOUR PLACES FOR A COPY"},
"cache-race":{C:RaceFig,ar:640/270,title:()=>"A SLOW READER, AN OLD PRICE"},
};
