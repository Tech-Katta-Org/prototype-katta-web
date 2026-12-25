// Components › ZooKeeper: the figures of content/articles/components/zookeeper.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,X,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why before and after side by side: of the two left, only one changes
function ElectionFig({uid=""}){const M=`ze${uid}`;
const col=(x,list)=>list.map(([t,s,k],i)=><g key={t}><Node x={x} y={38+i*66} w={210} h={44} t={t} s={s} c={k==="lead"?BLUE:k==="gone"?RED:GREY} fill={k==="lead"?LB:k==="gone"?LR:undefined} dash={k==="gone"}/>{i>0&&list[i-1][2]!=="gone"&&<Ar x1={x+105} y1={38+i*66} x2={x+105} y2={38+i*66-20} m={M}/>}</g>);
return <Art h={230} id={`zet${uid}`} label="Three entries in line: 17 for server A, which is in charge, 18 for B, which watches 17, and 19 for C, which watches 18. When A is gone, only B is told, and B is in charge. C hears nothing.">
<Mk m={M}/><Words x={125} y={22} t="all three are there" b/><Words x={455} y={22} t="A is gone" b/>
{col(20,[["17 · server A","in charge","lead"],["18 · server B","watches 17"],["19 · server C","watches 18"]])}
<line x1={290} y1={14} x2={290} y2={218} stroke={GREY} strokeDasharray="3 3"/>
{col(350,[["17 · server A","gone","gone"],["18 · server B","told: now in charge","lead"],["19 · server C","hears nothing"]])}
<X x={580} y={60} r={8}/></Art>}

// why five boxes in a row: three of five is counted at a glance
function QuorumFig({uid=""}){const M=`zq${uid}`;
return <Art h={180} id={`zqt${uid}`} label="Five ZooKeeper machines. Two have failed. The other three, the one that leads among them, store the change. Three of five are a majority, so the change counts.">
<Mk m={M}/><Words x={60} y={20} t="a change"/><Ar x1={60} y1={28} x2={60} y2={60} m={M}/>
{[0,1,2,3,4].map(i=>{const down=i>2;return <g key={i}><Node x={10+i*130} y={62} w={100} h={52} t={i===0?"leader":`machine ${i+1}`} s={down?"failed":"stored it"} c={down?RED:BLUE} fill={down?LR:LB} dash={down}/>{down&&<X x={60+i*130} y={46} r={7}/>}</g>})}
<path d="M10 124 V134 H370 V124" fill="none" stroke={BLUE}/><Words x={190} y={156} t="3 of 5: a majority, so it counts" b c={BLUE}/></Art>}

export const FIGS={
"zk-election":{C:ElectionFig,ar:640/230,title:()=>"EACH WATCHES THE ONE IN FRONT"},
"zk-quorum":{C:QuorumFig,ar:640/180,title:()=>"THREE OF FIVE ARE ENOUGH"},
};
