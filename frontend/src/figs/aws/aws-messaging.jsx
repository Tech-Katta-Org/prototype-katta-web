// AWS › SQS, SNS, EventBridge or MQ: the figure of content/learn-aws/aws-messaging.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why a queue drawn as slots, filled from the left: how full it is shows without a word, also in the part a phone sees before scrolling
const Queue=({y,n,c=GREY,fill=BG})=><g><rect x={226} y={y} width={244} height={36} rx="7" fill={fill} stroke={c}/>
{Array.from({length:n},(_,i)=><rect key={i} x={238+i*19} y={y+10} width="12" height="16" rx="2" fill={c===RED?RED:BLUE}/>)}</g>;

// why one row for each reader: the four queues stand side by side, so the one long queue is seen against three short ones
function FanOutFig({uid=""}){const M=`af${uid}`,rows=["Restaurant","Dispatch","Notifications","Invoices"];
return <Art h={250} id={`aft${uid}`} label="Orders publishes to one SNS topic. The topic puts a copy in four SQS queues, one each for Restaurant, Dispatch, Notifications and Invoices. Invoices is down, so only its queue is long. The other three queues are short.">
<Mk m={M}/><Words x={348} y={20} t="SQS queues" b/>
<Node x={6} y={110} w={78} h={40} t="Orders" c={BLUE} fill={LB}/><Ar x1={84} y1={130} x2={108} y2={130} m={M}/>
<Node x={110} y={110} w={84} h={40} t="Topic" s="SNS"/>
{rows.map((name,i)=>{const y=34+i*54,down=name==="Invoices";
return <g key={name}><Ar x1={194} y1={130} x2={224} y2={y+18} m={M}/>
<Queue y={y} n={down?12:1} c={down?RED:GREY} fill={down?LR:BG}/>
<Ar x1={470} y1={y+18} x2={498} y2={y+18} m={M} c={down?RED:INK} dash={down}/>
<Node x={500} y={y} w={134} h={36} t={name} s={down?"down":undefined} c={down?RED:GREY} fill={down?LR:BG} dash={down}/>
{down&&<X x={485} y={y+18} r={6}/>}</g>})}
<Words x={6} y={244} t="Invoices is down: only its queue grows" a="start" c={RED}/></Art>}

export const FIGS={
"aws-messaging-fan-out":{C:FanOutFig,ar:640/250,title:()=>"ONE ORDER, FOUR QUEUES"},
};
