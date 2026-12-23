// Shared by the web client and PocketBase. All calculations use UTC civil dates.
function rkbCalendar(){
  function index(ym){return Number(ym.slice(0,4))*12+Number(ym.slice(5,7))-1}
  function move(ym,steps){const n=index(ym)+steps;return Math.floor(n/12)+"-"+("0"+(n%12+1)).slice(-2)}
  function date(ym,d){return new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5,7)-1,d))}
  function length(ym){return date(move(ym,1),0).getUTCDate()}
  function windowFor(now){
    const iso=new Date(now.getTime()+25200000).toISOString(),ym=iso.slice(0,7);
    const next=move(ym,1),opens=date(next,-9).toISOString().slice(0,10);
    return {ym,next,prev:move(ym,-1),opens,ready:iso.slice(0,10)>=opens};
  }
  function days(v,ym){
    if(typeof v==="string"){try{v=JSON.parse(v)}catch(e){v=v.split(",")}}
    const max=length(ym);
    return (Array.isArray(v)?v:[v]).map(d=>Number(String(d).replace(/^\d{4}-\d\d-/,"")))
    .filter((d,i,a)=>d>0&&d<=max&&d%1===0&&a.indexOf(d)===i).sort((a,b)=>a-b);
  }
  function parse(s){try{return JSON.parse(s||"{}")||{}}catch(e){return {}}}
  function pattern(row){
    const p=parse(row.rkb_pola);
    return p.base || {ym:row.periode_bulan.slice(0,7),freq:row.frekuensi||"",dates:days(row.tanggal_plan,row.periode_bulan)};
  }
  function generate(base,ym){
    const span=index(ym)-index(base.ym),src=days(base.dates,base.ym);
    if(span===0)return src;
    if(span<0||!src.length)return [];
    const max=length(ym),out=[],freq=String(base.freq).trim().toUpperCase();
    const every={M:1,B:1,"2M":2,"3M":3,"3B":3,"6M":6,"6B":6,Y:12}[freq];
    const weekday=d=>date(base.ym,d).getUTCDay();
    if(every){
      if(span%every)return [];
      src.forEach(d=>{
        let t=1+(weekday(d)-date(ym,1).getUTCDay()+7)%7+7*Math.floor((d-1)/7);
        if(t>max)t-=7;
        out.push(t);
      });
    }else if(["D","W","2W"].includes(freq)){
      const starts=src.map(d=>date(base.ym,d).getTime()),weekdays=src.map(weekday);
      for(let t=1;t<=max;t++){
        const x=date(ym,t);
        if(freq==="2W"?starts.some(start=>(x.getTime()-start)%1209600000===0):weekdays.includes(x.getUTCDay()))out.push(t);
      }
    }
    return days(out,ym);
  }
  function names(ym,list){
    const labels=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
    return list.map(d=>labels[date(ym,d).getUTCDay()]).filter((n,i,a)=>a.indexOf(n)===i).join(", ");
  }
  function key(r){return JSON.stringify(["divisi","area","lokasi","material","aktivitas"].map(k=>String(r[k]||"").toLowerCase().trim().replace(/\s+/g," ")))}
  return {index,move,date,length,windowFor,days,parse,pattern,generate,names,key};
}
if(typeof module!=="undefined")module.exports=rkbCalendar;
