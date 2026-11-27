let cached;
export function loadForest(){
 return cached ??= fetch(`${import.meta.env.BASE_URL}forest.json`).then(r=>{if(!r.ok) throw Error('Model unavailable');return r.json()}).catch(e=>{cached=null;throw e});
}
export function probabilities(m,a){
 const x=Float32Array.from([...m.features.map(f=>a[f.name]),...m.categories.map(c=>Number(a.primary_platform===c))]);
 const p=[0,0,0,0];
 for(const [l,r,f,t,v] of m.trees){let i=0;while(l[i]!==-1)i=x[f[i]]<=t[i]?l[i]:r[i];for(let j=0;j<4;j++)p[j]+=v[i][j];}
 return p.map(v=>v/m.trees.length);
}
const round=(x,n=4)=>Number(x.toFixed(n));
const expected=p=>p.reduce((s,v,i)=>s+v*i,0);
function percentile(x,r){const a=r.percentile_values,b=r.percentile_grid;if(x<a[0])return b[0];let i=0;while(i+1<a.length&&a[i+1]<=x)i++;return i===a.length-1?b[i]:b[i]+(x-a[i])/(a[i+1]-a[i])*(b[i+1]-b[i]);}
export function assess(m,a){
 for(const f of m.features){if(!Number.isFinite(a[f.name])||a[f.name]<f.min||a[f.name]>f.max)throw Error('Invalid '+f.label);}
 if(!m.categories.includes(a.primary_platform)||a.daily_short_form_hours>a.total_screen_time_hours||a.total_sleep_hours+a.total_screen_time_hours>24)throw Error('Please check your answers.');
 const p=probabilities(m,a),level=p.indexOf(Math.max(...p)),base=expected(p);
 const drivers=m.features.map(f=>({key:f.name,label:f.label,impact:round(base-expected(probabilities(m,{...a,[f.name]:m.reference[f.name].median})))}));
 drivers.push({key:'primary_platform',label:'Primary platform',impact:round(base-m.categories.reduce((s,c)=>s+expected(probabilities(m,{...a,primary_platform:c})),0)/m.categories.length)});
 const raising=drivers.filter(d=>d.impact>=.03).sort((a,b)=>b.impact-a.impact).slice(0,3),lowering=drivers.filter(d=>d.impact<=-.03).sort((a,b)=>a.impact-b.impact).slice(0,2);
 const keys=['daily_short_form_hours','total_screen_time_hours','scroll_sessions_day','bedtime_scroll_min','total_sleep_hours','multitasking_score','swipes_per_minute','avg_clip_duration_sec'];
 const habits=keys.map(key=>{const f=m.features.find(f=>f.name===key),r=m.reference[key],value=a[key],pct=percentile(value,r),w=m.direction[key]?pct:100-pct;let status=key==='avg_clip_duration_sec'?'info':w>=75?'attention':w>=60?'watch':'ok';if(key==='total_sleep_hours'){const floor=a.age<18?8:7;if(value<floor-1)status='attention';else if(value<floor&&status==='ok')status='watch';}return {key,label:f.label,unit:f.unit,value,dataset_median:r.median,normal_tier_mean:r.normal_tier_mean,percentile:round(pct,1),status};});
 const flagged=habits.filter(h=>h.status==='attention');
 const summary=`Your answers place you closest to the “${m.tiers[level]}” group in the dataset. `+(flagged.length?`The habits that stand out most compared with other people are: ${flagged.slice(0,3).map(h=>h.label.toLowerCase()).join(', ')}.`:'None of your habits sit in the highest quarter of the dataset, which is a good sign.');
 let recs=[];const add=(id,key,title,body)=>{const h=habits.find(h=>h.key===key);if(['attention','watch'].includes(h.status))recs.push({id,title,body,priority:h.status==='attention'||raising.some(d=>d.key===key)?'high':'medium'});};
 const phrase=key=>{const p=habits.find(h=>h.key===key).percentile;return p>=50?`higher than about ${Math.round(p)}% of people in the dataset`:`lower than about ${Math.round(100-p)}% of people in the dataset`;};
 add('bedtime','bedtime_scroll_min','Protect the last hour before sleep',`You scroll about ${a.bedtime_scroll_min} minutes in bed (${phrase('bedtime_scroll_min')}). Try charging your phone across the room and cutting this by 15 minutes each week.`);
 add('sleep','total_sleep_hours','Give sleep more room',`You report about ${a.total_sleep_hours} hours of sleep. Adults are generally advised to aim for 7 or more, and teenagers for 8 or more. A fixed wake-up time is the easiest lever.`);
 add('hours','daily_short_form_hours','Set a daily short-form budget',`You watch about ${a.daily_short_form_hours} hours of short-form video a day (${phrase('daily_short_form_hours')}). Try an app timer set roughly 30 minutes below your current level and adjust weekly.`);
 add('sessions','scroll_sessions_day','Break the habit loop',`You open short-form feeds about ${a.scroll_sessions_day} times a day. Removing the app from your home screen or turning off its notifications reduces automatic check-ins.`);
 add('multitask','multitasking_score','Watch one thing at a time',`You rated multitasking while watching at ${a.multitasking_score}/10. Try single-task blocks of 25 minutes.`);
 add('screen','total_screen_time_hours','Schedule screen-free pockets',`Your total screen time is about ${a.total_screen_time_hours} hours a day. Meals, walks and the first 30 minutes after waking are easy places to start.`);
 add('swipes','swipes_per_minute','Slow the swipe',`You swipe about ${a.swipes_per_minute} times a minute. Pick videos deliberately, or switch to longer content to practise staying with one thing.`);
 recs.sort((a,b)=>Number(b.priority==='high')-Number(a.priority==='high'));recs=recs.slice(0,5);
 if(level===0&&!recs.length)recs.push({id:'maintain',title:'Keep your current balance',body:'Your habits look balanced relative to the dataset. Keep protecting your sleep and keep an eye on bedtime scrolling.',priority:'general'});
 if(level>=2)recs.push({id:'support',title:'Talk to someone if focus is a daily struggle',body:'This tool cannot assess your health. If concentration, memory or mood problems are affecting daily life, consider speaking with a doctor or counsellor.',priority:'general'});
 const warnings=m.features.filter(f=>a[f.name]<m.reference[f.name].observed_min||a[f.name]>m.reference[f.name].observed_max).map(f=>`Your ${f.name.replaceAll('_',' ')} is outside the range seen in the training data (${m.reference[f.name].observed_min}-${m.reference[f.name].observed_max}), so the model is extrapolating for this answer.`);
 return {prediction:{label:m.tiers[level],severity:level,severity_key:m.keys[level]},probabilities:p.map((v,i)=>({label:m.tiers[i],severity:i,severity_key:m.keys[i],probability:round(v)})),summary,habits,drivers_raising:raising,drivers_lowering:lowering,recommendations:recs,warnings,disclaimer:m.disclaimer};
}
