// Recreate the importable US5 dashboard using the bounded set of fields from report.py.
const fs=require('node:fs'),path=require('node:path');
const widgets=[];
function add(x,y,width,height,definition){
 widgets.push({definition,layout:{x,y,width,height}});
}
const query=(name,metric,group='')=>({name,data_source:'metrics',aggregator:'last',query:'max:cr1000.'+metric+'{env:prod}'+(group?' by {'+group+'}':'')});
function number(x,y,title,metric,unit){
 add(x,y,3,2,{type:'query_value',title,autoscale:true,precision:unit?2:0,...(unit?{custom_unit:unit}:{}),
 requests:[{response_format:'scalar',queries:[query('a',metric)],formulas:[{formula:'a'}]}]});
}
function table(y,title,dimension,columns){
 const queries=[],formulas=[];
 for(const [i,[metric,alias]] of columns.entries()){
  const name='q'+i;
  queries.push(query(name,metric+'.d30',dimension));formulas.push({formula:name,alias});
 }
 add(0,y,12,3,{type:'query_table',title,has_search_bar:'never',requests:[{queries,formulas,response_format:'scalar'}]});
}
function plot(x,y,title,q,palette){
 add(x,y,6,3,{type:'timeseries',title,requests:[{q,display_type:'line',style:{palette,line_type:'solid',line_width:'normal'}}]});
}
add(0,0,12,1,{type:'note',background_color:'gray',font_size:'14',content:'**CR1000**  ·  External checks every 15 minutes  ·  Audience counts cover opted-in browsers only. Use the past hour for the latest snapshot.'});
plot(0,1,'External HTTP response time by test','avg:synthetics.http.response.time{*} by {test_name}','dog_classic');
plot(6,1,'External runs by test','sum:synthetics.test_runs{*} by {test_name}.as_count()','cool');
number(0,4,'Unique browsers today · UTC','visitors.d1');
number(3,4,'Unique browsers · 7 days','visitors.d7');
number(6,4,'Unique browsers · 30 days','visitors.d30');
number(9,4,'Returning browsers · 30 days','returning.d30');
table(6,'Tab popularity · 30 days','tab',[['tab.visitors','Unique browsers'],['tab.engaged','Interacted'],['tab.seconds','Active seconds'],['tab.average','Seconds per browser']]);
number(0,9,'New browsers · 30 days','new.d30');
number(3,9,'Visits · 30 days','visits.d30');
number(6,9,'Video starts · 30 days','plays.d30');
number(9,9,'Failed starts · 30 days','failure_pct.d30','%');
table(11,'Oracle checks · 30 days · outages of the VM itself may be missed','target',[['probe.uptime','Passed (%)'],['probe.incidents','Outages'],['probe.minutes','Est. minutes down'],['probe.ms','Mean response (ms)']]);
const dashboard={title:'CR1000 | Audience and availability',description:'CR1000 production traffic. Totals include today in UTC. Returning means a new visit after at least 30 minutes away. No browser replay.',layout_type:'ordered',reflow_type:'fixed',widgets,template_variables:[]};
fs.writeFileSync(path.join(__dirname,'dashboard.json'),JSON.stringify(dashboard,null,2)+'\n');
