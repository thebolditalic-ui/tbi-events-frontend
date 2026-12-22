/* How a Ghost theme round is installed (used for round 50, 2026-12-22).

   Ghost will not let an API key read or upload themes, so a round is built inside a signed-in Ghost admin tab
   (the-bold-italic.ghost.io/ghost/#/settings/theme), as the site's owner. Nothing is loaded from outside: the
   code below reads the live theme's zip, changes two files in it, and uploads the result under a new name.

   1. Build the payload on your side: a JSON file
        { "js":  { "mark": "<text that appears once, in the heading of the section to replace>",
                   "section": "<the whole new section; it must be the last one in tbi-site.js>",
                   "sha_before": "...", "sha_after": "..." },
          "css": { "replace": [["<exact old text>", "<new text>"], ...], "sha_before": "...", "sha_after": "..." } }
      sha_before / sha_after are SHA-256 of assets/tbi/tbi-site.js and tbi-site.css as served live now, and as
      they should be afterwards. Test the "after" files against live pages first (serve them in place of the live
      ones in a headless browser). ghost/theme-rounds/round50-build.py is a worked example.
   2. In the admin tab, add a file input (id "tbiUp") to the page and put the payload file in it.
   3. Run STEP 1. It stops unless the theme's two files are exactly the ones the payload was built from, the
      patched files are exactly the tested ones, and every file in the rebuilt zip passes its checksum.
   4. Run STEP 2 with the new theme's name. It uploads, stops on any theme error, activates, and compares the
      20 design settings before and after. If they differ it activates the old theme again.
   5. Remove the file input, close the tab, check live pages, and write the round up in MAINTENANCE.md.
*/

/* ---------- STEP 1: read the live theme, patch it, verify. Nothing is uploaded. ---------- */
const st = window.__round = {step:'start'};
window.__roundP = (async () => {
  const H={'Accept-Version':'v5.0'};
  const api=(p,o={})=>fetch('/ghost/api/admin/'+p,Object.assign({credentials:'include'},o,{headers:Object.assign({},H,o.headers||{})}));
  const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const inflate=async u8=>new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  const deflate=async u8=>new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  const T=new Uint32Array(256); for(let i=0;i<256;i++){let c=i; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; T[i]=c>>>0;}
  const crc32=u8=>{let c=0xFFFFFFFF; for(let i=0;i<u8.length;i++) c=T[(c^u8[i])&0xFF]^(c>>>8); return (c^0xFFFFFFFF)>>>0;};
  const parse=buf=>{const dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength); let e=buf.length-22; while(e>=0&&dv.getUint32(e,true)!==0x06054b50) e--; if(e<0) throw new Error('no end record');
    const n=dv.getUint16(e+10,true); let p=dv.getUint32(e+16,true); const ents=[];
    for(let i=0;i<n;i++){ if(dv.getUint32(p,true)!==0x02014b50) throw new Error('bad central header '+i);
      const t={vmade:dv.getUint16(p+4,true),vneed:dv.getUint16(p+6,true),flags:dv.getUint16(p+8,true),method:dv.getUint16(p+10,true),time:dv.getUint16(p+12,true),date:dv.getUint16(p+14,true),crc:dv.getUint32(p+16,true),csize:dv.getUint32(p+20,true),usize:dv.getUint32(p+24,true),nlen:dv.getUint16(p+28,true),xlen:dv.getUint16(p+30,true),clen:dv.getUint16(p+32,true),iattr:dv.getUint16(p+36,true),xattr:dv.getUint32(p+38,true),off:dv.getUint32(p+42,true)};
      t.nameBytes=buf.slice(p+46,p+46+t.nlen); t.name=new TextDecoder().decode(t.nameBytes); t.cextra=buf.slice(p+46+t.nlen,p+46+t.nlen+t.xlen); t.comment=buf.slice(p+46+t.nlen+t.xlen,p+46+t.nlen+t.xlen+t.clen);
      if(dv.getUint32(t.off,true)!==0x04034b50) throw new Error('bad local header '+t.name);
      const ln=dv.getUint16(t.off+26,true), lx=dv.getUint16(t.off+28,true); t.data=buf.subarray(t.off+30+ln+lx,t.off+30+ln+lx+t.csize);
      ents.push(t); p+=46+t.nlen+t.xlen+t.clen; }
    return ents; };
  const body=async t=>t.method===8?await inflate(t.data):(t.method===0?t.data:(()=>{throw new Error('method '+t.method+' '+t.name)})());
  const build=ents=>{const parts=[]; let off=0;
    for(const t of ents){const fl=t.flags&~0x0008; const lh=new Uint8Array(30+t.nameBytes.length), v=new DataView(lh.buffer);
      v.setUint32(0,0x04034b50,true); v.setUint16(4,t.vneed,true); v.setUint16(6,fl,true); v.setUint16(8,t.method,true); v.setUint16(10,t.time,true); v.setUint16(12,t.date,true); v.setUint32(14,t.crc,true); v.setUint32(18,t.csize,true); v.setUint32(22,t.usize,true); v.setUint16(26,t.nameBytes.length,true); v.setUint16(28,0,true); lh.set(t.nameBytes,30);
      parts.push(lh,t.data); t.newOff=off; off+=lh.length+t.data.length;}
    const cdStart=off;
    for(const t of ents){const fl=t.flags&~0x0008; const ch=new Uint8Array(46+t.nameBytes.length+t.cextra.length+t.comment.length), v=new DataView(ch.buffer);
      v.setUint32(0,0x02014b50,true); v.setUint16(4,t.vmade,true); v.setUint16(6,t.vneed,true); v.setUint16(8,fl,true); v.setUint16(10,t.method,true); v.setUint16(12,t.time,true); v.setUint16(14,t.date,true); v.setUint32(16,t.crc,true); v.setUint32(20,t.csize,true); v.setUint32(24,t.usize,true); v.setUint16(28,t.nameBytes.length,true); v.setUint16(30,t.cextra.length,true); v.setUint16(32,t.comment.length,true); v.setUint16(34,0,true); v.setUint16(36,t.iattr,true); v.setUint32(38,t.xattr,true); v.setUint32(42,t.newOff,true);
      ch.set(t.nameBytes,46); ch.set(t.cextra,46+t.nameBytes.length); ch.set(t.comment,46+t.nameBytes.length+t.cextra.length); parts.push(ch); off+=ch.length;}
    const eo=new Uint8Array(22), v=new DataView(eo.buffer); v.setUint32(0,0x06054b50,true); v.setUint16(8,ents.length,true); v.setUint16(10,ents.length,true); v.setUint32(12,off-cdStart,true); v.setUint32(16,cdStart,true); parts.push(eo);
    return new Blob(parts,{type:'application/zip'}); };
  try {
    const f=[...document.getElementById('tbiUp').files].find(x=>/\.json$/.test(x.name)); if(!f) throw new Error('payload file missing');
    const pay=JSON.parse(await f.text()); st.step='payload read';
    const themes=(await (await api('themes/')).json()).themes; const active=themes.find(t=>t.active); st.active=active.name; st.themeCount=themes.length;
    st.settingsBefore=JSON.stringify((await (await api('custom_theme_settings/')).json()).custom_theme_settings.map(s=>[s.key,s.value]));
    const zr=await api('themes/'+active.name+'/download/'); if(!zr.ok) throw new Error('download '+zr.status);
    const buf=new Uint8Array(await zr.arrayBuffer()); st.zipBytes=buf.length; st.step='zip downloaded';
    const ents=parse(buf); st.entries=ents.length;
    const one=sfx=>{const x=ents.filter(t=>t.name.endsWith(sfx)); if(x.length!==1) throw new Error(sfx+' found '+x.length+' times'); return x[0];};
    const je=one('assets/tbi/tbi-site.js'), ce=one('assets/tbi/tbi-site.css');
    let js=new TextDecoder().decode(await body(je)), css=new TextDecoder().decode(await body(ce));
    if(await sha(js)!==pay.js.sha_before) throw new Error('theme script is not the one the new files were built from');
    if(await sha(css)!==pay.css.sha_before) throw new Error('theme stylesheet is not the one the new files were built from');
    const i=js.indexOf(pay.js.mark); if(i<0||js.indexOf(pay.js.mark,i+1)>=0) throw new Error('section marker not unique');
    js=js.slice(0,js.lastIndexOf('/* ====',i))+pay.js.section;
    for(const [o,nw] of pay.css.replace){ if(css.split(o).length!==2) throw new Error('a stylesheet edit did not match exactly once'); css=css.replace(o,()=>nw); }
    if(await sha(js)!==pay.js.sha_after||await sha(css)!==pay.css.sha_after) throw new Error('patched files differ from the tested files');
    for(const [t,s] of [[je,js],[ce,css]]){const raw=new TextEncoder().encode(s); t.crc=crc32(raw); t.usize=raw.length; t.data=await deflate(raw); t.csize=t.data.length; t.method=8;}
    const zip=build(ents); st.newZipBytes=zip.size;
    const chk=parse(new Uint8Array(await zip.arrayBuffer())); let bad=0; if(chk.length!==ents.length) throw new Error('entry count changed');
    for(const t of chk){ if(t.name.endsWith('/')&&t.usize===0) continue; const b=await body(t); if(b.length!==t.usize||crc32(b)!==t.crc) bad++; }
    if(bad) throw new Error(bad+' entries failed the integrity check');
    const j2=new TextDecoder().decode(await body(chk.find(t=>t.name===je.name))), c2=new TextDecoder().decode(await body(chk.find(t=>t.name===ce.name)));
    if(await sha(j2)!==pay.js.sha_after||await sha(c2)!==pay.css.sha_after) throw new Error('rebuilt zip does not hold the tested files');
    window.__roundZip=zip; st.step='zip rebuilt and verified, not uploaded yet'; st.ok=true;
  } catch(e){ st.error=String(e&&e.message||e); }
})();
await Promise.race([window.__roundP,new Promise(r=>setTimeout(r,30000))]); JSON.stringify(Object.assign({},st,{settingsBefore:(st.settingsBefore||'').length+' chars'}))

/* ---------- STEP 2: upload under a new name, activate, compare the design settings. Set NAME first. ---------- */
const st2 = window.__roundB = {step:'start'};
window.__roundQ = (async () => {
  const H={'Accept-Version':'v5.0'};
  const api=(p,o={})=>fetch('/ghost/api/admin/'+p,Object.assign({credentials:'include'},o,{headers:Object.assign({},H,o.headers||{})}));
  const NAME='edger-7-roundNN-what-it-does', OLD=window.__round.active;
  try {
    if(!window.__round.ok||!window.__roundZip) throw new Error('nothing verified to upload');
    const fd=new FormData(); fd.append('file',window.__roundZip,NAME+'.zip');
    const up=await api('themes/upload/',{method:'POST',body:fd}); const uj=await up.json(); st2.uploadStatus=up.status;
    if(!up.ok) throw new Error('upload refused: '+JSON.stringify(uj).slice(0,300));
    const t=uj.themes[0]; st2.uploaded=t.name; st2.errors=(t.errors||[]).length; st2.warnings=(t.warnings||[]).length;
    if(t.name!==NAME) throw new Error('unexpected theme name '+t.name);
    if(st2.errors) throw new Error('theme check found errors; not activated');
    const ac=await api('themes/'+NAME+'/activate/',{method:'PUT'}); const aj=await ac.json(); st2.activateStatus=ac.status;
    if(!ac.ok) throw new Error('activate refused: '+JSON.stringify(aj).slice(0,300));
    const after=JSON.stringify((await (await api('custom_theme_settings/')).json()).custom_theme_settings.map(s=>[s.key,s.value]));
    st2.settingsSame=after===window.__round.settingsBefore; st2.settingsCount=JSON.parse(after).length;
    if(!st2.settingsSame){ const rb=await api('themes/'+OLD+'/activate/',{method:'PUT'}); st2.rolledBack=rb.status; throw new Error('theme settings changed; went back to '+OLD); }
    const th=(await (await api('themes/')).json()).themes; st2.activeConfirmed=th.find(x=>x.active).name; st2.step='active'; st2.ok=true;
  } catch(e){ st2.error=String(e&&e.message||e); }
})();
await Promise.race([window.__roundQ,new Promise(r=>setTimeout(r,35000))]); JSON.stringify(st2)
