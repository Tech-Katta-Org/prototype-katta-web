// AWS › Secrets Manager and KMS: the figure of content/learn-aws/aws-secrets-keys.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why the service stands tall with the password kept inside it: it is asked for once, and every later order uses the copy in memory
function SecretPathFig({uid=""}){const M=`as${uid}`;
return <Art h={230} id={`ast${uid}`} label="The Orders service asks Secrets Manager for the password. Secrets Manager asks KMS to unlock it. The Orders service keeps the password for 5 minutes and opens the database with it.">
<Mk m={M}/>
<rect x={6} y={30} width={140} height={180} rx="7" fill="none" stroke={BLUE} strokeWidth="1.5"/>
<Words x={76} y={54} t="Orders service" b/>
<Node x={18} y={104} w={116} h={52} t="Password" s="kept 5 min" c={BLUE} fill={LB}/>
<Ar x1={146} y1={62} x2={288} y2={62} m={M}/><Words x={217} y={36} t="1  asks for the"/><Words x={217} y={52} t="password"/>
<Node x={290} y={40} w={136} h={44} t="Secrets Manager" s="keeps it"/>
<Ar x1={426} y1={62} x2={518} y2={62} m={M}/><Words x={472} y={52} t="2  unlock it"/>
<Node x={520} y={40} w={114} h={44} t="KMS" s="holds the key"/>
<Ar x1={146} y1={180} x2={288} y2={180} m={M}/><Words x={217} y={154} t="3  opens it with"/><Words x={217} y={170} t="the password"/>
<Node x={290} y={158} w={136} h={44} t="Database"/>
<Words x={634} y={224} t="Not read again for each order" a="end"/></Art>}

export const FIGS={
"aws-secret-path":{C:SecretPathFig,ar:640/230,title:()=>"ONE PLACE FOR THE PASSWORD"},
};
