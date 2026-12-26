// AWS › API Gateway, AppSync or a load balancer: the figure of content/learn-aws/aws-api-entry.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why both rows end in one tall box: two doors, but only one Orders service to build and run
function DoorsFig({uid=""}){const M=`ae${uid}`;
return <Art h={200} id={`aet${uid}`} label="Two doors lead to one Orders service. The phone app goes through the load balancer. A partner goes through API Gateway, which checks the key and the limit, and then reaches the same Orders service.">
<Mk m={M}/>
<Node x={6} y={24} w={110} h={44} t="Phone app"/><Ar x1={116} y1={46} x2={208} y2={46} m={M}/>
<Node x={210} y={24} w={170} h={44} t="Load balancer"/><Ar x1={380} y1={46} x2={478} y2={92} m={M}/>
<Node x={6} y={132} w={110} h={44} t="Partner"/><Ar x1={116} y1={154} x2={208} y2={154} m={M}/>
<Node x={210} y={132} w={170} h={44} t="API Gateway" s="checks key and limit"/><Ar x1={380} y1={154} x2={478} y2={108} m={M}/>
<Node x={480} y={72} w={154} h={56} t="Orders" s="the same service" c={BLUE} fill={LB}/></Art>}

export const FIGS={
"aws-api-entry-doors":{C:DoorsFig,ar:640/200,title:()=>"TWO DOORS, ONE SERVICE"},
};
