// Checks database.rules.json against the local emulator: npm run test:rules (needs Java).
import assert from 'node:assert/strict';
const DB='http://127.0.0.1:9000',NS='nowchess-b0ccc-default-rtdb';
const user=async()=>{const r=await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x',{method:'POST',headers:{'content-type':'application/json'},body:'{"returnSecureToken":true}'})).json();return{t:r.idToken,id:r.localId}};
const call=async(m,p,u,b)=>(await fetch(`${DB}/${p}.json?ns=${NS}${u?'&auth='+u.t:''}`,{method:m,body:b===undefined?undefined:JSON.stringify(b)})).status;
let n=0;const ok=async(t,...a)=>{assert.equal(await call(...a),200,t);n++},no=async(t,...a)=>{assert.equal(await call(...a),401,t);n++};
const now={'.sv':'timestamp'},[A,B,C]=await Promise.all([user(),user(),user()]),R='herovs/rooms/ABCDE',L='herovs/lobby/ABCDE';
await no('signed out create','PUT',R,null,{at:now,host:'x'});await no('create for someone else','PUT',R,A,{at:now,host:B.id});await no('bad code','PUT','herovs/rooms/abc',A,{at:now,host:A.id});await no('extra field','PUT',R,A,{at:now,host:A.id,junk:1});await no('old time','PUT',R,A,{at:5,host:A.id});
await ok('create','PUT',R,A,{at:now,host:A.id});await no('take over','PUT',R,B,{at:now,host:B.id});await no('list all rooms','GET','herovs/rooms',A);
await no('lobby for another room','PUT',L,B,{at:now,uid:B.id});await ok('lobby','PUT',L,A,{at:now,uid:A.id});await ok('read lobby','GET','herovs/lobby',B);await no('read lobby signed out','GET','herovs/lobby',null);await no('delete another lobby entry','DELETE',L,B);
await ok('host hero','PUT',R+'/p/0',A,{hero:'kite',ready:false});await no('outsider sets host hero','PUT',R+'/p/0',B,{hero:'anvil',ready:false});await no('guest slot before joining','PUT',R+'/p/1',B,{hero:'anvil',ready:false});
await no('host joins own room','PUT',R+'/guest',A,A.id);await no('join as another','PUT',R+'/guest',B,C.id);await ok('join','PUT',R+'/guest',B,B.id);await no('third person joins','PUT',R+'/guest',C,C.id);await no('third person kicks','DELETE',R+'/guest',C);await no('third person reads','GET',R,C);
await no('same hero twice','PUT',R+'/p/1',B,{hero:'kite',ready:false});await no('unknown hero','PUT',R+'/p/1',B,{hero:'zeus',ready:false});await ok('guest hero','PUT',R+'/p/1',B,{hero:'spindle',ready:true});
await ok('sdp','PUT',R+'/sdp/1',B,{to:A.id,s:'v=0'});await no('sdp by outsider','PUT',R+'/sdp/1',C,{to:A.id,s:'v=0'});await no('sdp too long','PUT',R+'/sdp/1',B,{to:A.id,s:'x'.repeat(9000)});
await ok('relay','PUT',R+'/relay/1',B,'abc');await no('relay as host slot','PUT',R+'/relay/0',B,'abc');await no('relay too long','PUT',R+'/relay/1',B,'x'.repeat(500));
await no('guest starts','PUT',R+'/go',B,{n:1,a:'kite',b:'spindle'});await ok('host starts','PATCH',R,A,{go:{n:1,a:'kite',b:'spindle'},'p/0/ready':false});await no('start number goes back','PUT',R+'/go',A,{n:1,a:'kite',b:'spindle'});
await no('guest deletes room','DELETE',R,B);await ok('guest leaves','PATCH',R,B,{guest:null,'p/1':null,'sdp/1':null,'relay/1':null});await ok('host clears','PATCH',R,A,{'sdp/0':null,'relay/0':null});await ok('next guest','PUT',R+'/guest',C,C.id);
await ok('close lobby','DELETE',L,A);await ok('close room','DELETE',R,A);await no('anything else','PUT','other',A,1);await no('read root','GET','',A);
console.log(n+' rule checks passed');process.exit(0);
