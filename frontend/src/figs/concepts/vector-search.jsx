// Concepts › Vector search: the figures of content/articles/concepts/vector-search.json. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,GREY,RED,BLUE,LB,LR}from"../parts.jsx";import{Art,Words}from"../quiet.jsx";

// why placed by hand: the other dishes must stay clear of the three words that matter
const OTHERS=[[40,60],[90,40],[150,92],[60,120],[196,160],[250,54],[298,190],[350,150],[410,184],[470,132],[540,180],[590,120],[566,36],[228,110],[76,190],[152,206],[500,206]];
// why a map of dots: near and far are the only things to read
function EmbedFig({uid=""}){
return <Art h={228} id={`vet${uid}`} label="Each dish is a point. The question, warm for a sore throat, lands close beside chicken broth with ginger and far from iced coffee.">
{OTHERS.map(([x,y])=><circle key={`${x}${y}`} cx={x} cy={y} r="4" fill={GREY}/>)}
<circle cx={384} cy={76} r="39" fill="none" stroke={BLUE} strokeDasharray="4 3"/>
<circle cx={401} cy={66} r="6" fill={BLUE}/><Words x={430} y={60} t="chicken broth with ginger" a="start" b/>
<circle cx={368} cy={86} r="6" fill={RED}/><Words x={336} y={90} t="“warm for a sore throat”" a="end" b c={RED}/>
<circle cx={112} cy={170} r="6" fill={INK}/><Words x={124} y={174} t="iced coffee" a="start" b/></Art>}

// why fixed lists and not random: the path must run through real dots, the same on every draw
const UP=[[60,78],[196,66],[336,84],[480,66],[588,88]];
const DOWN=[[60,190],[88,232],[132,170],[178,214],[236,184],[268,234],[318,166],[336,212],[372,190],[520,226],[548,178],[596,212],[252,164],[120,206],[592,162],[210,236],[290,200],[566,240],[400,166],[196,176]];
const PATH=[[480,170],[456,200],[420,218]];
// why the drop is a straight line: it is the same vector, on both layers
function LayersFig({uid=""}){const M=`vh${uid}`;
return <Art h={262} id={`vht${uid}`} label="An upper layer with few vectors, where the search makes long jumps, and a lower layer with many vectors, where it makes short steps to the one nearest the question. Most dots are never touched.">
<Mk m={M}/><rect x={10} y={32} width={620} height={72} rx="9" fill="none" stroke={GREY}/><rect x={10} y={136} width={620} height={118} rx="9" fill="none" stroke={GREY}/>
<Words x={10} y={22} t="upper layer: few vectors, long jumps" a="start" b/><Words x={10} y={126} t="lower layer: every vector, short steps" a="start" b/>
{[...UP,...DOWN].map(([x,y])=><circle key={`${x}${y}`} cx={x} cy={y} r="4" fill={GREY}/>)}
<Ar x1={60} y1={78} x2={331} y2={84} m={M} c={BLUE}/><Ar x1={336} y1={84} x2={475} y2={67} m={M} c={BLUE}/>
<line x1={480} y1={66} x2={480} y2={168} stroke={BLUE} strokeDasharray="4 3"/>
<Ar x1={480} y1={170} x2={459} y2={197} m={M} c={BLUE}/><Ar x1={456} y1={200} x2={425} y2={216} m={M} c={BLUE}/>
{[[60,78],[336,84],[480,66],...PATH].map(([x,y])=><circle key={`p${x}${y}`} cx={x} cy={y} r="5" fill={BLUE}/>)}
<Words x={60} y={96} t="start"/><Words x={420} y={240} t="nearest to the question" c={BLUE}/></Art>}

export const FIGS={
"vec-embed":{C:EmbedFig,ar:640/228,title:()=>"NEAR IN MEANING"},
"vec-hnsw":{C:LayersFig,ar:640/262,title:()=>"JUMPS ABOVE, STEPS BELOW"},
};
