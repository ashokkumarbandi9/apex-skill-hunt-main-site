// Keep the exact URLs used by existing Android clients. No redirects or private credentials.
const api='https://vsehjngxnyfkchkmqula.supabase.co/functions/v1/apex-apps?file=';
const fixed=new Set(['Apex-Student-2.1.2.apk','Apex-Student-2.1.1.apk','Apex-Admin-1.1.1.apk']);
const fresh={'Cache-Control':'no-store, max-age=0, must-revalidate','CDN-Cache-Control':'no-store'};
async function current(app){
  try{
    const r=await fetch(api+app+'.json',{signal:AbortSignal.timeout(5000),cache:'no-store'});
    if(!r.ok){await r.body?.cancel();return null}
    const v=await r.json();
    const label=app==='student'?'Student':'Admin';
    if(v.packageName==='in.apexskillhunt.'+(app==='student'?'exams':'admin') &&
      /^[0-9]+[.][0-9]+[.][0-9]+$/.test(v.versionName) && v.file==='Apex-'+label+'-'+v.versionName+'.apk' &&
      v.bytes>0 && v.bytes<=26214400 && /^[a-f0-9]{64}$/.test(v.sha256) && Number.isInteger(v.versionCode))return v;
  }catch{}
  return null;
}
export default {
 async fetch(req,env){
   const path=new URL(req.url).pathname;
   const asset=()=>env.ASSETS.fetch(req);
   if(!['GET','HEAD'].includes(req.method)||!path.startsWith('/apps/'))return asset();
   const file=path.slice(6);
   if(!file||file==='index.html'){
     const [page,student,admin]=await Promise.all([asset(),current('student'),current('admin')]);
     if(!page.ok||req.method==='HEAD')return page;
     const html=new HTMLRewriter();
     for(const [kind,v] of Object.entries({student,admin})){
       if(!v)continue;
       html.on('.app-choice.'+kind+' a.btn',{element(el){el.setAttribute('href','/apps/'+v.file)}})
         .on('.app-choice.'+kind+' small',{element(el){el.setInnerContent('Version '+v.versionName+' · '+(v.bytes/1e6).toFixed(1)+' MB · Android 7.0+')}});
     }
     const result=new Response(page.body,page);
     result.headers.delete('etag');result.headers.delete('last-modified');
     for(const [k,v] of Object.entries(fresh))result.headers.set(k,v);
     result.headers.set('X-Apex-Releases',student&&admin?'live':'fallback');
     return html.transform(result);
   }
   if(file==='student.json'||file==='admin.json'){
     const v=await current(file.split('.')[0]);
     if(!v)return asset();
     return new Response(req.method==='HEAD'?null:JSON.stringify(v),{headers:{...fresh,'Content-Type':'application/json; charset=utf-8','X-Apex-Releases':'live'}});
   }
   if(!/^Apex-(Student|Admin)-[0-9]+[.][0-9]+[.][0-9]+\.apk$/.test(file)||fixed.has(file))return asset();
   const remote=await fetch(api+file);
   if(!remote.ok){await remote.body?.cancel();return asset()}
   if(req.method==='HEAD')await remote.body?.cancel();
   return new Response(req.method==='HEAD'?null:remote.body,{headers:{
     'Content-Type':'application/vnd.android.package-archive','Content-Disposition':'attachment; filename="'+file+'"',
     'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=31536000, immutable'
   }});
 }
};
