// AWS › ElastiCache or MemoryDB: the figure of content/learn-aws/aws-cache.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why a tall service box: the three numbered steps each get a level arrow of their own. Their words start beside it, so a phone reads them before scrolling
function CacheAsideFig({uid=""}){const M=`ae${uid}`;
return <Art h={250} id={`aet${uid}`} label="The Menu service asks the cache first. The menu is not there, so it reads the database, puts the menu in the cache, and answers.">
<Mk m={M}/>
<Node x={6} y={96} w={56} h={40} t="App"/>
<Ar x1={118} y1={116} x2={64} y2={116} m={M}/><Words x={90} y={108} t="answer"/>
<Node x={118} y={30} w={108} h={182} t="Menu service" c={BLUE} fill={LB}/>
<Ar x1={226} y1={56} x2={488} y2={56} m={M}/><Words x={236} y={48} t="1. got the menu?" a="start"/>
<Ar x1={226} y1={104} x2={488} y2={104} m={M} c={BLUE}/><Words x={236} y={96} t="3. keep this menu" a="start" c={BLUE}/>
<Node x={490} y={34} w={144} h={90} t="Cache" s="not there yet"/>
<Ar x1={226} y1={188} x2={488} y2={188} m={M}/><Words x={236} y={180} t="2. read the menu" a="start"/>
<Node x={490} y={166} w={144} h={44} t="Database"/>
<Words x={634} y={242} t="Next time the cache has it" a="end"/></Art>}

export const FIGS={
"aws-cache-aside":{C:CacheAsideFig,ar:640/250,title:()=>"ASK THE CACHE FIRST"},
};
