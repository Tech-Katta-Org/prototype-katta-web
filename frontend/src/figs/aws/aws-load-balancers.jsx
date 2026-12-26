// AWS › ALB or NLB: the figure of content/learn-aws/aws-load-balancers.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,GREY,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why the path stands on its arrow and the zones inside each group: the rule picks the group, and either zone can serve it
function PathsFig({uid=""}){const M=`al${uid}`,groups=[["/menu","Menu servers",14],["/orders","Orders servers",134]];
return <Art h={240} id={`alt${uid}`} label="The load balancer reads the path of each request. Requests for /menu go to the Menu servers and requests for /orders go to the Orders servers. Each group has servers in zone A and zone B.">
<Mk m={M}/>
<Node x={6} y={98} w={78} h={44} t="Requests"/><Ar x1={84} y1={120} x2={106} y2={120} m={M}/>
<Node x={108} y={98} w={124} h={44} t="Load balancer" s="reads the path" c={BLUE} fill={LB}/>
{groups.map(([path,name,y])=><g key={path}>
<Ar x1={232} y1={120} x2={376} y2={y+46} m={M}/>
<Words x={296} y={y<100?y+60:y+40} t={path} a="end" b/>
<rect x={378} y={y} width={256} height={92} rx="9" fill="none" stroke={GREY}/>
<Words x={506} y={y+20} t={name} b/>
<Node x={390} y={y+34} w={110} h={44} t="Server" s="zone A"/><Node x={512} y={y+34} w={110} h={44} t="Server" s="zone B"/></g>)}</Art>}

export const FIGS={
"aws-alb-paths":{C:PathsFig,ar:640/240,title:()=>"THE PATH PICKS THE GROUP"},
};
