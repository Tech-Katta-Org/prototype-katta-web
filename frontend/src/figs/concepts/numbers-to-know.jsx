// Concepts › Numbers to know: the figure of content/articles/concepts/numbers-to-know.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{INK,GREY,BLUE}from"../parts.jsx";import{Art,Words}from"../quiet.jsx";

// why a log scale: the steps differ a million times over, and on a plain line all but the last two would be one dot
const X=ms=>+(40+(Math.log10(ms)+4)*80).toFixed(1);
// the table "Typical times": [from ms, to ms, label lines, label x, label y]. "A few ms at most" is drawn at 3 ms
const STEPS=[
[.0001,.0001,["own memory","0.0001 ms"],10,66],
[.02,.1,["local SSD","0.02 to 0.1 ms"],X(.045),66],
[.5,.5,["another server,","same data centre","0.5 ms"],X(.5),24],
[3,3,["another zone","a few ms"],X(3),66],
[80,80,["New York to London","and back: 80 ms"],490,24],
[200,200,["US East to Mumbai","and back: 200 ms"],572,66],
[1,5,["one row by its key","1 to 5 ms"],X(2.2),178]];

function ScaleFig({uid=""}){const Y=132;
return <Art h={216} id={`nlt${uid}`} label="Typical times on a scale where each mark is ten times the one before, from 0.0001 to 1,000 milliseconds. Own memory 0.0001 ms, local SSD 0.02 to 0.1 ms, another server in the data centre 0.5 ms, one row by its key 1 to 5 ms, another zone a few ms, New York to London and back 80 ms, US East to Mumbai and back 200 ms.">
<line x1={40} y1={Y} x2={600} y2={Y} stroke={INK}/>
{[".0001",".001",".01",".1","1","10","100","1000"].map((v,i)=><g key={v}><line x1={X(+v)} y1={Y-5} x2={X(+v)} y2={Y+5} stroke={INK}/><Words x={X(+v)} y={Y+20} t={["0.0001","0.001","0.01","0.1","1","10","100","1,000 ms"][i]}/></g>)}
{STEPS.map(([a,b,lines,tx,y0],i)=>{const x=X(Math.sqrt(a*b)),up=y0<Y;
return <g key={i}><line x1={X(a)-(a===b?3:0)} y1={Y} x2={X(b)+(a===b?3:0)} y2={Y} stroke={BLUE} strokeWidth="7"/>
<line x1={x} y1={up?Y-8:Y+8} x2={tx===10?x:tx+(up&&y0<40?0:x-tx)} y2={up?y0+lines.length*14-8:164} stroke={GREY}/>
{lines.map((t,k)=><Words key={k} x={tx} y={y0+k*14} t={t} a={i===0?"start":"middle"}/>)}</g>})}</Art>}

export const FIGS={
"latency-scale":{C:ScaleFig,ar:640/216,title:()=>"HOW LONG A STEP TAKES"},
};
