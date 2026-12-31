import { http, HttpRequest, HttpRequestMethod } from "@minecraft/server-net";
const URL="http://127.0.0.1:8792";
async function request(method,path,body){const r=new HttpRequest(URL+path);r.method=method;r.timeout=10;if(body!==undefined){r.body=JSON.stringify(body);r.addHeader("Content-Type","application/json")}
 const response=await http.request(r);let value;try{value=JSON.parse(response.body)}catch{throw Error("brain invalid JSON")};if(response.status!==200&&response.status!==202)throw Error("brain HTTP "+response.status);return value}
export const brain={submit:(id,snapshot,deadline_ms)=>request(HttpRequestMethod.Post,"/requests",{id,snapshot,deadline_ms}),poll:id=>request(HttpRequestMethod.Get,"/requests/"+encodeURIComponent(id))};