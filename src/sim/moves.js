// Frame data. 60 frames = 1 second, metres, metres/second.
// s/a/r startup, active, recovery · dmg · g guard damage · hs/bs hit/block stun · kb knockback · ku launch speed (0 = stays grounded)
// reach/w/y0/y1 hit volume · adv [[from,to,speed]] · st hitstop · n follow-ups by button · armor [from,to] · p visual weight 1..3
// hit follow-up only on a clean hit · late first frame a follow-up may start · crumple folds the victim · chain a grab that catches a reeling victim · spike slams it into the floor
const D={g:8,bs:12,hs:18,kb:3,ku:0,w:.55,y0:.2,y1:1.9,st:5,p:1,en:4,track:6,cost:0};
const m=o=>({...D,...o});
export const CHARS={
 kite:{name:'Kite',r:.42,h:1.75,walk:4.3,run:9.6,jump:10,dash:21,back:13,moves:{
  L1:m({s:6,a:3,r:11,dmg:26,reach:1.3,adv:[[1,7,4.5]],n:{L:'L2',H:'LH'}}),
  L2:m({s:6,a:3,r:12,dmg:26,reach:1.35,adv:[[1,7,5]],n:{L:'L3',H:'X'}}),
  L3:m({s:8,a:3,r:14,dmg:34,reach:1.5,adv:[[1,8,5]],hs:20,p:2,st:6,n:{L:'L4',H:'LH'}}),
  L4:m({s:6,a:20,r:12,dmg:13,reach:1.45,adv:[[1,24,1.6]],hs:18,multi:5,g:4,en:2,kb:1.8,st:3,n:{L:'L5',H:'LH'}}),
  // cross-up: warps behind mid-string, then the string or the launcher carries on from the other side
  X:m({s:14,a:4,r:16,dmg:36,reach:1.7,w:.8,blink:9,track:14,hs:25,kb:1.5,g:10,p:2,st:7,n:{L:'L4',H:'LH'}}),
  L5:m({s:10,a:4,r:22,dmg:62,reach:1.7,adv:[[2,10,7]],kb:15,ku:5.5,g:18,p:3,st:11}),
  H1:m({s:14,a:4,r:18,dmg:74,reach:1.75,w:.95,adv:[[4,14,7]],kb:12,ku:4.5,g:32,p:3,st:10,bs:18,track:10}),
  LH:m({s:8,a:4,r:20,dmg:44,reach:1.45,y1:2.4,adv:[[1,8,5]],kb:1.2,ku:12.2,g:14,p:2,st:9,n:{L:'A1',H:'A3'},lift:1}),
  A1:m({air:1,s:5,a:3,r:10,dmg:24,reach:1.5,y0:-1,y1:2.2,kb:1.5,ku:4.6,en:4,n:{L:'A2',H:'A3'}}),
  A2:m({air:1,s:6,a:3,r:11,dmg:28,reach:1.5,y0:-1,y1:2.2,kb:1.5,ku:4.8,p:2,n:{L:'A4',H:'A3'}}),
  A4:m({air:1,s:7,a:3,r:12,dmg:28,reach:1.55,y0:-1,y1:2.2,kb:1.5,ku:5.6,p:2,st:6,n:{L:'A3',H:'A3'}}),
  A3:m({air:1,s:9,a:5,r:14,dmg:66,reach:1.7,y0:-1.4,y1:2.2,kb:5,ku:-17,g:20,p:3,st:11}),
  DA:m({s:5,a:7,r:16,dmg:50,reach:1.5,adv:[[0,11,15]],kb:11,ku:4.5,g:14,p:2,st:8}),
  T:m({s:7,a:3,r:22,dmg:112,reach:1.3,y1:1.6,adv:[[1,8,6]],grab:1,p:3,st:4,kb:9,ku:6}),
  S:m({s:12,a:1,r:18,dmg:52,reach:0,cost:20,proj:'crescent',track:12}),
  B:m({s:19,a:4,r:18,dmg:82,reach:1.8,w:.9,cost:30,blink:12,kb:12,ku:5,g:24,p:3,st:10,track:19}),
  U:m({s:16,a:24,r:30,dmg:0,reach:1.5,w:.8,cost:100,ult:1,g:55,bs:26,adv:[[16,40,24]],track:40,p:3})}},
 anvil:{name:'Anvil',r:.7,h:2.35,walk:3.3,run:7.4,jump:9,dash:16,back:10,moves:{
  L1:m({s:10,a:3,r:13,dmg:42,reach:1.95,w:.75,y1:2.3,adv:[[2,10,4.5]],hs:21,g:12,st:6,p:2,n:{L:'L2',H:'GB'}}),
  L2:m({s:10,a:3,r:14,dmg:42,reach:1.95,w:.75,y1:2.3,adv:[[2,10,5]],hs:22,g:12,st:6,p:2,n:{L:'L3',H:'RM'}}),
  L3:m({s:13,a:4,r:23,dmg:84,reach:2.05,w:.9,y0:-.1,y1:2.8,adv:[[3,13,5.5]],kb:13,ku:5,g:30,p:3,st:12,slam:1.6}),
  H1:m({s:22,a:5,r:24,dmg:112,reach:2.3,w:1.0,y1:2.4,adv:[[12,22,8]],kb:19,ku:6,g:52,bs:22,p:3,st:14,armor:[3,24],track:17}),
  // Anvil never launches: he folds you over, grabs you out of it, slams you off the floor and bats you into a pillar
  GB:m({s:9,a:3,r:20,dmg:42,reach:1.95,w:.75,y1:2.3,adv:[[2,9,4.5]],hs:36,kb:.8,g:16,p:3,st:10,n:{H:'CS'},hit:1,crumple:1}),
  CS:m({s:8,a:4,r:22,dmg:56,reach:1.8,w:.85,y1:2.3,adv:[[1,9,7]],grab:1,chain:1,spike:1,p:3,st:4,n:{H:'HR'}}),
  HR:m({s:14,a:5,r:26,dmg:76,reach:2.2,w:1.05,y0:-.3,y1:3,adv:[[3,14,6]],kb:23,ku:6,g:36,bs:20,p:3,st:15,track:13}),
  RM:m({s:9,a:30,r:16,dmg:15,reach:1.55,w:.85,y1:2.3,adv:[[2,39,10.5]],hs:20,kb:10.5,multi:7,g:6,en:2,st:2,p:2,track:9,late:32,n:{L:'L3',H:'HR'}}),
  A1:m({air:1,s:8,a:4,r:12,dmg:38,reach:2,w:.9,y0:-1.2,y1:2.8,kb:1.5,ku:5.4,p:2,st:6}),
  A3:m({air:1,s:11,a:6,r:16,dmg:88,reach:2.1,w:1,y0:-1.6,y1:2.8,kb:4,ku:-18,g:28,p:3,st:13}),
  DA:m({s:8,a:9,r:20,dmg:68,reach:1.6,w:.9,y1:2.3,adv:[[0,16,13]],kb:14,ku:5,g:24,p:3,st:10,armor:[2,16]}),
  T:m({s:9,a:3,r:24,dmg:142,reach:1.75,w:.8,y1:1.8,adv:[[2,10,5]],grab:1,p:3,st:4,kb:12,ku:7}),
  S:m({s:20,a:1,r:22,dmg:66,reach:0,cost:22,proj:'wave',track:18,slam:1.5}),
  B:m({s:40,a:3,r:26,dmg:98,reach:0,radial:3.1,y0:-1,y1:1.4,cost:30,leap:[8,40],kb:11,ku:8,g:36,p:3,st:12,armor:[4,40],slam:3,track:8}),
  U:m({s:20,a:26,r:32,dmg:0,reach:1.9,w:.9,y1:2.3,cost:100,ult:1,g:60,bs:28,adv:[[20,46,17]],track:46,p:3,armor:[4,46]})}}};
// What the menus teach. test/sim.test.js plays every one of these, so the list cannot drift from the frame data.
export const COMBOS={
 kite:{style:'สายลอย เร็วและต่อยาว',list:[['JJJJJ','รัวแล้วเตะปลิว'],['JKJJJK','เตะลอย ต่อกลางอากาศ'],['JJKJJ','วาร์ปไขว้หลัง รัวต่อ'],['JJKKJJJK','วาร์ปแล้วเตะลอย']]},
 anvil:{style:'สายจับ ทุบและกระแทก',list:[['JJJ','ต่อยแล้วทุบพื้น'],['JKKK','ชกพับ จับฟาด หวดปลิว'],['JJKK','ดันยาว หวดใส่เสา'],['JJKJ','ดันยาว ทุบพื้น']]}};
export const PROJ={
 crescent:{spd:19,life:75,r:.7,y0:.2,y1:1.8,dmg:52,g:12,hs:22,bs:14,kb:6,ku:0,st:6,p:2},
 wave:{spd:12.5,life:75,r:.85,y0:-.2,y1:.8,dmg:66,g:22,hs:20,bs:18,kb:4,ku:8,st:7,p:3,hop:1}};
// Cinematic finishers: length in frames, [frame, damage, weight] hits
export const CINE={
 kite:{name:'Cyclone Blitz',end:-2.2,len:250,hits:[[62,18,2],[92,26,2],[108,26,2],[124,26,2],[140,26,2],[156,30,2],[196,148,3]]},
 anvil:{name:'Forgefall',end:-.2,len:250,hits:[[14,20,2],[58,70,3],[88,70,3],[186,160,3]]}};
