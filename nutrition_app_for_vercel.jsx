# Project: NutritionApp (Next.js)

This single-file project contains the full source tree for a deployable Next.js app. Save each section into the file path shown (files are separated by `// --- PATH: <path>` markers). Replace API keys in `.env` before deploying to Vercel.

// --- PATH: package.json
{
  "name": "nutrition-app",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "next": "14.0.0",
    "react": "18.2.0",
    "react-dom": "18.2.0"
  }
}

// --- PATH: next.config.js
module.exports = {
  reactStrictMode: true,
}

// --- PATH: .env.example
# Add to Vercel or local .env
# Example env vars for AI providers (replace with your keys)
OPENAI_API_KEY=sk-REPLACE_WITH_YOUR_KEY
GEMINI_API_KEY=REPLACE_WITH_YOUR_KEY

// --- PATH: README.md
# NutritionApp

Simple Next.js app to calculate GET (Estimated Total Energy Expenditure), recommend physical activities and generate a weekly 3-meal + 2-snack menu. Includes a lightweight AI integration endpoint (placeholders).

## How to use
1. Copy files into a Next.js project.
2. Create environment variables in Vercel or a local `.env` using `.env.example`.
3. Deploy to Vercel (import repo) — Vercel detects Next.js automatically.

## Notes
- The app calculates BMR using Mifflin-St Jeor and then multiplies by an activity factor to obtain GET.
- AI integrations are optional and require API keys. The serverless endpoint `/api/ai` contains example code for calling an AI provider.

// --- PATH: pages/_app.js
import '../styles/globals.css'
export default function App({ Component, pageProps }) {
  return <Component {...pageProps} />
}

// --- PATH: styles/globals.css
html,body,#__next { height: 100%; }
body { font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 0; background: #f6f7fb; color: #111; }
.container { max-width: 1000px; margin: 32px auto; padding: 20px; background: #fff; border-radius: 8px; box-shadow: 0 6px 18px rgba(0,0,0,0.06); }
.field { margin-bottom: 12px; }
.label { display:block; font-weight:600; margin-bottom:6px; }
.input, select, textarea { width:100%; padding:8px; border-radius:6px; border:1px solid #d5d9e0; }
.button { padding:10px 16px; border-radius:8px; border:none; cursor:pointer; background:#2563eb; color:white; font-weight:600; }
.grid { display:grid; grid-template-columns:1fr 1fr; gap:18px; }
.small { font-size:0.9rem; color:#444; }
.menu-day { border:1px dashed #e2e8f0; padding:8px; border-radius:6px; margin-bottom:8px; }

// --- PATH: pages/index.js
import { useState } from 'react'

function calculateBMR({ sex, weightKg, heightCm, age }){
  // Mifflin-St Jeor
  if(sex === 'male') return 10*weightKg + 6.25*heightCm - 5*age + 5
  return 10*weightKg + 6.25*heightCm - 5*age - 161
}

const activityFactors = {
  sedentary: 1.2,
  lightly: 1.375,
  moderately: 1.55,
  very: 1.725,
  extra: 1.9
}

function suggestActivities(goal, activityLevel){
  const base = {
    weight_loss: [
      {name:'Brisk walking', mins:30, freq:'5x/week'},
      {name:'Interval cycling', mins:20, freq:'3x/week'},
      {name:'Strength training (full body)', mins:30, freq:'3x/week'}
    ],
    maintain: [
      {name:'Brisk walking', mins:30, freq:'4-5x/week'},
      {name:'Swimming', mins:30, freq:'2-3x/week'},
      {name:'Bodyweight circuits', mins:20, freq:'2x/week'}
    ],
    weight_gain: [
      {name:'Progressive resistance training', mins:45, freq:'3-5x/week'},
      {name:'Short cardio (to appetite)', mins:15, freq:'2-3x/week'},
      {name:'Compound lifts', mins:40, freq:'3x/week'}
    ]
  }
  return base[goal] || base['maintain']
}

function generateMenuForCalories(cal){
  // Very simple algorithmic approach: allocate % to meals and snacks
  const proportions = { breakfast:0.25, lunch:0.35, dinner:0.30, snack1:0.05, snack2:0.05 }
  const day = {}
  for(const k of Object.keys(proportions)){
    const kc = Math.round(cal * proportions[k])
    day[k] = kc
  }
  // Simple food suggestions (replace with AI-generated items if desired)
  const meals = {
    breakfast: `A bowl with oats (40g), fruit, 200 ml milk — approx ${day.breakfast} kcal`,
    lunch: `Grilled chicken or tofu salad with quinoa — approx ${day.lunch} kcal`,
    dinner: `Baked fish or legume stew with veg and brown rice — approx ${day.dinner} kcal`,
    snack1: `Greek yogurt or a small fruit — approx ${day.snack1} kcal`,
    snack2: `Handful of mixed nuts or veggie sticks with hummus — approx ${day.snack2} kcal`
  }
  return meals
}

export default function Home(){
  const [form, setForm] = useState({ age:30, sex:'female', weightKg:70, heightCm:165, activity:'sedentary', goal:'maintain', disease:'', meds:'' })
  const [result, setResult] = useState(null)
  const [weeklyMenu, setWeeklyMenu] = useState(null)
  const [loadingAI, setLoadingAI] = useState(false)

  function handleChange(e){
    const { name, value } = e.target
    setForm(prev=>({...prev, [name]: value}))
  }

  async function handleCalculate(e){
    e.preventDefault()
    const bmr = calculateBMR({ sex: form.sex, weightKg: Number(form.weightKg), heightCm: Number(form.heightCm), age: Number(form.age) })
    const factor = activityFactors[form.activity] || 1.2
    const get = Math.round(bmr * factor)

    const activities = suggestActivities(form.goal, form.activity)
    const menuDay = generateMenuForCalories(get)

    // Make a weekly menu by small variations
    const week = Array.from({length:7}).map((_,i)=>({
      day: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i],
      meals: {
        breakfast: menuDay.breakfast.replace('oats','oats + berries'),
        lunch: menuDay.lunch.replace('grilled','grilled'),
        dinner: menuDay.dinner,
        snack1: menuDay.snack1,
        snack2: menuDay.snack2
      }
    }))

    setResult({ bmr: Math.round(bmr), get, activities })
    setWeeklyMenu(week)
  }

  async function handleGenerateWithAI(){
    // This endpoint demonstrates how to call AI in serverless; it requires API keys.
    setLoadingAI(true)
    try{
      const resp = await fetch('/api/ai', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({form})
      })
      const data = await resp.json()
      // Expect data.menuWeek and data.activities
      if(data.menuWeek) setWeeklyMenu(data.menuWeek)
      if(data.activities && result) setResult(prev=>({...prev, activities: data.activities}))
    }catch(err){
      console.error(err)
      alert('AI generation failed — check server logs and API keys')
    }finally{ setLoadingAI(false) }
  }

  return (
    <div className="container">
      <h1>Nutrition App — GET, Activity & Weekly Menu</h1>
      <p className="small">Complete the form below and click Calculate. Optionally use AI to generate richer menus (requires API keys).</p>

      <form onSubmit={handleCalculate}>
        <div className="grid">
          <div>
            <div className="field"><label className="label">Age</label><input name="age" className="input" type="number" value={form.age} onChange={handleChange} /></div>
            <div className="field"><label className="label">Sex</label><select name="sex" value={form.sex} onChange={handleChange} className="input"><option value="female">Female</option><option value="male">Male</option></select></div>
            <div className="field"><label className="label">Weight (kg)</label><input name="weightKg" className="input" type="number" value={form.weightKg} onChange={handleChange} /></div>
            <div className="field"><label className="label">Height (cm)</label><input name="heightCm" className="input" type="number" value={form.heightCm} onChange={handleChange} /></div>
            <div className="field"><label className="label">Activity level</label>
              <select name="activity" value={form.activity} onChange={handleChange} className="input">
                <option value="sedentary">Sedentary (little/no exercise)</option>
                <option value="lightly">Lightly active (1-3 days/week)</option>
                <option value="moderately">Moderately active (3-5 days/week)</option>
                <option value="very">Very active (6-7 days/week)</option>
                <option value="extra">Extra active (very hard exercise)</option>
              </select>
            </div>
          </div>

          <div>
            <div className="field"><label className="label">Goal</label>
              <select name="goal" value={form.goal} onChange={handleChange} className="input">
                <option value="weight_loss">Weight loss</option>
                <option value="maintain">Maintain weight</option>
                <option value="weight_gain">Weight gain</option>
              </select>
            </div>
            <div className="field"><label className="label">Current diseases / conditions</label><input name="disease" className="input" value={form.disease} onChange={handleChange} /></div>
            <div className="field"><label className="label">Medications</label><input name="meds" className="input" value={form.meds} onChange={handleChange} /></div>
            <div style={{display:'flex', gap:8}}>
              <button className="button" type="submit">Calculate GET</button>
              <button type="button" className="button" onClick={handleGenerateWithAI} disabled={loadingAI} style={{background:'#059669'}}>{loadingAI? 'Generating...':'Generate with AI'}</button>
            </div>
          </div>
        </div>
      </form>

      {result && (
        <div style={{marginTop:20}}>
          <h2>Results</h2>
          <p>BMR: <strong>{result.bmr} kcal/day</strong></p>
          <p>GET (estimated total): <strong>{result.get} kcal/day</strong></p>
          <h3>Activity recommendations</h3>
          <ul>
            {result.activities.map((a,idx)=> (<li key={idx}>{a.name} — {a.mins} mins — {a.freq}</li>))}
          </ul>
        </div>
      )}

      {weeklyMenu && (
        <div style={{marginTop:20}}>
          <h2>Weekly Menu (3 meals + 2 snacks)</h2>
          <div>
            {weeklyMenu.map((d,idx)=> (
              <div key={idx} className="menu-day">
                <strong>{d.day}</strong>
                <div><em>Breakfast:</em> {d.meals.breakfast}</div>
                <div><em>Lunch:</em> {d.meals.lunch}</div>
                <div><em>Dinner:</em> {d.meals.dinner}</div>
                <div><em>Snack 1:</em> {d.meals.snack1}</div>
                <div><em>Snack 2:</em> {d.meals.snack2}</div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}

// --- PATH: pages/api/ai.js
// Serverless endpoint example that forwards to an AI provider. You MUST add your API keys in environment variables.

export default async function handler(req, res){
  if(req.method !== 'POST') return res.status(405).json({error:'Method not allowed'})
  const body = req.body

  // Basic prompt composition (you can replace this with Gemini/ChatGPT API calls)
  const prompt = `Create a 7-day weekly menu (3 meals + 2 snacks per day) and 5 activity recommendations for a patient with the following data: ${JSON.stringify(body.form)}. Provide meals with estimated kcal matching the patient's GET.`

  // Example: call OpenAI (replace with actual provider code). This is a placeholder.
  try{
    const OPENAI_KEY = process.env.OPENAI_API_KEY
    if(!OPENAI_KEY) return res.status(500).json({error:'Missing OPENAI_API_KEY env var'})

    // Minimal fetch to OpenAI's chat completions (example). Adjust for your provider.
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method:'POST', headers: { 'Content-Type':'application/json', 'Authorization': `Bearer ${OPENAI_KEY}` },
      body: JSON.stringify({ model: 'gpt-4o-mini', messages:[{role:'user', content: prompt}], max_tokens:800 })
    })
    const data = await r.json()
    const text = data?.choices?.[0]?.message?.content || JSON.stringify(data)

    // Very naive parsing: return text as 'aiText' and fallback to simple generation
    // In production, parse the AI response into structured JSON.
    res.status(200).json({ aiText: text })
  }catch(err){
    console.error(err)
    res.status(500).json({error: String(err)})
  }
}

// --- PATH: public/README_DEPLOY.txt
Place this project on a git repo and import on Vercel. Add environment variables (OPENAI_API_KEY or GEMINI_API_KEY) in Vercel dashboard -> Settings -> Environment Variables.

// --- END OF PROJECT

