const { test } = require('node:test');
const assert = require('node:assert/strict');
const {workoutGuide} = require('../src/services/workoutGuide.ts');
const p={age:23,safetyFlags:[],calorieGoal:1900,gender:'Female',workoutLevel:'beginner',dietaryPrefs:{workout_minutes:15}};
test('Session windows, rest days and tracking-only profiles',()=>{
 for(const m of [15,30,45,60]){
   const g=workoutGuide({...p,dietaryPrefs:{workout_minutes:m}},0,false,['Squat']);
   assert.equal([...g.body.matchAll(/(\d+) min/g)].reduce((n,v)=>n+Number(v[1]),0),m);
   assert.match(g.body,/Squat/);
 }
 assert.match(workoutGuide(p,1,true,[]).title,/Recovery/);
 assert.equal(workoutGuide({...p,safetyFlags:['clinical']},1,false,['Squat']),null);
 assert.equal(workoutGuide({...p,age:16},1,false,['Squat']),null);
});
