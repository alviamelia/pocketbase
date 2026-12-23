module.exports=function(app,clock){
 const c=require(__hooks+"/rkb-calendar.js")();
 const w=c.windowFor(clock),start="2026-12";
 if(w.ym<start)return;
 const cols=["divisi","area","lokasi","aktivitas","material","frekuensi","hari_jadwal","periode_bulan","rkb_pola"];
 function read(row){
   const x={id:row.id};
   cols.forEach(k=>x[k]=row.getString(k));
   x.is_active=row.getBool("is_active");
   const raw=row.getString("tanggal_plan").trim();
   if(raw && raw!=="null" && !/^\s*\[\s*\]\s*$/.test(raw) && !c.days(raw,x.periode_bulan).length){
     throw Error("Tanggal tidak terbaca pada "+row.id+". Cek tipe kolom tanggal_plan.");
   }
   x.tanggal_plan=c.days(raw,x.periode_bulan);
   return x;
 }
 function list(tx,m){
   return tx.findRecordsByFilter("rkb_schedules","periode_bulan = {:ym}","id",0,0,{ym:m});
 }
 // Each month is committed atomically. A repeat run must never overwrite a manual edit.
 function fill(month){
   app.runInTransaction(tx=>{
     const col=tx.findCollectionByNameOrId("rkb_schedules");
     if(!col.fields.getByName("rkb_pola"))throw Error("Pasang migrasi rkb_pola dahulu.");
     for(const field of ["is_active","tanggal_plan","periode_bulan","frekuensi","divisi"]){
       if(!col.fields.getByName(field))throw Error("Kolom belum tersedia: "+field);
     }
     const previous=list(tx,c.move(month,-1)).map(read);
     if(!previous.length)throw Error("Jadwal acuan belum tersedia untuk "+month);
     const existing=list(tx,month),byId=new Map(),byKey=new Map();
     existing.forEach(r=>{
       const x=read(r),p=c.parse(x.rkb_pola);
       if(p.root)byId.set(p.root,r);
       else {const k=c.key(x);if(!byKey.has(k))byKey.set(k,[]);byKey.get(k).push(r)}
     });
     for(const src of previous){
       if(!src.is_active||/^(garbage|pondok[ _-]*cabe|management)$/i.test(src.divisi.trim()))continue;
       const root=c.parse(src.rkb_pola).root||src.id;
       const base=c.pattern(src),dates=c.generate(base,month);
       const meta=JSON.stringify({root,base,manual:false});
       let rec=byId.get(root);
       if(rec){
         const old=rec.getString("rkb_pola");
         if(!rec.getBool("is_active")||c.parse(old).manual!==false||old===meta)continue;
       }else{
         const candidates=byKey.get(c.key(src));
         if(candidates&&candidates.length){candidates.shift();continue}
         rec=new Record(col);
         for(const k of ["divisi","area","lokasi","material","aktivitas"])rec.set(k,src[k]);
         rec.set("is_active",true);
         rec.set("periode_bulan",month);
       }
       rec.set("rkb_pola",meta);rec.set("tanggal_plan",dates);
       rec.set("frekuensi",base.freq);rec.set("hari_jadwal",c.names(month,dates));
       tx.save(rec);
     }
   });
 }
 // Recover a missed run when PocketBase was offline during H-10.
 let m=w.ym;
 while(m>start&&!app.findRecordsByFilter("rkb_schedules","periode_bulan = {:ym}","",1,0,{ym:c.move(m,-1)}).length)m=c.move(m,-1);
 const last=w.ready?w.next:w.ym;
 for(let target=m===start?c.move(m,1):m;target<=last;target=c.move(target,1))fill(target);
};
