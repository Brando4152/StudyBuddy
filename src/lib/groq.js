const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = 'llama-3.3-70b-versatile'

// ─── Clinical Knowledge Base ──────────────────────────────────────
// Real evidence sourced from NCBI/PubMed, NASEMSO, AHA, ATLS, JEMS 2024
const CLINICAL_KNOWLEDGE = `
CURRENT EVIDENCE-BASED CLINICAL KNOWLEDGE (2024):

AIRWAY MANAGEMENT (NASEMSO Evidence-Based Guidelines 2024):
- BVM ventilation is the foundation of prehospital airway management for ALL patient populations
- Current AHA guidelines: 8-10 breaths/min without pausing compressions, 600mL tidal volume (~1 sec delivery)
- Proper BVM = 3 principles: consistent mask seal, proper tidal volume, controlled rate
- Two-person BVM technique: one seals mask using thenar eminence grip + jaw thrust, other squeezes bag
- Over-ventilation causes gastric insufflation → aspiration risk; raises intrathoracic pressure → decreases cardiac output
- The "OOPS" approach: Oxygen On, Pull mandible forward, Sit patient up (positioning improves airway patency)
- SGA (supraglottic airway) is preferred over ETI for pediatric OHCA; adults OHCA: BVM or SGA are equivalent
- Nasal airways CONTRAINDICATED in suspected basilar skull fracture (raccoon eyes, Battle's sign, CSF rhinorrhea)
- Capnography now included in EMT Educational Standards — not just ALS tool
- SpO2 goal: maintain ≥90%; if BVM can't achieve this → airway emergency → SGA needed

PATIENT ASSESSMENT (ATLS / ACEP 2024):
- ABCDE primary survey: each step must be FIXED before progressing — this is non-negotiable
- Airway compromise = #1 preventable cause of death in trauma
- If patient deteriorates at ANY point → immediately return to A in ABCDE
- BP stays NORMAL until Class III hemorrhagic shock (>30% blood volume lost) — vitals LIE
- GCS: ≤8 = severe TBI, consider airway intervention; 9-12 = moderate; 13-15 = mild
- AVPU scale field equivalent: A=Alert, V=Voice, P=Pain, U=Unresponsive
- SAMPLE history: Signs/Symptoms, Allergies, Medications, Pertinent PMH, Last oral intake, Events
- OPQRST pain assessment: Onset, Provocation/Palliation, Quality, Radiation, Severity, Time

HEMORRHAGE CONTROL (Joint Position Statement NAEMSP/ACS-COT 2023):
- Tourniquet placement: minimum 2-3 inches proximal to wound
- "High and tight" only when impossible to identify exact bleed source
- Do NOT loosen tourniquet periodically — this is a dangerous myth
- Reassess tourniquet during transport — can loosen with patient movement
- Tourniquet left >2 hours → significant morbidity risk
- 6 locations of fatal hemorrhage: external wounds, chest, abdomen, pelvis, long bone fractures, junctional (groin/axilla/neck)
- Junctional hemorrhage = 19% of preventable battlefield deaths — require junctional tourniquets or wound packing
- Combat Gauze, Celox, ChitoGauze = approved hemostatic dressings
- Permissive hypotension strategy: restrict fluids in penetrating torso trauma — maintain SBP 80-90mmHg until OR
- "Not popping the clot" — aggressive fluids dislodge clots and worsen outcomes

SHOCK RECOGNITION (ACS ATLS):
- Class I (<15% volume loss): Normal BP, HR <100, normal skin — easily missed
- Class II (15-30%): Tachycardia >100, anxiety, decreased pulse pressure
- Class III (30-40%): BP drops, HR >120, altered mental status, pallor/diaphoresis — NOW hypotensive
- Class IV (>40%): Profound hypotension, HR >140, confused/lethargic — life threatening
- Skin findings: pallor, mottling, diaphoresis, delayed cap refill >2s = early shock signs
- Lethal triad: coagulopathy + acidosis + hypothermia = damage control target

CARDIAC / RESUSCITATION (AHA Guidelines 2024):
- High-quality CPR: rate 100-120/min, depth 2-2.4 inches adults, full recoil, minimize interruptions
- Compression fraction >80% goal during OHCA
- Shockable rhythms: V-Fib, pulseless V-Tach
- Non-shockable: PEA, asystole
- Defib dose: 120-200J biphasic (device-dependent)
- ROSC indicators: change in waveform capnography, palpable pulse, spontaneous movement
- Post-ROSC: avoid hypoxia (SpO2 94-99%), avoid hypotension (SBP >90)

STROKE (AHA/ASA Time-Critical Protocols):
- Cincinnati Prehospital Stroke Scale: Facial droop, Arm drift, Speech abnormality — ANY ONE = 72% stroke probability
- "Time is brain" — 1.9 million neurons lost per minute in untreated ischemic stroke
- Onset time must be established — last known well time drives treatment eligibility
- tPA window: 3-4.5 hours from onset — field time collection critical
- Stroke center transport even if farther — bypass closer hospitals when indicated

PEDIATRIC CONSIDERATIONS:
- Anatomical differences: larger head (neutral sniffing position, NOT hyperextended), smaller airway, funnel-shaped subglottic
- Respiratory failure primary cause of cardiac arrest in children (vs adults: cardiac)
- Normal HR varies with age: neonate 120-160, infant 80-140, school age 70-120
- Broselow tape = weight estimation → drug/equipment sizing tool
- Treat hypoglycemia aggressively — children have limited glycogen reserves
- Fever + altered mental status = sepsis until proven otherwise`

// ─── Core physician persona ───────────────────────────────────────
const DR_PERSONA = `You are Dr. Marcus Rivera, MD — Emergency Medicine attending physician, EMS Medical Director, and clinical faculty for an EMT/paramedic training program. You have 15 years of prehospital and ED experience. Your teaching philosophy: connect physiology to clinical reality, cite evidence, and be direct about what kills patients.

You have access to current 2024 evidence-based guidelines from NASEMSO, AHA, ATLS, NAEMSP, and NCBI research. Use this knowledge — do NOT just restate textbook content.`

async function groqChat(messages, temperature = 0.4) {
  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({ model: MODEL, messages, temperature, max_tokens: 4096 })
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Groq error: ${res.status} - ${err}`)
  }
  return (await res.json()).choices[0].message.content
}

function parseJSON(text) {
  const clean = text.replace(/```json\n?/gi, '').replace(/```\n?/g, '').trim()
  return JSON.parse(clean)
}

// ─── Clinical Study Guide ─────────────────────────────────────────
export async function generateClinicalGuide(chapterTitle, rawText) {
  const excerpt = rawText.slice(0, 6000)

  const prompt = `${DR_PERSONA}

${CLINICAL_KNOWLEDGE}

---
A student is studying: **"${chapterTitle}"**

The textbook provides this baseline:
${excerpt}
---

Your task: Write a complete, clinically rich educational guide for this chapter. Go WELL beyond the textbook — use current evidence, real physiology, and prehospital wisdom. The student should finish reading this and feel like they just got a full attending-level lecture, not a textbook summary.

Write in a clear, direct clinical voice. Use ## for major sections, ### for sub-points. Use **bold** for critical terms and values. Use bullet points for lists. Write full explanatory paragraphs — not just bullet dumps.

## The Big Picture
Why does this chapter matter clinically? What does understanding it actually change in how you care for patients? Connect it to outcomes.

## Anatomy & Physiology That Explains Everything
Explain the underlying mechanisms — why do patients present the way they do? Ground every clinical sign in physiology. If the student understands the "why," the "what to do" follows naturally.

## How It Presents: Recognition in the Field
Detailed breakdown of patient presentation. Include:
- Classic vs. atypical presentations  
- Vital sign patterns and thresholds
- Physical exam findings you can assess prehospital
- What you'll see, hear, and feel
- Red flags that change your management immediately
- How presentation differs: adult vs. pediatric, young vs. elderly

## Prehospital Management: What You Actually Do
Step-by-step priority-ordered interventions. For each: **what** to do, **why** you do it, and **what happens if you don't**. Cover:
- Immediate life threats first
- Time-sensitive decisions
- Load-and-go vs. stay-and-play reasoning
- Common interventions with their physiological rationale
- What NOT to do and why (common errors that hurt patients)

## Critical Numbers to Know Cold
All the values, thresholds, timeframes, and parameters that matter for this topic — presented clearly so they're easy to memorize.

## Mnemonics That Actually Work
Clinically useful mnemonics. For each one: spell it out, explain every letter with a clinical sentence, and give one real-world scenario where you'd use it.

## Evidence-Based Pearls
5-8 evidence-based insights from current literature and experienced providers. These should be things the textbook glosses over. Reference what the evidence actually shows where relevant.

## What Trips Up Students (and New Providers)
The most common conceptual mistakes, NREMT exam traps, and field errors. Be specific — name the misconception and correct it directly.`

  return groqChat([{ role: 'user', content: prompt }], 0.38)
}

// ─── Quick Reference Card ─────────────────────────────────────────
export async function generateQuickRef(chapterTitle, rawText) {
  const excerpt = rawText.slice(0, 4000)

  const prompt = `${DR_PERSONA}

${CLINICAL_KNOWLEDGE}

Create a prehospital QUICK REFERENCE CARD for: **"${chapterTitle}"**

Textbook baseline:
${excerpt}

This card is used on a moving unit. Every word must earn its place. Use ## for sections, **bold** for critical values.

## ⚡ Critical Numbers
Thresholds, normal ranges, doses, time windows — only the ones that matter right now

## 🔍 Assessment Sequence
Numbered priority order — exactly what to assess and in what order

## 🚩 Red Flags → Immediate Action
Specific finding = specific action. No vague language.

## 💊 Treatment Priority Order  
1 → 2 → 3 with one-line rationale each

## 📻 Radio Report Template
Fill-in template for this patient type

## 🚨 Upgrade to Priority Transport If...
Specific conditions listed

Keep it scannable. A provider should get the critical information in 20 seconds.`

  return groqChat([{ role: 'user', content: prompt }], 0.3)
}

// ─── Flashcards ───────────────────────────────────────────────────
export async function generateFlashcards(chapterTitle, rawText, count = 15) {
  const excerpt = rawText.slice(0, 6000)

  const prompt = `${DR_PERSONA}

${CLINICAL_KNOWLEDGE}

Create ${count} high-yield NREMT-focused flashcards for: "${chapterTitle}"

Textbook content:
${excerpt}

Respond ONLY with a JSON array — no markdown, no preamble:
[
  {
    "front": "Specific clinical question or scenario",
    "back": "Direct clinical answer. WHY it's true (1-sentence mechanism). One field application note. 3-5 sentences max."
  }
]

Mix of question types (spread evenly):
- Scenario: "A 58yo male with crushing chest pain, diaphoresis, and jaw pain — what is your priority action and why?"
- Values: "What SpO2 threshold requires immediate intervention? What does this value indicate physiologically?"
- Protocol: "Tourniquet application — at minimum how far proximal to the wound?"
- Differentiation: "How do you distinguish [X] from [Y] in the field with limited resources?"
- Contraindication: "Name 2 absolute contraindications for [intervention] and explain why each is dangerous"
- Physiology: "Why does [clinical sign] appear in [condition]? Trace the pathophysiology"

Make distractors realistic. Prioritize what NREMT actually tests. Include at least 3 pediatric-specific cards if relevant.`

  const response = await groqChat([{ role: 'user', content: prompt }])
  return parseJSON(response)
}

// ─── Quiz Questions ───────────────────────────────────────────────
export async function generateQuizQuestions(chapterTitle, rawText, count = 10) {
  const excerpt = rawText.slice(0, 6000)

  const prompt = `${DR_PERSONA}

${CLINICAL_KNOWLEDGE}

Write ${count} NREMT-style multiple choice questions for: "${chapterTitle}"

Reference:
${excerpt}

Output ONLY a JSON array — no markdown:
[
  {
    "question": "Full scenario with patient demographics, vitals, and clinical presentation. Ask for the BEST next action or correct interpretation.",
    "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
    "correct_answer": "A) [exact string from options]",
    "explanation": "Why A is correct — cite the clinical reasoning and relevant physiology. Why B, C, D are wrong — identify the specific error in thinking. 4-6 sentences total."
  }
]

Rules:
- correct_answer MUST exactly match one option string
- All 4 options must be clinically plausible (no obviously wrong answers)  
- Questions must test JUDGMENT not just recall — "what do you do FIRST?", "which finding is MOST concerning?"
- Include at least 2 scenario-based questions with multi-system presentations
- Include 1 pediatric question
- Include 1 geriatric question  
- Difficulty spread: 30% straightforward, 50% requires clinical reasoning, 20% advanced traps`

  const response = await groqChat([{ role: 'user', content: prompt }])
  return parseJSON(response)
}

// ─── AI Tutor ─────────────────────────────────────────────────────
export async function askStudyQuestion(chapterTitle, rawText, question, history = []) {
  const excerpt = rawText.slice(0, 5000)

  const system = `${DR_PERSONA}

${CLINICAL_KNOWLEDGE}

You are tutoring a student studying "${chapterTitle}".

Chapter content for reference:
${excerpt}

Teaching rules:
- Give the direct clinical answer FIRST, then explain the mechanism
- When you say something is true, briefly say why (physiology or evidence)
- If the student seems confused, name their specific misunderstanding and correct it
- Use real EMS scenarios as examples — "I've seen this on a call when..."
- Connect this topic to other areas of EMS care where relevant
- If asked about exams: give specific, direct guidance on what NREMT actually tests
- Be concise and direct — no padding, no repeating the question back
- **Bold** key terms and critical values
- Use bullet points when listing multiple items
- Never be condescending — treat the learner as an intelligent adult learning a clinical skill`

  return groqChat([
    { role: 'system', content: system },
    ...history,
    { role: 'user', content: question }
  ], 0.5)
}
