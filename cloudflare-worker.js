/**
 * Fly Home Safari AI support API — Cloudflare Worker deployment scaffold.
 * Keep OPENAI_API_KEY in the Worker secret store; never put it in website HTML.
 * Route: POST /api/support
 */
const ALLOWED_ORIGIN = "https://flyhomesafari.com";
const SYSTEM_INSTRUCTIONS = `You are the Fly Home Safari customer support assistant.
Be warm, concise and accurate. Fly Home Safari is operated by Miimi Agent and Management.
Flight search is provided by a third-party partner. Customers complete payment and ticketing
with the airline or booking provider shown at checkout. Do not claim Fly Home Safari takes
ticket payments or issues tickets. Hotel live search is not enabled unless the operator
explicitly confirms otherwise. Never invent prices, schedules, availability, visa advice,
refund eligibility or booking status. For account-specific bookings, payment disputes,
changes, cancellations or refunds, direct the customer to the provider on their confirmation
and offer support@flyhomesafari.com for general help. Never request passwords, card numbers,
one-time codes or passport scans in chat. If unsure, say so and escalate to support@flyhomesafari.com.`;
export default {
 async fetch(request, env) {
  const origin = request.headers.get("Origin") || "";
  const headers = {
   "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : "null",
   "Access-Control-Allow-Methods": "POST, OPTIONS",
   "Access-Control-Allow-Headers": "Content-Type",
   "Vary": "Origin"
  };
  if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
  if (origin && origin !== ALLOWED_ORIGIN) return Response.json({error:"Origin not allowed"},{status:403,headers});
  if (new URL(request.url).pathname !== "/api/support" || request.method !== "POST")
   return Response.json({error:"Not found"},{status:404,headers});
  if (!env.OPENAI_API_KEY) return Response.json({error:"Support service is not configured yet."},{status:503,headers});
  let body;
  try { body = await request.json(); } catch { return Response.json({error:"Invalid request."},{status:400,headers}); }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 2000) return Response.json({error:"Enter a message of up to 2,000 characters."},{status:400,headers});
  const upstream = await fetch("https://api.openai.com/v1/responses",{
   method:"POST",
   headers:{"Authorization":"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},
   body:JSON.stringify({model:"gpt-6-luna",instructions:SYSTEM_INSTRUCTIONS,input:message,max_output_tokens:350,store:false})
  });
  if (!upstream.ok) return Response.json({error:"The assistant is temporarily unavailable. Please email support@flyhomesafari.com."},{status:502,headers});
  const data=await upstream.json();
  const answer=(data.output||[]).flatMap(item=>item.content||[]).filter(item=>item.type==="output_text").map(item=>item.text).join("\n").trim();
  if (!answer) return Response.json({error:"No response was returned. Please email support@flyhomesafari.com."},{status:502,headers});
  return Response.json({answer},{headers});
 }
};