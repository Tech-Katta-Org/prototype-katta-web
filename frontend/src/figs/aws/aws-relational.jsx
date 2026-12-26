// AWS › RDS, Aurora or DSQL: the figure of content/learn-aws/aws-relational.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why a dashed frame: a zone is a place, not a part, so it must not look like one more box of the system
const Zone=({x,w,t})=><g><rect x={x} y={14} width={w} height={102} rx="10" fill="none" stroke={GREY} strokeDasharray="2 4"/><Words x={x+w/2} y={34} t={t} b/></g>;

// why the standby beside and the read copy below: one is for safety in another zone, the other is for reading, and they must not look alike
function StandbyFig({uid=""}){const M=`ar${uid}`;
return <Art h={250} id={`art${uid}`} label="Orders writes to the database in zone A. Every write is also saved on the standby in zone B, which nobody reads. Reports read from a separate copy.">
<Mk m={M}/>
<Zone x={170} w={182} t="Zone A"/><Zone x={462} w={172} t="Zone B"/>
<Node x={6} y={50} w={86} h={44} t="Orders" c={BLUE} fill={LB}/>
<Ar x1={92} y1={72} x2={184} y2={72} m={M}/><Words x={131} y={64} t="writes"/>
<Node x={186} y={50} w={150} h={44} t="Database" c={BLUE} fill={LB}/>
<Ar x1={336} y1={72} x2={476} y2={72} m={M}/><Words x={407} y={64} t="every write"/>
<Node x={478} y={50} w={140} h={44} t="Standby" s="nobody reads it" dash/>
<Ar x1={261} y1={94} x2={261} y2={168} m={M} c={INK}/><Words x={270} y={144} t="copied a little later" a="start"/>
<Node x={186} y={170} w={150} h={44} t="Read copy"/>
<Ar x1={476} y1={192} x2={338} y2={192} m={M}/><Words x={407} y={184} t="reads"/>
<Node x={478} y={170} w={140} h={44} t="Reports"/>
<Words x={634} y={242} t="Standby: for safety. Read copy: for speed." a="end"/></Art>}

export const FIGS={
"aws-relational-standby":{C:StandbyFig,ar:640/250,title:()=>"A STANDBY AND A READ COPY"},
};
