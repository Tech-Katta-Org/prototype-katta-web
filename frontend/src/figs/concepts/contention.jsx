// Concepts › Contention: the figures of content/articles/concepts/contention.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words,Say,Lane,InTurn}from"../quiet.jsx";

// why the same three lanes above and below: the requests and the seat are the same, only the number of steps differs
function GapFig({still,uid=""}){const M=`cg${uid}`,A=80,D=320,B=560;
const steps=[<g><Say x1={D} x2={A} y={70} t="reads: 1 free" m={M}/><Say x1={D} x2={B} y={70} t="reads: 1 free" m={M}/></g>,
<g><Say x1={A} x2={D} y={102} t="books it" m={M}/><Say x1={B} x2={D} y={102} t="books it" m={M} c={RED}/></g>,
<g><Node x={D-90} y={112} w={180} h={28} t="2 bookings, 1 seat" c={RED} fill={LR}/></g>,
<g><Say x1={A} x2={D} y={198} t="UPDATE … free > 0" m={M}/><Say x1={B} x2={D} y={198} t="UPDATE … free > 0" m={M}/></g>,
<g><Say x1={D} x2={A} y={230} t="1 row: booked" m={M} c={BLUE}/><Say x1={D} x2={B} y={230} t="0 rows: gone" m={M}/></g>];
return <Art h={246} id={`cgt${uid}`} label="Above, two requests both read that one seat is free, both write, and there are two bookings for one seat. Below, each sends one conditional statement. The first changes one row and books the seat, the second finds 0 rows.">
<Mk m={M}/><Lane x={A} t="Request 1" y1={238}/><Lane x={D} t="Database" y1={238}/><Lane x={B} t="Request 2" y1={238}/>
<line x1={10} y1={152} x2={630} y2={152} stroke={INK}/><Words x={200} y={170} t="one statement each" b/><Words x={200} y={20} t="read, then write" b/>
<InTurn still={still} steps={steps}/></Art>}

export const FIGS={
"race-gap":{C:GapFig,ar:640/246,title:()=>"TWO REQUESTS, ONE SEAT"},
};
