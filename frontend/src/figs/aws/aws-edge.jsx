// AWS › From the user to your Region: the figure of content/learn-aws/aws-edge.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,GREY,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why Route 53 above the road and not on it: it only answers "where?", no photo or order passes through it
function PathFig({uid=""}){const M=`ag${uid}`;
return <Art h={200} id={`agt${uid}`} label="The phone asks Route 53 for the address, then talks to the nearest CloudFront server. Photos are answered there. Orders go on to the load balancer in Mumbai.">
<Mk m={M}/>
<Node x={6} y={104} w={90} h={44} t="Phone" s="in Delhi"/>
<Node x={150} y={14} w={110} h={40} t="Route 53"/><Ar x1={51} y1={104} x2={150} y2={42} m={M}/>
<Words x={6} y={52} t="1. asks for" a="start"/><Words x={6} y={66} t="the address" a="start"/>
<Ar x1={96} y1={126} x2={240} y2={126} m={M} c={BLUE}/><Words x={168} y={118} t="2. photos, orders"/>
<Node x={242} y={104} w={130} h={44} t="CloudFront" s="near the phone" c={BLUE} fill={LB}/>
<Words x={307} y={170} t="Photos are answered here" c={BLUE}/>
<Ar x1={372} y1={126} x2={498} y2={126} m={M} c={GREY}/><Words x={435} y={118} t="3. orders only"/>
<Node x={500} y={104} w={134} h={44} t="Load balancer" s="in Mumbai"/></Art>}

export const FIGS={
"aws-edge-path":{C:PathFig,ar:640/200,title:()=>"ASK, THEN GO NEARBY"},
};
