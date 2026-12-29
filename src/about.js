// Build the reference lists only when the About tab opens.
function buildAbout(){
 const root=$('sourceGroups');
 if(root.childElementCount)return;
 const publisher=url=>{
  const link=new URL(url);
  const host=link.hostname.replace(/^www\./,'');
  if(host==='youtube.com')return sourceBook.youtubeChannels[link.searchParams.get('v')]||'YouTube';
  return ({'youtube.com':'YouTube','vsports.pt':'VSPORTS','record.pt':'Record','foxsports.com':'FOX Sports','uefa.com':'UEFA','manutd.com':'Manchester United','spl.com.sa':'Saudi Pro League'})[host]||host;
 };
 function group(title,notes){
  const panel=element('details','sourceGroup');
  const summary=element('summary','',title);
  panel.append(summary);
  for(const text of notes)panel.append(element('p','',text));
  root.append(panel);
  return panel;
 }
 function links(panel,entries){
  const list=element('ul','sourceLinks');
  for(const [name,url,subtitle] of entries){
   const li=element('li'),a=element('a');
   a.href=url;a.target='_blank';a.rel='noopener noreferrer';
   a.append(element('strong','',name),element('small','',subtitle||publisher(url)));
   li.append(a);list.append(li);
  }
  panel.append(list);
  return list;
 }
 const footage=group('Video credits',[
  'The first two links credit the compilations used for the early clips. Goal 950 uses a separate angle because the compilation cuts to the celebration.'
 ]);
 const input=element('input');
 input.type='search';input.inputMode='numeric';input.placeholder='Find a source by goal #';
 input.setAttribute('aria-label','Find a video source by goal number');
 footage.append(input);
 const entries=sourceBook.videos.map(([start,end,url,credit,title])=>{
  const g=goalIndex[start-1];
  return start===end?['#'+start+' · '+g.opponent,url,publisher(url)+' · '+g.when]:
   ['#'+start+'–'+end+' · '+credit,url,title];
 });
 const clips=links(footage,entries);
 const empty=element('p','empty','No source for that number.');
 empty.hidden=true;empty.setAttribute('role','status');footage.append(empty);
 input.oninput=()=>{
  const query=input.value.trim().replace(/^#/,'');
  let hits=0;
  sourceBook.videos.forEach(([start,end],i)=>{
   const show=!query||(/^\d+$/.test(query)&&start<=Number(query)&&end>=Number(query));
   clips.children[i].hidden=!show;
   if(show)hits++;
  });
  empty.hidden=hits>0;
 };
 links(group('Goals & statistics',[
  'The goal index adapts the senior career list by Wikipedia contributors under CC BY-SA 4.0. It covers senior club and international goals. Team names, competitions and dates have been standardised. The other sources below helped check specific matches and finishes.',
  'Scores show Ronaldo’s team first, immediately after each goal. A go-ahead goal breaks a tie. Scoring matches count only games in which he scored. The second goal against Cameroon in 2014 follows UEFA’s match report.',
  'Milestones mark his first goal and every hundredth. Finals include both legs when played over two matches. The lightning bolts are my picks.'
 ]),sourceBook.goals);
 links(group('Fixtures & team badges',[
  'FotMob supplies Al-Nassr’s schedule. Confirmed kickoffs use Eastern Time. Linked fixtures open the match on Google. The final derby uses Google’s provisional date while FotMob lists the date as undecided. A fixture doesn’t guarantee Ronaldo will play. Each team uses one crest across all seasons.'
 ]),sourceBook.badges);
 links(group('Trophies & honours',[
  'The year above a trophy identifies its edition. Dates below mark the presentation, announcement, final or title-clinching match. Squad honours include notes where Ronaldo missed the match. Shared scoring awards count too.',
  'Records of smaller awards and fan votes have gaps. Team selections and scoring distinctions don’t always come with a physical prize. WhoScored and Sofascore ratings are separate from official match awards.'
 ]),sourceBook.trophies);
 links(group('Trophy artwork',[
  'The cabinet mixes Transfermarkt cutouts with AI illustrations based on presentation photos. Some use another edition or winner as a reference, so engravings and sponsor details may differ.',
  'The 2006 FIFPRO and 2007 CNID awards use the 2005 and 2008 designs respectively. The PFA fan awards use Wayne Rooney’s 2006 trophy, the EURO 2008 match award uses Fernando Torres’s trophy and the Paolo Rossi award uses Lautaro Martínez’s. The Vila Viçosa medal follows a 2018 photograph from the Vizela fire brigade.'
 ]),sourceBook.artwork);
 links(group('Arcade',[
  'The games draw from the same goal records and clips. These match reports and club histories supplied additional trivia.'
 ]),Object.entries(triviaBank.sources).map(([key,url])=>[sourceBook.arcade[key]||publisher(url),url]));
}
