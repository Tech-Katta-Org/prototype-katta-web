// AWS › S3, EBS or EFS: the figure of content/learn-aws/aws-storage.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why the phone is one tall box: all three messages leave or reach it, so each arrow can stay level and keep its words clear
function DirectUploadFig({uid=""}){const M=`as${uid}`;
return <Art h={250} id={`ast${uid}`} label="The phone asks Orders for a link. Orders gives the link back. The phone sends the photo straight to S3, not through Orders. The database keeps only the photo's name.">
<Mk m={M}/>
<Node x={6} y={30} w={90} h={176} t="Phone"/>
<Node x={318} y={30} w={110} h={66} t="Orders" c={BLUE} fill={LB}/>
<Ar x1={96} y1={52} x2={316} y2={52} m={M}/><Words x={207} y={44} t="1. may I upload a photo?"/>
<Ar x1={318} y1={82} x2={98} y2={82} m={M}/><Words x={207} y={74} t="here is a link"/>
<Ar x1={428} y1={63} x2={498} y2={63} m={M}/>
<Node x={500} y={41} w={134} h={44} t="Database" s="photo's name"/>
{/* why thick and blue: the large file takes this road, and it is the point of the drawing */}
<Ar x1={96} y1={172} x2={316} y2={172} m={M} c={BLUE} w={5}/><Words x={207} y={160} t="2. the photo" b c={BLUE}/>
<Words x={207} y={194} t="not through Orders" c={INK}/>
<Node x={318} y={150} w={140} h={44} t="S3" s="keeps the photo" c={BLUE} fill={LB}/>
<Words x={634} y={240} t="The database keeps only the name" a="end"/></Art>}

export const FIGS={
"aws-storage-direct-upload":{C:DirectUploadFig,ar:640/250,title:()=>"THE PHOTO GOES STRAIGHT TO S3"},
};
