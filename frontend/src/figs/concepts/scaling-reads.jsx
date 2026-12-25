// Concepts › Scaling reads: the figures of content/articles/concepts/scaling-reads.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,GREY,RED,BLUE,LB}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words,Say,Lane,InTurn}from"../quiet.jsx";

// why animated: the old answer is right or wrong only by what reached the replica first
function LagFig({still,uid=""}){const M=`sl${uid}`,S=90,P=330,R=560;
const steps=[<g><Say x1={S} x2={P} y={66} t="saves new address" m={M}/></g>,
<g><Say x1={P} x2={S} y={96} t="saved" m={M}/></g>,
<g><Say x1={S} x2={R} y={134} t="next page: reads her address" tx={210} m={M}/></g>,
<g><Say x1={R} x2={S} y={168} t="old address" tx={210} m={M} c={RED}/></g>,
<g><Say x1={P} x2={R} y={212} t="change arrives, too late" m={M} c={BLUE} dash/></g>];
return <Art h={236} id={`slt${uid}`} label="Sofia saves a new address on the primary database. Her next page reads from a replica that has not received the change yet, so it shows the old address. The change reaches the replica afterwards.">
<Mk m={M}/><Lane x={S} t="Sofia" y1={226}/><Lane x={P} t="Primary" y1={226}/><Lane x={R} t="Replica" y1={226}/><InTurn still={still} steps={steps}/></Art>}

// why a funnel: each layer is narrower because fewer requests are left for it
function LayersFig({uid=""}){const M=`sr${uid}`;
const L=[["CDN",540],["App servers",430],["Cache",320],["Database",210]];
return <Art h={232} id={`srt${uid}`} label="5,000 page views a second go in. They pass a CDN, the app servers and a cache, each answering what it can, and 250 reads a second reach the database.">
<Mk m={M}/><Words x={320} y={20} t="5,000 a second" b/><Ar x1={320} y1={26} x2={320} y2={40} m={M}/>
{L.map(([t,w],i)=>{const y=42+i*50,db=i===3;return <g key={t}><Node x={320-w/2} y={y} w={w} h={db?40:32} t={t} s={db?"250 a second":undefined} c={db?BLUE:GREY} fill={db?LB:BG}/>{!db&&<Ar x1={320} y1={y+32} x2={320} y2={y+48} m={M}/>}</g>})}</Art>}

export const FIGS={
"replica-lag":{C:LagFig,ar:640/236,title:()=>"READ TOO SOON"},
"read-layers":{C:LayersFig,ar:640/232,title:()=>"EACH LAYER TAKES A SHARE"},
};
