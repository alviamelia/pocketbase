migrate((app)=>{
  const c=app.findCollectionByNameOrId("rkb_schedules");
  if(!c.fields.getByName("rkb_pola")){
    c.fields.add(new TextField({name:"rkb_pola",max:4096}));
    app.save(c);
  }
},(app)=>{throw new Error("Kolom pola jadwal dipertahankan. Cadangkan data sebelum melakukan pemulihan manual.")});
