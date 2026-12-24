// Frame data. 60 frames = 1 second, metres, metres/second.
// s/a/r startup, active, recovery · dmg · g guard damage · hs/bs hit/block stun · kb knockback · ku launch speed (0 = stays grounded)
// reach/w/y0/y1 hit volume · adv [[from,to,speed]] · st hitstop · n follow-ups by button · armor [from,to] · p visual weight 1..3
// counter [from,to] frames in which a strike is swallowed and answered with CR, a projectile thrown back · store banks a beat on a clean hit (three at most) · spend cashes them in
// spin (hero): clean hits wind up the rv meter, see game.js
// tag leaves a charge on whoever it hits (three at most) · zap sets them all off · sky falls where the victim stood a moment earlier, from any distance
// turn (projectile): with this many ticks left it comes back the way it went, and may hit again
// drop leaves the chair standing behind the victim · fetch runs to it · bare what a button means while the chair is out of her hands
// gift leaves a present at the victim's feet · lay (projectile) becomes one where it lands · set bursts every present on the floor
// ray extra reach per step of light · flash lets all the light go at the first active frame · daze (with flash): the victim stands there blinded instead of flying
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
  U:m({s:20,a:26,r:32,dmg:0,reach:1.9,w:.9,y1:2.3,cost:100,ult:1,g:60,bs:28,adv:[[20,46,17]],track:46,p:3,armor:[4,46]})}},
 // Keeps you at the end of a needle. plant leaves one standing in the floor (three at most); recall calls them all home through whoever is in between.
 spindle:{name:'Spindle',r:.4,h:2.05,walk:3.6,run:8.2,jump:9.6,dash:17.5,back:14,frail:1.04,rng:2,moves:{
  L1:m({s:8,a:3,r:12,dmg:30,reach:2.35,w:.45,adv:[[2,9,3]],hs:20,n:{L:'L2',H:'TH'}}),
  L2:m({s:8,a:3,r:13,dmg:32,reach:2.3,w:.8,adv:[[2,9,3.5]],hs:21,n:{L:'L3',H:'PN'}}),
  L3:m({s:12,a:4,r:19,dmg:62,reach:2.4,w:.7,y1:2.6,adv:[[3,12,4]],kb:12,ku:4.8,g:18,p:3,st:10,plant:1}),
  TH:m({s:10,a:4,r:15,dmg:36,reach:3.9,w:.55,hs:27,kb:-15,g:10,p:2,st:6,n:{L:'CT'},hit:1,thread:1}),
  CT:m({s:8,a:4,r:18,dmg:70,reach:2.2,w:.9,adv:[[1,8,4]],kb:14,ku:5,g:18,p:3,st:11}),
  PN:m({s:10,a:3,r:16,dmg:42,reach:2.4,w:.6,adv:[[2,11,4]],hs:40,kb:.4,g:12,p:2,st:8,plant:1,crumple:1,n:{H:'RC'}}),
  RC:m({s:9,a:2,r:19,dmg:0,reach:0,recall:1,p:2}),
  H1:m({s:16,a:5,r:21,dmg:72,reach:2.6,w:1.25,adv:[[6,16,5]],kb:12,ku:4.6,g:30,p:3,st:10,bs:18,track:12}),
  A1:m({air:1,s:7,a:3,r:12,dmg:28,reach:2.1,y0:-1.2,y1:2.4,kb:3,ku:4.6}),
  A3:m({air:1,s:12,a:6,r:16,dmg:62,reach:2,y0:-1.6,y1:2.2,kb:4,ku:-16,g:20,p:3,st:11}),
  DA:m({s:8,a:6,r:19,dmg:50,reach:2.4,adv:[[0,13,13]],kb:11,ku:4.5,g:16,p:2,st:8}),
  T:m({s:9,a:3,r:24,dmg:108,reach:1.6,y1:1.7,adv:[[1,10,5]],grab:1,p:3,st:4,kb:10,ku:6}),
  S:m({s:14,a:1,r:17,dmg:50,reach:0,cost:13,proj:'pin',track:14}),
  B:m({s:6,a:1,r:22,dmg:0,reach:0,cost:18,adv:[[6,21,-19]],inv:[3,20],plant:1,track:6}),
  U:m({s:17,a:22,r:32,dmg:0,reach:2.4,w:.7,cost:100,ult:1,g:55,bs:26,adv:[[17,39,21]],track:39,p:3})}},
 // Waits, takes the hit on the gong and gives it back. Every beat banked makes the next heavy ring louder.
 gong:{name:'Gong',r:.43,h:1.85,walk:4,run:9,jump:9.6,dash:19.5,back:13.5,frail:.96,moves:{
  L1:m({s:7,a:3,r:11,dmg:29,reach:1.45,adv:[[1,8,4.5]],n:{L:'L2',H:'LK'}}),
  L2:m({s:7,a:3,r:12,dmg:34,reach:1.45,adv:[[1,8,5]],hs:20,p:2,n:{L:'L3',H:'KK'}}),
  L3:m({s:11,a:4,r:20,dmg:58,reach:1.7,w:.8,adv:[[2,11,6]],kb:13,ku:5,g:20,p:3,st:11,store:1}),
  LK:m({s:9,a:3,r:15,dmg:40,reach:1.6,y1:1.2,adv:[[1,9,4.5]],hs:30,kb:.8,g:12,p:2,st:7,n:{L:'KN'}}),
  KN:m({s:9,a:5,r:19,dmg:60,reach:1.5,y1:2.4,adv:[[1,11,8]],kb:11,ku:6.5,g:18,p:3,st:11,store:1}),
  KK:m({s:8,a:21,r:14,dmg:14,reach:1.4,w:.7,adv:[[1,28,2.6]],hs:22,kb:1.6,multi:7,g:5,en:2,st:4,p:2,late:24,n:{H:'GG'}}),
  GG:m({s:12,a:4,r:23,dmg:52,reach:1.8,w:.9,y1:2.5,adv:[[2,12,6]],kb:16,ku:5,g:26,p:3,st:13,spend:1}),
  H1:m({s:17,a:4,r:22,dmg:66,reach:1.85,w:.9,y1:2.4,adv:[[6,17,7]],kb:13,ku:5,g:32,p:3,st:11,bs:19,track:13,spend:1}),
  CR:m({s:7,a:4,r:16,dmg:80,reach:2.5,w:1.3,y0:-.5,y1:3,adv:[[1,7,5]],kb:14,ku:5.5,g:26,p:3,st:12,inv:[0,11],track:7}),
  A1:m({air:1,s:6,a:3,r:11,dmg:28,reach:1.5,y0:-1,y1:2.2,kb:2,ku:4.6}),
  A3:m({air:1,s:11,a:6,r:15,dmg:68,reach:1.7,y0:-1.5,y1:2.2,kb:4.5,ku:-17,g:22,p:3,st:11}),
  DA:m({s:7,a:8,r:17,dmg:54,reach:1.5,adv:[[0,14,14]],kb:11,ku:4.8,g:16,p:2,st:9}),
  T:m({s:8,a:3,r:22,dmg:116,reach:1.4,y1:1.7,adv:[[1,9,5.5]],grab:1,p:3,st:4,kb:9,ku:6}),
  S:m({s:18,a:1,r:15,dmg:50,reach:0,cost:12,proj:'tone',track:17,counter:[1,17]}),
  B:m({s:16,a:5,r:20,dmg:78,reach:1.6,w:.8,adv:[[5,16,17]],cost:26,kb:11,ku:5,g:26,p:3,st:11,track:14,armor:[3,16]}),
  U:m({s:17,a:22,r:32,dmg:0,reach:1.6,w:.8,cost:100,ult:1,g:55,bs:26,adv:[[17,39,22]],track:39,p:3})}},
 // One long spin. Every clean hit winds it up: moves come out sooner and land harder. A guard, a hit taken or a pause lets it run down.
 top:{name:'Top',r:.42,h:1.72,walk:4.15,run:9.4,jump:9.8,dash:20.5,back:13,spin:1,frail:1.06,moves:{
  L1:m({s:7,a:3,r:12,dmg:23,reach:1.35,w:.6,adv:[[1,8,4.8]],n:{L:'L2',H:'SW'}}),
  L2:m({s:7,a:3,r:13,dmg:25,reach:1.35,w:.6,adv:[[1,8,5]],hs:19,n:{L:'L3',H:'WH'}}),
  L3:m({s:8,a:3,r:13,dmg:32,reach:1.5,w:.7,adv:[[1,9,5.2]],hs:22,p:2,st:6,n:{L:'L4',H:'WH'}}),
  L4:m({s:11,a:4,r:20,dmg:52,reach:1.7,w:.85,y1:2.3,adv:[[2,11,6]],kb:12,ku:5,g:18,p:3,st:11}),
  SW:m({s:9,a:4,r:15,dmg:32,reach:1.6,w:.8,y0:-.2,y1:1,adv:[[1,9,4.8]],hs:28,kb:.8,g:10,p:2,st:7,n:{L:'L3',H:'WH'}}),
  // the whirl walks its victim along, then the screw kick comes out of it
  WH:m({s:8,a:25,r:14,dmg:11,reach:1.35,w:.8,adv:[[1,33,4.6]],hs:20,kb:4.2,multi:6,g:5,en:2,st:2,p:2,track:30,late:24,n:{L:'L4',H:'DR'}}),
  DR:m({s:10,a:8,r:21,dmg:62,reach:1.65,w:.7,adv:[[3,18,11]],kb:17,ku:5.5,g:22,p:3,st:12}),
  H1:m({s:16,a:5,r:20,dmg:70,reach:1.75,w:1.2,adv:[[5,16,7]],kb:12,ku:4.8,g:30,p:3,st:10,bs:18,track:12}),
  A1:m({air:1,s:6,a:4,r:11,dmg:26,reach:1.5,w:.75,y0:-1,y1:2.2,kb:2,ku:4.6}),
  A3:m({air:1,s:11,a:7,r:15,dmg:64,reach:1.6,y0:-1.6,y1:2.1,kb:4.5,ku:-17,g:20,p:3,st:11}),
  DA:m({s:6,a:8,r:17,dmg:50,reach:1.5,w:.75,adv:[[0,13,15]],kb:10,ku:4.6,g:15,p:2,st:8}),
  T:m({s:8,a:3,r:22,dmg:110,reach:1.35,y1:1.7,adv:[[1,9,6]],grab:1,p:3,st:4,kb:12,ku:6}),
  S:m({s:14,a:1,r:17,dmg:48,reach:0,cost:15,proj:'toy',track:14}),
  B:m({s:12,a:24,r:18,dmg:15,reach:1.4,w:.8,adv:[[8,36,13]],hs:22,kb:12,multi:6,cost:24,g:7,en:0,st:3,p:2,track:20,armor:[4,24],n:{L:'L4',H:'DR'},late:28}),
  U:m({s:17,a:22,r:32,dmg:0,reach:1.6,w:.8,cost:100,ult:1,g:55,bs:26,adv:[[17,39,22]],track:39,p:3})}},
 // Barely moves. Every touch leaves a charge on you, and a snap of the fingers sets them off. Without charges his heavies are light; a hit taken shakes one loose.
 coil:{name:'Coil',r:.42,h:1.85,walk:3.8,run:8.7,jump:9.6,dash:19,back:14,frail:.98,moves:{
  L1:m({s:6,a:3,r:11,dmg:27,reach:1.65,w:.5,adv:[[1,8,4.4]],tag:1,n:{L:'L2',H:'SH'}}),
  L2:m({s:7,a:3,r:12,dmg:30,reach:1.6,adv:[[1,9,4.8]],hs:22,tag:1,p:2,n:{L:'L3',H:'ZP'}}),
  L3:m({s:10,a:4,r:19,dmg:54,reach:1.7,w:.7,adv:[[2,11,5.5]],kb:12,ku:4.8,g:18,p:3,st:10,tag:1}),
  SH:m({s:10,a:4,r:14,dmg:36,reach:1.7,w:.6,adv:[[1,10,4.5]],hs:38,kb:.5,g:12,p:2,st:8,tag:1,n:{L:'PM',H:'ZP'}}),
  PM:m({s:11,a:4,r:20,dmg:66,reach:1.9,w:.8,adv:[[2,11,7]],kb:15,ku:5,g:20,p:3,st:11,tag:1}),
  ZP:m({s:12,a:4,r:20,dmg:56,reach:2.4,w:.9,y1:2.6,adv:[[2,12,3]],kb:11,ku:6,g:22,p:3,st:11,zap:1}),
  H1:m({s:16,a:4,r:19,dmg:62,reach:2.5,w:.9,y1:2.6,adv:[[6,16,4]],kb:12,ku:5,g:28,p:3,st:10,bs:18,track:13,zap:1}),
  SK:m({s:24,a:3,r:15,dmg:50,reach:0,sky:9,y0:-1,y1:5,kb:5,ku:7,g:26,bs:20,p:3,st:11,track:15,zap:1}),
  A1:m({air:1,s:6,a:3,r:11,dmg:26,reach:1.6,y0:-1,y1:2.2,kb:2,ku:4.6,tag:1}),
  A3:m({air:1,s:11,a:6,r:15,dmg:58,reach:1.7,w:.7,y0:-1.6,y1:2.2,kb:4.5,ku:-17,g:20,p:3,st:11,zap:1}),
  DA:m({s:6,a:7,r:16,dmg:54,reach:1.55,adv:[[0,13,14]],kb:9,ku:4.5,g:15,p:2,st:8,tag:1}),
  T:m({s:8,a:3,r:22,dmg:112,reach:1.4,y1:1.7,adv:[[1,9,5.5]],grab:1,p:3,st:4,kb:9,ku:6}),
  S:m({s:14,a:1,r:14,dmg:44,reach:0,cost:12,proj:'orb',track:14}),
  B:m({s:14,a:6,r:17,dmg:76,reach:1.6,w:.75,adv:[[7,18,21]],cost:25,kb:9,ku:5,g:22,p:3,st:10,track:14,inv:[7,13],tag:1}),
  U:m({s:17,a:22,r:32,dmg:0,reach:1.6,w:.8,cost:100,ult:1,g:55,bs:26,adv:[[17,39,22]],track:39,p:3})}},
 // A red plastic chair. In her hands it is long and heavy; thrown or kicked away it stays where it landed, her bare kicks come out sooner, and anyone knocked into it pays for it.
 chair:{name:'Chair',r:.41,h:1.7,walk:4,run:9,jump:9.7,dash:19.5,back:13.5,frail:.96,bare:{L1:'F1',H1:'FH',S:'GT',B:'GT'},moves:{
  L1:m({s:7,a:3,r:11,dmg:31,reach:1.8,w:.6,adv:[[1,8,4.5]],hs:20,g:10,n:{L:'L2',H:'TR'}}),
  L2:m({s:8,a:3,r:12,dmg:35,reach:1.75,w:.9,adv:[[1,9,5]],hs:22,g:10,p:2,n:{L:'L3',H:'KT'}}),
  L3:m({s:12,a:4,r:21,dmg:62,reach:1.75,w:.8,y1:2.6,adv:[[2,12,6]],kb:11,ku:5,g:22,p:3,st:11}),
  TR:m({s:10,a:4,r:15,dmg:34,reach:1.75,w:.8,y0:-.2,y1:1.1,adv:[[1,10,4.8]],hs:36,kb:.6,g:12,p:2,st:7,crumple:1,hit:1,n:{H:'ST'}}),
  ST:m({s:14,a:4,r:23,dmg:74,reach:1.5,w:.8,y0:-.3,adv:[[2,14,6]],kb:7,ku:4.8,g:24,p:3,st:13,slam:1.3}),
  KT:m({s:10,a:4,r:14,dmg:40,reach:1.7,w:.7,adv:[[1,10,5]],hs:30,kb:2.4,g:14,p:2,st:8,drop:1,n:{L:'F2',H:'FH'}}),
  F1:m({s:5,a:3,r:10,dmg:27,reach:1.4,adv:[[0,6,5]],n:{L:'F2',H:'FH'}}),
  F2:m({s:6,a:3,r:11,dmg:31,reach:1.45,adv:[[0,7,5.5]],hs:20,n:{L:'F3',H:'FH'}}),
  F3:m({s:9,a:4,r:18,dmg:54,reach:1.65,w:.8,y1:2.3,adv:[[1,9,6.5]],kb:15,ku:4.8,g:18,p:3,st:10}),
  FH:m({s:12,a:4,r:19,dmg:62,reach:1.75,w:.75,adv:[[3,12,8]],kb:17,ku:4.6,g:26,p:3,st:11,bs:17,track:10}),
  H1:m({s:17,a:5,r:21,dmg:80,reach:1.95,w:1.15,adv:[[6,17,6.5]],kb:13,ku:5,g:34,p:3,st:11,bs:19,track:13}),
  A1:m({air:1,s:6,a:3,r:11,dmg:26,reach:1.5,y0:-1,y1:2.2,kb:2,ku:4.6}),
  A3:m({air:1,s:11,a:6,r:15,dmg:66,reach:1.7,w:.7,y0:-1.6,y1:2.2,kb:4.5,ku:-17,g:21,p:3,st:11}),
  DA:m({s:7,a:8,r:17,dmg:52,reach:1.5,y1:1.3,adv:[[0,14,14]],kb:9,ku:5,g:15,p:2,st:8}),
  T:m({s:8,a:3,r:22,dmg:112,reach:1.4,y1:1.7,adv:[[1,9,5.5]],grab:1,p:3,st:4,kb:11,ku:6}),
  S:m({s:15,a:1,r:16,dmg:56,reach:0,cost:14,proj:'seat',track:15}),
  B:m({s:14,a:14,r:19,dmg:78,reach:1.45,w:.75,adv:[[5,28,14]],cost:25,kb:12,ku:5,g:26,p:3,st:11,track:14,armor:[4,26]}),
  GT:m({s:4,a:1,r:32,dmg:0,reach:0,fetch:1,inv:[2,12],track:0}),
  U:m({s:17,a:22,r:32,dmg:0,reach:1.6,w:.8,cost:100,ult:1,g:55,bs:26,adv:[[17,39,22]],track:39,p:3})}},
 // Plays while fighting. The strings flash a moment after every clean hit: carry on right then and the next one rings twice, louder each time in a row (see BEAT in game.js).
 guitar:{name:'Guitar',r:.42,h:1.82,walk:4,run:9,jump:9.7,dash:19.5,back:13.5,frail:.98,groove:1,moves:{
  L1:m({s:7,a:3,r:14,dmg:27,reach:1.7,w:.5,adv:[[1,8,4.5]],hs:22,n:{L:'L2',H:'KK'}}),
  L2:m({s:7,a:3,r:15,dmg:30,reach:1.65,w:.9,adv:[[1,8,5]],hs:27,p:2,n:{L:'L3',H:'RF'}}),
  L3:m({s:10,a:4,r:20,dmg:56,reach:1.75,w:.85,y1:2.5,adv:[[2,11,6]],kb:13,ku:5,g:20,p:3,st:11}),
  KK:m({s:9,a:3,r:16,dmg:36,reach:1.55,y1:1.2,adv:[[1,9,4.8]],hs:32,kb:.8,g:12,p:2,st:7,n:{L:'RF',H:'SM'}}),
  // the riff walks its victim backwards, six quick notes, then somebody has to end the song
  RF:m({s:8,a:26,r:17,dmg:11,reach:1.7,w:.75,adv:[[1,34,3.6]],hs:35,kb:3.2,multi:6,g:5,en:2,st:2,p:2,track:30,late:28,n:{L:'L3',H:'SM'}}),
  SM:m({s:13,a:4,r:22,dmg:68,reach:1.7,w:.85,y1:2.7,adv:[[2,13,6]],kb:10,ku:6,g:26,p:3,st:13,slam:1.4}),
  H1:m({s:17,a:4,r:20,dmg:74,reach:2.15,w:1.25,y1:2.4,adv:[[6,17,5]],kb:14,ku:5,g:32,p:3,st:11,bs:19,track:13}),
  A1:m({air:1,s:6,a:3,r:11,dmg:26,reach:1.6,y0:-1,y1:2.2,kb:2,ku:4.6}),
  A3:m({air:1,s:11,a:6,r:15,dmg:66,reach:1.65,w:.7,y0:-1.6,y1:2.2,kb:4.5,ku:-17,g:21,p:3,st:11}),
  DA:m({s:7,a:7,r:17,dmg:52,reach:1.7,adv:[[0,13,14]],kb:10,ku:4.6,g:15,p:2,st:8}),
  T:m({s:8,a:3,r:22,dmg:114,reach:1.4,y1:1.7,adv:[[1,9,5.5]],grab:1,p:3,st:4,kb:8,ku:6}),
  S:m({s:14,a:1,r:17,dmg:36,reach:0,cost:14,proj:'chord',track:14}),
  B:m({s:12,a:16,r:19,dmg:74,reach:1.45,w:.75,y1:1.5,adv:[[4,28,15]],cost:25,kb:9,ku:6.5,g:24,p:3,st:11,track:12}),
  U:m({s:17,a:22,r:32,dmg:0,reach:1.6,w:.8,cost:100,ult:1,g:55,bs:26,adv:[[17,39,22]],track:39,p:3})}},
 // Lights for a whip, presents for everything else. A present left on the floor bursts under whoever treads on it; the one who left it opens it and feels better.
 tree:{name:'Christmas Tree',r:.45,h:1.95,walk:3.75,run:8.6,jump:9.5,dash:18.5,back:13.5,frail:.98,rng:1.8,moves:{
  L1:m({s:8,a:3,r:12,dmg:27,reach:2.25,w:.5,adv:[[2,9,3.4]],hs:20,n:{L:'L2',H:'TW'}}),
  L2:m({s:8,a:3,r:13,dmg:30,reach:2.15,w:.95,adv:[[2,9,3.8]],hs:22,n:{L:'L3',H:'GB'}}),
  L3:m({s:12,a:4,r:20,dmg:58,reach:2.3,w:.7,y1:2.8,adv:[[3,12,4.5]],kb:12,ku:5,g:19,p:3,st:11}),
  // the string goes round its victim and the current does the rest
  TW:m({s:10,a:20,r:16,dmg:12,reach:2.35,w:.7,y1:1.6,hs:29,kb:-1.4,multi:6,g:5,en:2,st:3,p:2,track:12,late:30,n:{L:'L3',H:'GS'}}),
  GS:m({s:13,a:4,r:22,dmg:70,reach:1.7,w:.85,y1:2.7,adv:[[2,13,7]],kb:9,ku:6,g:26,p:3,st:13,slam:1.4}),
  // hands it over with both arms. The bow burns down in the victim's hold, see FUSE in game.js
  GB:m({s:10,a:3,r:20,dmg:34,reach:1.75,adv:[[1,10,5]],hs:42,kb:.3,g:12,p:2,st:7,crumple:1,hit:1,gift:1,late:22,n:{L:'L3'}}),
  H1:m({s:17,a:5,r:21,dmg:78,reach:1.85,w:1.15,adv:[[6,17,6.5]],kb:14,ku:5,g:34,p:3,st:11,bs:19,track:13}),
  A1:m({air:1,s:7,a:3,r:12,dmg:27,reach:2.05,y0:-1.2,y1:2.3,kb:2,ku:4.6}),
  A3:m({air:1,s:12,a:6,r:15,dmg:66,reach:1.65,w:.75,y0:-1.6,y1:2.2,kb:4.5,ku:-17,g:21,p:3,st:11}),
  DA:m({s:8,a:7,r:18,dmg:54,reach:1.55,w:.7,adv:[[0,14,13]],kb:11,ku:4.6,g:16,p:2,st:8}),
  T:m({s:8,a:3,r:22,dmg:112,reach:1.5,y1:1.7,adv:[[1,9,5.5]],grab:1,p:3,st:4,kb:10,ku:6}),
  S:m({s:14,a:1,r:17,dmg:46,reach:0,cost:14,proj:'gift',track:14}),
  B:m({s:15,a:6,r:20,dmg:72,reach:0,radial:2.35,y0:-.5,y1:2.2,cost:24,kb:12,ku:5,g:26,p:3,st:11,track:10,armor:[4,15],set:1}),
  U:m({s:17,a:22,r:32,dmg:0,reach:1.7,w:.8,cost:100,ult:1,g:55,bs:26,adv:[[17,39,22]],track:39,p:3})}},
 // Every clean hit makes the lamp burn brighter: longer arms, harder fists. Let it go in one flash, or hold on too long and the filament snaps (see LAMP in game.js).
 bulb:{name:'Light Bulb',r:.42,h:1.95,walk:4,run:9.1,jump:9.7,dash:19.8,back:13.8,frail:.96,moves:{
  L1:m({s:6,a:3,r:11,dmg:28,reach:1.55,adv:[[1,7,4.6]],n:{L:'L2',H:'BK'}}),
  L2:m({s:7,a:3,r:12,dmg:32,reach:1.55,adv:[[1,8,5]],hs:20,p:2,n:{L:'L3',H:'SP'}}),
  L3:m({s:10,a:4,r:20,dmg:58,reach:1.7,w:.7,y1:2.6,adv:[[2,11,6]],kb:11,ku:5.6,g:18,p:3,st:11}),
  BK:m({s:9,a:3,r:15,dmg:36,reach:1.55,w:.8,adv:[[1,9,4.8]],hs:34,kb:.6,g:12,p:2,st:7,crumple:1,n:{L:'SP',H:'FB'}}),
  // both lamps round and round, five touches
  SP:m({s:8,a:21,r:15,dmg:13,reach:1.5,w:.75,adv:[[1,28,3]],hs:27,kb:2,multi:5,g:5,en:2,st:3,p:2,track:24,late:25,n:{L:'L3',H:'FB'}}),
  FB:m({s:12,a:4,r:21,dmg:58,reach:1.8,w:.9,y1:2.5,adv:[[2,12,6]],kb:15,ku:5,g:24,p:3,st:12,flash:1}),
  H1:m({s:16,a:4,r:20,dmg:72,reach:1.9,ray:.5,w:.8,y1:2.4,adv:[[5,16,6]],kb:13,ku:4.8,g:31,p:3,st:11,bs:18,track:12}),
  A1:m({air:1,s:6,a:3,r:11,dmg:27,reach:1.55,y0:-1,y1:2.2,kb:2,ku:4.6}),
  A3:m({air:1,s:11,a:6,r:15,dmg:66,reach:1.65,w:.7,y0:-1.6,y1:2.2,kb:4.5,ku:-17,g:21,p:3,st:11}),
  DA:m({s:6,a:7,r:17,dmg:52,reach:1.55,adv:[[0,12,14]],kb:10,ku:4.6,g:15,p:2,st:8}),
  T:m({s:8,a:3,r:22,dmg:112,reach:1.4,y1:1.7,adv:[[1,9,5.5]],grab:1,p:3,st:4,kb:10,ku:6}),
  S:m({s:13,a:1,r:17,dmg:46,reach:0,cost:14,proj:'glim',track:13}),
  B:m({s:14,a:4,r:18,dmg:50,reach:0,radial:2.1,y0:-.5,y1:2.6,cost:22,kb:10,ku:5,g:26,p:3,st:11,track:12,flash:1,daze:1}),
  U:m({s:17,a:22,r:32,dmg:0,reach:1.6,w:.8,cost:100,ult:1,g:55,bs:26,adv:[[17,39,22]],track:39,p:3})}}};
// What the menus teach. test/sim.test.js plays every one of these, so the list cannot drift from the frame data.
export const COMBOS={
 kite:{style:'สายลอย เร็วและต่อยาว',list:[['JJJJJ','รัวแล้วเตะปลิว'],['JKJJJK','เตะลอย ต่อกลางอากาศ'],['JJKJJ','วาร์ปไขว้หลัง รัวต่อ'],['JJKKJJJK','วาร์ปแล้วเตะลอย']]},
 anvil:{style:'สายจับ ทุบและกระแทก',list:[['JJJ','ต่อยแล้วทุบพื้น'],['JKKK','ชกพับ จับฟาด หวดปลิว'],['JJKK','ดันยาว หวดใส่เสา'],['JJKJ','ดันยาว ทุบพื้น']]},
 spindle:{style:'สายคุมระยะ ปักเข็มแล้วเรียกกลับ',list:[['JJJ','แทงไกล แล้วปักเข็ม'],['JKJ','เกี่ยวเข้ามา ฟันสวน'],['JJKK','เย็บติดพื้น เรียกเข็มแทงหลัง'],['K','มีเข็มปักอยู่: เรียกกลับ']]},
 gong:{style:'สายสวนกลับ รับด้วยฆ้องแล้วคืน',list:[['JJJ','ศอก เข่า ก้านคอ เก็บจังหวะ'],['JKJ','เตะขา เข่าลอย เก็บจังหวะ'],['JJKK','ตีเข่ารัว แล้วฟาดฆ้อง'],['L','ยกฆ้องรับหมัด สวนทันที'],['K','ปล่อยจังหวะที่เก็บไว้']]},
 top:{style:'สายบุก ยิ่งตียิ่งหมุนเร็ว',list:[['JJJJ','หมุนตีรัว แล้วเตะปลิว'],['JKJJ','กวาดขา แล้วหมุนเตะปลิว'],['JJKK','หมุนเป็นพายุ แล้วถีบสว่าน'],['L','ปล่อยลูกข่างวิ่งใส่']]},
 coil:{style:'สายฝากประจุ แล้วสั่งฟ้าผ่า',list:[['JJJ','แตะสามที ฝากประจุครบ'],['JJK','ฝากประจุ แล้วสั่งฟ้าผ่า'],['JKJ','ช็อตให้ชา แล้วซัดฝ่ามือ'],['K','มีประจุฝากไว้: ฟ้าผ่าได้จากไกล'],['L','ลูกไฟฟ้าลอยช้า โดนแล้วฝากประจุ']]},
 chair:{style:'สายเก้าอี้ ขว้างทิ้งแล้วเตะรัว',list:[['JJJ','ฟาดสองที แล้วทุ่มลงหัว'],['JKK','เกี่ยวขาให้ล้ม แล้วนั่งทับ'],['JJKJJ','ถีบเก้าอี้ไปตั้งข้างหลัง เตะอัดใส่'],['L','ขว้างเก้าอี้ กดซ้ำเพื่อพุ่งไปเก็บ'],['K','มือเปล่า: เตะปลิวใส่เก้าอี้ที่ตั้งอยู่']]},
 guitar:{style:'สายจังหวะ กดตอนสายวาบ ตีซ้ำฟรี',list:[['JJJ','จิ้ม ดีด แล้วหวดทั้งตัวกีตาร์'],['JKJJ','เตะขา รัวริฟฟ์ แล้วหวดปลิว'],['JJKK','รัวริฟฟ์ แล้วทุบลงหัว'],['J','โดนแล้วกดต่อตอนสายวาบ: ตีซ้ำฟรี'],['L','คอร์ดพุ่งไป แล้วสะท้อนกลับมาตีหลัง']]},
 tree:{style:'สายกับดัก แส้ไฟกับกล่องระเบิด',list:[['JJJ','แส้ไฟสามที ปิดด้วยฟาดปลิว'],['JKK','มัดด้วยสายไฟ ช็อต แล้วทุบด้วยกล่อง'],['JJKJ','ยัดกล่องระเบิดใส่มือ แล้วฟาดกลางอากาศ'],['L','โยนกล่องกับดัก เก็บเองได้เลือดคืน'],['L','กดพร้อมทิศ: หมุนสายไฟ จุดระเบิดทุกกล่อง']]},
 bulb:{style:'สายสะสมแสง ยิ่งตียิ่งสว่าง ค้างนานหลอดขาด',list:[['JJJ','แย็บสองหมัด แล้วเสยปลิว'],['JKK','ศอกให้งอ แล้วปล่อยแสงอัดหน้า'],['JJKJ','ควงหมัดหลอดไฟ แล้วเสยปลิว'],['L','ขว้างหลอดไฟ แตกแล้ววาบ'],['L','กดพร้อมทิศ: ปล่อยแสงทั้งหมด ศัตรูตาพร่า']]}};
export const PROJ={
 crescent:{spd:19,life:75,r:.7,y0:.2,y1:1.8,dmg:52,g:12,hs:22,bs:14,kb:6,ku:0,st:6,p:2},
 wave:{spd:12.5,life:75,r:.85,y0:-.2,y1:.8,dmg:66,g:22,hs:20,bs:18,kb:4,ku:8,st:7,p:3,hop:1},
 pin:{spd:25,life:34,r:.4,y0:.5,y1:1.9,dmg:50,g:10,hs:22,bs:14,kb:4,ku:0,st:6,p:2,stick:1},
 tone:{spd:15,life:44,r:.75,y0:0,y1:2,dmg:50,g:14,hs:22,bs:15,kb:7,ku:0,st:6,p:2},
 toy:{spd:11.5,life:72,r:.55,y0:-.3,y1:1,dmg:48,g:12,hs:25,bs:14,kb:4,ku:0,st:6,p:2},
 orb:{spd:7.4,life:110,r:.65,y0:-.1,y1:1.9,dmg:52,g:12,hs:26,bs:15,kb:3,ku:0,st:6,p:2,tag:1},
 seat:{spd:15,life:36,r:.6,y0:-.1,y1:1.8,dmg:56,g:16,hs:26,bs:16,kb:6,ku:0,st:8,p:2},
 chord:{spd:14,life:74,r:.7,y0:-.1,y1:1.9,dmg:36,g:9,hs:23,bs:14,kb:3,ku:0,st:5,p:2,turn:37},
 gift:{spd:12.5,life:28,r:.55,y0:-.1,y1:1.7,dmg:46,g:14,hs:26,bs:15,kb:6,ku:0,st:8,p:2,lay:1},
 glim:{spd:16.5,life:62,r:.5,y0:-.1,y1:1.8,dmg:48,g:12,hs:24,bs:14,kb:5,ku:0,st:7,p:2},
 home:{spd:27,life:90,r:.5,y0:.2,y1:2,dmg:50,g:12,hs:24,bs:14,kb:3,ku:5.6,st:6,p:2,home:1}};
// Cinematic finishers: length in frames, [frame, damage, weight] hits
export const CINE={
 kite:{name:'Cyclone Blitz',end:-2.2,len:250,hits:[[62,18,2],[92,26,2],[108,26,2],[124,26,2],[140,26,2],[156,30,2],[196,148,3]]},
 anvil:{name:'Forgefall',end:-.2,len:250,hits:[[14,20,2],[58,70,3],[88,70,3],[186,160,3]]},
 spindle:{name:'Final Stitch',end:-2.4,len:250,hits:[[14,20,2],[52,24,2],[76,24,2],[100,24,2],[124,28,2],[190,176,3]]},
 gong:{name:'Final Bell',end:-2.1,len:250,hits:[[16,22,2],[54,26,2],[74,26,2],[94,28,2],[114,30,2],[188,168,3]]},
 top:{name:'Heaven Drill',end:-2.2,len:250,hits:[[14,20,2],[74,24,2],[92,24,2],[110,24,2],[128,28,2],[146,28,2],[190,164,3]]},
 coil:{name:'Blackout',end:-2.6,len:250,hits:[[16,22,2],[72,26,2],[96,26,2],[116,28,2],[132,28,2],[186,168,3]]},
 chair:{name:'Full House',end:-2.4,len:250,hits:[[14,20,2],[66,24,2],[84,24,2],[102,26,2],[120,28,2],[138,28,2],[188,166,3]]},
 guitar:{name:'Last Encore',end:-2.2,len:250,hits:[[14,20,2],[70,24,2],[88,24,2],[106,26,2],[124,28,2],[142,28,2],[190,166,3]]},
 tree:{name:'Boxing Day',end:-2.2,len:250,hits:[[14,20,2],[70,24,2],[88,24,2],[106,26,2],[124,28,2],[142,28,2],[190,166,3]]},
 bulb:{name:'Bright Idea',end:-2.4,len:250,hits:[[14,22,2],[84,26,2],[102,26,2],[118,28,2],[132,30,2],[186,184,3]]}};
