'use strict';

// Individual editions use the award year for the inscription and the presentation
// date beneath the club. League dates are the day the title was secured.
function buildMuseum(){
 const room=$('museum');
 if(room.childElementCount)return;
 const united='Manchester United',madrid='Real Madrid',portugal='Portugal',juve='Juventus',nassr='Al-Nassr';
 const fmt=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 const date=d=>/^\d{4}-\d\d-\d\d$/.test(d)?fmt.format(new Date(d)):d;
 const title=element('div','museum-title');
 title.append(element('p','','Cristiano Ronaldo'),element('h1','','Trophy cabinet'));
 room.append(title);
 let gallery;
 function section(name,sub){
  gallery=element('section','gallery');
  const heading=element('div','gallery-heading');
  heading.append(element('h2','',name));
  if(sub)heading.append(element('span','',sub));
  gallery.append(heading);
  room.append(gallery);
 }
 const images='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   images.unobserve(target);
   target.style.setProperty('--piece',target.dataset.art);
  }
 },{rootMargin:'450px'}):null;
 function picture(id){
  const image=element('span','artifact art-'+id);
  image.setAttribute('aria-hidden','true');
  image.dataset.art='url("/trophies/'+id+'.webp")';
  if(images)images.observe(image);
  else image.style.setProperty('--piece',image.dataset.art);
  image.append(element('span','cutout'));
  return image;
 }
 function shelf(items,style=''){
  const list=element('ul','shelf '+style);
  for(const [id,name,team,when,edition,detail] of items){
   const item=element('li','exhibit');
   item.append(picture(id));
   if(edition)item.append(element('span','inscription',edition));
   item.append(element('h3','',name),element('p','affiliation',team));
   if(when){
    const time=element('time','',date(when));
    time.dateTime=when;
    item.append(time);
   }
   if(detail)item.append(element('small','',detail));
   list.append(item);
  }
  gallery.append(list);
 }
 section('Individual honours');
 shelf([
  ['ball08','Ballon d’Or',united,'2008-12-07','2008'],
  ['fifa13','FIFA Ballon d’Or',madrid,'2014-01-13','2013'],
  ['fifa14','FIFA Ballon d’Or',madrid,'2015-01-12','2014'],
  ['ball16','Ballon d’Or',madrid,'2016-12-12','2016'],
  ['ball17','Ballon d’Or',madrid,'2017-12-07','2017']
 ],'prestige');
 shelf([
  ['shoe','European Golden Shoe',united,'2008-09-13','2007/08','31 goals'],
  ['shoe','European Golden Shoe',madrid,'2011-11-04','2010/11','40 goals'],
  ['shoe','European Golden Shoe',madrid,'2014-11-05','2013/14','31 goals · Shared'],
  ['shoe','European Golden Shoe',madrid,'2015-10-13','2014/15','48 goals']
 ],'shoes');
 shelf([
  ['fifa08','FIFA World Player',united,'2009-01-12','2008'],
  ['best','The Best FIFA Men’s Player',madrid,'2017-01-09','2016'],
  ['best','The Best FIFA Men’s Player',madrid,'2017-10-23','2017'],
  ['puskas09','FIFA Puskás Award',united,'2009-12-21','2009','vs Porto'],
  ['euroboot','EURO Golden Boot',portugal,'2021-07-11','2020','5 goals'],
  ['uefa08','UEFA Club Footballer',united,'2008-08-28','2007/08'],
  ['europe','UEFA Best Player in Europe',madrid,'2014-08-28','2013/14'],
  ['europe','UEFA Best Player in Europe',madrid,'2016-08-25','2015/16'],
  ['europe','UEFA Men’s Player',madrid,'2017-08-24','2016/17']
 ]);
 shelf([
  ['globe','Globe Soccer Player of the Century','Career award','2020-12-27','2001–20'],
  ['greatest','Globe Soccer · The Greatest','Career award · Dubai','2026-12-28','2026','992 diamonds · Room for 8 more']
 ],'prestige');
 section('National team','Portugal');
 shelf([
  ['euro','UEFA European Championship',portugal,'2016-07-10','2016','vs France'],
  ['nations','UEFA Nations League',portugal,'2019-06-09','2018/19','vs Netherlands'],
  ['nations','UEFA Nations League',portugal,'2025-06-08','2024/25','vs Spain']
 ],'prestige country');
 section('Club honours');
 shelf([
  ['champions','Champions League',united,'2008-05-21','2007/08','vs Chelsea'],
  ['champions','Champions League',madrid,'2014-05-24','2013/14','vs Atlético Madrid'],
  ['champions','Champions League',madrid,'2016-05-28','2015/16','vs Atlético Madrid'],
  ['champions','Champions League',madrid,'2017-06-03','2016/17','vs Juventus'],
  ['champions','Champions League',madrid,'2018-05-26','2017/18','vs Liverpool']
 ],'prestige');
 shelf([
  ['world','FIFA Club World Cup',united,'2008-12-21','2008'],
  ['world','FIFA Club World Cup',madrid,'2014-12-20','2014'],
  ['world','FIFA Club World Cup',madrid,'2016-12-18','2016'],
  ['world','FIFA Club World Cup',madrid,'2017-12-16','2017'],
  ['arab23','Arab Club Champions Cup',nassr,'2023-08-12','2023'],
  ['pl','Premier League',united,'2007-05-06','2006/07'],
  ['pl','Premier League',united,'2008-05-11','2007/08'],
  ['pl','Premier League',united,'2009-05-16','2008/09'],
  ['liga','La Liga',madrid,'2012-05-02','2011/12'],
  ['liga','La Liga',madrid,'2017-05-21','2016/17'],
  ['serie','Serie A',juve,'2019-04-20','2018/19'],
  ['serie','Serie A',juve,'2020-07-26','2019/20'],
  ['spl','Saudi Pro League',nassr,'2026-05-21','2025/26'],
  ['fa','FA Cup',united,'2004-05-22','2003/04'],
  ['italy','Coppa Italia',juve,'2021-05-19','2020/21'],
  ['rey','Copa del Rey',madrid,'2011-04-20','2010/11'],
  ['rey','Copa del Rey',madrid,'2014-04-16','2013/14','Missed the final'],
  ['superUEFA','UEFA Super Cup',madrid,'2014-08-12','2014'],
  ['superUEFA','UEFA Super Cup',madrid,'2016-08-09','2016','Outside match squad'],
  ['superUEFA','UEFA Super Cup',madrid,'2017-08-08','2017'],
  ['leaguecup','League Cup',united,'2006-02-26','2005/06'],
  ['leaguecup','League Cup',united,'2009-03-01','2008/09'],
  ['esp','Supercopa de España',madrid,'2012-08-29','2012'],
  ['esp','Supercopa de España',madrid,'2017-08-16','2017','Played the first leg'],
  ['sporting','Supertaça','Sporting CP','2002-08-18','2002','Unused substitute'],
  ['shield','Community Shield',united,'2007-08-05','2007'],
  ['shield','Community Shield',united,'2008-08-10','2008','Outside match squad'],
  ['italiansuper','Supercoppa Italiana',juve,'2019-01-16','2018'],
  ['italiansuper','Supercoppa Italiana',juve,'2021-01-20','2020'],
  ['sscup','Saudi Super Cup',nassr,'2026-12-23','2026']
 ]);
 // Each team is followed by its editions. null marks a documented prize awaiting artwork.
 // An empty string means the physical award has yet to be confirmed.
 const career='Career award',multi='Real Madrid / Juventus',first='Man United / Real Madrid',last='Juventus / Man United';
 const pending=element('ul','collection'),other=new Map();
 function collection(name,entries){
  const pieces=[];
  for(const [art,label,...rows] of entries){
   if(art){
    for(let i=0;i<rows.length;i+=2){
     for(const edition of rows[i+1].split(', ')){
      const [stamp,detail]=edition.split(' · ');
      pieces.push([art,label,rows[i],null,stamp,detail]);
     }
    }
    continue;
   }
   const item=element('li','entry');
   const body=element('div');
   body.append(element('h3','',label));
   for(let i=0;i<rows.length;i+=2){
    const line=element('p','',rows[i]+' · ');
    line.append(element('span','',rows[i+1]));
    body.append(line);
   }
   item.append(body);
   if(art===null)pending.append(item);
   else{
    if(!other.has(name))other.set(name,element('ul','collection'));
    other.get(name).append(item);
   }
  }
  if(pieces.length){
   section(name);
   shelf(pieces,'minor');
  }
 }
 collection('World & European awards',[
  ['globe','Globe Soccer · Best Player',madrid,'2011, 2014, 2016, 2017',multi,'2018',juve,'2019'],
  ['globe','Globe Soccer · Middle East Player',nassr,'2023, 2024, 2025'],
  ['globe','Globe Soccer · Fans’ Favourite',madrid,'2013, 2014',nassr,'2023'],
  ['globe','Globe Soccer · All-Time Top Scorer',career,'2021, 2024'],
  ['globe','Globe Soccer · Media Attraction',madrid,'2011'],
  ['globe','Globe Soccer · Goodwill Award',madrid,'2016'],
  ['globe','Globe Soccer · 433 Fans’ Award',multi,'2018'],
  ['globe','Globe Soccer · Maradona Award',nassr,'2023 · 54 goals'],
  ['pro08','FIFPRO World Player',united,'2008'],
  ['young','FIFPRO Special Young Player',united,'2005'],
  ['young','FIFPRO Young Player Fan Award',united,'2006'],
  ['','World Soccer · World Player',united,'2008',madrid,'2013, 2014, 2016, 2017'],
  ['uefa08','UEFA Club Forward',united,'2007/08'],
  ['forward','Champions League Forward',madrid,'2016/17, 2017/18'],
  ['','IFFHS European Player of the Decade',career,'2011–20'],
  ['cwGold','Club World Cup Golden Ball',madrid,'18 Dec 2016'],
  ['cwSilver','Club World Cup Silver Ball',united,'21 Dec 2008',madrid,'20 Dec 2014, 16 Dec 2017'],
  ['goldenfoot','Golden Foot',juve,'2020'],
  ['onze','Onze d’Or',united,'2008',madrid,'2016/17'],
  ['','Bravo Award',united,'2004'],
  ['goal50','GOAL50',united,'2008',madrid,'2012, 2014, 2016, 2017'],
  ['','The Guardian · Best Footballer',madrid,'2014, 2016'],
  ['','FourFourTwo · Best Player',united,'2008',madrid,'2013, 2014, 2016'],
  ['dqd','Dongqiudi · Player of the Year',madrid,'2016, 2017']
 ]);
 collection('Scoring honours',[
  ['','Champions League top scorer',united,'2007/08',madrid,'2012/13, 2013/14, 2014/15, 2015/16, 2016/17, 2017/18'],
  ['plboot','Premier League Golden Boot',united,'2007/08 · 31 goals'],
  ['pichichi','Pichichi Trophy',madrid,'2010/11, 2013/14, 2014/15'],
  ['rossi','Capocannoniere · Premio Paolo Rossi',juve,'2020/21 · 29 goals'],
  ['splboot','Saudi Pro League Golden Boot',nassr,'2023/24, 2024/25'],
  ['arabBoot','Arab Club Champions Cup top scorer',nassr,'2023 · 6 goals'],
  ['','EURO joint top scorer',portugal,'2012 · 3 goals'],
  ['euroSilver','EURO Silver Boot',portugal,'2016 · 3 goals'],
  ['euroboot','Nations League Finals top scorer',portugal,'2019'],
  ['','Nations League Finals joint top scorer',portugal,'2025'],
  ['','Club World Cup top scorer',madrid,'2016, 2017'],
  ['','UEFA Super Cup top scorer',madrid,'2014'],
  ['','FA Cup joint top scorer',united,'2004/05'],
  ['','Copa del Rey joint top scorer',madrid,'2010/11'],
  ['','Spanish Super Cup joint top scorer',madrid,'2012'],
  ['','Italian Super Cup top scorer',juve,'2018, 2020'],
  ['iffhs','IFFHS World’s Best Top Scorer','Real Madrid & Portugal','2011, 2013, 2014, 2015','Al-Nassr & Portugal','2023'],
  ['iffhs','IFFHS International Goalscorer','Real Madrid & Portugal','2013, 2014, 2016, 2017','Juventus & Portugal','2019'],
  ['iffhs','IFFHS Top Division Goalscorer',madrid,'2013/14, 2014/15',juve,'2020'],
  ['','Club World Cup joint assist leader',madrid,'2014'],
  ['uclrecord','UEFA Champions League scoring record',career,'29 Aug 2024'],
  ['special','The Best FIFA Special Award',portugal,'17 Jan 2022 · International scoring record']
 ]);
 collection('League & club awards',[
  ['playerPL','Premier League Player of the Season',united,'2006/07, 2007/08'],
  ['pfa','PFA Players’ Player of the Year',united,'2006/07, 2007/08'],
  ['pfaFans','PFA Fans’ Player of the Year',united,'2006/07, 2007/08'],
  ['pfaYoung','PFA Young Player of the Year',united,'2006/07'],
  ['writers','FWA Footballer of the Year',united,'2006/07, 2007/08'],
  ['busby','Sir Matt Busby Player of the Year',united,'2003/04, 2006/07, 2007/08, 2021/22'],
  ['mufcPlayer','United Players’ Player of the Year',united,'2006/07, 2007/08'],
  ['lfp','La Liga Best Player',madrid,'2013/14'],
  ['lfp','La Liga Best Forward',madrid,'2013/14'],
  ['lfp','La Liga Most Valuable Player',madrid,'2012/13'],
  ['diStefano','Alfredo Di Stéfano Trophy',madrid,'2011/12, 2012/13, 2013/14, 2015/16'],
  ['efe','EFE Trophy',madrid,'2012/13'],
  ['mahou','La Liga Fans’ Five Star Player',madrid,'2014/15'],
  ['sanitas','Sanitas · Healthiest Player',madrid,'2014/15, 2015/16'],
  ['facebook','Facebook Football · La Liga Player',madrid,'2016'],
  ['facebook','Facebook Football · La Liga Striker',madrid,'2016'],
  ['mvp','Serie A Most Valuable Player',juve,'2018/19'],
  ['mvp','Serie A Best Striker',juve,'2020/21'],
  ['aic19','AIC Serie A Footballer of the Year',juve,'2019'],
  ['aic20','AIC Serie A Footballer of the Year',juve,'2020'],
  ['superMVP','Supercoppa Italiana Best Player',juve,'2020 · 20 Jan 2021'],
  ['juveYear','Juventus MVP of the Year',juve,'2019/20, 2020/21']
 ]);
 collection('Goals of the season',[
  ['','UEFA.com Goal of the Season',madrid,'2017/18'],
  ['','Champions League Goal of the Season',madrid,'2014/15, 2017/18',juve,'2018/19'],
  ['','Champions League Fans’ Goal',juve,'2019/20'],
  ['','Champions League Goal of the Round',madrid,'2016/17 · Quarter-finals and semi-finals'],
  ['','Nations League Finals Best Goal',portugal,'2019'],
  ['globe','Globe Soccer · 433 Goal of the Year',madrid,'2018'],
  ['mufcGoal','Manchester United Goal of the Season',united,'2005/06, 2007/08, 2008/09, 2021/22'],
  ['lfp','La Liga Best Goal',madrid,'2013/14'],
  ['bsf','Saudi Pro League Goal of the Season',nassr,'2025/26']
 ]);
 collection('Portugal & international recognition',[
  ['prince','Order of Prince Henry · Officer',portugal,'2004'],
  ['grand','Order of Prince Henry · Grand Officer',portugal,'20 Jan 2014'],
  ['merit','Order of Merit',portugal,'11 Jul 2016'],
  ['vilaMerit','Medal of Merit · Order of Vila Viçosa',portugal,'30 Aug 2006 · Accepted on behalf of the World Cup squad'],
  ['madeira','Cordão Autonómico de Distinção','Madeira','21 Dec 2014'],
  ['ligaPt','Liga Portugal · All-Time Award',portugal,'2025'],
  ['marca','MARCA Leyenda',career,'29 Jul 2019'],
  ['quinas','FPF · Best Portuguese Player of All Time',portugal,'2015'],
  ['quinas','FPF · Player of the Year',portugal,'2015, 2016, 2017, 2018, 2019'],
  ['quinas','FPF · International scoring honours',portugal,'2022'],
  ['platinum','FPF · Quinas de Platina',portugal,'2024'],
  ['globo','Globos de Ouro · Footballer',portugal,'2007, 2008, 2009'],
  ['globo','Globos de Ouro · Sportsman',portugal,'2011, 2012, 2014, 2015, 2016, 2017, 2018, 2019'],
  ['','BBC Overseas Sports Personality',madrid,'2014'],
  ['espy','ESPY International Athlete',madrid,'2014, 2016'],
  ['espy','ESPY International Footballer',madrid,'2018',juve,'2021'],
  ['','Eurosport World Star',madrid,'2016'],
  ['','PAP European Sportsperson',madrid,'2016, 2017']
 ]);
 const abroad='Portuguese Athlete Abroad';
 collection('CNID · Portuguese sports journalists',[
  ['cnid08',abroad,united,'2007, 2008'],
  ['cnid09',abroad,first,'2009'],
  ['cnid12',abroad,madrid,'2011, 2012, 2013'],
  ['cnid12','Prémio Prestígio Fernando Soromenho',portugal,'29 May 2014'],
  ['cnid15',abroad,madrid,'2015'],
  ['cnid16',abroad,madrid,'2016'],
  ['cnid17',abroad,madrid,'2017'],
  ['cnid18','Best Portuguese Player Abroad',madrid,'2018 · Shared with Bernardo Silva']
 ]);
 collection('Teams of the year & all-time selections',[
  ['xi08','FIFPRO World 11',united,'2007, 2008'],
  ['xiGlass','FIFPRO World 11',first,'2009',madrid,'2010, 2011'],
  ['xi12','FIFPRO World 11',madrid,'2012'],
  ['xiGlass','FIFPRO World 11',madrid,'2013, 2014, 2015'],
  ['xi17','FIFPRO World 11',madrid,'2016, 2017',multi,'2018',juve,'2019, 2020',last,'2021'],
  ['','UEFA Team of the Year',united,'2004, 2007, 2008',first,'2009',madrid,'2010–17',multi,'2018',juve,'2019, 2020'],
  ['','Champions League Squad of the Season',madrid,'2013/14 through 2017/18',juve,'2018/19'],
  ['','EURO Team of the Tournament',portugal,'2004, 2012, 2016'],
  ['','EURO All-Time XI',portugal,'2016'],
  ['','Nations League Finals XI',portugal,'2019 · Technical observers and FedEx rankings'],
  ['','World Cup Fan Dream Team',portugal,'2018'],
  ['','European Sports Media XI',united,'2006/07, 2007/08',madrid,'2010/11 through 2014/15, 2016/17',juve,'2018/19'],
  ['pfaXI','PFA Team of the Year',united,'2005/06, 2006/07, 2007/08, 2008/09, 2021/22'],
  ['','La Liga Team of the Season',madrid,'2013/14, 2014/15, 2015/16'],
  ['','UEFA La Liga XI',madrid,'2015/16, 2016/17'],
  ['aic19','AIC Serie A Team of the Year',juve,'2018/19'],
  ['aic20','AIC Serie A Team of the Year',juve,'2019/20, 2020/21'],
  ['','Premier League 20 Seasons XI',united,'2012'],
  ['','Ballon d’Or Dream Team',career,'2020 · Jury and fan votes'],
  ['','UEFA Ultimate Team of the Year',career,'2019'],
  ['','IFFHS World XI',madrid,'2017',multi,'2018',juve,'2019, 2020',last,'2021'],
  ['','IFFHS European XI',juve,'2020'],
  ['','IFFHS World & European Teams of the Decade',career,'2011–20'],
  ['','IFFHS All-Time World & European XIs',career,'2021'],
  ['','L’Équipe Team of the Year',united,'2007, 2008',madrid,'2011–14, 2016, 2017',multi,'2018',juve,'2019, 2020'],
  ['','France Football Team of the Decade',career,'2010s'],
  ['','Sports Illustrated Teams of the Decade',career,'2000s, 2010s'],
  ['','AS 11 LeyendAS',career,'2021']
 ]);
 collection('Youth & invitational tournaments',[
  ['toulon','Toulon Tournament','Portugal U20','2003'],
  ['icc','International Champions Cup',madrid,'2013, 2015 (Australia), 2015 (China)'],
  ['','World Football Challenge',madrid,'2011, 2012'],
  ['santiago','Trofeo Santiago Bernabéu',madrid,'2009, 2010, 2011, 2013, 2015, 2016, 2017'],
  ['beckenbauer','Franz Beckenbauer Cup',madrid,'2010'],
  ['','Taçi Oil Cup',madrid,'2010'],
  ['npower','Npower Challenge Cup',madrid,'30 Jul 2011 · vs Leicester City'],
  ['herrera','Teresa Herrera Trophy',madrid,'2013'],
  ['iccMvp','International Champions Cup Best Player',madrid,'2013'],
  ['','International Champions Cup top scorer',madrid,'2013'],
  ['','World Football Challenge top scorer',madrid,'2011']
 ]);
 collection('Monthly & weekly awards',[
  ['barclays','Premier League Player of the Month',united,'Nov 2006, Dec 2006, Jan 2008, Mar 2008'],
  ['plmonth','Premier League Player of the Month',united,'Sep 2021, Apr 2022'],
  ['bbva','La Liga Player of the Month',madrid,'Nov 2013, May 2015'],
  ['santander','La Liga Player of the Month',madrid,'May 2017'],
  ['mvp','Serie A Player of the Month',juve,'Jan 2020, Nov 2020'],
  ['splmonth','Saudi Pro League Player of the Month',nassr,'Feb 2023, Aug 2023, Sep 2023, Dec 2023, Mar 2024, May 2024'],
  ['','United Player of the Month',united,'Sep and Oct 2021, Mar, Apr and May 2022'],
  ['mahou','Mahou Five Star Player',madrid,'Dec 2017, Mar 2018'],
  ['juveMonth','Juventus MVP of the Month',juve,'Sep 2018, Nov 2018, Dec 2018, Jan 2019, Mar 2019, Apr 2019, Dec 2019, Jan 2020, Feb 2020, Sep 2020, Nov 2020, Feb 2021'],
  ['','Champions League Player of the Week',madrid,'2015/16 ×6, 2016/17 ×3, 2017/18 ×4',juve,'2018/19, 2019/20'],
  ['','Saudi Pro League Player of the Week',nassr,'2025/26 · Matchdays 7 and 9'],
  ['plgoal','Premier League Goal of the Month',united,'Mar 2022'],
  ['','United Goal of the Month',united,'Oct 2021, Feb 2022'],
  ['','Juventus Goal of the Month',juve,'Sep, Oct and Nov 2018, Mar 2019, Dec 2020']
 ]);
 section('Man of the Match');
 const wc='FIFA World Cup',ucl='Champions League',confed='Confederations Cup';
 // One row per presentation. Unknown designs stay in the written record.
 const awards=[
  ['','Chelsea',united,'2008-05-21','Champions League final','Fan vote'],
  ['euro08','Czech Republic',portugal,'2008-06-11','EURO 2008','Carlsberg Man of the Match'],
  ['wc10','Ivory Coast',portugal,'2010-06-15',wc],
  ['wc10','North Korea',portugal,'2010-06-21',wc],
  ['wc10','Brazil',portugal,'2010-06-25',wc],
  ['euro12','Netherlands',portugal,'2012-06-17','EURO 2012'],
  ['euro12','Czech Republic',portugal,'2012-06-21','EURO 2012'],
  ['wc14','Ghana',portugal,'2014-06-26',wc],
  ['super14','Sevilla',madrid,'2014-08-12','UEFA Super Cup'],
  ['euro16','Hungary',portugal,'2016-06-22','EURO 2016'],
  ['euro16','Wales',portugal,'2016-07-06','EURO 2016'],
  ['','Kashima Antlers',madrid,'2016-12-18','Club World Cup final'],
  ['final17','Juventus',madrid,'2017-06-03','Champions League final'],
  ['conf17','Mexico',portugal,'2017-06-18',confed],
  ['conf17','Russia',portugal,'2017-06-21',confed],
  ['conf17','New Zealand',portugal,'2017-06-24',confed,'Given to Bernardo Silva'],
  ['','Grêmio',madrid,'2017-12-16','Club World Cup final'],
  ['wc18','Spain',portugal,'2018-06-15',wc],
  ['wc18','Morocco',portugal,'2018-06-20',wc],
  ['','Switzerland',portugal,'2019-06-05','Nations League'],
  ['glass','Lyon',juve,'2020-08-07',ucl],
  ['star20','Hungary',portugal,'2021-06-15','EURO 2020'],
  ['','Atalanta',united,'2021-10-20',ucl,'United fan vote'],
  ['','Tottenham',united,'2021-10-30','Premier League','United fan vote'],
  ['glass','Atalanta',united,'2021-11-02',ucl],
  ['glass','Villarreal',united,'2021-11-23',ucl],
  ['','Tottenham',united,'2022-03-12','Premier League','United fan vote'],
  ['wc22','Ghana',portugal,'2022-11-24',wc],
  ['arab23','Al-Shorta',nassr,'2023-08-09','Arab Club Champions Cup'],
  ['wc26','Uzbekistan',portugal,'2026-06-23',wc],
  ['wc26','Croatia',portugal,'2026-07-02',wc]
 ];
 shelf(awards.filter(row=>row[0]).map(([art,opp,team,when,comp,note])=>
  [art,'vs '+opp,team,when,comp,note]),'match-shelf');
 function ledger(rows){
  const list=element('ul','ledger');
  for(const [when,team,opp,comp,info] of rows){
   const li=element('li');
   const time=element('time','',date(when));time.dateTime=when;
   const line=element('p','',comp);
   if(info)line.append(element('span','',' · '+info));
   li.append(time,element('h3','',team+' vs '+opp),line);
   list.append(li);
  }
  return list;
 }
 // A presentation can be documented even when the design cannot be identified.
 function matchesWith(status){
  return awards.filter(([id])=>id===status).map(([,opp,team,d,comp,info])=>[d,team,opp,comp,info]);
 }
 const presented=matchesWith(null);
 if(pending.childElementCount||presented.length){
  section('Awards awaiting images');
  gallery.append(element('p','museum-note','These prizes have documented presentations. The full designs are still unverified.'));
  if(pending.childElementCount)gallery.append(pending);
  if(presented.length)gallery.append(ledger(presented));
 }
 section('Other honours');
 gallery.append(element('p','museum-note','Records, selections and votes with no confirmed physical prize. Each listing includes all recorded editions.'));
 function register(label,list){
  const group=element('details','honour-group');
  const header=element('summary');
  header.append(element('span','',label),element('span','honour-count',String(list.childElementCount)));
  group.append(header,list);
  gallery.append(group);
 }
 for(const [name,list] of other)register(name,list);
 const votes=matchesWith('');
 if(votes.length)register('Match awards & fan votes',ledger(votes));
 const ratings=element('details','rating-history');
 ratings.append(element('summary','',matchRatings.length+' top-rated performances · WhoScored & Sofascore'),
  element('p','museum-note','These are statistical picks. They may overlap with tournament awards and are kept outside the trophy count.'));
 ratings.addEventListener('toggle',()=>{
  if(!ratings.open||ratings.querySelector('ul'))return;
  ratings.append(ledger(matchRatings.map(([d,team,opp,comp,provider,score])=>[d,team,opp,comp,provider+' '+score+'/10'])));
 });
 room.append(ratings);
}
