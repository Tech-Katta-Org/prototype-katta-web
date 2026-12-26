// AWS › Special databases: the figure of content/learn-aws/aws-special-databases.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why the copy stands straight under RDS and is dashed: truth above, copy below, told apart by place and outline and not by colour alone
function CopyBesideFig({uid=""}){const M=`asd${uid}`;
return <Art h={250} id={`asdt${uid}`} label="An order is written to RDS, which is the truth. The change goes into a queue, and a worker copies it to Neptune, which is a copy. The fraud check reads Neptune. If Neptune stops, orders are still saved and the changes wait in the queue.">
<Mk m={M}/>
<Node x={6} y={20} w={100} h={48} t="Order"/>
<Ar x1={106} y1={44} x2={218} y2={44} m={M}/><Words x={162} y={34} t="1  writes"/>
<Node x={220} y={20} w={130} h={48} t="RDS" s="the truth" c={BLUE} fill={LB}/>
<Ar x1={350} y1={44} x2={498} y2={44} m={M}/><Words x={424} y={34} t="2  the change"/>
<Node x={500} y={20} w={120} h={48} t="Queue" s="SQS"/>
<Ar x1={560} y1={68} x2={560} y2={142} m={M}/>
<Node x={500} y={144} w={120} h={48} t="Worker"/>
<Ar x1={500} y1={168} x2={352} y2={168} m={M}/><Words x={426} y={158} t="3  copies"/>
<Node x={220} y={144} w={130} h={48} t="Neptune" s="a copy" dash/>
{/* why the arrow starts at the fraud check: it is the one that asks */}
<Ar x1={106} y1={168} x2={218} y2={168} m={M}/><Words x={162} y={158} t="4  reads"/>
<Node x={6} y={144} w={100} h={48} t="Fraud check"/>
<Words x={320} y={222} t="If Neptune stops, orders are still saved in RDS." b/><Words x={320} y={240} t="The changes wait in the queue until it is back."/></Art>}

export const FIGS={
"aws-special-databases-copy-beside":{C:CopyBesideFig,ar:640/250,title:()=>"RDS IS THE TRUTH, NEPTUNE IS A COPY"},
};
