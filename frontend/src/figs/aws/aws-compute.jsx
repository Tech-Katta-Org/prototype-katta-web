// AWS › Lambda, containers or servers: the figure of content/learn-aws/aws-compute.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,GREY,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why a grid of small squares: 200 cannot be drawn as boxes, and a crowd beside three boxes reads as "many" at once
const Crowd=({x,y})=><g>{Array.from({length:50},(_,i)=><rect key={i} x={x+(i%10)*13} y={y+Math.floor(i/10)*11} width="9" height="8" rx="2" fill={BLUE}/>)}</g>;

// why two rows of the same shape: who asks, then what runs, so only the life of the copies differs
function TwoKindsFig({uid=""}){const M=`ac${uid}`;
return <Art h={210} id={`act${uid}`} label="Arjun uses Orders, which runs on Fargate as 3 copies that are always on. A new photo starts Lambda, which runs 200 copies for 3 seconds, then none.">
<Mk m={M}/>
<Node x={6} y={30} w={86} h={40} t="Arjun"/><Ar x1={92} y1={50} x2={126} y2={50} m={M}/>
<Words x={130} y={16} t="Orders on Fargate" a="start" b/>
{[0,1,2].map(n=><Node key={n} x={128+n*76} y={32} w={68} h={36} t="Orders" c={BLUE} fill={LB}/>)}
<Words x={130} y={88} t="3 copies, always on" a="start"/>
<line x1={6} y1={104} x2={634} y2={104} stroke={GREY} strokeDasharray="2 4"/>
<Node x={6} y={140} w={86} h={40} t="New photo"/><Ar x1={92} y1={160} x2={126} y2={160} m={M}/>
<Words x={130} y={126} t="Lambda" a="start" b/>
<Crowd x={132} y={134}/>
<Words x={130} y={204} t="200 copies for 3 seconds" a="start"/>
<Ar x1={272} y1={160} x2={348} y2={160} m={M}/><Words x={310} y={152} t="then"/>
<Node x={350} y={138} w={130} h={44} t="none" dash/></Art>}

export const FIGS={
"aws-compute-two-kinds":{C:TwoKindsFig,ar:640/210,title:()=>"ALWAYS ON, OR ONLY WHEN ASKED"},
};
