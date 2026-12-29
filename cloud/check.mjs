import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8')
try{
await db.exec("create role anon;create role authenticated;"+read('supabase.sql'))
await db.exec(`create schema auth; create table auth.users(id uuid,email text,raw_user_meta_data jsonb,email_confirmed_at timestamp,deleted_at timestamp,banned_until timestamp); create table auth.sessions(id uuid,user_id uuid,not_after timestamp);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$ select jsonb_build_object('session_id',auth.uid()) $$;
insert into auth.users select gen_random_uuid(), 'test@example.org','{}',now(),null,null from generate_series(1,2);
insert into auth.sessions select id,id,null from auth.users;`)
await db.exec(read('cloud/mobile.sql'))
await db.exec(read('cloud/meal_upgrade.sql'))
await db.exec(read('cloud/meal_upgrade.sql'))
const users=(await db.query('select id from auth.users')).rows
const run=async (route,b={})=>(await db.query('select public.fitgenie_mobile($1,$2) as result',[route,JSON.stringify(b)])).rows[0].result
await db.exec('set role anon');await assert.rejects(run('GET /users/me'),/permission denied/)
await db.exec("set role authenticated;set test.uid='"+users[0].id+"'")
assert.equal((await run('GET /users/me')).has_profile,false)
const profile={age:25,gender:'male',height_cm:180,weight_kg:70,goal_type:'maintenance',activity_level:'moderate',workout_level:'beginner',dietary_prefs:{diet_type:'vegetarian'},equipment:[],restrictions:[],available_days:4,safety_flags:[],ai_consent:false}
await run('PUT /users/profile',profile)
assert.equal((await run('GET /metrics/summary')).bmi,21.6)
const plan=await run('POST /plans/generate')
assert.equal(plan.plan_json.days.length,7)
assert.equal(plan.plan_json.sleep_schedule.bed,'23:30')
assert.equal(plan.plan_json.days.filter(d=>!d.is_rest_day).length,4)
for (const d of plan.plan_json.days) {
 assert.ok(Math.abs(d.estimated_calories-plan.plan_json.daily_calories)<6)
 assert.notEqual(d.meals.lunch.food_id,d.meals.dinner.food_id)
 for (const m of Object.values(d.meals)) assert.equal(m.source,'IFCT17-KL2')
}
await run('POST /plans/activate',{id:plan.id})
assert.equal((await run('GET /plans/active')).id,plan.id)
const now = new Date()
const planned = plan.plan_json.days[(now.getUTCDay()+6)%7].meals.snack
const entry = {plan_id:plan.id,request_id:'today',log_date:now.toISOString().slice(0,10),meal_type:'snack',items:[{food_id:planned.food_id,amount:planned.amount_g,unit:'g'}]}
await assert.rejects(run('POST /meals',{...entry,log_date:'2000-01-01'}),/Only today/)
await assert.rejects(run('POST /meals',{...entry,meal_type:'lunch'}),/Refresh today/)
await run('POST /meals',entry)
let date='2026-12-28'
const food=plan.plan_json.days[0].meals.lunch
food.id=food.food_id
await run('POST /meals',{log_date:date,request_id:'1',meal_type:'lunch',items:[{food_id:food.id,amount:food.amount_g,unit:'g'}]})
await run('POST /habits',{kind:'water',unit:'ml',value:250,request_id:'2',local_date:date})
await run('POST /workout-sessions',{status:'completed',log_date:date,request_id:'3',plan_id:plan.id,sets:[{exercise_name:'test',set_number:1}]})
assert.equal((await run('GET /progress/summary',{date,days:7})).series[6].workouts_completed,1)
assert.equal((await run('GET /habits',{date})).water_total_ml,250)
assert.equal((await run('GET /meals',{date})).meals.length,1)
assert.ok(Math.abs((await run('GET /meals',{date})).meals[0].total_calories-food.calories)<0.1)
await run('PUT /users/profile',{...profile,dietary_prefs:{diet_type:'vegan',wake_time:'06:15',workout_minutes:15},restrictions:['milk','peanuts','gluten']})
const vegan=(await run('POST /plans/generate')).plan_json
assert.equal(vegan.sleep_schedule.bed,'22:45')
const catalog=await run('GET /foods')
assert.ok(catalog.every(x=>x.id.startsWith('kerala-v2-')))
for(const d of vegan.days){
 assert.ok(d.workout.length<=2)
 for (const m of Object.values(d.meals)){
  const row=catalog.find(x=>x.id===m.food_id)
  assert.ok(row.diet_tags.includes('vegan'))
  assert.ok(!row.allergen_tags.some(x=>['milk','peanuts','gluten'].includes(x)))
 }
}
await run('PUT /users/profile',{...profile,safety_flags:['review']})
await assert.rejects(run('POST /plans/generate'),/Eligible/)
await db.exec("set test.uid='"+users[1].id+"'")
assert.equal((await run('GET /users/me')).has_profile,false)
assert.equal((await run('GET /meals',{date})).meals.length,0)
await assert.rejects(run('POST /plans/activate',{id:plan.id}),/Plan unavailable/)
console.log('PASS')
}catch(e){console.log(e.message,e.where,e.detail,e.position);process.exitCode=1}
await db.close()
