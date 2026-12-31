/* Menyusun kotak ringkasan menjadi bento. Hanya menambah kelas/atribut tampilan. */
(function(){
 const SEL=".dash-stats,.kat-stats,.dash-shortcuts,.review-stats,#main .grid,#list.grid";
 const KOTAK=".tile,.card,.c,.dash-shortcut,.kat-stats>*,.review-stats>*";
 function susun(){
  document.querySelectorAll(SEL).forEach(g=>{
   const k=[...g.children].filter(c=>!c.hidden);
   if(k.length<2||!k.every(c=>c.matches(KOTAK))||g.matches(".kat-grid,.gal,.pn-angka,.pn-menu")||(g.id==="list"&&!k.every(c=>c.matches(".menu"))))  {g.classList.remove("bento");k.forEach(c=>{delete c.dataset.d;delete c.dataset.m});return}
   g.classList.add("bento");
   const m=k.length-1,d=k.map(()=>"1"),hp=k.map(()=>"1");
   d[0]="big";hp[0]="2";
   if(m===1){d[0]="tall";d[1]="2"}
   else if(m===2){d[1]=d[2]="2"}
   else if(m===3){d[3]="2"}
   else{const r=(m-4)%4;if(r===1)d[m]="4";else if(r===2)d[m]=d[m-1]="2";else if(r===3)d[m]="2"}
   if(m%2)hp[m]="2";
   k.forEach((c,i)=>{if(c.dataset.d!==d[i])c.dataset.d=d[i];if(c.dataset.m!==hp[i])c.dataset.m=hp[i]});
  });
 }
 let antre=false;
 new MutationObserver(()=>{if(antre)return;antre=true;requestAnimationFrame(()=>{antre=false;susun()})}).observe(document.body,{childList:true,subtree:true});
 susun();
})();
