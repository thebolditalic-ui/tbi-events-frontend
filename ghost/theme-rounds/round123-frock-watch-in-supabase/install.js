/* How a theme round for the Frock Watch page is installed (2027-01-01). Same method as tools/ghost-theme-round.js, for any number of files and for new ones.
   In a signed-in Ghost admin tab: put the payload into window.__pay ({edits, put, drop}), run this file, run await __step1(), read what it
   says, run await __step2('edger-7-roundNN-what-it-does'). STEP 1 changes nothing on the site. STEP 2 uploads, activates, compares the design
   settings, and goes back to the old theme if they differ. */
window.__step1 = async function () {
  const st = window.__round = {step:'start'}, pay = window.__pay;
  const H={'Accept-Version':'v5.0'}, api=(p,o={})=>fetch('/ghost/api/admin/'+p,Object.assign({credentials:'include'},o,{headers:Object.assign({},H,o.headers||{})}));
  const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''), sha=async u8=>hex(await crypto.subtle.digest('SHA-256',u8));
  const pipe=async(u8,S)=>new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(S)).arrayBuffer());
  const T=new Uint32Array(256); for(let i=0;i<256;i++){let c=i; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; T[i]=c>>>0;}
  const crc32=u8=>{let c=0xFFFFFFFF; for(let i=0;i<u8.length;i++) c=T[(c^u8[i])&0xFF]^(c>>>8); return (c^0xFFFFFFFF)>>>0;};
  const parse=buf=>{const dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength); let e=buf.length-22; while(e>=0&&dv.getUint32(e,true)!==0x06054b50) e--; if(e<0) throw new Error('no end record');
    const n=dv.getUint16(e+10,true); let p=dv.getUint32(e+16,true); const ents=[];
    for(let i=0;i<n;i++){ if(dv.getUint32(p,true)!==0x02014b50) throw new Error('bad central header '+i);
      const t={vmade:dv.getUint16(p+4,true),vneed:dv.getUint16(p+6,true),flags:dv.getUint16(p+8,true),method:dv.getUint16(p+10,true),time:dv.getUint16(p+12,true),date:dv.getUint16(p+14,true),crc:dv.getUint32(p+16,true),csize:dv.getUint32(p+20,true),usize:dv.getUint32(p+24,true),nlen:dv.getUint16(p+28,true),xlen:dv.getUint16(p+30,true),clen:dv.getUint16(p+32,true),iattr:dv.getUint16(p+36,true),xattr:dv.getUint32(p+38,true),off:dv.getUint32(p+42,true)};
      t.nameBytes=buf.slice(p+46,p+46+t.nlen); t.name=new TextDecoder().decode(t.nameBytes); t.cextra=buf.slice(p+46+t.nlen,p+46+t.nlen+t.xlen); t.comment=buf.slice(p+46+t.nlen+t.xlen,p+46+t.nlen+t.xlen+t.clen);
      if(dv.getUint32(t.off,true)!==0x04034b50) throw new Error('bad local header '+t.name);
      const ln=dv.getUint16(t.off+26,true), lx=dv.getUint16(t.off+28,true); t.data=buf.subarray(t.off+30+ln+lx,t.off+30+ln+lx+t.csize); ents.push(t); p+=46+t.nlen+t.xlen+t.clen; }
    return ents; };
  const body=async t=>t.method===8?await pipe(t.data,new DecompressionStream('deflate-raw')):(t.method===0?t.data:(()=>{throw new Error('method '+t.method+' '+t.name)})());
  const fill=async(t,raw)=>{t.crc=crc32(raw); t.usize=raw.length; t.data=await pipe(raw,new CompressionStream('deflate-raw')); t.csize=t.data.length; t.method=8;};
  const build=ents=>{const parts=[]; let off=0;
    for(const t of ents){const fl=t.flags&~0x0008, lh=new Uint8Array(30+t.nameBytes.length), v=new DataView(lh.buffer);
      v.setUint32(0,0x04034b50,true); v.setUint16(4,t.vneed,true); v.setUint16(6,fl,true); v.setUint16(8,t.method,true); v.setUint16(10,t.time,true); v.setUint16(12,t.date,true); v.setUint32(14,t.crc,true); v.setUint32(18,t.csize,true); v.setUint32(22,t.usize,true); v.setUint16(26,t.nameBytes.length,true); v.setUint16(28,0,true); lh.set(t.nameBytes,30); parts.push(lh,t.data); t.newOff=off; off+=lh.length+t.data.length;}
    const cd=off;
    for(const t of ents){const fl=t.flags&~0x0008, ch=new Uint8Array(46+t.nameBytes.length+t.cextra.length+t.comment.length), v=new DataView(ch.buffer);
      v.setUint32(0,0x02014b50,true); v.setUint16(4,t.vmade,true); v.setUint16(6,t.vneed,true); v.setUint16(8,fl,true); v.setUint16(10,t.method,true); v.setUint16(12,t.time,true); v.setUint16(14,t.date,true); v.setUint32(16,t.crc,true); v.setUint32(20,t.csize,true); v.setUint32(24,t.usize,true); v.setUint16(28,t.nameBytes.length,true); v.setUint16(30,t.cextra.length,true); v.setUint16(32,t.comment.length,true); v.setUint16(36,t.iattr,true); v.setUint32(38,t.xattr,true); v.setUint32(42,t.newOff,true);
      ch.set(t.nameBytes,46); ch.set(t.cextra,46+t.nameBytes.length); ch.set(t.comment,46+t.nameBytes.length+t.cextra.length); parts.push(ch); off+=ch.length;}
    const eo=new Uint8Array(22), v=new DataView(eo.buffer); v.setUint32(0,0x06054b50,true); v.setUint16(8,ents.length,true); v.setUint16(10,ents.length,true); v.setUint32(12,off-cd,true); v.setUint32(16,cd,true); parts.push(eo); return new Blob(parts,{type:'application/zip'}); };
  try {
    const active=(await (await api('themes/')).json()).themes.find(t=>t.active); st.active=active.name;
    st.settingsBefore=JSON.stringify((await (await api('custom_theme_settings/')).json()).custom_theme_settings.map(s=>[s.key,s.value]));
    const zr=await api('themes/'+active.name+'/download/'); if(!zr.ok) throw new Error('download '+zr.status);
    const buf=new Uint8Array(await zr.arrayBuffer()); st.zipBytes=buf.length; const ents=parse(buf); st.entries=ents.length; window.__oldZip=new Blob([buf],{type:'application/zip'});
    const pk=ents.filter(t=>/(^|\/)package\.json$/.test(t.name)&&!/node_modules/.test(t.name)).sort((a,b)=>a.name.length-b.name.length)[0], root=pk.name.slice(0,-'package.json'.length); st.root=root||'(none)';
    const find=f=>ents.filter(t=>t.name===root+f), before={}; for(const t of ents) before[t.name]=t.crc; st.did=[];
    for(const e of pay.edits){const x=find(e.file); if(x.length!==1) throw new Error(e.file+' found '+x.length+' times'); let s=new TextDecoder().decode(await body(x[0]));
      for(const [a,b] of e.pairs){ if(s.split(a).length!==2) throw new Error(e.file+': an edit matched '+(s.split(a).length-1)+' times: '+a.slice(0,60)); s=s.replace(a,()=>b); }
      const raw=new TextEncoder().encode(s), h=await sha(raw); await fill(x[0],raw); st.did.push(e.file+(h===e.after?' (as tested)':' (edited; the rest of it is newer than the tested one)')); }
    for(const p of pay.put){const raw=Uint8Array.from(atob(p.b64),c=>c.charCodeAt(0)); if(await sha(raw)!==p.sha) throw new Error(p.file+' arrived damaged'); let t=find(p.file)[0];
      if(t){ if(!p.before) throw new Error(p.file+' is already in the theme'); if(await sha(await body(t))!==p.before) throw new Error(p.file+' was changed by somebody since'); }
      else { if(p.before) throw new Error(p.file+' is missing from the theme'); t={vmade:0x0314,vneed:20,flags:0x0800,method:8,time:pk.time,date:pk.date,iattr:0,xattr:(0o100644<<16)>>>0,name:root+p.file,nameBytes:new TextEncoder().encode(root+p.file),cextra:new Uint8Array(0),comment:new Uint8Array(0)}; ents.push(t); }
      await fill(t,raw); st.did.push(p.file+(p.before?' (replaced)':' (new)')); }
    for(const d of (pay.drop||[])){const t=find(d.file); if(t.length!==1) throw new Error(d.file+' found '+t.length+' times'); if(await sha(await body(t[0]))!==d.before) throw new Error(d.file+' was changed by somebody since'); ents.splice(ents.indexOf(t[0]),1); st.did.push(d.file+' (taken out)'); }
    const zip=build(ents), chk=parse(new Uint8Array(await zip.arrayBuffer())); if(chk.length!==ents.length) throw new Error('entry count'); let bad=0, same=0; const diff=[];
    for(const t of chk){ if(t.name.endsWith('/')&&t.usize===0){same++; continue;} const b=await body(t); if(b.length!==t.usize||crc32(b)!==t.crc) bad++; if(before[t.name]===t.crc) same++; else diff.push(t.name.slice(root.length)); }
    const kept=new Set(chk.map(t=>t.name)), lost=Object.keys(before).filter(n=>!kept.has(n)).map(n=>n.slice(root.length)); if(lost.length!==(pay.drop||[]).length) throw new Error('lost '+lost.join(', ')); st.lost=lost.length;
    if(bad) throw new Error(bad+' entries failed the check'); st.untouched=same; st.changed=diff.length; if(diff.length!==pay.edits.length+pay.put.length) throw new Error('changed '+diff.join(', '));
    window.__roundZip=zip; st.newZipBytes=zip.size; st.ok=true; st.step='zip rebuilt and verified, nothing uploaded';
  } catch(e){ st.error=String(e&&e.message||e); }
  return JSON.stringify(Object.assign({},st,{settingsBefore:JSON.parse(st.settingsBefore||'[]').length+' settings'}));
};
window.__step2 = async function (NAME) {
  const st=window.__roundB={step:'start'}, R=window.__round, H={'Accept-Version':'v5.0'}, api=(p,o={})=>fetch('/ghost/api/admin/'+p,Object.assign({credentials:'include'},o,{headers:Object.assign({},H,o.headers||{})}));
  try {
    if(!R.ok||!window.__roundZip) throw new Error('nothing verified to upload'); if(!/^edger-7-round\d+-[a-z-]+$/.test(NAME)) throw new Error('name');
    const now=(await (await api('themes/')).json()).themes; if(now.find(t=>t.active).name!==R.active) throw new Error('another theme went live meanwhile: '+now.find(t=>t.active).name); if(now.some(t=>t.name===NAME)) throw new Error('that name is taken');
    const fd=new FormData(); fd.append('file',window.__roundZip,NAME+'.zip'); const up=await api('themes/upload/',{method:'POST',body:fd}), uj=await up.json(); st.upload=up.status; if(!up.ok) throw new Error('upload refused: '+JSON.stringify(uj).slice(0,300));
    const t=uj.themes[0]; st.uploaded=t.name; st.errors=(t.errors||[]).length; st.warnings=(t.warnings||[]).length; if(t.name!==NAME||st.errors) throw new Error('not activated: '+JSON.stringify(t.errors||[]).slice(0,300));
    const ac=await api('themes/'+NAME+'/activate/',{method:'PUT'}); st.activate=ac.status; if(!ac.ok) throw new Error('activate refused: '+(await ac.text()).slice(0,200));
    const after=JSON.stringify((await (await api('custom_theme_settings/')).json()).custom_theme_settings.map(s=>[s.key,s.value])); st.settingsSame=after===R.settingsBefore;
    if(!st.settingsSame){ st.back=(await api('themes/'+R.active+'/activate/',{method:'PUT'})).status; throw new Error('design settings changed; went back to '+R.active); }
    st.live=(await (await api('themes/')).json()).themes.find(x=>x.active).name; st.ok=true; st.step='live';
  } catch(e){ st.error=String(e&&e.message||e); }
  return JSON.stringify(st);
};
'ready'
