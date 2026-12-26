// AWS › WAF and Shield: the figure of content/learn-aws/aws-protection.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,INK,RED,GREY,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why two gates side by side inside CloudFront: how far a row gets shows which one stopped it
function LayersFig({uid=""}){const M=`ap${uid}`;
return <Art h={260} id={`apt${uid}`} label="Three things arrive at CloudFront. Shield stops the flood of junk packets. WAF stops the script that tries passwords. Arjun's order passes both and goes on to the load balancer. The direct way from the internet to the load balancer is closed.">
<Mk m={M}/>
<rect x={232} y={24} width={204} height={180} rx="9" fill="none" stroke={GREY} strokeDasharray="4 3"/><Words x={334} y={17} t="CloudFront" b/>
{/* why the gates are drawn before the rows: no arrow crosses their names, each row stops at an edge and starts again after it */}
{[["Shield",250],["WAF",350]].map(([name,x])=><g key={name}><rect x={x} y={34} width={70} height={162} rx="7" fill={LB} stroke={BLUE}/><Words x={x+35} y={50} t={name} b/></g>)}
<Node x={6} y={58} w={116} h={40} t="Junk flood" s="packets" c={RED} fill={LR}/>
<Ar x1={122} y1={78} x2={234} y2={78} m={M} c={RED}/><X x={242} y={78} r={6}/><Words x={177} y={68} t="Shield stops"/>
<Node x={6} y={106} w={116} h={40} t="Script" s="tries passwords" c={RED} fill={LR}/>
<Ar x1={122} y1={126} x2={248} y2={126} m={M} c={RED}/><Words x={177} y={116} t="WAF stops"/>
<Ar x1={320} y1={126} x2={336} y2={126} m={M} c={RED}/><X x={343} y={126} r={6}/>
<Node x={6} y={154} w={116} h={40} t="Arjun" s="his order"/>
<Ar x1={122} y1={174} x2={248} y2={174} m={M}/><Ar x1={320} y1={174} x2={348} y2={174} m={M}/>
<Ar x1={420} y1={174} x2={502} y2={174} m={M}/><Words x={469} y={164} t="order"/>
<Node x={504} y={152} w={130} h={44} t="Load balancer"/>
{/* why the way round is drawn and crossed out: the gates protect nothing if the load balancer can be reached past them */}
<path d="M6 232H569V198" fill="none" stroke={INK} strokeDasharray="4 3"/><X x={470} y={232} r={8}/>
<Words x={260} y={225} t="direct way from the internet"/><Words x={260} y={250} t="closed" b/></Art>}

export const FIGS={
"aws-protection-layers":{C:LayersFig,ar:640/260,title:()=>"WHAT STOPS WHERE"},
};
