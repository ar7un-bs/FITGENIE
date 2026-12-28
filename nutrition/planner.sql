-- Replace only the private planner. Existing RPCs, RLS, accounts and saved plans remain intact.
create or replace function fit_private.planner(p public.user_profiles,m public.metric_snapshots)
returns jsonb language plpgsql set search_path=pg_catalog,pg_temp as $$
declare
 days jsonb:='[]'; meals jsonb; workout jsonb; mt text; totals jsonb; share numeric;
 f public.foods; pref text:=coalesce(p.dietary_prefs->>'diet_type','any');
 active boolean; allowed public.foods[]; g integer; ratio float; used text[]:='{}';
 requested text; wake text:=coalesce(p.dietary_prefs->>'wake_time','07:00');
 minutes int:=30; week integer:=(current_date-date '2024-01-01')/7;
begin
 if p.is_eligible is not true or p.age<18 or jsonb_array_length(p.safety_flags)<>0
    or m.daily_calorie_target is null then
   raise exception 'General tracking only. Please consult a qualified professional for a personal plan.';
 end if;
 if wake !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then wake:='07:00'; end if;
 if p.dietary_prefs->>'workout_minutes' in ('15','30','45','60') then
   minutes:=(p.dietary_prefs->>'workout_minutes')::int;
 end if;
 for requested in select lower(trim(value)) from jsonb_array_elements_text(p.restrictions) loop
   if requested<>'' and not exists(select from public.foods t where t.source='IFCT17+USDA-SR'
     and (strpos(lower(t.name),requested)>0 or exists(select from jsonb_array_elements_text(t.allergen_tags) a where strpos(a,requested)>0))) then
     raise exception 'An exclusion was not recognised. Use individual ingredient names or manual tracking.';
   end if;
 end loop;
 select array_agg(t) into allowed from public.foods t where t.source='IFCT17+USDA-SR'
   and t.diet_tags ? pref and not exists (
     select from jsonb_array_elements_text(p.restrictions) x where trim(x)<>''
     and (strpos(lower(t.name),lower(trim(x)))>0 or exists (
      select from jsonb_array_elements_text(t.allergen_tags) a where strpos(a,lower(trim(x)))>0)));
 for d in 0..6 loop
  meals:='{}';
  foreach mt in array array['breakfast','lunch','dinner','snack'] loop
   share:=case mt when 'breakfast' then .25 when 'lunch' then .35 when 'dinner' then .30 else .10 end;
   select t.* into f from unnest(allowed) t
   where t.meal_types ? mt and m.daily_calorie_target*share/t.calories_per_ref between 0.4 and 2.2
   order by (t.id=meals->'lunch'->>'food_id') asc,
    cardinality(array_positions(used,t.id)),
    -- Prefer a protein-rich choice for muscle gain, rotating the rest by week.
    case when p.goal_type='muscle_gain' then -floor(10*t.protein_g*4/t.calories_per_ref) else 0 end,
    md5(t.id||week::text||mt||d::text) limit 1;
   if not found then raise exception 'No compatible % portion. Use manual tracking and keep your restrictions.',mt; end if;
   used:=array_append(used,f.id);
   g:=round(m.daily_calorie_target*share*f.reference_grams/f.calories_per_ref);
   ratio:=g/f.reference_grams;
   meals:=meals||jsonb_build_object(mt,jsonb_build_object('food_id',f.id,'name',f.name,'source',f.source,
     'amount_g',g,'calories',round((f.calories_per_ref*ratio)::numeric,1),'protein_g',round((f.protein_g*ratio)::numeric,1),
     'carbs_g',round((f.carbs_g*ratio)::numeric,1),'fats_g',round((f.fats_g*ratio)::numeric,1)));
  end loop;
  select jsonb_build_object('estimated_calories',sum((value->>'calories')::numeric),
    'daily_protein',sum((value->>'protein_g')::numeric),'daily_carbs',sum((value->>'carbs_g')::numeric),
    'daily_fats',sum((value->>'fats_g')::numeric)) into totals from jsonb_each(meals);
  active:=d=0 or d*p.available_days/7<>(d-1)*p.available_days/7;
  workout:='[]';
  if active then
   select jsonb_agg(to_jsonb(e)||jsonb_build_object('exercise_id',e.id,'rest_sec',60,
    'sets',case when minutes=15 then 2 else 3 end,'reps',case when p.workout_level='beginner' then 10 else 12 end))
   into workout from (select * from public.exercises where required_equipment <@ p.equipment
     and (difficulty='beginner' or difficulty=p.workout_level or p.workout_level='advanced')
     order by md5(name||d::text||week::text) limit case when minutes=15 then 2 when minutes=30 then 3 else 4 end) e;
   if workout is null then raise exception 'No compatible exercises';end if;
  end if;
  days:=days||jsonb_build_array(totals||jsonb_build_object('day_index',d,
   'day_name',(array['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'])[d+1],
   'meals',meals,'is_rest_day',not active,'workout',workout,
   'water_target_ml',m.water_target_ml,'sleep_target_hours',m.sleep_target_hours));
 end loop;
 return jsonb_build_object('days',days,'engine','catalogue','daily_calories',m.daily_calorie_target,
   'daily_water_ml',m.water_target_ml,'sleep_duration',m.sleep_target_hours,
   'sleep_schedule',jsonb_build_object('wake',wake,'bed',to_char(wake::time-m.sleep_target_hours*interval '1 hour','HH24:MI')),
   'recommendations',jsonb_build_array('Keep a consistent wake time.','Review ingredients and serving sizes before logging.'),
   'constraints_applied',jsonb_build_object('diet_type',pref,'equipment',p.equipment,'exclusions',p.restrictions,'workout_minutes',minutes));
end $$;
revoke all on function fit_private.planner(public.user_profiles,public.metric_snapshots) from public,anon,authenticated;
grant execute on function fit_private.planner(public.user_profiles,public.metric_snapshots) to fit_mobile;
