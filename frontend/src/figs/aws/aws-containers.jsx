// AWS › ECS or EKS: the figure of content/learn-aws/aws-containers.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why the replacement stands under the dead copy: it reads as one going and one coming, with the count still three
const COPIES=[["Copy 1"],["Copy 2"],["Copy 3","dead"],["New copy","starting"]];

// why ECS on the left and the load balancer on the right: one keeps the copies, the other only sends them orders
function ThreeCopiesFig({uid=""}){const M=`ak${uid}`;
return <Art h={250} id={`akt${uid}`} label="You ask for 3 copies. ECS counts them. One copy is dead, so ECS starts a new one. The load balancer sends orders only to the healthy copies.">
<Mk m={M}/>
<Node x={6} y={94} w={84} h={44} t="You want" s="3 copies"/><Ar x1={90} y1={116} x2={108} y2={116} m={M}/>
<Node x={110} y={94} w={64} h={44} t="ECS" s="counts" c={BLUE} fill={LB}/>
{COPIES.map(([name,state],i)=>{const y=16+i*56,dead=state==="dead",fresh=state==="starting",to=y+20;
return <g key={name}>
<Ar x1={174} y1={116} x2={220} y2={to} m={M} c={fresh?BLUE:GREY} dash={dead}/>
<Node x={222} y={y} w={104} h={40} t={name} s={state} c={dead?RED:fresh?BLUE:GREY} fill={dead?LR:undefined} dash={dead}/>
{/* why no arrow to the dead or the starting copy: only healthy ones get orders */}
{!state&&<Ar x1={440} y1={116} x2={328} y2={to} m={M} c={INK}/>}
{dead&&<X x={342} y={to} r={6}/>}</g>})}
<Words x={208} y={232} t="starts a new one" a="end" c={BLUE}/>
<Node x={442} y={96} w={112} h={40} t="Load balancer"/>
<Ar x1={620} y1={116} x2={556} y2={116} m={M}/><Words x={590} y={106} t="orders"/>
<Words x={634} y={244} t="Orders go only to healthy copies" a="end"/></Art>}

export const FIGS={
"aws-containers-three-copies":{C:ThreeCopiesFig,ar:640/250,title:()=>"ECS KEEPS THE COUNT"},
};
