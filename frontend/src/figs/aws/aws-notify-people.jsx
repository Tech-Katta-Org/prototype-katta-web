// AWS › Notify people: the figure of content/learn-aws/aws-notify-people.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why one worker in the middle and the channels stacked: one place picks, and the order of the stack is the order of preference
function OneWorkerFig({uid=""}){const M=`anp${uid}`;
return <Art h={240} id={`anpt${uid}`} label="The order service saves the order and puts one message in a queue. One worker reads it and picks the channel: push goes first, email carries the receipt, and a text message goes only to people without the app. If a channel is down, the message waits in the queue.">
<Mk m={M}/>
<Node x={6} y={84} w={112} h={48} t="Order service"/>
<Ar x1={62} y1={132} x2={62} y2={182} m={M}/><Words x={72} y={161} t="saves" a="start"/>
<Node x={6} y={184} w={112} h={44} t="Database" s="the order"/>
<Ar x1={118} y1={108} x2={204} y2={108} m={M}/><Words x={161} y={98} t="one message"/>
<Node x={206} y={84} w={90} h={48} t="Queue"/>
<Ar x1={296} y1={108} x2={336} y2={108} m={M}/>
<Node x={338} y={84} w={130} h={48} t="One worker" s="picks the channel" c={BLUE} fill={LB}/>
<Ar x1={468} y1={96} x2={504} y2={40} m={M}/><Ar x1={468} y1={108} x2={504} y2={108} m={M}/><Ar x1={468} y1={120} x2={504} y2={176} m={M}/>
<Node x={506} y={16} w={128} h={48} t="Push" s="goes first"/>
<Node x={506} y={84} w={128} h={48} t="Email" s="the receipt"/>
<Node x={506} y={152} w={128} h={48} t="Text message" s="only without app"/>
<Words x={320} y={176} t="If a channel is down,"/><Words x={320} y={192} t="the message waits in the queue."/></Art>}

export const FIGS={
"aws-notify-people-one-worker":{C:OneWorkerFig,ar:640/240,title:()=>"ONE WORKER PICKS THE CHANNEL"},
};
