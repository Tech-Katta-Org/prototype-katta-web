// Concepts › Change data capture: the figures of content/articles/concepts/change-capture.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why one row that fans out at the end: a single write, and every other copy is fed from the log
function FlowFig({uid=""}){const M=`cf${uid}`;
const chain=[[10,66,"App"],[102,82,"Database"],[210,62,"Log"],[298,88,"Connector"],[412,66,"Kafka"]];
return <Art h={176} id={`cft${uid}`} label="The app writes once, to the database. The database writes the change into its log. A connector reads the log and passes it to Kafka, from which the search index, the cache and the reports take it.">
<Mk m={M}/>{chain.map(([x,w,t],i)=><g key={t}><Node x={x} y={68} w={w} h={44} t={t} c={t==="Log"?BLUE:GREY} fill={t==="Log"?LB:undefined}/>{i<4&&<Ar x1={x+w} y1={90} x2={chain[i+1][0]-2} y2={90} m={M}/>}</g>)}
<Words x={43} y={132} t="one write"/><Words x={241} y={132} t="every change"/><Words x={241} y={148} t="in order"/>
{["Search index","Cache","Reports"].map((t,i)=><g key={t}><Node x={528} y={16+i*56} w={102} h={36} t={t}/><Ar x1={478} y1={90} x2={526} y2={34+i*56} m={M}/></g>)}</Art>}

// why the log as a strip: "from this position on" is a place on it
function SnapshotFig({uid=""}){const M=`cn${uid}`,P=294;
return <Art h={196} id={`cnt${uid}`} label="The log's old parts are already deleted. The connector notes the position of the log, copies the whole table of 5 million dishes as at this position, and then reads every change after it.">
<Mk m={M}/><Words x={10} y={20} t="the database's log" a="start" b/>
{Array.from({length:13},(_,i)=><rect key={i} x={20+i*46} y={50} width={42} height={24} rx="4" fill={i>5?LB:BG} stroke={i>5?BLUE:GREY} strokeDasharray={i<3?"3 3":undefined}/>)}
<Words x={87} y={96} t="old parts: deleted"/>
<line x1={P} y1={38} x2={P} y2={86} stroke={RED} strokeWidth="2"/><Words x={P} y={32} t="position noted" c={RED}/>
<path d={`M${P} 86 V108 H165 V136`} fill="none" stroke={INK} markerEnd={`url(#${M})`}/>
<path d={`M${P+4} 80 V86 H614 V80 M455 86 V136`} fill="none" stroke={BLUE}/><Ar x1={455} y1={118} x2={455} y2={138} m={M} c={BLUE}/>
<Node x={40} y={140} w={250} h={46} t="1. copy the whole table" s="5 million dishes, at this position"/><Ar x1={290} y1={163} x2={340} y2={163} m={M}/>
<Node x={342} y={140} w={230} h={46} t="2. every change after it" s="read from the log" c={BLUE} fill={LB}/></Art>}

export const FIGS={
"cdc-flow":{C:FlowFig,ar:640/176,title:()=>"ONE WRITE, MANY READERS OF THE LOG"},
"cdc-snapshot":{C:SnapshotFig,ar:640/196,title:()=>"THE FIRST COPY, THEN THE CHANGES"},
};
