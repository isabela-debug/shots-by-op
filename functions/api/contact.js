const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function onRequestPost({request,env}){
if(request.headers.get("Origin")!==new URL(request.url).origin)return reply({error:"Invalid origin."},403);
if(!env.RESEND_API_KEY)return reply({error:"Contact service is not configured."},503);
let d;try{const raw=await request.text();if(raw.length>16000)return reply({error:"Message too long."},400);d=JSON.parse(raw)}catch{return reply({error:"Invalid submission."},400)}
if(!d||typeof d!=="object")return reply({error:"Invalid submission."},400);
if(d.website)return reply({ok:true});
const get=k=>typeof d[k]==="string"?d[k].trim():"";
const name=get("name"),email=get("email"),phone=get("phone"),message=get("message"),id=get("id");
if(!name||name.length>120||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||phone.length>50||!message||message.length>5000||!/^[a-f0-9-]{36}$/.test(id))return reply({error:"Please check your form details."},400);
const from=env.CONTACT_FROM||"Owen Primeau — Shot by OP <hello@shotbyop.com>",to=env.CONTACT_TO||"isabela@apresconsulting.com";
async function send(payload,suffix){const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"contact/"+id+"/"+suffix},body:JSON.stringify({from,...payload})});return r.ok}
try{
const notified=await send({to:[to],reply_to:email,subject:"New Inquiry | Shot by OP",text:"Someone has reached out through shotbyop.com!\n\nName: "+name+"\nEmail: "+email+"\nPhone: "+(phone||"Not provided")+"\n\nMessage:\n"+message},"inquiry");
if(!notified)return reply({error:"Unable to send your message right now. Please try again."},502);
const confirmed=await send({to:[email],reply_to:to,subject:"Thanks for reaching out!",text:"Hey "+name.split(/\s+/)[0]+",\n\nThanks for reaching out! I'll be in touch in the next few days to chat more.\n\nLooking forward to seeing what we can create together!\n\nCheers,\nOwen\nShot by OP\nshotbyop.com"},"confirmation");
return reply({ok:true,confirmed});
}catch{return reply({error:"Unable to send your message right now. Please try again."},502)}
}