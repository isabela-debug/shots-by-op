const issuer="https://bitter-bush-b311.cloudflareaccess.com";
const audience="92855bcd567d27e971bc922695e642a16023bb7e36c830469631052403a47ba1";
const allowed=new Set(["shotbyop@gmail.com","isabela@apresconsulting.com"]);
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const json=s=>JSON.parse(new TextDecoder().decode(decode(s)));
export async function authenticate(request){
try{
const token=request.headers.get("Cf-Access-Jwt-Assertion");if(!token)return null;
const parts=token.split(".");if(parts.length!==3)return null;
const [h,p,s]=parts,header=json(h),claims=json(p),now=Date.now()/1000;
if(header.alg!=="RS256"||claims.iss!==issuer||!Array.isArray(claims.aud)||!claims.aud.includes(audience)||typeof claims.exp!=="number"||claims.exp<=now||(claims.nbf&&claims.nbf>now)||!allowed.has(String(claims.email).toLowerCase()))return null;
const response=await fetch(issuer+"/cdn-cgi/access/certs");if(!response.ok)return null;
const {keys}=await response.json();const jwk=keys.find(k=>k.kid===header.kid);if(!jwk)return null;
const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decode(s),new TextEncoder().encode(h+"."+p)))return null;
return claims;
}catch{return null}
}
