// AWS › AI models: the figure of content/learn-aws/aws-ai.json (API). Only syscode draws it. FIGS maps each figure id to { C, ar, title }.
import React from"react";import{Ar,Mk,BLUE,LB}from"../parts.jsx";import{Art,Node,Words}from"../quiet.jsx";

// why your service sits in the middle with every arrow on it: neither the database nor the model is reached around it
function CodeInChargeFig({uid=""}){const M=`aai${uid}`;
return <Art h={270} id={`aait${uid}`} label="The support page sends the message to your own service. The service reads the order from the database, sends the facts and rules to Bedrock, gets fields back and checks them, then answers the user. If Bedrock refuses or is slow, a person gets the message.">
<Mk m={M}/>
<Node x={225} y={10} w={160} h={40} t="Database" s="the order"/>
<Ar x1={305} y1={90} x2={305} y2={52} m={M}/><Words x={315} y={76} t="1  reads the order" a="start"/>
<Node x={6} y={90} w={112} h={60} t="Support page" s="the user"/>
<Ar x1={118} y1={106} x2={223} y2={106} m={M}/><Words x={171} y={98} t="message"/>
<Ar x1={225} y1={134} x2={120} y2={134} m={M}/><Words x={171} y={150} t="4  answer"/>
<Node x={225} y={90} w={160} h={60} t="Your service" s="3  checks the fields" c={BLUE} fill={LB}/>
<Ar x1={385} y1={106} x2={518} y2={106} m={M}/><Words x={452} y={98} t="2  facts and rules"/>
<Ar x1={520} y1={134} x2={387} y2={134} m={M}/><Words x={452} y={150} t="fields"/>
<Node x={520} y={90} w={114} h={60} t="Bedrock" s="the model"/>
<Ar x1={305} y1={150} x2={305} y2={208} m={M} dash/><Words x={315} y={176} t="if Bedrock refuses" a="start"/><Words x={315} y={192} t="or is slow" a="start"/>
<Node x={225} y={210} w={160} h={48} t="A person" s="gets the message" dash/></Art>}

export const FIGS={
"aws-ai-code-in-charge":{C:CodeInChargeFig,ar:640/270,title:()=>"YOUR CODE STAYS IN CHARGE"},
};
