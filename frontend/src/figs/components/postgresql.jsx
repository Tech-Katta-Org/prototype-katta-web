// Components › PostgreSQL: the figures of content/articles/components/postgresql.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,GREY,BLUE,LB}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why many lines on the left and one on the right: 1,000 connections become 40
function PoolFig({uid=""}){const M=`pp${uid}`;
return <Art h={162} id={`ppt${uid}`} label="50 app servers open 1,000 connections to the pooler. The pooler keeps 40 connections to the database and lends each one out for one transaction.">
<Mk m={M}/>{[12,6].map(d=><rect key={d} x={10+d} y={60-d} width={118} height={52} rx="7" fill={BG} stroke={GREY}/>)}<Node x={10} y={60} w={118} h={52} t="50" s="app servers"/>
{[0,1,2,3,4].map(i=><Ar key={i} x1={142} y1={60+i*11} x2={258} y2={68+i*9} m={M}/>)}<Words x={200} y={32} t="1,000 connections"/>
<Node x={260} y={60} w={120} h={52} t="Pooler" s="PgBouncer" c={BLUE} fill={LB}/>
<Ar x1={380} y1={86} x2={498} y2={86} m={M} c={BLUE} dash/><Words x={439} y={76} t="40 connections"/>
<Node x={500} y={60} w={130} h={52} t="Database"/><Words x={320} y={146} t="each lent for one transaction, then taken back" c={BLUE}/></Art>}

// why the old transaction sits above the oldest version: everything to its right is newer, and so is kept
function MvccFig({uid=""}){const M=`pm${uid}`;
return <Art h={196} id={`pmt${uid}`} label="One row has four versions, one for each update. An open transaction may still read the oldest, so that version and every later one must stay on disk.">
<Mk m={M}/><Node x={10} y={14} w={180} h={40} t="Open transaction" s="started before the updates"/><Ar x1={70} y1={54} x2={70} y2={90} m={M}/><Words x={82} y={76} t="may still read it" a="start"/>
{[1,2,3,4].map(v=>{const x=10+(v-1)*170;return <g key={v}><Node x={x} y={92} w={110} h={44} t={`version ${v}`} s={v===1?"oldest":v===4?"current":undefined} c={v===4?BLUE:GREY} fill={v===4?LB:BG}/>{v<4&&<g><Ar x1={x+110} y1={114} x2={x+168} y2={114} m={M}/><Words x={x+140} y={107} t="update"/></g>}</g>})}
<path d="M10 148v10h620v-10" fill="none" stroke={GREY}/><Words x={320} y={180} t="all four stay on disk" b/></Art>}

export const FIGS={
"pg-pool":{C:PoolFig,ar:640/162,title:()=>"SHARED CONNECTIONS"},
"pg-mvcc":{C:MvccFig,ar:640/196,title:()=>"OLD VERSIONS ARE KEPT"},
};
