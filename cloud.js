// Optional accounts and trip sync. Does nothing until config.js holds a Firebase web config.
// Access is enforced by firestore.rules on Google's servers, not by this file.
(async()=>{
 const config=window.FIREBASE_CONFIG;if(!config)return;
 const box=$('account'),note=el('p'),row=el('div',null,'row'),share=el('div');note.setAttribute('role','status');box.append(row,share,note);box.hidden=false;
 const say=t=>note.textContent=t,button=(t,f)=>{const b=el('button',t);b.onclick=f;return b};
 let A,F,auth,db;
 try{const at=n=>`https://www.gstatic.com/firebasejs/13.5.1/firebase-${n}.js`,[app,a,f]=await Promise.all([import(at('app')),import(at('auth')),import(at('firestore'))]);
  A=a;F=f;const root=app.initializeApp(config);auth=A.getAuth(root);db=F.getFirestore(root)}catch(e){say('Sign-in couldn’t load. Your places still work on this device.');return}

 let me=null,trips=[],trip='',rev=0,synced='',timer,busy=false,stop=null,sending='',want='';
 const snapshot=()=>JSON.stringify({p:[...P,...W].map(p=>p.pid?{...p,d:undefined,gd:undefined}:p),info,edits,starts,chosen:[...chosen],days:$('days').value,start:$('start').value,end:$('end').value});
 const empty=()=>JSON.stringify({p:[],info:[],edits:{},starts:{},chosen:[]});
 const current=()=>trips.find(t=>t.id==trip),owns=t=>t&&t.owner==me.uid;

 // Data written by someone else is checked before it replaces what's on screen
 function apply(t){let d;try{d=JSON.parse(t.data)}catch(e){say('That trip couldn’t be read.');return}
  const good=p=>p&&typeof p.n=='string'&&typeof p.k=='string'&&(p.pid?true:isFinite(p.la)&&isFinite(p.lo));
  const all=(Array.isArray(d.p)?d.p:[]).filter(good);W=all.filter(p=>p.pid&&(p.la==null||age(p)>30));for(const p of W){delete p.la;delete p.lo}P=all.filter(p=>!W.includes(p));
  info=Array.isArray(d.info)?d.info.map(String):[];edits=d.edits||{};starts=d.starts||{};chosen.clear();for(const[k,v]of Array.isArray(d.chosen)?d.chosen:[])chosen.set(k,v);
  area=0;cur=0;sel=-1;open='';added='';startShown=undefined;Q=P.length?areas()[0].list:[];
  if(d.days)$('days').value=d.days;else if(P.length)suggest();if(d.start)$('start').value=d.start;if(d.end)$('end').value=d.end;
  rev=t.rev;keep();keepChosen();render();synced=snapshot();if(G)refreshAdded().catch(()=>{})}

 // Every write moves rev on by one; if someone else got there first, nothing is overwritten
 async function write(id,expected,fields){const ref=F.doc(db,'trips',id);
  await F.runTransaction(db,async tx=>{const now=(await tx.get(ref)).data();if(!now||now.rev!==expected)throw new Error('stale');tx.update(ref,{...fields,rev:expected+1,by:me.email,updatedAt:F.serverTimestamp()})})}
 async function push(){clearTimeout(timer);if(!me||!trip)return;if(busy){later();return}const json=snapshot(),id=trip,was=rev;if(json==synced)return;busy=true;sending=json;
  try{await write(id,was,{data:json});if(trip==id){rev=Math.max(rev,was+1);synced=json}say('Saved.')}
  catch(e){if(e.message=='stale'){const t=(await F.getDoc(F.doc(db,'trips',id))).data();if(t&&trip==id){apply(t);say(`${t.by} changed this trip at the same time, so your last change wasn’t saved. Make it again.`)}}
   else{say('Not saved yet. Will try again.');timer=setTimeout(push,30000)}}
  busy=false}
 const later=()=>{clearTimeout(timer);timer=setTimeout(push,800)};
 window.changed=()=>{if(me&&trip&&snapshot()!=synced)later()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)push()});

 function open_(id){trip=id;const t=current();if(!t)return;try{localStorage.setItem('fp-trip',id)}catch(e){}apply(t);draw()}
 async function create(name,data){const ref=F.doc(F.collection(db,'trips'));want=ref.id;
  await F.setDoc(ref,{name,owner:me.uid,members:[me.email],data,rev:1,by:me.email,updatedAt:F.serverTimestamp()})}
 async function setMembers(members){const t=current(),was=rev;try{await write(t.id,was,{members});rev=Math.max(rev,was+1);say('Sharing updated.')}catch(e){say('Couldn’t change sharing. Try again.')}}

 function draw(){row.replaceChildren();share.replaceChildren();
  if(!me){row.append(button('Sign in with Google',()=>A.signInWithPopup(auth,new A.GoogleAuthProvider()).catch(()=>say('Sign-in didn’t finish.'))));return}
  const pick=el('select',null,'g');pick.setAttribute('aria-label','Trip');for(const t of trips){const o=el('option',t.name+(t.members.length>1?' (shared)':''));o.value=t.id;pick.append(o)}pick.value=trip;
  pick.onchange=async()=>{await push();open_(pick.value)};
  row.append(pick,button('New trip',async()=>{const name=prompt('Name for the new trip')?.trim().slice(0,60);if(!name)return;await push();try{await create(name,empty())}catch(e){want='';say('Couldn’t create the trip.')}}),button('Sign out',signOut));
  const t=current();if(!t)return;const d=el('details');d.open=!!share.dataset.open;d.ontoggle=()=>share.dataset.open=d.open?'1':'';d.append(el('summary',`Signed in as ${me.email} · sharing`));
  for(const m of t.members){const line=el('div',null,'row');line.append(el('span',m,'g'));if(owns(t)&&m!=me.email){const b=button('Remove',()=>setMembers(t.members.filter(x=>x!=m)));b.setAttribute('aria-label','Remove '+m);line.append(b)}d.append(line)}
  if(owns(t)){const line=el('div',null,'row'),to=el('input');to.type='email';to.className='g';to.placeholder='Their Google email';to.setAttribute('aria-label','Email to share with');
   line.append(to,button('Share',()=>{const m=to.value.trim().toLowerCase();if(!/^[^@\s/]+@[^@\s/]+$/.test(m)){say('Enter an email address.');return}if(!t.members.includes(m))setMembers([...t.members,m])}));
   d.append(line,el('small','They also need to be on your invite list in Firebase.'),el('br'),button('Delete this trip',async()=>{if(!confirm(`Delete “${t.name}” for everyone on it? This can’t be undone.`))return;clearTimeout(timer);trip='';apply({data:empty(),rev:0});try{await F.deleteDoc(F.doc(db,'trips',t.id))}catch(e){open_(t.id);say('Couldn’t delete it.')}}))}
  share.append(d)}

 // Signing out removes this person's trip from the browser
 async function signOut(){await push();forget();await A.signOut(auth);location.reload()}
 function forget(){for(const k of['fp','fp2','fp2-info','fp2-starts','fp2-edits','fp-chosen','fp-trip','fp-owner'])try{localStorage.removeItem(k)}catch(e){}}

 A.onAuthStateChanged(auth,async user=>{stop?.();stop=null;me=null;trip='';trips=[];
  if(!user){draw();say('Sign in to save trips and share them. Invited people only.');return}
  const email=user.email.toLowerCase();let ok=false;try{ok=(await F.getDoc(F.doc(db,'allow',email))).exists()}catch(e){}
  if(!ok){await A.signOut(auth);say(`${email} isn’t on the invite list.`);return}
  me={uid:user.uid,email};
  say('');
  // Another account's leftovers in this browser are never copied into this one
  let owner=null;try{owner=localStorage.getItem('fp-owner')}catch(e){}
  const mine=owner&&owner!=me.uid?empty():snapshot();try{localStorage.setItem('fp-owner',me.uid)}catch(e){}
  try{const key=(await F.getDoc(F.doc(db,'config','maps'))).data()?.key;if(key)useSharedKey(key)}catch(e){}
  let first=true;
  stop=F.onSnapshot(F.query(F.collection(db,'trips'),F.where('members','array-contains',me.email)),async snap=>{if(snap.metadata.hasPendingWrites||snap.metadata.fromCache)return;
   trips=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.name.localeCompare(b.name));
   if(first){first=false;if(!trips.some(t=>owns(t))){try{await create('My trip',mine)}catch(e){say('Couldn’t create your trip.')}return}}
   if(want&&trips.some(x=>x.id==want)){const id=want;want='';open_(id);return}
   const t=current();
   if(!t){let last;try{last=localStorage.getItem('fp-trip')}catch(e){}const next=trips.find(x=>x.id==(trip||last))||trips.find(owns)||trips[0];if(next)open_(next.id);else{if(trip){trip='';apply({data:empty(),rev:0})}draw()}return}
   if(t.rev>rev){if(t.data==snapshot()){rev=t.rev;synced=t.data}else if(t.data==synced||t.data==sending)rev=t.rev;else{apply(t);say(`Updated with changes from ${t.by}.`)}}
   draw()},()=>say('Couldn’t load your trips. Check the database rules are published.'));
 });
})();
