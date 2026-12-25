// Concepts › Data modelling: the figures of content/articles/concepts/data-modelling.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why side by side: the same change, and only the number of red rows differs
function AnomalyFig({uid=""}){const M=`da${uid}`,ids=["9101","9102","9103"];
return <Art h={222} id={`dat${uid}`} label="A restaurant changes its name. With a link, each order points to the restaurant's row, and only that one row changes. With copies, each order holds the name, and every order's row has to change.">
<Mk m={M}/><Words x={10} y={20} t="with a link" a="start" b/><Words x={340} y={20} t="with copies" a="start" b/>
<Node x={10} y={86} w={104} h={52} t="restaurant" s="new name" c={RED} fill={LR}/>
{ids.map((n,i)=><g key={n}><Node x={164} y={40+i*52} w={132} h={40} t={`order ${n}`} s="restaurant 42"/><Ar x1={164} y1={60+i*52} x2={116} y2={100+i*12} m={M}/></g>)}
<line x1={318} y1={10} x2={318} y2={212} stroke={GREY} strokeDasharray="3 3"/>
<Node x={340} y={86} w={104} h={52} t="restaurant" s="new name" c={RED} fill={LR}/>
{ids.map((n,i)=><g key={n}><Node x={498} y={40+i*52} w={132} h={40} t={`order ${n}`} s="name: new" c={RED} fill={LR}/><Ar x1={444} y1={100+i*12} x2={496} y2={60+i*52} m={M} c={RED}/></g>)}
<Words x={10} y={212} t="1 row changes" a="start" c={BLUE}/><Words x={630} y={212} t="and every other order too" a="end" c={RED}/></Art>}

// why the same order number three times: only the shape differs
function ShapesFig({uid=""}){const M=`ds${uid}`;
return <Art h={220} id={`dst${uid}`} label="Order 9101 stored three ways. As rows: one row in orders, and two rows in order_items that carry its number. As one document holding the customer, the total and the items. As one value found under the key order:9101.">
<Mk m={M}/><Words x={110} y={20} t="rows in linked tables" b/><Words x={322} y={20} t="one document" b/><Words x={532} y={20} t="value under a key" b/>
<Words x={10} y={46} t="orders" a="start"/><Node x={10} y={52} w={200} h={32} t="9101 · Sofia · $24.90"/>
<Ar x1={110} y1={132} x2={110} y2={86} m={M}/><Words x={118} y={112} t="order_id" a="start"/>
<Words x={10} y={126} t="order_items" a="start"/><Node x={10} y={134} w={200} h={32} t="9101 · soup · 1"/><Node x={10} y={170} w={200} h={32} t="9101 · salad · 2"/>
<rect x={232} y={36} width={180} height={166} rx="7" fill={BG} stroke={GREY}/>
{[["id: 9101",0],["customer: Sofia",0],["total: $24.90",0],["items:",0],["soup × 1",1],["salad × 2",1]].map(([t,d],i)=><Words key={t} x={248+d*16} y={62+i*25} t={t} a="start"/>)}
<Node x={452} y={52} w={160} h={32} t="order:9101" c={BLUE} fill={LB}/><Ar x1={532} y1={84} x2={532} y2={128} m={M}/>
<Node x={452} y={130} w={160} h={56} t="the whole order" s="one value"/></Art>}

export const FIGS={
"dm-anomaly":{C:AnomalyFig,ar:640/222,title:()=>"ONE NAME, CHANGED"},
"model-shapes":{C:ShapesFig,ar:640/220,title:()=>"ONE ORDER, THREE SHAPES"},
};
