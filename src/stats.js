const dimensions={team:'Club or country',opponent:'Opponent',competition:'Competition',year:'Year'};
const filters=new Map();
let matched=[],visible=12;
const tally=(rows,key)=>{
 const totals=new Map();
 for(const row of rows)totals.set(row[key],(totals.get(row[key])||0)+1);
 return [...totals].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
};
function crest(name){
 const img=element('img','crest crest-'+crestIds[name]);
 img.alt='';img.loading='lazy';img.decoding='async';
 img.src='/crests/'+crestIds[name]+'.png';
 img.setAttribute('aria-hidden','true');
 return img;
}
function teamLabel(name){
 const label=element('span','teamLabel');
 label.append(crest(name),element('span','',name));
 return label;
}
const searchKey=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function teamPicker(key,label){
 const wrap=element('div','selector picker',label);
 const button=action('pickerButton','',()=>popup.hidden?open():close());
 const popup=element('div','pickerPopup'),search=element('input'),list=element('div','teamList');
 button.id='filter-'+key;
 list.id=key+'-options';
 list.setAttribute('role','listbox');list.setAttribute('aria-label',label);
 button.setAttribute('aria-expanded','false');
 button.setAttribute('aria-controls',list.id);
 search.type='search';search.placeholder=key==='team'?'Search teams':'Search opponents';
 search.setAttribute('aria-label',search.placeholder);
 search.setAttribute('role','combobox');
 search.setAttribute('aria-controls',list.id);
 search.setAttribute('aria-autocomplete','list');
 popup.hidden=true;
 popup.append(search,list);wrap.append(button,popup);
 let data=[],index=-1,items=[];
 function highlight(i){
  items[index]?.classList.remove('active');
  index=i;
  const option=items[i];
  if(!option){search.removeAttribute('aria-activedescendant');return}
  option.classList.add('active');
  search.setAttribute('aria-activedescendant',option.id);
  option.scrollIntoView({block:'nearest'});
 }
 function draw(){
  const term=searchKey(search.value);
  items=data.filter(([name])=>searchKey(name).includes(term)).map(([name,n],i)=>{
   const item=element('div','teamOption');
   item.id=list.id+'-'+i;item.dataset.value=name;
   item.setAttribute('role','option');
   item.setAttribute('aria-selected',String(button.value===name));
   item.append(name?teamLabel(name):element('span','','All'),element('span','optionTotal',n));
   item.onclick=()=>{button.value=name;close();renderStats();button.focus({preventScroll:true})};
   return item;
  });
  list.replaceChildren(...items);
  if(!items.length)list.append(element('p','empty','No matches'));
  highlight(items.findIndex(x=>term||x.dataset.value===button.value));
 }
 function open(){
  popup.hidden=false;
  button.setAttribute('aria-expanded','true');search.setAttribute('aria-expanded','true');
  search.value='';search.focus();draw();
 }
 function close(){
  popup.hidden=true;
  button.setAttribute('aria-expanded','false');search.setAttribute('aria-expanded','false');
  search.removeAttribute('aria-activedescendant');
  list.replaceChildren();items=[];index=-1;
 }
 button.setOptions=rows=>{
  data=[['',rows.reduce((s,[,n])=>s+n,0)],...rows];
  button.replaceChildren(button.value?teamLabel(button.value):element('span','','All'));
  button.setAttribute('aria-label',label+': '+(button.value||'All'));
  close();
 };
 button.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();open()}};
 search.oninput=draw;
 search.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();close();button.focus()}
  if(e.key==='Enter'){e.preventDefault();items[index]?.click()}
  if(['ArrowDown','ArrowUp'].includes(e.key)&&items.length){
   e.preventDefault();highlight((index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length);
  }
 };
 list.onmousedown=e=>{if(e.target.closest('.teamOption'))e.preventDefault()};
 document.addEventListener('pointerdown',e=>{if(!popup.hidden&&!wrap.contains(e.target))close()});
 wrap.onfocusout=e=>{if(!popup.hidden&&!wrap.contains(e.relatedTarget))close()};
 $('filters').append(wrap);
 filters.set(key,button);
}
function initStats(){
 for(const [key,label] of Object.entries(dimensions)){
  if(key==='team'||key==='opponent'){teamPicker(key,label);continue}
  const wrap=element('label','selector',label),select=element('select');
  select.id='filter-'+key;
  select.setAttribute('aria-label',label);
  select.onchange=renderStats;
  wrap.append(select);
  $('filters').append(wrap);
  filters.set(key,select);
 }
}
function renderStats(){
 const selected=Object.fromEntries([...filters].map(([k,el])=>[k,el.value]));
 const fits=(g,skip)=>Object.keys(selected).every(k=>k===skip||!selected[k]||selected[k]===g[k]);
 for(const [key,select] of filters){
  const available=tally(records.filter(g=>fits(g,key)),key).sort((a,b)=>key==='year'?b[0]-a[0]:a[0].localeCompare(b[0],'en'));
  if(select.setOptions){select.setOptions(available);continue}
  const options=[new Option('All',''),...available.map(([name,n])=>new Option(name+' ('+n+')',name))];
  if(selected[key]&&!available.some(([v])=>v===selected[key]))options.push(new Option(selected[key]+' (0)',selected[key]));
  select.replaceChildren(...options);
  select.value=selected[key];
 }
 matched=records.filter(g=>fits(g));
 choices=videos(matched);visible=12;
 $('shuffle').disabled=!choices.length;
 $('reset').disabled=!Object.values(selected).some(Boolean);
 const summary=$('summary');
 summary.replaceChildren();
 for(const [label,n] of [['Goals',matched.length],['Scoring matches',new Set(matched.map(g=>g.date)).size],['Opponents',tally(matched,'opponent').length],['Competitions',tally(matched,'competition').length]]){
  const stat=element('div','stat');
  stat.append(element('strong','',n),element('span','',label));summary.append(stat);
 }
 const charts=$('charts');charts.replaceChildren();
 if(matched.length){
  for(const key of Object.keys(dimensions))charts.append(breakdown(key));
 }
 $('resultsHeading').textContent=plural(matched.length)+' found';
 $('playSet').hidden=!choices.length;
 renderRows();renderInsights();
}
function setStat(key,name){
 const select=filters.get(key);
 select.value=select.value===name?'':name;
 renderStats();
 $('statistics').scrollIntoView({block:'start'});
 select.focus({preventScroll:true});
}
function breakdown(key){
 const panel=element('section','breakdown '+key);
 const data=tally(matched,key),max=data[0][1];
 const heading=element('h3','',dimensions[key]);
 panel.append(heading);
 if(key==='year'){
  const graph=element('div','timeline');
  for(const [year,n] of data.sort((a,b)=>a[0]-b[0])){
   const col=action('column','',()=>setStat(key,year));
   col.title=year+' · '+plural(n);
   col.setAttribute('aria-label',col.title);
   col.append(element('span','',n),element('i'),element('span','',year));
   col.style.setProperty('--size',(n/max*106)+'px');graph.append(col);
  }
  panel.append(graph);
 }else{
  const items=element('div','ranking');
  for(const [value,n] of data){
   const bar=action('rank','',()=>setStat(key,value));
   bar.style.setProperty('--size',(100*n/max)+'%');
   const label=key==='competition'?element('span','',value):teamLabel(value);
   bar.append(label,element('i'),element('b','',n));
   items.append(bar);
  }
  if(data.length>6){
   const expand=action('expand','Show all '+data.length,()=>{
    const open=items.classList.toggle('expanded');
    expand.textContent=open?'Show top 6':'Show all '+data.length;
    expand.setAttribute('aria-expanded',String(open));
   });
   expand.setAttribute('aria-expanded','false');heading.append(expand);
  }
  panel.append(items);
 }
 return panel;
}
function playSeries(numbers){
 if(!numbers.length)return;
 $('continuous').checked=true;openClip(numbers[0],numbers);
}
function playlistRow(label,rows,n,unit){
 const numbers=videos(rows);
 const row=action('playlist','',()=>playSeries(numbers));
 row.disabled=!numbers.length;
 row.title='Play '+plural(numbers.length)+' · '+label;
 row.setAttribute('aria-label',label+', '+plural(n,unit)+'. Play '+plural(numbers.length));
 const play=element('span','miniPlay');
 play.innerHTML='<svg aria-hidden="true"><use href="#playIcon"/></svg>';
 row.append(element('span','',label),element('b','',n),play);
 return row;
}
function renderInsights(){
 const insights=$('insights');
 insights.replaceChildren();
 if(!matched.length)return;
 const groups=[[],[],[],[]],games=new Map();
 for(const g of matched){
  const [a,b]=g.score.split('–').map(Number);
  groups[a===b+1?0:a===b?1:a>b?2:3].push(g);
  if(!games.has(g.date))games.set(g.date,[]);
  games.get(g.date).push(g);
 }
 const impact=element('section','impact'),volume=element('section','volume');
 const heading=(title,total)=>{
  const h=element('h3','',title);h.append(element('span','',total));return h;
 };
 impact.append(heading('How the score changed',plural(matched.length)));
 const chart=element('div','impactBody'),ring=element('div','scoreRing'),legend=element('div','scoreLegend');
 const share=(groups[0].length+groups[1].length)/matched.length;
 ring.append(element('b','',Math.round(100*share)+'%'),element('span','','Tied or took the lead'));
 const stops=[];
 let end=0;
 ['Took the lead','Drew level','Extended the lead','Cut the deficit'].forEach((label,i)=>{
  const rows=groups[i],color=['#ffe500','#fff5ab','#8d8d93','#4d4d54'][i];
  const start=end;
  end+=100*rows.length/matched.length;
  stops.push(color+' '+start+'% '+end+'%');
  const row=playlistRow(label,rows,rows.length,'goal');
  row.style.setProperty('--dot',color);
  legend.append(row);
 });
 ring.style.background='conic-gradient('+stops.join(',')+')';
 chart.append(ring,legend);impact.append(chart);
 volume.append(heading('Goals per scoring match',plural(games.size,'match')));
 const series=[...games.values()];
 const counts=Array.from({length:Math.max(5,...series.map(s=>s.length))},(_,i)=>series.filter(s=>s.length===i+1));
 const peak=Math.max(...counts.map(g=>g.length));
 counts.forEach((sets,i)=>{
  const row=playlistRow(plural(i+1),sets.flat(),sets.length,'match');
  const bar=element('i');bar.style.setProperty('--size',100*sets.length/peak+'%');
  row.children[1].before(bar);volume.append(row);
 });
 insights.append(impact,volume);
}
function renderRows(){
 $('matches').replaceChildren(...matched.slice(0,visible).map(g=>goalRow(g,choices,teamLabel)));
 if(!matched.length)$('matches').append(element('p','empty','No goals match these filters. Try clearing a filter.'));
 $('more').hidden=visible>=matched.length;
}
$('more').onclick=()=>{visible+=48;renderRows()};
$('playSet').onclick=()=>playSeries(choices);
$('reset').onclick=()=>{
 for(const select of filters.values())select.value='';
 renderStats();
};

function showStats(){
 if(!filters.size)initStats();
 renderStats();
}
