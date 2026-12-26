// AWS › Search and vectors: the figure of content/learn-aws/aws-search-vectors.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why the everyday path is solid and the fallback dashed: the two are told apart by the line and its words, not by colour
function CopyBesideFig({uid=""}){const M=`asv${uid}`;
return <Art h={250} id={`asvt${uid}`} label="A dish is saved in RDS. A pipeline writes each change to OpenSearch, a copy. The search box asks OpenSearch and gets dish ids. If OpenSearch stops, the search box shows popular dishes, and orders go on as before.">
<Mk m={M}/>
<Node x={6} y={20} w={82} h={48} t="A dish"/>
<Ar x1={88} y1={44} x2={158} y2={44} m={M}/><Words x={123} y={34} t="saved"/>
<Node x={160} y={20} w={112} h={48} t="RDS" s="the truth" c={BLUE} fill={LB}/>
<Ar x1={272} y1={44} x2={368} y2={44} m={M}/><Words x={320} y={34} t="each change"/>
<Node x={370} y={20} w={90} h={48} t="Pipeline"/>
<Ar x1={460} y1={44} x2={506} y2={44} m={M}/><Words x={483} y={34} t="writes"/>
<Node x={508} y={20} w={126} h={48} t="OpenSearch" s="a copy"/>
{/* why both arrows stand left of centre: each word gets the open side of its own arrow and they cannot run together */}
<Ar x1={530} y1={146} x2={530} y2={70} m={M}/><Words x={522} y={112} t="asks" a="end"/>
<Ar x1={564} y1={68} x2={564} y2={144} m={M}/><Words x={572} y={112} t="dish ids" a="start"/>
<Node x={508} y={146} w={126} h={48} t="Search box"/>
<Ar x1={508} y1={170} x2={274} y2={170} m={M} dash/><Words x={391} y={160} t="if OpenSearch stops"/>
<Node x={132} y={146} w={140} h={48} t="Popular dishes" s="shown instead" dash/>
<Words x={320} y={232} t="Orders go on as before, with or without search." b/></Art>}

export const FIGS={
"aws-search-vectors-copy-beside":{C:CopyBesideFig,ar:640/250,title:()=>"SEARCH READS A COPY"},
};
