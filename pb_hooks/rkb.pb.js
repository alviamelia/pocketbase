// WIB is calculated inside the generator, independent of server time zone.
cronAdd("rkb_next_month","0 * * * *",()=>{
  require(__hooks+"/rkb-generate.js")($app,new Date());
});
