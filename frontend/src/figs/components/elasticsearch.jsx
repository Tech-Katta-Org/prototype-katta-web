// Components › Elasticsearch: the figures of content/articles/components/elasticsearch.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{BG}from"../palette.js";import{Art,Node,Words}from"../quiet.jsx";

// why three columns: dishes, the lists made from them, and the search that reads only the lists
function InvertedFig({uid=""}){const M=`ei${uid}`;
return <Art h={200} id={`eit${uid}`} label="Three dishes: 1 Tomato soup, 2 Soup of roasted tomatoes, 3 Tomato salad. The word list for tomato holds 1, 2 and 3, the list for soup holds 1 and 2. A search for tomato soup reads both lists and keeps dishes 1 and 2.">
<Mk m={M}/><Words x={10} y={20} t="dishes" a="start" b/><Words x={270} y={20} t="word lists" a="start" b/>
{["1 · Tomato soup","2 · Soup of roasted tomatoes","3 · Tomato salad"].map((t,i)=><Node key={t} x={10} y={38+i*52} w={196} h={38} t={t}/>)}
<Ar x1={206} y1={109} x2={268} y2={109} m={M}/>
<rect x={270} y={32} width={150} height={156} rx="9" fill="none" stroke={GREY} strokeDasharray="4 3"/>
<Node x={282} y={52} w={126} h={46} t="tomato" s="1, 2, 3" c={BLUE} fill={LB}/><Node x={282} y={122} w={126} h={46} t="soup" s="1, 2" c={BLUE} fill={LB}/>
<Node x={470} y={38} w={160} h={38} t="search: tomato soup"/><Ar x1={470} y1={57} x2={422} y2={57} m={M}/>
<Ar x1={420} y1={145} x2={468} y2={145} m={M} c={BLUE}/><Node x={470} y={122} w={160} h={46} t="dishes 1 and 2" s="in both lists" c={BLUE} fill={LB}/></Art>}

// why the app at the left with one write arrow: the index is reached only through the database
function SyncFig({uid=""}){const M=`es${uid}`;
return <Art h={204} id={`est${uid}`} label="The app writes only to the database. A second program reads the database's changes in order and applies them to the search index. The app searches the index, and at checkout it asks the database for price and availability.">
<Mk m={M}/><Node x={10} y={82} w={110} h={48} t="App"/>
<Node x={240} y={28} w={130} h={48} t="Database"/><Node x={490} y={28} w={140} h={48} t="Second program" s="reads changes"/>
<Node x={490} y={146} w={140} h={48} t="Search index" c={BLUE} fill={LB}/>
<path d="M65 82 V52 H237" fill="none" stroke={INK} markerEnd={`url(#${M})`}/><Words x={150} y={45} t="writes"/>
<path d="M120 106 H305 V79" fill="none" stroke={INK} markerEnd={`url(#${M})`}/><Words x={212} y={124} t="checkout: price, stock"/>
<Ar x1={370} y1={52} x2={488} y2={52} m={M}/><Words x={430} y={44} t="in order"/>
<Ar x1={560} y1={76} x2={560} y2={144} m={M}/><Words x={570} y={114} t="applies" a="start"/>
<path d="M65 130 V170 H487" fill="none" stroke={BLUE} markerEnd={`url(#${M})`}/><Words x={276} y={162} t="search" c={BLUE}/></Art>}

export const FIGS={
"es-inverted":{C:InvertedFig,ar:640/200,title:()=>"FROM WORDS TO DISHES"},
"es-sync":{C:SyncFig,ar:640/204,title:()=>"THE INDEX FOLLOWS THE DATABASE"},
};
