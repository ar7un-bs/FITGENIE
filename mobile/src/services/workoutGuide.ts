import type { UserProfile } from "../types/health";

// Timings include rests. Never override a scheduled rest day or a tracking-only profile.
export function workoutGuide(p: UserProfile, day: number, rest: boolean, names: string[]) {
  if (p.age < 18 || p.safetyFlags.length || !p.calorieGoal || p.gender === "Other") return null;
  if (!rest && !names.length) return null;
  if (rest) return {title:"Recovery day",body:"Rest today. If comfortable, take an easy walk or try gentle shoulder and ankle circles."};
  const time = Number(p.dietaryPrefs?.workout_minutes);
  const minutes = [15,30,45,60].includes(time) ? time : 30;
  const warm = minutes === 15 ? 3 : 5;
  const cool = minutes === 15 ? 2 : 5;
  const main = minutes - warm - cool;
  const easy = p.workoutLevel === "beginner";
  const focus = day%2 === 0 ? "March gently and circle your shoulders" : "Walk easily and rotate your ankles";
  const advice = easy ? "Start with one easy set per move. Rest as needed." :
    p.goal === "Build Muscle" ? "Use controlled reps, resting between sets. Keep a few reps in reserve." :
    "Keep a steady pace and take breaks between sets.";
  return {title:minutes+" min · "+p.workoutLevel,
    body:warm+" min · "+focus+".\n"+main+" min · Start with "+names[0]+". Follow the list below within the time available. "+advice+"\n"+cool+" min · Slow walk and relaxed breathing. Stop if you feel pain or dizziness."};
}
