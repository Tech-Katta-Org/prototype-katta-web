// AWS › Analytics: the figure of content/learn-aws/aws-analytics.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,X,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why the crossed line: the point is the path that is not taken, and a cross says so without colour
function FilesBesideFig({uid=""}){const M=`aan${uid}`;
return <Art h={260} id={`aant${uid}`} label="Orders go to the live database. At 03:00 a small Glue job copies yesterday's orders as files to S3, one folder a day. People ask Athena, and Athena reads only the files. Nobody asks the live database.">
<Mk m={M}/>
<Node x={6} y={20} w={84} h={48} t="Orders"/>
<Ar x1={90} y1={44} x2={148} y2={44} m={M}/>
<Node x={150} y={20} w={120} h={48} t="Live database"/>
<Ar x1={270} y1={44} x2={368} y2={44} m={M}/><Words x={319} y={34} t="yesterday's"/><Words x={319} y={60} t="orders"/>
<Node x={370} y={20} w={94} h={48} t="Glue job" s="at 03:00"/>
<Ar x1={464} y1={44} x2={508} y2={44} m={M}/>
<Node x={510} y={20} w={124} h={48} t="Files in S3" s="one folder a day" c={BLUE} fill={LB}/>
<Node x={150} y={176} w={120} h={48} t="People"/>
<Ar x1={270} y1={200} x2={368} y2={200} m={M}/><Words x={319} y={190} t="ask"/>
<Node x={370} y={176} w={94} h={48} t="Athena"/>
<Ar x1={464} y1={192} x2={554} y2={70} m={M}/><Words x={524} y={136} t="reads only" a="start"/><Words x={524} y={152} t="the files" a="start"/>
<line x1={210} y1={176} x2={210} y2={70} stroke={INK} strokeDasharray="4 3"/><X x={210} y={122} c={INK} r={7}/>
<Words x={224} y={118} t="Nobody asks the" a="start" b/><Words x={224} y={134} t="live database" a="start" b/></Art>}

export const FIGS={
"aws-analytics-files-beside":{C:FilesBesideFig,ar:640/260,title:()=>"QUESTIONS GO TO THE FILES"},
};
