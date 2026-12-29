insert into public.foods (id,name,source,reference_grams,calories_per_ref,protein_g,carbs_g,fats_g,diet_tags,allergen_tags,meal_types) select gen_random_uuid()::text,name,source,reference_grams,calories_per_ref,protein_g,carbs_g,fats_g,diet_tags,allergen_tags,meal_types from jsonb_populate_recordset(null::public.foods,'[{"name": "Oats & Chia Porridge with Banana", "source": "curated", "reference_grams": 100.0, "calories_per_ref": 135.0, "protein_g": 4.5, "carbs_g": 23.0, "fats_g": 2.8, "diet_tags": ["vegetarian", "vegan"], "allergen_tags": ["gluten"], "meal_types": ["breakfast"]}, {"name": "Idli with Sambar (Steamed Rice Cakes)", "source": "curated", "reference_grams": 100.0, "calories_per_ref": 115.0, "protein_g": 3.8, "carbs_g": 21.5, "fats_g": 1.2, "diet_tags": ["vegetarian", "vegan"], "allergen_tags": [], "meal_types": ["breakfast"]}, {"name": "Moong Dal Chilla (Savory Lentil Crepe)", "source": "curated", "reference_grams": 100.0, "calories_per_ref": 148.0, "protein_g": 8.2, "carbs_g": 20.0, "fats_g": 3.5, "diet_tags": ["vegetarian", "vegan"], "allergen_tags": [], "meal_types": ["breakfast", "snack"]}, {"name": "Boiled Eggs & Whole Wheat Toast", "source": "curated", "reference_grams": 100.0, "calories_per_ref": 175.0, "protein_g": 10.5, "carbs_g": 14.0, "fats_g": 8.0, "diet_tags": ["non_vegetarian", "eggetarian"], "allergen_tags": ["eggs", "gluten"], "meal_types": ["breakfast"]}, {"name": "Brown Rice, Dal Tadka & Mixed Sabzi", "source": "curated", "reference_grams": 100.0, "calories_per_ref": 128.0, "protein_g": 4.9, "carbs_g": 21.0, "fats_g": 2.4, "diet_tags": ["vegetarian", "vegan"], "allergen_tags": [], "meal_types": ["lunch", "dinner"]}, {"name": "Grilled Chicken Breast with Quinoa & Greens", "source": "curated", "reference_grams": 100.0, "calories_per_ref": 152.0, "protein_g": 18.0, "carbs_g": 11.0, "fats_g": 3.6, "diet_tags": ["non_vegetarian"], "allergen_tags": [], "meal_types": ["lunch", "dinner"]}, {"name": "Paneer Bhurji & Multigrain Roti", "source": "curated", "reference_grams": 100.0, "calories_per_ref": 190.0, "protein_g": 9.8, "carbs_g": 15.0, "fats_g": 9.5, "diet_tags": ["vegetarian"], "allergen_tags": ["dairy", "gluten"], "meal_types": ["lunch", "dinner"]}, {"name": "Rajma Chawal (Kidney Bean Curry & Rice)", "source": "curated", "reference_grams": 100.0, "calories_per_ref": 132.0, "protein_g": 5.2, "carbs_g": 22.5, "fats_g": 2.1, "diet_tags": ["vegetarian", "vegan"], "allergen_tags": [], "meal_types": ["lunch", "dinner"]}, {"name": "Roasted Chickpeas & Cucumber Salad", "source": "curated", "reference_grams": 100.0, "calories_per_ref": 140.0, "protein_g": 6.8, "carbs_g": 20.0, "fats_g": 3.2, "diet_tags": ["vegetarian", "vegan"], "allergen_tags": [], "meal_types": ["snack"]}, {"name": "Greek Yogurt with Mixed Berries", "source": "curated", "reference_grams": 100.0, "calories_per_ref": 95.0, "protein_g": 8.0, "carbs_g": 9.5, "fats_g": 2.2, "diet_tags": ["vegetarian"], "allergen_tags": ["dairy"], "meal_types": ["snack", "breakfast"]}, {"name": "Peanut Butter Banana Smoothie", "source": "curated", "reference_grams": 100.0, "calories_per_ref": 145.0, "protein_g": 5.5, "carbs_g": 16.0, "fats_g": 6.8, "diet_tags": ["vegetarian", "vegan"], "allergen_tags": ["peanuts"], "meal_types": ["snack", "breakfast"]}]') x where not exists (select 1 from public.foods t where t.name=x.name);
insert into public.exercises (id,name,difficulty,required_equipment,muscle_group,instructions,substitutions,pose_rule_id) select gen_random_uuid()::text,name,difficulty,required_equipment,muscle_group,instructions,substitutions,pose_rule_id from jsonb_populate_recordset(null::public.exercises,'[{"name": "Bodyweight Squat", "difficulty": "beginner", "required_equipment": [], "muscle_group": "legs", "instructions": "Stand with feet shoulder-width apart, brace core, lower hips back and down until thighs are near parallel, then drive through heels to stand.", "substitutions": ["Chair Squat", "Wall Sit"], "pose_rule_id": "squat"}, {"name": "Push-Up", "difficulty": "beginner", "required_equipment": [], "muscle_group": "chest_arms", "instructions": "Place hands slightly wider than shoulders, keep body in a straight line from head to heels, lower chest toward floor with elbows at ~45 deg, and press back up.", "substitutions": ["Incline Push-Up", "Knee Push-Up"], "pose_rule_id": "pushup"}, {"name": "Glute Bridge", "difficulty": "beginner", "required_equipment": [], "muscle_group": "glutes_core", "instructions": "Lie on your back with knees bent and feet flat. Drive through heels to lift hips until shoulders, hips, and knees align; pause and lower slowly.", "substitutions": ["Marching Bridge"], "pose_rule_id": null}, {"name": "Forearm Plank", "difficulty": "beginner", "required_equipment": [], "muscle_group": "core", "instructions": "Rest on forearms with elbows under shoulders, brace core and glutes, and hold a neutral spine without sagging hips.", "substitutions": ["Knee Plank"], "pose_rule_id": null}, {"name": "Reverse Lunge", "difficulty": "intermediate", "required_equipment": [], "muscle_group": "legs", "instructions": "Step one foot backward, lower back knee toward the floor keeping front shin vertical, then push through front heel to return.", "substitutions": ["Bodyweight Squat"], "pose_rule_id": null}, {"name": "Dumbbell Goblet Squat", "difficulty": "intermediate", "required_equipment": ["dumbbells"], "muscle_group": "legs", "instructions": "Hold a dumbbell vertically at chest height, squat down with upright torso, and press back up.", "substitutions": ["Bodyweight Squat"], "pose_rule_id": "squat"}, {"name": "Dumbbell Bent-Over Row", "difficulty": "intermediate", "required_equipment": ["dumbbells"], "muscle_group": "back", "instructions": "Hinge at hips with a flat back, pull dumbbells toward lower ribs squeezing shoulder blades, and lower with control.", "substitutions": ["Superman Hold"], "pose_rule_id": null}, {"name": "Resistance Band Pull-Apart", "difficulty": "beginner", "required_equipment": ["resistance_band"], "muscle_group": "back_shoulders", "instructions": "Hold band at shoulder height with straight arms and pull outward until band touches chest, then return slowly.", "substitutions": ["Prone Y-T Raises"], "pose_rule_id": null}]') x where not exists (select 1 from public.exercises t where t.name=x.name);
create schema fit_private;
revoke all on schema fit_private from public,anon;
create role fit_mobile nologin nobypassrls;
grant fit_mobile to postgres with set true;
grant fit_api to fit_mobile;
grant usage on schema fit_private to authenticated,fit_mobile;
grant create on schema fit_private to fit_mobile;
create function fit_private.identity() returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('id',u.id,'email',u.email,'name',left(coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'),''),split_part(u.email,'@',1)),120))
from auth.users u join auth.sessions s on s.user_id=u.id
where u.id=auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null
and (u.banned_until is null or u.banned_until<now())
and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now())
$$;
revoke all on function fit_private.identity() from public,anon,authenticated;
grant execute on function fit_private.identity() to fit_mobile;

create function fit_private.mobile(route text,b jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $fn$
declare
 a jsonb:=fit_private.identity(); uid text:=a->>'id'; doc jsonb; item jsonb;
 p public.user_profiles; m public.metric_snapshots; f public.foods; row_id text:=gen_random_uuid()::text;
 day_date date:=coalesce((b->>'date')::date,current_date);
 v double precision; grams float; cnt int; kcal float; prot float; carbs float; fats float;
begin
 if uid is null then raise exception 'Please sign in again' using errcode='42501'; end if;
 perform set_config('fit.uid',uid,true);
 if length(b::text)>150000 then raise exception 'Request too large'; end if;
 if route='GET /users/me' then
  insert into public.users(id,email,full_name,status,created_at) values(uid,a->>'email',a->>'name','active',now())
  on conflict(id) do update set email=excluded.email,full_name=excluded.full_name where users.status='active' and (users.email,users.full_name) is distinct from (excluded.email,excluded.full_name);
 end if;
 if not exists(select from public.users where id=uid and status='active') then raise exception 'Account unavailable' using errcode='42501'; end if;
 select * into p from public.user_profiles where user_id=uid;
 if route='GET /users/me' then
 return jsonb_build_object('user_id',uid,'full_name',a->>'name','email',a->>'email','has_profile',p.user_id is not null,'profile',case when p.user_id is not null then to_jsonb(p) end);
 elsif route='PUT /users/profile' then
 p:=jsonb_populate_record(null::public.user_profiles,b);
 p.user_id:=uid; p.updated_at:=now(); p.consent_version:='v1';
 p.timezone:=coalesce(p.timezone,'Asia/Kolkata'); p.unit_preference:=coalesce(p.unit_preference,'metric');
 if not (p.age between 13 and 100 and p.weight_kg between 30 and 300 and p.height_cm between 100 and 250 and p.available_days between 1 and 7 and p.gender in ('male','female','opt_out') and p.workout_level in ('beginner','intermediate','advanced') and p.activity_level in ('sedentary','light','moderate','active','very_active') and p.goal_type in ('maintenance','general_fitness','fat_loss','muscle_gain') and jsonb_typeof(p.restrictions)='array' and jsonb_typeof(p.equipment)='array' and jsonb_typeof(p.dietary_prefs)='object') then raise exception 'Invalid profile'; end if;
 p.is_eligible:=p.age>=18 and jsonb_array_length(p.safety_flags)=0;
 perform pg_advisory_xact_lock(hashtext(uid));
 delete from public.user_profiles where user_id=uid;
 insert into public.user_profiles select p.*;
 m.id:=row_id;m.user_id:=uid;m.recorded_at:=now();m.rule_version:='v1';m.macro_targets:='{}';m.sleep_target_hours:=7.5;m.water_target_ml:=2000;
 if p.is_eligible then
 m.bmi:=round((p.weight_kg/(p.height_cm/100)^2)::numeric,1);
 m.water_target_ml:=greatest(1500,least(3500,round(p.weight_kg*32/50)*50));
 if p.gender<>'opt_out' then
 m.bmr:=round((10*p.weight_kg+6.25*p.height_cm-5*p.age+case p.gender when 'male' then 5 else -161 end)::numeric,1);
 m.tdee:=round((m.bmr*case p.activity_level when 'sedentary' then 1.2 when 'light' then 1.375 when 'moderate' then 1.55 when 'active' then 1.725 else 1.9 end)::numeric,1);
 m.daily_calorie_target:=greatest(1200,round(m.tdee+case p.goal_type when 'fat_loss' then -400 when 'muscle_gain' then 300 else 0 end));
 m.macro_targets:=jsonb_build_object('protein_g',round(m.daily_calorie_target*0.25/4),'carbs_g',round(m.daily_calorie_target*0.45/4),'fats_g',round(m.daily_calorie_target*0.3/9));
 end if; end if;
 insert into public.metric_snapshots select m.*;
 update public.recommendations set status='archived' where user_id=uid and status in ('active','draft');
 return to_jsonb(m)||jsonb_build_object('is_eligible',p.is_eligible);
 elsif route='GET /metrics/summary' then
 select to_jsonb(t)||jsonb_build_object('is_eligible',p.is_eligible) into doc from public.metric_snapshots t where user_id=uid order by recorded_at desc limit 1;
 return doc;
 elsif route='GET /foods' then
 return (select coalesce(jsonb_agg(t order by name),'[]') from public.foods t where t.source='IFCT17-KL2' and strpos(lower(name),lower(coalesce(b->>'search','')))>0);
 elsif route='GET /plans/active' then
 return (select to_jsonb(t) from public.recommendations t where user_id=uid and status='active' order by version desc limit 1);
 elsif route='POST /plans/generate' then
 perform pg_advisory_xact_lock(hashtext(uid));
 select * into m from public.metric_snapshots where user_id=uid order by recorded_at desc limit 1;
 if p.is_eligible is not true or m.id is null then raise exception 'Eligible profile required'; end if;
 doc:=fit_private.planner(p,m);
 insert into public.recommendations(id,user_id,metric_snapshot_id,version,status,plan_json,explanation,created_at)
 values(row_id,uid,m.id,(select coalesce(max(version),0)+1 from public.recommendations where user_id=uid),'draft',doc,'Based on your profile and available equipment.',now()) returning to_jsonb(recommendations) into doc;
 return doc;
 elsif route='POST /plans/activate' then
 perform pg_advisory_xact_lock(hashtext(uid));
 update public.recommendations set status='archived' where user_id=uid and status='active' and id<>b->>'id';
 update public.recommendations set status='active',effective_from=day_date where user_id=uid and id=b->>'id' and status in ('active','draft') returning to_jsonb(recommendations) into doc;
 if doc is null then raise exception 'Plan unavailable'; end if;return doc;
 elsif route='GET /habits' then
 return (select jsonb_build_object('date',day_date,'entries',coalesce(jsonb_agg(t order by occurred_at),'[]'),'water_total_ml',coalesce(sum(value) filter(where kind='water'),0),'sleep_hours',(array_agg(value order by occurred_at desc) filter(where kind='sleep'))[1],'weight_kg',(array_agg(value order by occurred_at desc) filter(where kind='weight'))[1]) from public.habit_logs t where user_id=uid and local_date=day_date);
 elsif route='POST /habits' then
 v:=(b->>'value')::float;
 if not (v>=0 and ((b->>'kind'='water' and b->>'unit'='ml' and v<=20000) or (b->>'kind'='sleep' and b->>'unit'='hours' and v<=24) or (b->>'kind'='weight' and b->>'unit'='kg' and v between 1 and 600))) then raise exception 'Invalid habit'; end if;
 insert into public.habit_logs values(row_id,uid,b->>'kind',v,b->>'unit',now(),(b->>'local_date')::date,b->>'request_id') on conflict(user_id,request_id) do update set request_id=excluded.request_id returning to_jsonb(habit_logs) into doc;
 return doc;
 elsif route='DELETE /habits' then delete from public.habit_logs where user_id=uid and id=b->>'id'; return '{}'::jsonb;
 elsif route='GET /meals' then
 return (select jsonb_build_object('date',day_date,'daily_calories',coalesce(sum(total_calories),0),'meals',coalesce(jsonb_agg(to_jsonb(t)||jsonb_build_object('items',(select jsonb_agg(i) from public.meal_items i where i.meal_id=t.id)) order by created_at),'[]')) from public.meal_logs t where user_id=uid and log_date=day_date);
 elsif route='DELETE /meals' then delete from public.meal_logs where user_id=uid and id=b->>'id'; return '{}'::jsonb;
 elsif route='POST /meals' then
 if b->>'plan_id' is not null then
   if abs(coalesce((b->>'utc_offset_minutes')::int,0))>840
      or (b->>'log_date')::date is distinct from
        ((now() at time zone 'UTC') + coalesce((b->>'utc_offset_minutes')::int,0)*interval '1 minute')::date
      then raise exception 'Only today''s plan can be logged'; end if;
   select d->'meals'->(b->>'meal_type') into doc from public.recommendations r,
      jsonb_array_elements(r.plan_json->'days') d
      where r.user_id=uid and r.id=b->>'plan_id' and r.status='active'
      and (d->>'day_index')::int=extract(isodow from (b->>'log_date')::date)-1;
   if doc is null or jsonb_array_length(b->'items')<>1
      or doc->>'food_id' is distinct from b->'items'->0->>'food_id'
      or (doc->>'amount_g')::numeric is distinct from (b->'items'->0->>'amount')::numeric
      then raise exception 'Refresh today''s meals before logging'; end if;
 end if;
 if coalesce(jsonb_array_length(b->'items'),0) not between 1 and 40 then raise exception 'Invalid meal'; end if;
 insert into public.meal_logs values(row_id,uid,(b->>'log_date')::date,b->>'meal_type',b->>'request_id',0,'{}',true,now()) on conflict do nothing;
 if not found then return (select to_jsonb(t) from public.meal_logs t where user_id=uid and request_id=b->>'request_id'); end if;
 for item in select jsonb_array_elements(b->'items') loop
 grams:=(item->>'amount')::float;
 if grams not between 0.1 and 10000 or item->>'unit'<>'g' then raise exception 'Invalid serving'; end if;
 select * into f from public.foods where id=item->>'food_id';
 if found then
 v:=grams/f.reference_grams;kcal:=f.calories_per_ref*v;prot:=f.protein_g*v;carbs:=f.carbs_g*v;fats:=f.fats_g*v;
 else
 kcal:=(item->>'calories')::float;prot:=coalesce((item->>'protein_g')::float,0);carbs:=coalesce((item->>'carbs_g')::float,0);fats:=coalesce((item->>'fats_g')::float,0);
 end if;
 if least(kcal,prot,carbs,fats)<0 or greatest(kcal,prot,carbs,fats)>100000 then raise exception 'Invalid nutrition values'; end if;
 insert into public.meal_items values(gen_random_uuid(),row_id,f.id,coalesce(f.name,item->>'name'),grams,'g',kcal,prot,carbs,fats,coalesce(f.source,item->>'source','user-provided'));
 end loop;
 update public.meal_logs set total_calories=x.total,macros=x.mac from (select sum(calories) total,jsonb_build_object('protein_g',sum(protein_g),'carbs_g',sum(carbs_g),'fats_g',sum(fats_g)) mac from public.meal_items where meal_id=row_id) x where user_id=uid and id=row_id returning to_jsonb(meal_logs) into doc;return doc;
 elsif route='POST /workout-sessions' then
 if b->>'plan_id' is not null and not exists(select from public.recommendations where id=b->>'plan_id' and user_id=uid) then raise exception 'Plan unavailable'; end if;
 insert into public.workout_sessions values(row_id,uid,b->>'plan_id',(b->>'log_date')::date,b->>'status',b->>'request_id',coalesce(b->>'notes',''),now()) on conflict do nothing;
 if found then
 for item in select jsonb_array_elements(b->'sets') loop
 insert into public.workout_sets values(gen_random_uuid(),row_id,item->>'exercise_id',item->>'exercise_name',(item->>'set_number')::int,(item->>'reps')::int,(item->>'duration_sec')::int,(item->>'effort')::int,coalesce((item->>'skipped')::bool,false));end loop;end if;
 return (select to_jsonb(w)||jsonb_build_object('sets_count',(select count(*) from public.workout_sets where session_id=w.id)) from public.workout_sessions w where user_id=uid and request_id=b->>'request_id');
 elsif route='GET /progress/summary' then
 cnt:=least(30,greatest(1,(b->>'days')::int));
 return jsonb_build_object('days',cnt,'start_date',day_date-cnt+1,'end_date',day_date,'series',(select jsonb_agg(jsonb_build_object('date',day_date-i,'calories',(select sum(total_calories) from public.meal_logs where user_id=uid and log_date=day_date-i),'water_ml',(select sum(value) from public.habit_logs where user_id=uid and kind='water' and local_date=day_date-i),'sleep_hours',(select value from public.habit_logs where user_id=uid and kind='sleep' and local_date=day_date-i order by occurred_at desc limit 1),'weight_kg',(select value from public.habit_logs where user_id=uid and kind='weight' and local_date=day_date-i order by occurred_at desc limit 1),'workouts_completed',(select count(*) from public.workout_sessions where user_id=uid and status='completed' and log_date=day_date-i)) order by i desc) from generate_series(0,cnt-1) i));
 end if;
 raise exception 'This feature needs the optional FastAPI server.';
end $fn$;

create function fit_private.planner(p public.user_profiles,m public.metric_snapshots) returns jsonb language plpgsql set search_path=pg_catalog,pg_temp as $$
declare
 days jsonb:='[]'; meals jsonb; workout jsonb; mt text; total numeric; share numeric; g float; ratio float;
 f public.foods; pref text:=p.dietary_prefs->>'diet_type'; pool public.foods[]; active boolean;
begin
 for d in 0..6 loop
  total:=0;meals:='{}';
  foreach mt in array array['breakfast','lunch','dinner','snack'] loop
   select array_agg(t order by t.name) into pool from public.foods t where
    (t.meal_types ? mt or mt='snack') and
    (coalesce(pref,'any') not in ('vegan','vegetarian') or t.diet_tags ? pref)
    and not exists(select from jsonb_array_elements_text(p.restrictions) x where trim(x)<>'' and
    (t.allergen_tags ? lower(trim(x)) or strpos(lower(t.name),lower(trim(x)))>0));
   if pool is null then raise exception 'No compatible food match. Review restrictions or use manual tracking.'; end if;
   f:=pool[1+d%cardinality(pool)];
   share:=case mt when 'breakfast' then .25 when 'lunch' then .35 when 'dinner' then .30 else .10 end;
   g:=greatest(50,least(600,round(coalesce(m.daily_calorie_target,2000)*share*f.reference_grams/greatest(1,f.calories_per_ref))));
   ratio:=g/f.reference_grams;
   total:=total+round((f.calories_per_ref*ratio)::numeric,1);
   meals:=meals||jsonb_build_object(mt,jsonb_build_object('food_id',f.id,'name',f.name,'amount_g',g,'calories',round((f.calories_per_ref*ratio)::numeric,1),'protein_g',round((f.protein_g*ratio)::numeric,1),'carbs_g',round((f.carbs_g*ratio)::numeric,1),'fats_g',round((f.fats_g*ratio)::numeric,1)));
  end loop;
  active:=d=0 or d*p.available_days/7<>(d-1)*p.available_days/7;
  workout:='[]';
  if active then
   select jsonb_agg(to_jsonb(e)||jsonb_build_object('exercise_id',e.id,'rest_sec',60,'sets',3,'reps',case p.workout_level when 'beginner' then 10 else 12 end)) into workout from (
    select * from public.exercises where required_equipment <@ p.equipment and (difficulty='beginner' or difficulty=p.workout_level or p.workout_level='advanced') order by md5(name||d::text) limit 4) e;
   if workout is null then raise exception 'No compatible exercises';end if;
  end if;
  days:=days||jsonb_build_object('day_index',d,'day_name',(array['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'])[d+1],'meals',meals,'estimated_calories',total,'is_rest_day',not active,'workout',workout,'water_target_ml',m.water_target_ml,'sleep_target_hours',m.sleep_target_hours);
 end loop;return jsonb_build_object('days',days,'constraints_applied',jsonb_build_object('diet_type',pref,'equipment',p.equipment,'exclusions',p.restrictions));
end $$;
alter function fit_private.mobile(text,jsonb) owner to fit_mobile;
revoke create on schema fit_private from fit_mobile;
revoke all on function fit_private.planner(public.user_profiles,public.metric_snapshots) from public,anon,authenticated;
grant execute on function fit_private.planner(public.user_profiles,public.metric_snapshots) to fit_mobile;
revoke all on function fit_private.mobile(text,jsonb) from public,anon;
grant execute on function fit_private.mobile(text,jsonb) to authenticated;
create function public.fitgenie_mobile(route text,b jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select fit_private.mobile(route,b)
$$;
revoke all on function public.fitgenie_mobile(text,jsonb) from public,anon;
grant execute on function public.fitgenie_mobile(text,jsonb) to authenticated;
notify pgrst,'reload schema';
