// Concepts › Scaling writes: the figures of content/articles/concepts/scaling-writes.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,GREY,BLUE,LB}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words,Hill}from"../quiet.jsx";

// why a hill: the spike is short and the work after it long, and the two slopes show that without any arithmetic
function BufferFig({uid=""}){
return <Art h={232} id={`wbt${uid}`} label="The number of ratings waiting in the queue over time. For 10 minutes 3,000 a second come in and 1,000 go out, so 1.2 million are waiting at minute 10. Then 300 a second come in, and the queue is empty 29 minutes later, at minute 39.">
<Hill peak="1,200,000 waiting" top={10} end={39} words={[["3,000/s in","1,000/s out"],["then 300/s in,","1,000/s out"],"empty 29 minutes after the spike"]}/></Art>}

// why stacked boxes: fifty servers are one idea, and the number on the box carries the count
function PreAddFig({uid=""}){const M=`wp${uid}`;
return <Art h={156} id={`wpt${uid}`} label="10,000 votes a second arrive at 50 app servers. Each adds up its own votes in memory and sends one change, plus 200, once a second. The one row changes 50 times a second.">
<Mk m={M}/><Node x={10} y={56} w={130} h={52} t="Votes" s="10,000 a second"/><Ar x1={140} y1={82} x2={198} y2={82} m={M}/>
{[12,6].map(d=><rect key={d} x={200+d} y={46-d} width={180} height={72} rx="7" fill={BG} stroke={GREY}/>)}
<Node x={200} y={46} w={180} h={72} t="50 app servers" s="count in memory"/>
<Words x={440} y={56} t="each: “+200”"/><Words x={440} y={72} t="once a second"/><Ar x1={392} y1={82} x2={488} y2={82} m={M} c={BLUE} dash/>
<Node x={490} y={56} w={140} h={52} t="One row" s="50 changes/s" c={BLUE} fill={LB}/><Words x={290} y={144} t="10,000 ÷ 50 = 200 votes a server, a second"/></Art>}

export const FIGS={
"write-buffer":{C:BufferFig,ar:640/232,title:()=>"A SPIKE WAITS IN A QUEUE"},
"pre-add":{C:PreAddFig,ar:640/156,title:()=>"ADD UP BEFORE YOU WRITE"},
};
