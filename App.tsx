import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Play, Pause, AlarmClock, Sparkles, ChevronRight, ArrowLeft, Brain, Calendar, Flame, Heart, BarChart3, BadgeCheck, RotateCcw, NotebookPen, Clock3, Target, Sun, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

// THEME & BRAND CONFIG
const Theme = {
  brandName: "Momentum",
  palette: {
    primary: "slate-900",
    secondary: "slate-100",
    accent: "violet-600",
  },
  logoUrl: "", // optional: drop a URL to show in TopBar
};

// COACH PERSONAS
const Personas = {
  Warm: {
    greet: (name?: string) => `Welcome${name ? ", " + name : ""} — let's build momentum today.`,
    microcopy: {
      startDaily: "Begin daily check‑in",
      reflectTitle: "Reflect & Prime",
    },
  },
  Direct: {
    greet: (name?: string) => `Alright${name ? ", " + name : ""}. What matters most today?`,
    microcopy: {
      startDaily: "Check‑in now",
      reflectTitle: "Review & Commit",
    },
  },
  Playful: {
    greet: (name?: string) => `Hey${name ? ", " + name : ""}! Ready to rack up wins?`,
    microcopy: {
      startDaily: "Let's go →",
      reflectTitle: "High‑five & Next move",
    },
  },
} as const;

// ---- FIREBASE (optional) ----
// To enable persistence, set window.__FIREBASE__ = { apiKey, authDomain, projectId, appId } in index.html
// and remove comments on imports below.
// import { initializeApp } from "firebase/app";
// import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
// import { getFirestore, collection, addDoc, serverTimestamp, query, orderBy, limit, getDocs } from "firebase/firestore";

// Types
interface PulseData {
  mood: number;
  energy: number;
  text: string;
  tags: string[];
}

interface MicroAction {
  id: string;
  text: string;
  done: boolean;
}

interface DayEntry {
  date: string; // ISO date
  pulse: PulseData;
  moduleId: string;
  actions: MicroAction[];
  reflection: { learn: string; next: string } | null;
  momentumScore: number; // computed
}

// Simple NLP-ish tagger (stub)
const tagger = (text: string): string[] => {
  const lexicon: Record<string, string> = {
    stress: "stress",
    overwhelmed: "stress",
    anxious: "anxiety",
    anxiety: "anxiety",
    procrastinate: "procrastination",
    procrastination: "procrastination",
    focus: "focus",
    tired: "energy",
    energy: "energy",
    relationship: "relationships",
    conflict: "relationships",
    distracted: "focus",
    deadline: "performance",
    stuck: "stuck",
    motivation: "motivation",
  };
  const words = text.toLowerCase().split(/[^a-z]+/);
  const tags = new Set<string>();
  words.forEach((w) => {
    if (lexicon[w]) tags.add(lexicon[w]);
  });
  return Array.from(tags);
};

// Coaching modules catalog (blend of CBT, NLP, mindfulness, habit tools)
const modules = [
  {
    id: "reframe-procrastination",
    title: "2-Minute Reframe (Procrastination)",
    icon: <Brain className="w-5 h-5" />,
    duration: 3,
    when: (p: PulseData) => p.tags.includes("procrastination"),
    steps: [
      {
        kind: "prompt",
        title: "Name the task",
        body:
          "What is the smallest slice of the task you’re avoiding? Keep it under 5 minutes.",
        placeholder: "e.g., write the first sentence",
      },
      {
        kind: "prompt",
        title: "Reframe the feeling",
        body:
          "Complete: ‘Avoidance is a signal for…’ → clarity, fear, perfectionism, low energy? Pick the most true.",
        placeholder: "e.g., I need clarity on where to start",
      },
      {
        kind: "action",
        title: "Start the 2-minute rule",
        body:
          "Set a tiny timer and begin. Momentum beats motivation. Ready?",
      },
    ],
    recommends: (pulse: PulseData) => [
      { id: "ma-1", text: "Open the doc and type one line", done: false },
      { id: "ma-2", text: "List 3 sub-steps", done: false },
    ],
  },
  {
    id: "breathing-anxiety",
    title: "Box Breathing (Calm in 2 minutes)",
    icon: <Heart className="w-5 h-5" />,
    duration: 2,
    when: (p: PulseData) => p.tags.includes("anxiety") || p.mood <= 3,
    steps: [
      {
        kind: "breath",
        title: "Inhale 4 • Hold 4 • Exhale 4 • Hold 4",
        body: "Follow 4 cycles. Breathe gently.",
      },
      {
        kind: "prompt",
        title: "Label the worry",
        body: "What’s the headline of the worry today?",
        placeholder: "e.g., feedback from my manager",
      },
    ],
    recommends: (pulse: PulseData) => [
      { id: "ma-3", text: "Schedule 10 mins to plan a response", done: false },
    ],
  },
  {
    id: "clarity-focus",
    title: "One-Thing Focus Reset",
    icon: <Target className="w-5 h-5" />,
    duration: 3,
    when: (p: PulseData) => p.tags.includes("focus") || p.energy >= 3,
    steps: [
      {
        kind: "prompt",
        title: "What matters most for today?",
        body: "Pick one thing that would make today a win.",
        placeholder: "e.g., send proposal draft",
      },
      {
        kind: "prompt",
        title: "Define the next visible step",
        body: "What is the next action that you can see yourself doing?",
        placeholder: "e.g., outline bullet points",
      },
    ],
    recommends: (pulse: PulseData) => [
      { id: "ma-4", text: "Block 25 mins for the One Thing", done: false },
    ],
  },
];

// Utility
const todayISO = () => new Date().toISOString().slice(0, 10);

const computeMomentum = (entry: DayEntry) => {
  const moodShift = Math.max(0, entry.pulse.mood - 3) * 10; // mood above neutral
  const energyShift = Math.max(0, entry.pulse.energy - 3) * 10;
  const actionScore = entry.actions.filter((a) => a.done).length * 15;
  const reflectionScore = entry.reflection ? 20 : 0;
  return Math.min(100, moodShift + energyShift + actionScore + reflectionScore);
};

// App
export default function App() {
  const [screen, setScreen] = useState<
    | "onboarding"
    | "home"
    | "pulse"
    | "module"
    | "reflect"
    | "weekly"
    | "problems"
    | "settings"
  >("onboarding");

  const [name, setName] = useState("");
  const [checkinTime, setCheckinTime] = useState("08:00");
  const [persona, setPersona] = useState<keyof typeof Personas>("Warm");
  const [streak, setStreak] = useState(3);
  const [history, setHistory] = useState<DayEntry[]>([]);

  // Firebase user id (optional)
  const [uid, setUid] = useState<string | null>(null);

  // Current day state
  const [pulse, setPulse] = useState<PulseData>({ mood: 3, energy: 3, text: "", tags: [] });
  const matchedModule = useMemo(() => {
    const tagged = { ...pulse, tags: Array.from(new Set([...pulse.tags, ...tagger(pulse.text)])) };
    return modules.find((m) => m.when(tagged)) || modules[0];
  }, [pulse]);

  const [moduleCursor, setModuleCursor] = useState(0);
  const [moduleAnswers, setModuleAnswers] = useState<Record<number, string>>({});
  const [actions, setActions] = useState<MicroAction[]>([]);
  const [timerOn, setTimerOn] = useState(false);
  const [seconds, setSeconds] = useState(0);

  // Firebase init (optional)
  React.useEffect(() => {
    const cfg: any = (window as any).__FIREBASE__;
    if (!cfg) return; // leave prototype in local mode
    try {
      // const app = initializeApp(cfg);
      // const auth = getAuth(app);
      // const db = getFirestore(app);
      // signInAnonymously(auth).catch(console.error);
      // onAuthStateChanged(auth, async (user) => {
      //   if (!user) return;
      //   setUid(user.uid);
      //   const q = query(collection(db, `users/${user.uid}/entries`), orderBy("createdAt", "desc"), limit(10));
      //   const snap = await getDocs(q);
      //   const loaded: DayEntry[] = [];
      //   snap.forEach((d) => loaded.push(d.data() as any));
      //   setHistory(loaded);
      // });
    } catch (e) {
      console.warn("Firebase init failed (prototype continues offline):", e);
    }
  }, []);

  React.useEffect(() => {
    if (!timerOn) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [timerOn]);

  const startDaily = () => {
    setScreen("pulse");
    setSeconds(0);
    setTimerOn(true);
  };

  const completeModule = () => {
    // build actions from module's recommends
    const recs = matchedModule.recommends(pulse);
    setActions(recs);
    setScreen("reflect");
  };

  const saveReflection = async (learn: string, next: string) => {
    const entry: DayEntry = {
      date: todayISO(),
      pulse: { ...pulse, tags: Array.from(new Set([...pulse.tags, ...tagger(pulse.text)])) },
      moduleId: matchedModule.id,
      actions,
      reflection: { learn, next },
      momentumScore: 0,
    };
    entry.momentumScore = computeMomentum(entry);
    setHistory((h) => [entry, ...h]);
    setStreak((s) => s + 1);
    setScreen("home");
    setTimerOn(false);

    // Persist (optional)
    try {
      if (uid) {
        // const db = getFirestore();
        // await addDoc(collection(db, `users/${uid}/entries`), { ...entry, createdAt: serverTimestamp() });
      }
    } catch (e) {
      console.warn("Save to Firebase failed, kept locally:", e);
    }
  };

  const totalMinutes = 15;
  const progress = Math.min(100, Math.round((seconds / (totalMinutes * 60)) * 100));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 text-slate-900">
      <TopBar onNav={setScreen} />

      <main className="max-w-4xl mx-auto p-4 md:p-8">
        <AnimatePresence mode="wait">
          {screen === "onboarding" && (
            <MotionCard key="onboarding">
              <CardHeader>
                <CardTitle className="text-3xl flex items-center gap-2">
                  <Sparkles className="w-7 h-7" /> {Theme.brandName}
                </CardTitle>
                <CardDescription>
                  15 minutes a day. Continuous, compounding growth.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Label>Your name</Label>
                    <Input placeholder="e.g., Alex" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <Label>Preferred daily check‑in time</Label>
                    <Input type="time" value={checkinTime} onChange={(e) => setCheckinTime(e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label>Focus areas (optional)</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {["Focus", "Stress", "Creativity", "Confidence", "Relationships", "Energy"].map((t) => (
                      <SelectableBadge key={t} label={t} />
                    ))}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <div className="flex items-center gap-2 text-slate-500">
                  <AlarmClock className="w-4 h-4" />
                  <span>We’ll remind you at {checkinTime}</span>
                </div>
                <Button size="lg" onClick={() => setScreen("home")}>
                  Start →
                </Button>
              </CardFooter>
            </MotionCard>
          )}

          {screen === "home" && (
            <MotionCard key="home">
              <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <CardTitle className="text-2xl">{Personas[persona].greet(name)}</CardTitle>
                  <CardDescription>Let’s build momentum today</CardDescription>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="secondary" className="text-base flex items-center gap-1">
                    <Flame className="w-4 h-4" /> {streak} day streak
                  </Badge>
                  <Button size="lg" onClick={startDaily}>
                    {Personas[persona].microcopy.startDaily}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid md:grid-cols-2 gap-6">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg"><BarChart3 className="w-5 h-5"/> This week</CardTitle>
                    <CardDescription>Your momentum at a glance</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <WeeklyMini history={history} />
                  </CardContent>
                </Card>

                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg"><NotebookPen className="w-5 h-5"/> Yesterday’s micro‑actions</CardTitle>
                    <CardDescription>Check off what you completed</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ActionList actions={actions} setActions={setActions} />
                  </CardContent>
                </Card>
              </CardContent>
              <CardFooter className="justify-between">
                <div className="text-sm text-slate-500 flex items-center gap-2">
                  <Clock3 className="w-4 h-4" />
                  Daily commitment: ≤ 15 minutes
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setScreen("weekly")}>
                    Weekly review
                  </Button>
                  <Button variant="ghost" onClick={() => setScreen("problems")}>Problem‑solving</Button>
                  <Button variant="ghost" onClick={() => setScreen("settings")}>Settings</Button>
                </div>
              </CardFooter>
            </MotionCard>
          )}

          {screen === "pulse" && (
            <MotionCard key="pulse">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl"><Sun className="w-5 h-5"/> Mood & Focus Pulse</CardTitle>
                <CardDescription>Quick check‑in to tailor coaching</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6">
                <div>
                  <Label className="flex items-center gap-2">Mood <span className="text-xs text-slate-500">(1–5)</span></Label>
                  <Slider value={[pulse.mood]} min={1} max={5} step={1} onValueChange={(v) => setPulse({ ...pulse, mood: v[0] })} />
                </div>
                <div>
                  <Label className="flex items-center gap-2">Energy <span className="text-xs text-slate-500">(1–5)</span></Label>
                  <Slider value={[pulse.energy]} min={1} max={5} step={1} onValueChange={(v) => setPulse({ ...pulse, energy: v[0] })} />
                </div>
                <div>
                  <Label>What’s your biggest focus or challenge today?</Label>
                  <Textarea
                    placeholder="e.g., Procrastinating on my presentation, feeling tense"
                    value={pulse.text}
                    onChange={(e) => setPulse({ ...pulse, text: e.target.value, tags: tagger(e.target.value) })}
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    {pulse.tags.map((t) => (
                      <Badge key={t} variant="secondary">{t}</Badge>
                    ))}
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  {modules.map((m) => (
                    <Card key={m.id} className={`border ${m.id === matchedModule.id ? "border-slate-900" : ""}`}>
                      <CardHeader className="py-3">
                        <div className="flex items-center gap-2 text-sm font-medium">{m.icon} {m.title}</div>
                        <CardDescription className="text-xs">~{m.duration} min</CardDescription>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              </CardContent>
              <CardFooter className="flex items-center justify-between">
                <div className="flex-1 mr-4">
                  <Progress value={progress} />
                  <div className="text-xs text-slate-500 mt-1">Session progress • {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}/15:00</div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={() => setScreen("home")} className="flex items-center gap-2"><ArrowLeft className="w-4 h-4"/> Back</Button>
                  <Button onClick={() => { setScreen("module"); setModuleCursor(0); }} className="flex items-center gap-2">
                    Continue <ChevronRight className="w-4 h-4"/>
                  </Button>
                </div>
              </CardFooter>
            </MotionCard>
          )}

          {screen === "module" && matchedModule && (
            <MotionCard key="module">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">{matchedModule.icon} {matchedModule.title}</CardTitle>
                <CardDescription>Guided micro‑coaching</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6">
                {matchedModule.steps.map((step, i) => (
                  <AnimatePresence key={i}>
                    {i === moduleCursor && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="p-4 border rounded-2xl bg-white/60 shadow-sm"
                      >
                        <div className="text-sm text-slate-500 mb-1">Step {i + 1} of {matchedModule.steps.length}</div>
                        <div className="text-lg font-medium mb-1">{step.title}</div>
                        <div className="text-sm text-slate-600 mb-3">{step.body}</div>
                        {step.kind === "prompt" && (
                          <Input
                            placeholder={(step as any).placeholder}
                            value={moduleAnswers[i] || ""}
                            onChange={(e) => setModuleAnswers({ ...moduleAnswers, [i]: e.target.value })}
                          />
                        )}
                        {step.kind === "breath" && (
                          <BreathCoach />
                        )}

                        <div className="mt-4 flex justify-end gap-2">
                          <Button variant="outline" onClick={() => setModuleCursor(Math.max(0, i - 1))}><ArrowLeft className="w-4 h-4"/></Button>
                          {i < matchedModule.steps.length - 1 ? (
                            <Button onClick={() => setModuleCursor(i + 1)} className="flex items-center gap-2">Next <ChevronRight className="w-4 h-4"/></Button>
                          ) : (
                            <Button onClick={completeModule} className="flex items-center gap-2"><BadgeCheck className="w-4 h-4"/> Finish module</Button>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                ))}
              </CardContent>
              <CardFooter className="justify-between">
                <TimerControls timerOn={timerOn} setTimerOn={setTimerOn} />
                <div className="flex-1 ml-4">
                  <Progress value={progress} />
                  <div className="text-xs text-slate-500 mt-1">Session progress • {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}/15:00</div>
                </div>
              </CardFooter>
            </MotionCard>
          )}

          {screen === "reflect" && (
            <MotionCard key="reflect">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl"><MessageSquare className="w-5 h-5"/> {Personas[persona].microcopy.reflectTitle}</CardTitle>
                <CardDescription>Lock in learning and pick one action</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6">
                <ReflectionForm actions={actions} setActions={setActions} onSave={saveReflection} />
              </CardContent>
              <CardFooter className="justify-between">
                <div className="text-sm text-slate-500 flex items-center gap-2">
                  <Flame className="w-4 h-4"/> Keep the streak alive
                </div>
                <div className="flex-1 ml-4">
                  <Progress value={progress} />
                  <div className="text-xs text-slate-500 mt-1">Session progress • {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}/15:00</div>
                </div>
              </CardFooter>
            </MotionCard>
          )}

          {screen === "weekly" && (
            <MotionCard key="weekly">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl"><Calendar className="w-5 h-5"/> Weekly Review</CardTitle>
                <CardDescription>Insights, wins, and patterns</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6">
                {history.length === 0 ? (
                  <EmptyState text="No entries yet. Complete a daily to see insights." />
                ) : (
                  <>
                    <MomentumTrend history={history} />
                    <PatternChips history={history} />
                    <RecentEntries history={history} />
                  </>
                )}
              </CardContent>
              <CardFooter>
                <Button variant="outline" onClick={() => setScreen("home")}>Back</Button>
              </CardFooter>
            </MotionCard>
          )}

          {screen === "problems" && (
            <MotionCard key="problems">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl"><RotateCcw className="w-5 h-5"/> Problem‑Solving Series</CardTitle>
                <CardDescription>Pick a recurring obstacle. We’ll run a multi‑day plan.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <ProblemSeriesCard title="Procrastination" days={["Define & Reframe", "Identify Beliefs", "Design Micro‑Actions", "Review & Adjust"]} />
                <ProblemSeriesCard title="Stress & Overwhelm" days={["Map Stressors", "Calm & Ground", "Boundaries & Plans", "Review & Adjust"]} />
                <ProblemSeriesCard title="Low Energy" days={["Sleep & Basics", "Light Movement", "Rhythm & Breaks", "Review & Adjust"]} />
              </CardContent>
              <CardFooter className="justify-between">
                <Button variant="outline" onClick={() => setScreen("home")}>Back</Button>
                <Button onClick={() => setScreen("pulse")}>Start today’s check‑in</Button>
              </CardFooter>
            </MotionCard>
          )}

          {screen === "settings" && (
            <MotionCard key="settings">
              <CardHeader>
                <CardTitle className="text-xl">Settings</CardTitle>
                <CardDescription>Personalize your experience</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6">
                <div className="flex items-center justify-between border rounded-2xl p-4">
                  <div>
                    <div className="font-medium">Daily reminders</div>
                    <div className="text-sm text-slate-500">We’ll nudge you at your chosen time</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input type="time" value={checkinTime} onChange={(e) => setCheckinTime(e.target.value)} />
                    <Switch defaultChecked />
                  </div>
                </div>
                <div className="flex items-center justify-between border rounded-2xl p-4">
                  <div>
                    <div className="font-medium">Coach tone</div>
                    <div className="text-sm text-slate-500">Choose how Momentum talks to you</div>
                  </div>
                  <div className="flex gap-2">
                    {["Warm", "Direct", "Playful"].map((t) => (
                      <Badge key={t} variant="secondary" onClick={() => setPersona(t as any)} className={`cursor-pointer ${persona===t?"bg-slate-900 text-white":""}`}>{t}</Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="outline" onClick={() => setScreen("home")}>Back</Button>
              </CardFooter>
            </MotionCard>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

// ----------------- Components -----------------
function TopBar({ onNav }: { onNav: (s: any) => void }) {
  return (
    <div className="sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-white/70 border-b">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-3 flex items-center justify-between">
        <div className="font-semibold tracking-tight text-lg flex items-center gap-2"><Sparkles className="w-5 h-5"/> {Theme.brandName}</div>
        <nav className="flex items-center gap-2 text-sm">
          <Button variant="ghost" onClick={() => onNav("home")}>Home</Button>
          <Button variant="ghost" onClick={() => onNav("weekly")}>Weekly</Button>
          <Button variant="ghost" onClick={() => onNav("problems")}>Problems</Button>
          <Button variant="ghost" onClick={() => onNav("settings")}>Settings</Button>
        </nav>
      </div>
    </div>
  );
}

function MotionCard({ children, key }: { children: React.ReactNode; key?: string }) {
  return (
    <motion.div
      key={key}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
    >
      <Card className="rounded-2xl shadow-md" >{children}</Card>
    </motion.div>
  );
}

function SelectableBadge({ label }: { label: string }) {
  const [active, setActive] = useState(false);
  return (
    <Badge onClick={() => setActive(!active)} className={`cursor-pointer ${active ? "bg-slate-900 text-white" : ""}`}>{label}</Badge>
  );
}

function WeeklyMini({ history }: { history: DayEntry[] }) {
  const avg = history.length ? Math.round(history.reduce((a, b) => a + b.momentumScore, 0) / history.length) : 0;
  return (
    <div className="grid gap-3">
      <div className="text-sm text-slate-600">Average momentum</div>
      <Progress value={avg} />
      <div className="text-xs text-slate-500">{avg}% average across entries</div>
    </div>
  );
}

function ActionList({ actions, setActions }: { actions: MicroAction[]; setActions: (a: MicroAction[]) => void }) {
  if (!actions.length) return <EmptyState text="No micro‑actions yet. Complete a module to generate some." />;
  const toggle = (id: string) => setActions(actions.map((a) => (a.id === id ? { ...a, done: !a.done } : a)));
  return (
    <div className="grid gap-2">
      {actions.map((a) => (
        <label key={a.id} className="flex items-center gap-3 border rounded-xl p-3">
          <input type="checkbox" checked={a.done} onChange={() => toggle(a.id)} />
          <span className={`text-sm ${a.done ? "line-through text-slate-400" : ""}`}>{a.text}</span>
        </label>
      ))}
    </div>
  );
}

function TimerControls({ timerOn, setTimerOn }: { timerOn: boolean; setTimerOn: (b: boolean) => void }) {
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" onClick={() => setTimerOn(!timerOn)} className="flex items-center gap-2">
        {timerOn ? <Pause className="w-4 h-4"/> : <Play className="w-4 h-4"/>}
        {timerOn ? "Pause" : "Resume"}
      </Button>
    </div>
  );
}

function BreathCoach() {
  const [phase, setPhase] = useState("Inhale");
  const [count, setCount] = useState(4);
  React.useEffect(() => {
    const interval = setInterval(() => {
      setCount((c) => (c === 1 ? 4 : c - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);
  React.useEffect(() => {
    if (count === 1) {
      setPhase((p) => (p === "Inhale" ? "Hold" : p === "Hold" ? "Exhale" : p === "Exhale" ? "Hold" : "Inhale"));
    }
  }, [count]);
  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div className="text-sm text-slate-600">Follow the box: 4 • 4 • 4 • 4</div>
      <div className="w-40 h-40 grid place-items-center border rounded-2xl">
        <div className="text-2xl font-semibold">{phase}</div>
        <div className="text-sm text-slate-500">{count}</div>
      </div>
    </div>
  );
}

function ReflectionForm({ actions, setActions, onSave }: { actions: MicroAction[]; setActions: (a: MicroAction[]) => void; onSave: (learn: string, next: string) => void }) {
  const [learn, setLearn] = useState("");
  const [next, setNext] = useState("");
  const toggle = (id: string) => setActions(actions.map((a) => (a.id === id ? { ...a, done: !a.done } : a)));
  return (
    <div className="grid gap-6">
      <div>
        <Label>One thing I learned today</Label>
        <Textarea placeholder="e.g., Starting tiny breaks inertia" value={learn} onChange={(e) => setLearn(e.target.value)} />
      </div>
      <div>
        <Label>One action I’ll take next</Label>
        <Textarea placeholder="e.g., Schedule a 25‑min focus block at 2pm" value={next} onChange={(e) => setNext(e.target.value)} />
      </div>
      <div>
        <Label>Micro‑actions</Label>
        <div className="mt-2 grid gap-2">
          {actions.map((a) => (
            <label key={a.id} className="flex items-center gap-3 border rounded-xl p-3">
              <input type="checkbox" checked={a.done} onChange={() => toggle(a.id)} />
              <span className={`text-sm ${a.done ? "line-through text-slate-400" : ""}`}>{a.text}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="flex justify-end">
        <Button onClick={() => onSave(learn, next)} className="flex items-center gap-2"><Check className="w-4 h-4"/> Save day</Button>
      </div>
    </div>
  );
}

function MomentumTrend({ history }: { history: DayEntry[] }) {
  const avg = Math.round(history.reduce((a, b) => a + b.momentumScore, 0) / history.length);
  return (
    <div className="border rounded-2xl p-4">
      <div className="text-sm text-slate-600 mb-2">Momentum trend</div>
      <div className="flex items-center gap-4">
        <Progress value={avg} />
        <Badge variant="secondary">Avg {avg}%</Badge>
      </div>
      <div className="text-xs text-slate-500 mt-2">Built from mood, energy, actions, and reflection completeness.</div>
    </div>
  );
}

function PatternChips({ history }: { history: DayEntry[] }) {
  const tagCounts: Record<string, number> = {};
  history.forEach((h) => h.pulse.tags.forEach((t) => (tagCounts[t] = (tagCounts[t] || 0) + 1)));
  const items = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!items.length) return null;
  return (
    <div className="border rounded-2xl p-4">
      <div className="text-sm text-slate-600 mb-3">Common patterns</div>
      <div className="flex flex-wrap gap-2">
        {items.map(([t, n]) => (
          <Badge key={t} variant="secondary">{t} • {n}</Badge>
        ))}
      </div>
    </div>
  );
}

function RecentEntries({ history }: { history: DayEntry[] }) {
  return (
    <div className="grid gap-3">
      {history.slice(0, 5).map((e) => (
        <div key={e.date} className="border rounded-2xl p-4 flex items-center justify-between">
          <div className="text-sm">
            <div className="font-medium">{e.date}</div>
            <div className="text-slate-600">Module: {e.moduleId.replace(/-/g, ' ')}</div>
            <div className="text-slate-500 text-xs">Tags: {e.pulse.tags.join(", ") || "—"}</div>
          </div>
          <Badge variant="secondary">Momentum {e.momentumScore}%</Badge>
        </div>
      ))}
    </div>
  );
}

function ProblemSeriesCard({ title, days }: { title: string; days: string[] }) {
  return (
    <Card className="rounded-2xl">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>4‑day micro‑coaching arc</CardDescription>
      </CardHeader>
      <CardContent className="grid md:grid-cols-4 gap-3 text-sm">
        {days.map((d, i) => (
          <div key={i} className="border rounded-xl p-3 flex items-center gap-2"><Badge variant="secondary">Day {i + 1}</Badge> {d}</div>
        ))}
      </CardContent>
      <CardFooter>
        <Button className="flex items-center gap-2">Start plan <ChevronRight className="w-4 h-4"/></Button>
      </CardFooter>
    </Card>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="border rounded-2xl p-6 text-center text-slate-500">{text}</div>
  );
}
