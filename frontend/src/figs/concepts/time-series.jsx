// Concepts › Time series: the figures of content/articles/concepts/time-series.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why eight parts for seven days: the eighth is the one being thrown away
function BlocksFig({uid=""}){const M=`tb${uid}`;
return <Art h={172} id={`tbt${uid}`} label="One part of the table per day. Seven days are kept, and the part that is 7 days old is dropped whole. A question about today opens only today's part.">
<Mk m={M}/><Words x={10} y={32} t="one part per day, by age" a="start" b/>
<Node x={486} y={14} w={144} h={34} t="today's question" c={BLUE} fill={LB}/><Ar x1={592} y1={48} x2={592} y2={80} m={M} c={BLUE}/>
{["7 days","6 days","5 days","4 days","3 days","2 days","1 day","today"].map((t,i)=><Node key={t} x={10+i*78} y={82} w={72} h={48} t={t} c={i===0?RED:i===7?BLUE:GREY} fill={i===0?LR:i===7?LB:undefined} dash={i===0}/>)}
<Words x={10} y={152} t="dropped whole" a="start" c={RED}/><Words x={630} y={152} t="only this one is opened" a="end" c={BLUE}/></Art>}

// why longer bars with wider ticks: more time is kept, in fewer rows for each stretch of it
function RollupFig({uid=""}){const M=`tr${uid}`;
const rows=[[34,"every 5 s","7 days",110,4],[96,"1 row a minute","90 days",250,12],[158,"1 row an hour","years",420,30]];
return <Art h={214} id={`trt${uid}`} label="Three levels. Raw numbers, one every 5 seconds, are kept 7 days. Summaries of one row a minute are kept 90 days. Summaries of one row an hour are kept for years: 8,760 rows for a year of one city.">
<Mk m={M}/>{rows.map(([y,name,kept,w,step])=><g key={name}><Words x={10} y={y+15} t={name} a="start" b/>
<rect x={130} y={y} width={w} height={22} rx="4" fill={LB} stroke={BLUE}/>{Array.from({length:Math.floor((w-1)/step)},(_,i)=><line key={i} x1={130+(i+1)*step} y1={y} x2={130+(i+1)*step} y2={y+22} stroke={BLUE}/>)}
<Words x={138+w} y={y+15} t={`kept ${kept}`} a="start"/></g>)}
<Ar x1={160} y1={56} x2={160} y2={94} m={M}/><Words x={170} y={80} t="every minute" a="start"/>
<Ar x1={160} y1={118} x2={160} y2={156} m={M}/><Words x={170} y={142} t="every hour: 60 rows become 1" a="start"/>
<Words x={130} y={204} t="one city, one year of hours: 8,760 rows" a="start"/></Art>}

export const FIGS={
"ts-blocks":{C:BlocksFig,ar:640/172,title:()=>"A DAY IS DROPPED AS ONE"},
"ts-rollup":{C:RollupFig,ar:640/214,title:()=>"LESS DETAIL WITH AGE"},
};
