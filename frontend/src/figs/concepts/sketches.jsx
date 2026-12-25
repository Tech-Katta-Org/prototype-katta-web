// Concepts › Sketches: the figures of content/articles/concepts/sketches.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why the hash cut in two: its two parts have two different jobs
function HllFig({uid=""}){const M=`sh${uid}`;
return <Art h={204} id={`sht${uid}`} label="The viewer sofia is hashed to bits. The first 14 bits choose one of 16,384 boxes, here box 5,029. The rest starts with 5 zeros, and the box keeps the longest run of zeros it has seen.">
<Mk m={M}/><Node x={10} y={30} w={86} h={46} t="sofia" s="viewer"/><Ar x1={96} y1={53} x2={158} y2={53} m={M}/><Words x={128} y={45} t="hash"/>
<Node x={160} y={30} w={200} h={46} t="01001110100101" s="first 14 bits: which box" c={BLUE} fill={LB}/><Node x={368} y={30} w={200} h={46} t="000001…" s="5 zeros, then a one"/>
<Ar x1={260} y1={76} x2={260} y2={130} m={M} c={BLUE}/><path d="M468 76 V104 H300 V130" fill="none" stroke={INK} markerEnd={`url(#${M})`}/><Words x={480} y={100} t="keep the longer run" a="start"/>
<Node x={10} y={132} w={70} h={46} t="box 0"/><Words x={130} y={160} t="…"/><Node x={210} y={132} w={140} h={46} t="box 5,029" s="longest run: 5" c={BLUE} fill={LB}/><Words x={430} y={160} t="…"/><Node x={520} y={132} w={110} h={46} t="box 16,383"/>
<Words x={320} y={198} t="16,384 boxes"/></Art>}

// why the five values differ a little: each counter is shared with other texts, and only upward
function CmsFig({uid=""}){const M=`sc${uid}`,cols=[2,7,4,9,1],vals=["3.04 M","3.02 M","3.00 M","3.05 M","3.01 M"];
return <Art h={232} id={`sct${uid}`} label="Five rows of 2,718 counters. The word pizza chooses one counter in every row: 3.04, 3.02, 3.00, 3.05 and 3.01 million. The answer is the smallest, 3.00 million.">
<Mk m={M}/><Words x={150} y={20} t="5 rows of 2,718 counters" a="start" b/>
<Node x={10} y={92} w={72} h={36} t="pizza" c={BLUE} fill={LB}/>
{cols.map((hit,r)=><g key={r}><Ar x1={82} y1={110} x2={146} y2={46+r*32} m={M}/>
{Array.from({length:10},(_,i)=>{const on=i===hit,min=on&&r===2;return <g key={i}><rect x={148+i*46} y={34+r*32} width={44} height={24} rx="4" fill={on?LB:BG} stroke={on?BLUE:GREY} strokeWidth={min?2.5:1}/>{on&&<Words x={170+i*46} y={50+r*32} t={vals[r]} b={min}/>}</g>})}
<Words x={622} y={50+r*32} t="…"/></g>)}
<Words x={10} y={218} t="answer: the smallest, 3.00 M" a="start" b c={BLUE}/></Art>}

// why one row of bits between two numbers: both look at the same row, and only one 0 tells them apart
function BloomFig({uid=""}){const M=`sb${uid}`,at=i=>40+i*20;
const seen=[1,4,8,12,17,21,25],other=[2,6,9,14,19,23,26],ones=[...seen,2,6,9,19,23,26,10,15];
return <Art h={226} id={`sbt${uid}`} label="A row of bits. Each number looks at 7 of them. Number A finds 1 in all seven places: probably seen. Number B finds a 0 in one of its places: surely new.">
<Node x={180} y={8} w={280} h={44} t="number A" s="all 7 are 1: probably seen"/><Node x={180} y={174} w={280} h={44} t="number B" s="one is 0: surely new" c={RED} fill={LR}/>
{seen.map((i,k)=><line key={i} x1={200+k*40} y1={52} x2={at(i)+9} y2={98} stroke={GREY}/>)}
{other.map((i,k)=><line key={i} x1={200+k*40} y1={174} x2={at(i)+9} y2={124} stroke={i===14?RED:GREY} strokeWidth={i===14?2:1}/>)}
{Array.from({length:28},(_,i)=>{const one=ones.includes(i),zero=i===14;return <g key={i}><rect x={at(i)} y={99} width={18} height={24} rx="3" fill={zero?LR:one?LB:BG} stroke={zero?RED:one?BLUE:GREY}/><Words x={at(i)+9} y={115} t={one?"1":"0"} c={zero?RED:undefined}/></g>})}</Art>}

export const FIGS={
"sketch-hll":{C:HllFig,ar:640/204,title:()=>"A BOX KEEPS ONE NUMBER"},
"sketch-cms":{C:CmsFig,ar:640/232,title:()=>"FIVE COUNTERS, TAKE THE SMALLEST"},
"sketch-bloom":{C:BloomFig,ar:640/226,title:()=>"SEEN BEFORE, OR SURELY NEW"},
};
