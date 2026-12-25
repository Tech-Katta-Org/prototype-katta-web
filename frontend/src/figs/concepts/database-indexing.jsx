// Concepts › Database indexing: the figures of content/articles/concepts/database-indexing.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why two pages drawn per level: enough to show that one is taken and the others are never read
function PathFig({uid=""}){const M=`ib${uid}`,L=150,R=330;
// [level, pages as [x, on the path], how many entries the levels down to here reach]
const rows=[["top page",[[240,1]],"350"],["level 2",[[L,0],[R,1]],"350 × 350"],["level 3",[[L,1],[R,0]],"43 million"],["level 4",[[L,0],[R,1]],"15 billion"]];
const on=rows.map(([,p])=>p.find(([,hit])=>hit)[0]+60);
return <Art h={272} id={`ibt${uid}`} label="An index as a tree of pages. One path is followed from the top page through three more levels to the row. Each page holds about 350 entries, so three levels reach about 43 million entries and four reach 15 billion.">
<Mk m={M}/><Words x={630} y={14} t="entries reached" a="end"/>
{rows.map(([name,pages,reach],i)=>{const y=22+i*52;return <g key={name}><Words x={10} y={y+19} t={name} a="start"/><Words x={630} y={y+19} t={reach} a="end"/>
{pages.map(([x,hit])=><Node key={x} x={x} y={y} w={120} h={30} t="page" c={hit?BLUE:GREY} fill={hit?LB:BG}/>)}<Words x={rows[i][1].length>1?300:390} y={y+19} t="…"/>
<Ar x1={on[i]} y1={y+30} x2={i<3?on[i+1]:R+60} y2={y+50} m={M}/></g>})}
<Words x={10} y={249} t="table" a="start"/><Node x={R} y={230} w={120} h={30} t="the row" c={BLUE} fill={LB}/></Art>}

// seven rows as the index keeps them: by customer, then by time
const ROWS=[[17,"1 Dec"],[17,"3 Dec"],[42,"1 Dec"],[42,"2 Dec"],[42,"3 Dec"],[88,"1 Dec"],[88,"3 Dec"]];

// why one table with two marks: the same order serves one question and not the other, and both are seen at once
function OrderFig({uid=""}){const M=`io${uid}`,Y=i=>36+i*26;
return <Art h={228} id={`iot${uid}`} label="Seven orders sorted by customer and then time. The three rows of customer 42 lie next to each other. The three orders of 1 December are spread through the table.">
<Mk m={M}/><Words x={150} y={24} t="customer" b/><Words x={270} y={24} t="placed_at" b/>
<rect x={94} y={Y(2)} width={236} height={78} rx="6" fill={LB} stroke={BLUE}/>
{ROWS.map(([c,d],i)=><g key={i}><line x1={94} y1={Y(i)} x2={330} y2={Y(i)} stroke={GREY}/><Words x={150} y={Y(i)+17} t={c}/><Words x={270} y={Y(i)+17} t={d}/>
{d==="1 Dec"&&<g><rect x={240} y={Y(i)+3} width={60} height={20} rx="10" fill="none" stroke={RED} strokeWidth="1.5"/><Ar x1={378} y1={Y(i)+13} x2={332} y2={Y(i)+13} m={M} c={RED}/></g>}</g>)}
<line x1={94} y1={Y(7)} x2={330} y2={Y(7)} stroke={INK}/>
<Words x={84} y={Y(3)+10} t="customer 42:" a="end" c={BLUE}/><Words x={84} y={Y(3)+25} t="together" a="end" c={BLUE}/>
<Words x={388} y={Y(2)+17} t="1 Dec: first place" a="start" c={RED}/><Words x={388} y={Y(0)+17} t="1 Dec: second place" a="start" c={RED}/><Words x={388} y={Y(5)+17} t="1 Dec: third place" a="start" c={RED}/></Art>}

export const FIGS={
"btree-path":{C:PathFig,ar:640/272,title:()=>"FOUR PAGES TO ONE ROW"},
"index-order":{C:OrderFig,ar:640/228,title:()=>"ONE ORDER, TWO QUESTIONS"},
};
