// AWS › How to choose: the figure of content/learn-aws/aws-how-to-choose.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why one row for each zone, with the same three copies: a lost zone is seen as a third of the copies gone, and no more
function ZonesFig({uid=""}){const M=`az${uid}`;
return <Art h={250} id={`azt${uid}`} label="Users send requests to a load balancer, which passes them to Orders in three zones, three copies in each. Zone B is down and gets nothing. The six copies in zones A and C carry dinner.">
<Mk m={M}/>
<Node x={6} y={94} w={52} h={40} t="Users"/><Ar x1={58} y1={114} x2={74} y2={114} m={M}/>
<Node x={76} y={94} w={100} h={40} t="Load balancer" c={BLUE} fill={LB}/>
{["A","B","C"].map((zone,i)=>{const y=8+i*72,down=zone==="B",mid=y+34;
return <g key={zone}>
{/* why no arrow into the dead zone: the load balancer sends nothing there, which is the point of the drawing */}
{!down&&<Ar x1={176} y1={114} x2={216} y2={mid} m={M}/>}
<rect x={218} y={y} width={416} height={68} rx="9" fill={down?LR:"none"} stroke={down?RED:GREY} strokeDasharray="4 3"/>
<Words x={228} y={y+17} t={down?"Zone B is down":`Zone ${zone}`} a="start" b c={down?RED:undefined}/>
{[0,1,2].map(n=><Node key={n} x={228+n*134} y={y+26} w={124} h={34} t="Orders" c={down?RED:GREY} fill={down?LR:undefined} dash={down}/>)}
{down&&<X x={197} y={mid} r={7}/>}</g>})}
<Words x={6} y={244} t="Six copies in A and C carry dinner" a="start" c={BLUE}/></Art>}

export const FIGS={
"aws-how-to-choose-zones":{C:ZonesFig,ar:640/250,title:()=>"THREE ZONES, ONE DOWN"},
};
