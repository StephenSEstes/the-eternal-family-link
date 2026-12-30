import "server-only";

export async function askOpenAI(instructions:string,content:string|unknown[],maxTokens:number,timeout:number,schema?:Record<string,unknown>){
  const key=process.env.OPENAI_API_KEY;
  if(!key)return null;
  try{
    const response=await fetch("https://api.openai.com/v1/chat/completions",{
      method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(timeout),
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},
      body:JSON.stringify({model:"gpt-4.1-mini",store:false,max_completion_tokens:maxTokens,
        response_format:schema?{type:"json_schema",json_schema:{name:"home_plan",strict:true,schema}}:undefined,
        messages:[{role:"system",content:instructions},{role:"user",content}]})
    });
    if(!response.ok)return null;
    const result=(await response.json()).choices?.[0]?.message?.content;
    return typeof result==="string"?result.trim():null;
  }catch{
    // Keep provider errors, prompts and credentials out of client responses and logs.
    return null;
  }
}
