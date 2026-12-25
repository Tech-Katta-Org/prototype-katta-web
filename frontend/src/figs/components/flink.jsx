// Components › Flink: the figures of content/articles/components/flink.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why seconds to units in one place: the 5 s gap between the newest click and the mark must be to scale
const at=s=>40+s*8;
// why the late click is hollow: at this moment it has not arrived
function WindowFig({uid=""}){
return <Art h={214} id={`fwt${uid}`} label="A time axis with clicks at the times written in them. The newest is 12:01:05, so the mark, 5 seconds behind, is at 12:01:00 and the window 12:00 closes. A click from 12:00:50 that is sent at 12:03 is too late for it.">
<rect x={at(0)} y={66} width={at(60)-at(0)} height={86} rx="6" fill={LB} stroke={BLUE}/><Words x={at(0)+10} y={84} t="window 12:00: closes" a="start" b/>
<line x1={20} y1={152} x2={624} y2={152} stroke={INK}/>
{[6,13,21,32,40,56,65].map(s=><circle key={s} cx={at(s)} cy={136} r="5" fill={BLUE}/>)}
<circle cx={at(50)} cy={136} r="5" fill={BG} stroke={RED} strokeWidth="1.5" strokeDasharray="3 2"/><Words x={at(50)+5} y={108} t="12:00:50, sent at 12:03: late" a="end" c={RED}/>
<line x1={at(60)} y1={40} x2={at(60)} y2={158} stroke={RED} strokeWidth="2"/><Words x={at(60)} y={30} t="mark: 12:01:00" c={RED} b/>
<Words x={624} y={84} t="newest:" a="end"/><Words x={624} y={100} t="12:01:05" a="end" b/>
<Words x={at(0)} y={172} t="12:00:00"/><Words x={at(60)} y={172} t="12:01:00"/>
<path d={`M${at(60)} 180 V188 H${at(65)} V180`} fill="none" stroke={GREY}/><Words x={at(62.5)} y={204} t="5 s"/></Art>}

// why the replay runs under the first try: it covers the same 40 seconds and ends at the same number
function CheckpointFig({uid=""}){const M=`fc${uid}`;
return <Art h={222} id={`fct${uid}`} label="At 12:20:00 the pair is saved: 340 clicks, read up to message 81,000. At 12:20:40 a machine dies with the count at 365. Flink goes back to the pair, reads the 40 seconds again and arrives at 365, not 390.">
<Mk m={M}/><line x1={20} y1={44} x2={620} y2={44} stroke={INK}/>
<circle cx={120} cy={44} r="5" fill={BLUE}/><Words x={120} y={30} t="12:20:00"/><X x={500} y={44} r={7}/><Words x={500} y={30} t="12:20:40" c={RED}/>
<Node x={20} y={66} w={200} h={52} t="ad 7: 340 clicks" s="read up to message 81,000" c={BLUE} fill={LB}/>
<Node x={420} y={66} w={160} h={52} t="count: 365" s="the machine dies" c={RED} fill={LR} dash/>
<Ar x1={420} y1={92} x2={222} y2={92} m={M} c={RED}/><Words x={320} y={84} t="back to the pair" c={RED}/>
<path d="M120 118 V180 H418" fill="none" stroke={BLUE} markerEnd={`url(#${M})`}/><Words x={270} y={172} t="reads the 40 s again" c={BLUE}/>
<Node x={420} y={154} w={160} h={52} t="365 clicks" s="not 390" c={BLUE} fill={LB}/></Art>}

export const FIGS={
"flink-window":{C:WindowFig,ar:640/214,title:()=>"WHEN A MINUTE IS COMPLETE"},
"flink-checkpoint":{C:CheckpointFig,ar:640/222,title:()=>"COUNT AND PLACE, SAVED TOGETHER"},
};
