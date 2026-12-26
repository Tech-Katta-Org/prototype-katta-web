// AWS › IAM or Cognito: the figure of content/learn-aws/aws-identity.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,INK,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why two different cards, a solid ticket and a dashed tag, each with its question: the two checks stay apart without colour
function TwoChecksFig({uid=""}){const M=`ai${uid}`;
return <Art h={250} id={`ait${uid}`} label="Arjun's phone signs in at Cognito and gets a token. The phone sends the token to the Orders service, which checks who Arjun is. The Orders service uses its own role to read the database, and the role says what this program may do.">
<Mk m={M}/>
<Node x={6} y={16} w={104} h={40} t="Cognito" c={BLUE} fill={LB}/>
<Node x={6} y={110} w={104} h={44} t="Phone" s="Arjun"/>
{/* why one arrow each way: signing in is a question and an answer, and the answer is the token */}
<Ar x1={40} y1={110} x2={40} y2={58} m={M}/><Ar x1={76} y1={56} x2={76} y2={108} m={M}/>
<Words x={90} y={80} t="1  signs in," a="start"/><Words x={90} y={96} t="gets a token" a="start"/>
<Ar x1={110} y1={132} x2={298} y2={132} m={M}/><Words x={204} y={122} t="2  sends the token"/>
<Node x={300} y={110} w={120} h={44} t="Orders service"/>
<Ar x1={420} y1={132} x2={518} y2={132} m={M}/><Words x={469} y={122} t="3  reads"/>
<Node x={520} y={110} w={114} h={44} t="Database"/>
<line x1={204} y1={132} x2={204} y2={178} stroke={BLUE}/>
<path d="M112 178H296V193a7 7 0 0 0 0 14V222H112V207a7 7 0 0 0 0-14Z" fill={LB} stroke={BLUE} strokeWidth="1.5"/>
<Words x={204} y={196} t="Token" b/><Words x={204} y={213} t="Who is Arjun?"/>
<line x1={400} y1={154} x2={450} y2={178} stroke={INK} strokeDasharray="4 3"/>
<rect x={362} y={178} width={204} height={44} rx="22" fill="none" stroke={INK} strokeDasharray="4 3"/>
<Words x={464} y={196} t="The service's own role" b/><Words x={464} y={213} t="What may this program do?"/>
<Words x={634} y={244} t="Two checks, and they are different" a="end"/></Art>}

export const FIGS={
"aws-identity-two-checks":{C:TwoChecksFig,ar:640/250,title:()=>"WHO IS ARJUN, AND WHAT MAY THE SERVICE DO"},
};
