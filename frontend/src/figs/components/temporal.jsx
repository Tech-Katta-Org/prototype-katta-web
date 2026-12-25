// Components › Temporal: the figures of content/articles/components/temporal.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words,InTurn}from"../quiet.jsx";

// why the history inside the service and the code below in workers: that split is who remembers and who acts
function ArchFig({uid=""}){const M=`ta${uid}`;
return <Art h={222} id={`tat${uid}`} label="The Temporal service keeps the history of order 9101: the charge and the question to the restaurant succeeded. Workers ask the service for work and run it. Worker A is lost, and nothing that was recorded is lost with it.">
<Mk m={M}/><rect x={150} y={14} width={340} height={98} rx="9" fill={LB} stroke={BLUE} strokeWidth="1.5"/>
<Words x={320} y={36} t="Temporal service" b/><Words x={320} y={53} t="history of order 9101"/>
<Node x={166} y={66} w={146} h={32} t="charge: done"/><Node x={320} y={66} w={156} h={32} t="askRestaurant: done"/>
<Node x={10} y={42} w={90} h={40} t="Your API"/><Ar x1={100} y1={62} x2={148} y2={62} m={M}/><Words x={55} y={100} t="starts orders"/>
<Node x={140} y={160} w={150} h={48} t="Worker A" s="your code" c={RED} fill={LR} dash/><X x={215} y={136} r={8}/><Words x={130} y={188} t="lost" a="end" c={RED}/>
<Node x={350} y={160} w={150} h={48} t="Worker B" s="your code"/><Ar x1={425} y1={160} x2={425} y2={114} m={M}/><Words x={435} y={141} t="asks for work" a="start"/></Art>}

// why animated: the lines are run from the first one down, and only the last is new
function ReplayFig({still,uid=""}){const M=`tp${uid}`;
const rows=[["charge: succeeded","charge","no new charge"],["askRestaurant: succeeded","askRestaurant","saved result"],["signal: answer arrived","condition","goes on at once"],[null,"findRider","really started"]];
const steps=rows.map(([past,line,then],i)=>{const y=40+i*50,c=past?GREY:BLUE;return <g key={line}>{past?<g><Node x={10} y={y} w={210} h={36} t={past}/><Ar x1={220} y1={y+18} x2={298} y2={y+18} m={M}/></g>:<Node x={10} y={y} w={210} h={36} t="no record" dash/>}
<Node x={300} y={y} w={160} h={36} t={line} c={c} fill={past?undefined:LB}/><Words x={478} y={y+22} t={then} a="start" c={past?undefined:BLUE}/></g>});
return <Art h={240} id={`tpt${uid}`} label="Worker B runs order 9101 again from the first line. charge, askRestaurant and the condition are answered from the history, so the card is not charged again. findRider has no record, so it is the next real work.">
<Mk m={M}/><Words x={115} y={24} t="history of order 9101" b/><Words x={380} y={24} t="worker B runs the code" b/><InTurn still={still} steps={steps}/></Art>}

export const FIGS={
"temporal-arch":{C:ArchFig,ar:640/222,title:()=>"WHO REMEMBERS, WHO ACTS"},
"temporal-replay":{C:ReplayFig,ar:640/240,title:()=>"REPLAY ON ANOTHER WORKER"},
};
