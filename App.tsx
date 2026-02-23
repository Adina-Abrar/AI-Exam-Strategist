
import React, { useState, useEffect, useRef } from 'react';
import { 
  Step, 
  ExamSetup, 
  TopicAnalysis, 
  StudyPlanDay, 
  QuizQuestion, 
  WeaknessAnalysis, 
  UpdatedStudyPlanDay, 
  Flashcard,
  QuestionType,
  HighlightedConcept,
  QuizFeedback,
  DiagramShape
} from './types';
import { geminiService, FileData } from './services/geminiService';
import { GoogleGenAI, Modality } from "@google/genai";
import { Calendar, FileText, Image as ImageIcon, X } from 'lucide-react';

const App: React.FC = () => {
  // Session management to ensure hard reset
  const [sessionId, setSessionId] = useState(0);
  const [currentStep, setCurrentStep] = useState<Step>(Step.SETUP);
  const [highestStep, setHighestStep] = useState<Step>(Step.SETUP);
  const [loading, setLoading] = useState(false);
  const [modalMessage, setModalMessage] = useState<string | null>(null);
  
  // Data State
  const [setup, setSetup] = useState<ExamSetup | null>(null);
  const [notesText, setNotesText] = useState('');
  const [topicAnalysis, setTopicAnalysis] = useState<TopicAnalysis[]>([]);
  const [studyPlan, setStudyPlan] = useState<StudyPlanDay[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<string[]>([]);
  const [quizFeedbackStore, setQuizFeedbackStore] = useState<Record<string, QuizFeedback>>({});
  const [weaknessAnalysis, setWeaknessAnalysis] = useState<WeaknessAnalysis[]>([]);
  const [updatedPlan, setUpdatedPlan] = useState<UpdatedStudyPlanDay[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [highWeightConcepts, setHighWeightConcepts] = useState<HighlightedConcept[]>([]);

  // UI State
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTopicIndex, setActiveTopicIndex] = useState<number | null>(null);
  const [quizSelectedTopics, setQuizSelectedTopics] = useState<string[]>([]);
  const [quizSelectedTypes, setQuizSelectedTypes] = useState<QuestionType[]>(['MCQ']);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (currentStep > highestStep) setHighestStep(currentStep);
  }, [currentStep, sessionId]);

  const navigateToStep = (step: Step) => {
    if (step <= highestStep) {
      setCurrentStep(step);
    } else {
      setModalMessage(`Sequence Protocol Violation: Complete prior phases before proceeding to Step ${step}.`);
    }
  };

  const handleSetupSubmit = (data: ExamSetup) => {
    setSetup(data);
    setCurrentStep(Step.ANALYSIS);
  };

  const handleNotesAnalysis = async (text: string, files: FileData[]) => {
    setLoading(true);
    try {
      setNotesText(text);
      const result = await geminiService.analyzeNotes(text, files);
      setTopicAnalysis(result);
      setCurrentStep(Step.PLAN);
    } catch (err) { alert("Analysis failed."); } finally { setLoading(false); }
  };

  const handleGeneratePlan = async () => {
    setLoading(true);
    try {
      const plan = await geminiService.generateStudyPlan(setup!, topicAnalysis);
      setStudyPlan(plan);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const startQuizGeneration = async () => {
    setLoading(true);
    try {
      const qs = await geminiService.generateCustomQuiz(notesText, quizSelectedTopics, quizSelectedTypes);
      setQuizQuestions(qs);
      setQuizAnswers(new Array(qs.length).fill(''));
      setQuizFeedbackStore({});
      setCurrentStep(Step.QUIZ_EXECUTION);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const resetAll = () => {
    if (confirm("System Wipe Initiated: This will erase all current strategy intelligence and return to setup. Confirm?")) {
      setSessionId(prev => prev + 1);
      setCurrentStep(Step.SETUP);
      setHighestStep(Step.SETUP);
      setSetup(null);
      setNotesText('');
      setTopicAnalysis([]);
      setStudyPlan([]);
      setQuizQuestions([]);
      setQuizAnswers([]);
      setQuizFeedbackStore({});
      setWeaknessAnalysis([]);
      setUpdatedPlan([]);
      setFlashcards([]);
      setHighWeightConcepts([]);
      setQuizSelectedTopics([]);
      setQuizSelectedTypes(['MCQ']);
      setActiveTopicIndex(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div key={sessionId} className="min-h-screen bg-slate-900 flex flex-col md:flex-row font-sans text-slate-100 overflow-x-hidden selection:bg-indigo-500/30">
      
      {modalMessage && (
        <div className="fixed inset-0 z-[200] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-slate-800 border border-slate-700 p-8 rounded-3xl max-w-md w-full shadow-2xl animate-in">
            <h3 className="text-xl font-black text-rose-400 mb-4 uppercase tracking-tight">Access Protocol</h3>
            <p className="text-slate-400 text-sm mb-8 leading-relaxed font-bold">{modalMessage}</p>
            <button onClick={() => setModalMessage(null)} className="w-full bg-indigo-600 text-white py-4 rounded-xl font-black uppercase tracking-widest text-xs">Acknowledge</button>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className={`fixed md:relative z-40 h-full bg-slate-950/90 backdrop-blur-2xl border-r border-slate-800 transition-all duration-300 no-print ${sidebarOpen ? 'w-72 translate-x-0' : 'w-0 -translate-x-full md:w-20 md:translate-x-0'}`}>
        <div className="p-6 h-full flex flex-col">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
            </div>
            {sidebarOpen && <h2 className="text-lg font-bold tracking-tight text-white uppercase tracking-[0.1em]">Strategy Hub</h2>}
          </div>

          <nav className="flex-1 space-y-2 overflow-y-auto no-scrollbar">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
              <div 
                key={num} 
                onClick={() => navigateToStep(num as Step)}
                className={`flex items-center gap-4 p-3 rounded-lg transition-all cursor-pointer group ${currentStep === num ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30' : highestStep >= num ? 'text-emerald-400 hover:bg-slate-800' : 'text-slate-500 opacity-40 hover:bg-slate-900/50'}`}
              >
                <div className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-black ${currentStep === num ? 'bg-indigo-600 text-white' : highestStep >= num ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800'}`}>
                  {highestStep > num ? '✓' : num}
                </div>
                {sidebarOpen && <span className="text-[10px] font-black tracking-widest uppercase truncate">{Step[num].replace('_', ' ')}</span>}
              </div>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-900 no-print">
        <header className="h-16 flex items-center justify-between px-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-xl shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
            </button>
            <div className="h-4 w-px bg-slate-800"></div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 truncate max-w-[200px]">{setup?.subject || "Active Mission"}</p>
          </div>
          <button onClick={resetAll} className="px-3 py-1.5 bg-rose-500/10 text-rose-500 text-[10px] font-black uppercase rounded-md border border-rose-500/30 hover:bg-rose-500/20 transition-all">Emergency Reboot</button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-12 no-scrollbar">
          <div className="max-w-4xl mx-auto h-full">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full space-y-8 animate-in">
                <div className="w-16 h-16 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
                <div className="text-center">
                  <p className="text-indigo-400 font-black uppercase tracking-[0.3em] text-[10px]">Processing Deployment...</p>
                </div>
              </div>
            ) : (
              <div className="h-full">
                {currentStep === Step.SETUP && <Step1Setup onNext={handleSetupSubmit} />}
                {currentStep === Step.ANALYSIS && <Step2Analysis onNext={handleNotesAnalysis} />}
                {currentStep === Step.PLAN && (
                  <Step3Plan 
                    analysis={topicAnalysis} 
                    plan={studyPlan} 
                    onGenerate={handleGeneratePlan} 
                    onNext={() => {
                      setQuizSelectedTopics(topicAnalysis.map(t => t.topic));
                      setCurrentStep(Step.QUIZ_CONFIG);
                    }} 
                    onOpenTopic={(idx) => setActiveTopicIndex(idx)}
                  />
                )}
                {currentStep === Step.QUIZ_CONFIG && (
                  <Step4QuizConfig 
                    topics={topicAnalysis} 
                    selectedTopics={quizSelectedTopics} 
                    setSelectedTopics={setQuizSelectedTopics}
                    selectedTypes={quizSelectedTypes}
                    setSelectedTypes={setQuizSelectedTypes}
                    onStart={startQuizGeneration}
                  />
                )}
                {currentStep === Step.QUIZ_EXECUTION && (
                  <Step5QuizExecution 
                    questions={quizQuestions} 
                    answers={quizAnswers} 
                    setAnswers={setQuizAnswers} 
                    feedbackStore={quizFeedbackStore}
                    setFeedbackStore={setQuizFeedbackStore}
                    onDownload={() => {}}
                    onSubmit={async () => {
                      setLoading(true);
                      const weaknesses = await geminiService.analyzeWeaknesses(quizQuestions, quizAnswers);
                      setWeaknessAnalysis(weaknesses);
                      setCurrentStep(Step.WEAKNESS);
                      setLoading(false);
                    }} 
                  />
                )}
                {currentStep === Step.WEAKNESS && (
                  <Step6Weakness 
                    weaknesses={weaknessAnalysis} 
                    onNext={async () => {
                      setLoading(true);
                      const up = await geminiService.updateStudyPlan(studyPlan, weaknessAnalysis);
                      setUpdatedPlan(up);
                      setCurrentStep(Step.ADAPTIVE_PLAN);
                      setLoading(false);
                    }} 
                  />
                )}
                {currentStep === Step.ADAPTIVE_PLAN && (
                  <Step7Update newPlan={updatedPlan} onNext={async () => {
                    setLoading(true);
                    const concepts = await geminiService.getHighlightedConcepts(notesText);
                    setHighWeightConcepts(concepts);
                    const cards = await geminiService.getFlashcards(notesText);
                    setFlashcards(cards);
                    setCurrentStep(Step.WAR_ROOM);
                    setLoading(false);
                  }} />
                )}
                {currentStep === Step.WAR_ROOM && <Step8WarRoom concepts={highWeightConcepts} cards={flashcards} onReset={resetAll} />}
              </div>
            )}
          </div>
        </div>
      </main>

      {activeTopicIndex !== null && (
        <div id="workspace-portal">
          <StudyWorkspace 
            topic={topicAnalysis[activeTopicIndex]} 
            onClose={() => setActiveTopicIndex(null)}
            onSave={(updatedNotes) => {
              const updated = [...topicAnalysis];
              updated[activeTopicIndex].teacher_notes = updatedNotes;
              setTopicAnalysis(updated);
            }}
          />
        </div>
      )}
    </div>
  );
};

// --- STUDY WORKSPACE ---

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

const StudyWorkspace: React.FC<{ topic: TopicAnalysis, onClose: () => void, onSave: (notes: string) => void }> = ({ topic, onClose, onSave }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const isReadingRef = useRef(false);
  const [isReading, setIsReading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (editorRef.current) {
      const rawNotes = topic.teacher_notes;
      const lines = rawNotes.split('\n').filter(p => p.trim());
      const formatted = `
        <h1>${topic.topic}</h1>
        <p style="font-size: 0.9rem; color: #64748b; font-style: italic; margin-bottom: 20px;">AI Priority: ${topic.priority} | Reasoning: ${topic.exam_reason}</p>
        <div>${lines.map(p => p.toUpperCase() === p && p.length < 50 ? `<h2>${p}</h2>` : `<p>${p}</p>`).join('')}</div>
      `;
      editorRef.current.innerHTML = formatted;
    }
    return () => {
      stopAudio();
    };
  }, [topic]);

  const stopAudio = () => {
    isReadingRef.current = false;
    setIsReading(false);
    setIsGenerating(false);
    if (audioSourceRef.current) {
      try { audioSourceRef.current.stop(); } catch(e) {}
      audioSourceRef.current = null;
    }
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch(e) {}
      audioCtxRef.current = null;
    }
  };

  const exec = (cmd: string, val?: string) => document.execCommand(cmd, false, val);

  const handleReadAloud = async () => {
    if (isReading || isGenerating) {
      stopAudio();
      return;
    }

    setIsReading(true);
    setIsGenerating(true);
    isReadingRef.current = true;

    try {
      const textToRead = editorRef.current?.innerText || "";
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Read this content clearly: ${textToRead.substring(0, 1000)}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
        },
      });

      // Check if user stopped while generating
      if (!isReadingRef.current) return;

      setIsGenerating(false);

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
        audioCtxRef.current = outputAudioContext;
        const audioBuffer = await decodeAudioData(decodeBase64(base64Audio), outputAudioContext, 24000, 1);
        
        // Final check before playing
        if (!isReadingRef.current) {
          outputAudioContext.close();
          return;
        }

        const source = outputAudioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(outputAudioContext.destination);
        source.onended = () => { 
          if (isReadingRef.current) {
            setIsReading(false);
            isReadingRef.current = false;
          }
          audioSourceRef.current = null; 
        };
        audioSourceRef.current = source;
        source.start();
      } else { 
        stopAudio();
      }
    } catch (err) { 
      stopAudio();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-100 flex flex-col animate-in overflow-hidden">
      <div className="h-14 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-4 shrink-0 shadow-lg text-slate-200 no-print">
        <div className="flex items-center gap-2">
          <button onClick={() => { onSave(editorRef.current?.innerHTML || ""); onClose(); }} className="p-2 hover:bg-slate-700 rounded-md flex items-center gap-1 text-xs font-bold uppercase tracking-widest">
             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
             Close
          </button>
          <div className="h-4 w-px bg-slate-600 mx-2"></div>
          <button onClick={() => exec('bold')} className="w-8 h-8 flex items-center justify-center hover:bg-slate-700 rounded font-black">B</button>
          <button onClick={() => exec('italic')} className="w-8 h-8 flex items-center justify-center hover:bg-slate-700 rounded italic font-bold">I</button>
          <button onClick={() => exec('hiliteColor', '#fef08a')} className="w-8 h-8 flex items-center justify-center hover:bg-slate-700 rounded">
             <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"></path></svg>
          </button>
        </div>
        
        <div className="flex items-center gap-3">
          <button onClick={handleReadAloud} className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all ${(isReading || isGenerating) ? 'bg-indigo-600 animate-pulse border border-indigo-400' : 'bg-slate-700 hover:bg-indigo-600 border border-transparent'}`}>
            {isGenerating ? 'Generating Audio...' : isReading ? 'Stop Reading' : 'Read Aloud'}
          </button>
          <button onClick={() => window.print()} className="bg-indigo-600 text-white px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest hover:bg-indigo-500 transition-all border border-indigo-400">
             Export to PDF
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto bg-slate-200/50 flex justify-center py-6 no-scrollbar">
        <div ref={editorRef} contentEditable className="editor-canvas"></div>
      </div>
    </div>
  );
};

// --- SUB-COMPONENTS ---

const Step1Setup: React.FC<{ onNext: (data: ExamSetup) => void }> = ({ onNext }) => {
  const [subject, setSubject] = useState('');
  const [date, setDate] = useState('');
  const [hours, setHours] = useState(4);
  const [diff, setDiff] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [heroImage, setHeroImage] = useState<string | null>(null);

  useEffect(() => { geminiService.generateIntroImage().then(url => setHeroImage(url)); }, []);

  return (
    <div className="bg-slate-800/40 p-10 rounded-[2.5rem] border border-slate-800 shadow-2xl backdrop-blur-md">
      {heroImage && <div className="mb-10 aspect-video rounded-3xl overflow-hidden border border-slate-700 shadow-xl relative"><img src={heroImage} className="w-full h-full object-cover opacity-60" alt="Intro Hero" /></div>}
      <h2 className="text-3xl font-black mb-10 uppercase text-white tracking-tighter">Exam Mission Initialization</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Target Subject</label>
          <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Molecular Biology" className="w-full bg-slate-900 border border-slate-700 rounded-xl px-6 py-5 outline-none text-white focus:ring-2 focus:ring-indigo-500 transition-all" />
        </div>
        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Final Deadline</label>
          <div className="relative group">
            <input 
              type="date" 
              value={date} 
              onChange={e => setDate(e.target.value)} 
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-6 py-5 outline-none text-white focus:ring-2 focus:ring-indigo-500 [color-scheme:dark] appearance-none" 
            />
            <Calendar className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-indigo-400 pointer-events-none transition-colors" />
          </div>
        </div>
        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Study Bandwidth ({hours}h/day)</label>
          <div className="flex items-center gap-4 bg-slate-900 border border-slate-700 rounded-xl p-4">
            <input type="range" min="1" max="18" value={hours} onChange={e => setHours(Number(e.target.value))} className="flex-1 accent-indigo-500" />
            <span className="font-black text-white w-8">{hours}h</span>
          </div>
        </div>
        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Intel Intensity</label>
          <div className="grid grid-cols-3 gap-2 bg-slate-900 border border-slate-700 p-1 rounded-xl">
            {['Easy', 'Medium', 'Hard'].map(d => (
              <button key={d} onClick={() => setDiff(d as any)} className={`py-3 rounded-lg text-[10px] font-black uppercase transition-all ${diff === d ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>{d}</button>
            ))}
          </div>
        </div>
      </div>
      <button disabled={!subject || !date} onClick={() => onNext({ subject, examDate: date, dailyHours: hours, difficulty: diff })} className="mt-12 w-full bg-white text-slate-900 py-6 rounded-2xl font-black uppercase text-xs shadow-xl hover:bg-slate-200 transition-all active:scale-[0.98]">Initialize Mission Strategy</button>
    </div>
  );
};

const Step2Analysis: React.FC<{ onNext: (text: string, files: FileData[]) => void }> = ({ onNext }) => {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<{ file: File, data: string, preview: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const processed = await Promise.all(Array.from(e.target.files).map(async (f: File) => {
      const b64 = await new Promise<string>(res => { const r = new FileReader(); r.readAsDataURL(f); r.onload = () => res(r.result as string); });
      return { file: f, data: b64.split(',')[1], preview: f.type.startsWith('image/') ? b64 : 'pdf' };
    }));
    setFiles(prev => [...prev, ...processed]);
  };

  return (
    <div className="bg-slate-800/40 p-10 rounded-[2.5rem] border border-slate-800 shadow-2xl backdrop-blur-md space-y-8">
      <h2 className="text-3xl font-black uppercase text-white tracking-tighter">Synthesize Intelligence</h2>
      <textarea rows={10} value={text} onChange={e => setText(e.target.value)} placeholder="Paste your syllabus, textbook excerpts, or personal study notes here..." className="w-full bg-slate-900 border border-slate-700 rounded-2xl p-6 text-sm outline-none text-white focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-700" />
      <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-slate-700 rounded-2xl p-12 text-center cursor-pointer hover:border-indigo-500 transition-all bg-slate-900/40">
        <input type="file" multiple hidden ref={fileInputRef} onChange={handleFile} accept="image/*,.pdf" />
        <p className="text-slate-500 font-bold text-xs uppercase mb-2">Upload Intelligence Files</p>
        <p className="text-slate-600 text-[10px] uppercase">PDF or Image assets are supported</p>
      </div>

      {files.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 animate-in">
          {files.map((f, i) => (
            <div key={i} className="relative group bg-slate-900 border border-slate-700 rounded-xl p-4 flex flex-col items-center gap-3">
              <button 
                onClick={(e) => { e.stopPropagation(); setFiles(files.filter((_, idx) => idx !== i)); }}
                className="absolute -top-2 -right-2 bg-rose-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
              >
                <X className="w-3 h-3" />
              </button>
              <div className="w-12 h-12 bg-slate-800 rounded-lg flex items-center justify-center">
                {f.file.type.startsWith('image/') ? (
                  <ImageIcon className="w-6 h-6 text-indigo-400" />
                ) : (
                  <FileText className="w-6 h-6 text-emerald-400" />
                )}
              </div>
              <div className="text-center overflow-hidden w-full">
                <p className="text-[10px] font-bold text-slate-300 truncate px-2">{f.file.name}</p>
                <p className="text-[8px] font-black text-slate-600 uppercase mt-1">{(f.file.size / 1024).toFixed(1)} KB</p>
              </div>
            </div>
          ))}
        </div>
      )}
      <button disabled={!text && files.length === 0} onClick={() => onNext(text, files.map(f => ({ data: f.data, mimeType: f.file.type })))} className="w-full bg-indigo-600 py-6 rounded-2xl font-black uppercase text-xs shadow-xl hover:bg-indigo-500 transition-all disabled:opacity-50">Begin Analysis Protocol</button>
    </div>
  );
};

const Step3Plan: React.FC<{ analysis: TopicAnalysis[], plan: StudyPlanDay[], onGenerate: () => void, onNext: () => void, onOpenTopic: (idx: number) => void }> = ({ analysis, plan, onGenerate, onNext, onOpenTopic }) => (
  <div className="space-y-12 pb-24">
    <div className="flex justify-between items-end border-b border-slate-800 pb-6"><h2 className="text-3xl font-black uppercase text-white tracking-tighter">Knowledge Breakdown</h2><button onClick={onGenerate} className="bg-indigo-600 px-8 py-2 rounded-xl text-[10px] font-black uppercase text-white shadow-lg">Compute Schedule</button></div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {analysis.map((t, i) => (
        <div key={i} onClick={() => onOpenTopic(i)} className="bg-slate-800/30 border border-slate-800 p-8 rounded-[2.5rem] shadow-xl hover:border-indigo-500 transition-all cursor-pointer group">
          <span className={`px-3 py-1 text-[8px] font-black uppercase rounded-full border mb-4 inline-block ${t.priority === 'High' ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'}`}>{t.priority} Priority</span>
          <h3 className="text-xl font-black text-white group-hover:text-indigo-400 transition-colors">{t.topic}</h3>
          <p className="text-[10px] text-slate-500 italic mt-2 leading-relaxed opacity-70">{t.exam_reason}</p>
        </div>
      ))}
    </div>
    {plan.length > 0 && <button onClick={onNext} className="w-full bg-white text-slate-900 py-6 rounded-2xl font-black uppercase text-[10px] shadow-2xl hover:bg-slate-100 transition-all">Phase 04: Evaluative Assessment</button>}
  </div>
);

const Step4QuizConfig: React.FC<{ topics: TopicAnalysis[], selectedTopics: string[], setSelectedTopics: (t: string[]) => void, selectedTypes: QuestionType[], setSelectedTypes: (t: QuestionType[]) => void, onStart: () => void }> = ({ topics, selectedTopics, setSelectedTopics, selectedTypes, setSelectedTypes, onStart }) => {
  const toggleTopic = (t: string) => setSelectedTopics(selectedTopics.includes(t) ? selectedTopics.filter(x => x !== t) : [...selectedTopics, t]);
  const toggleType = (t: QuestionType) => setSelectedTypes(selectedTypes.includes(t) ? selectedTypes.filter(x => x !== t) : [...selectedTypes, t]);
  return (
    <div className="bg-slate-800/40 p-10 rounded-[2.5rem] border border-slate-800 shadow-2xl space-y-12 backdrop-blur-md">
      <h2 className="text-3xl font-black uppercase text-white tracking-tighter">Assessment Configuration</h2>
      <div className="space-y-4">
        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Select Scope</label>
        <div className="flex flex-wrap gap-2">
          {topics.map(t => <button key={t.topic} onClick={() => toggleTopic(t.topic)} className={`px-4 py-2 rounded-lg text-[10px] font-black border transition-all ${selectedTopics.includes(t.topic) ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg' : 'bg-slate-900 text-slate-500 border-slate-800 hover:border-slate-700'}`}>{t.topic}</button>)}
        </div>
      </div>
      <div className="space-y-4">
        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Inquiry Modes</label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {['MCQ', 'True/False', 'Short Answer', 'Mathematical', 'Drawing-based'].map(t => <button key={t} onClick={() => toggleType(t as any)} className={`px-4 py-4 rounded-xl text-[10px] font-black border transition-all ${selectedTypes.includes(t as any) ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg' : 'bg-slate-900 text-slate-500 border-slate-800 hover:border-slate-700'}`}>{t}</button>)}
        </div>
      </div>
      <button onClick={onStart} className="w-full bg-white text-slate-900 py-6 rounded-2xl font-black uppercase text-[10px] shadow-xl hover:bg-slate-100 transition-all">Begin Field Assessment</button>
    </div>
  );
};

const Step5QuizExecution: React.FC<{ questions: QuizQuestion[], answers: string[], setAnswers: (a: string[]) => void, feedbackStore: Record<string, QuizFeedback>, setFeedbackStore: (fb: any) => void, onDownload: () => void, onSubmit: () => void }> = ({ questions, answers, setAnswers, feedbackStore, setFeedbackStore, onDownload, onSubmit }) => {
  const [hints, setHints] = useState<Record<string, string>>({});
  const [loadingHint, setLoadingHint] = useState<Record<string, boolean>>({});

  const getHint = async (idx: number) => {
    if (hints[idx] || loadingHint[idx]) return;
    setLoadingHint(prev => ({ ...prev, [idx]: true }));
    try { const hint = await geminiService.getHint(questions[idx].question, questions[idx].type); setHints(prev => ({ ...prev, [idx]: hint })); } finally { setLoadingHint(prev => ({ ...prev, [idx]: false })); }
  };

  const checkAnswer = async (idx: number) => {
    const q = questions[idx]; const ans = answers[idx]; if (!ans) return;
    if (q.type === 'MCQ' || q.type === 'True/False') {
      const isCorrect = ans.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
      setFeedbackStore((prev: any) => ({ ...prev, [idx]: { isCorrect, feedback: isCorrect ? 'Optimal response. Concept validated.' : `Sub-optimal. Correct anchor: ${q.correct_answer}`, suggestion: q.explanation } }));
    } else {
      const result = await geminiService.gradeAnswer(q, ans);
      setFeedbackStore((prev: any) => ({ ...prev, [idx]: result }));
    }
  };

  return (
    <div className="space-y-12 pb-24">
      <h2 className="text-3xl font-black uppercase text-white tracking-tighter">Field Intelligence Evaluation</h2>
      <div className="space-y-10">{questions.map((q, i) => (
        <div key={i} className="bg-slate-800/20 p-10 rounded-[2.5rem] border border-slate-800 shadow-xl space-y-6 animate-in">
          <div className="flex justify-between items-center">
            <span className="text-[9px] font-black text-indigo-400 uppercase bg-indigo-500/10 px-2 py-1 rounded tracking-widest">{q.type}</span>
            <span className="text-[9px] font-black text-slate-700 uppercase tracking-widest">Question {i+1}</span>
          </div>
          <h3 className="text-xl font-bold text-white leading-relaxed">{q.question}</h3>
          {q.options ? (
            <div className="grid gap-2">
              {q.options.map(opt => <button key={opt} onClick={() => { const n = [...answers]; n[i] = opt; setAnswers(n); }} className={`p-4 rounded-xl text-left border-2 transition-all font-medium ${answers[i] === opt ? 'bg-indigo-600/10 border-indigo-500 text-indigo-400' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}>{opt}</button>)}
            </div>
          ) : (
            <textarea value={answers[i]} onChange={e => { const n = [...answers]; n[i] = e.target.value; setAnswers(n); }} placeholder="Synthesize your analytical response..." className="w-full bg-slate-900 border-2 border-slate-800 rounded-2xl p-6 text-white outline-none focus:border-indigo-500 transition-all placeholder:text-slate-800" rows={4} />
          )}
          <div className="flex gap-4 pt-4 border-t border-slate-800/50">
            <button onClick={() => getHint(i)} className="text-[10px] font-black text-indigo-400 bg-indigo-500/5 px-4 py-2 rounded-lg border border-indigo-500/10 hover:text-white transition-all disabled:opacity-30" disabled={loadingHint[i]}>{loadingHint[i] ? 'Consulting Intel...' : 'Request Hint'}</button>
            <button onClick={() => checkAnswer(i)} className="text-[10px] font-black bg-indigo-600 text-white px-6 py-2 rounded-lg shadow-lg hover:bg-indigo-500 transition-all active:scale-95" disabled={!answers[i]}>Validate Anchor</button>
          </div>
          {hints[i] && <div className="p-6 bg-indigo-900/10 rounded-2xl text-xs text-indigo-200 border border-indigo-500/20 italic animate-in shadow-inner">{hints[i]}</div>}
          {feedbackStore[i] && (
            <div className={`p-8 rounded-[2rem] border-2 animate-in shadow-2xl ${feedbackStore[i].isCorrect ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-rose-500/30 bg-rose-500/5'}`}>
              <p className={`text-xs font-black uppercase mb-2 ${feedbackStore[i].isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>{feedbackStore[i].isCorrect ? 'System Validated' : 'Logic Discrepancy'}</p>
              <p className="text-sm font-bold text-white leading-relaxed">{feedbackStore[i].feedback}</p>
              {feedbackStore[i].suggestion && <p className="text-[10px] text-slate-500 mt-4 leading-relaxed opacity-60 italic">{feedbackStore[i].suggestion}</p>}
            </div>
          )}
        </div>
      ))}</div>
      <button onClick={onSubmit} className="w-full bg-emerald-600 py-6 rounded-2xl font-black uppercase text-white shadow-2xl hover:bg-emerald-500 transition-all">Finalize Mission Evaluation</button>
    </div>
  );
};

const Step6Weakness: React.FC<{ weaknesses: WeaknessAnalysis[], onNext: () => void }> = ({ weaknesses, onNext }) => (
  <div className="space-y-12 animate-in">
    <h2 className="text-3xl font-black text-rose-400 uppercase tracking-tighter">Diagnostics & Tactical Gaps</h2>
    <div className="grid gap-6">{weaknesses.map((w, i) => (
      <div key={i} className="p-10 border border-rose-500/10 bg-rose-500/5 rounded-[2.5rem] shadow-xl">
        <h3 className="text-2xl font-black text-rose-400 uppercase tracking-tight">{w.weak_topic}</h3>
        <p className="text-slate-400 mt-4 italic text-sm font-medium leading-relaxed">System Reasoning: {w.reason}</p>
        <div className="mt-8 pt-8 border-t border-rose-500/10">
          <p className="text-[10px] font-black uppercase text-rose-400/50 mb-2 tracking-widest">Correction Protocol:</p>
          <p className="text-sm font-bold text-slate-300 leading-relaxed bg-slate-900/60 p-6 rounded-2xl shadow-inner border border-white/5">{w.remedy}</p>
        </div>
      </div>
    ))}</div>
    <button onClick={onNext} className="w-full bg-indigo-600 py-6 rounded-2xl font-black uppercase text-white shadow-2xl hover:bg-indigo-500 transition-all">Compute Adaptive Strategy</button>
  </div>
);

const Step7Update: React.FC<{ newPlan: UpdatedStudyPlanDay[], onNext: () => void }> = ({ newPlan, onNext }) => (
  <div className="space-y-12 animate-in">
    <h2 className="text-3xl font-black uppercase text-white tracking-tighter">Adaptive Deployment Schedule</h2>
    <div className="space-y-6">{newPlan.map((day, i) => (
      <div key={i} className="bg-indigo-600/5 border border-indigo-500/20 p-10 rounded-[2.5rem] shadow-xl">
        <span className="text-[10px] font-black uppercase text-indigo-400 tracking-widest">{day.day}</span>
        <div className="flex flex-wrap gap-2 my-6">{day.updated_topics.map(t => <span key={t} className="px-4 py-2 bg-indigo-600/20 rounded-xl text-[10px] font-black text-indigo-200 border border-indigo-500/10">{t}</span>)}</div>
        <p className="text-xs text-slate-400 italic leading-relaxed opacity-70">Strategic Logic: {day.focus_reason}</p>
      </div>
    ))}</div>
    <button onClick={onNext} className="w-full bg-white text-slate-900 py-6 rounded-2xl font-black uppercase shadow-xl hover:bg-slate-100 transition-all">Phase 08: Tactical War Room</button>
  </div>
);

const Step8WarRoom: React.FC<{ concepts: HighlightedConcept[], cards: Flashcard[], onReset: () => void }> = ({ concepts, cards, onReset }) => {
  const [flipped, setFlipped] = useState<number | null>(null);
  return (
    <div className="space-y-20 pb-32 animate-in">
      <h2 className="text-6xl font-black tracking-tighter uppercase text-center text-white">TACTICAL WAR ROOM</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">{concepts.map((c, i) => (
        <div key={i} className="bg-slate-800/40 p-10 rounded-[2.5rem] border border-slate-800 shadow-xl group hover:border-indigo-500 transition-all">
          <h4 className="text-2xl font-black text-white mb-6 uppercase group-hover:text-indigo-400 transition-colors tracking-tight">{c.concept}</h4>
          <p className="text-sm font-medium text-slate-400 leading-relaxed opacity-90">{c.explanation}</p>
          <div className="mt-6 pt-6 border-t border-slate-700/50">
            <span className="text-[9px] font-black uppercase tracking-widest text-indigo-400/50">Strategic Weight: {c.importance}</span>
          </div>
        </div>
      ))}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">{cards.map((card, i) => (
        <div key={i} onClick={() => setFlipped(flipped === i ? null : i)} className="h-72 cursor-pointer perspective-1000 group">
          <div className={`relative w-full h-full transition-all duration-700 preserve-3d ${flipped === i ? 'rotate-y-180' : ''}`}>
            <div className="absolute inset-0 bg-slate-800 border-2 border-slate-700 rounded-[2.5rem] p-10 flex flex-col items-center justify-center backface-hidden shadow-2xl group-hover:border-violet-500/30 transition-all">
              <p className="text-center font-black text-xl text-white leading-snug">{card.front}</p>
              <span className="mt-6 text-[8px] font-black uppercase text-slate-600 tracking-widest">Flip Card</span>
            </div>
            <div className="absolute inset-0 bg-violet-600 rounded-[2.5rem] p-10 flex items-center justify-center rotate-y-180 backface-hidden shadow-2xl border-2 border-white/20">
              <p className="text-center font-bold text-sm text-white leading-relaxed">{card.back}</p>
            </div>
          </div>
        </div>
      ))}</div>
      <button onClick={onReset} className="w-full bg-slate-800 py-8 rounded-2xl font-black uppercase tracking-[0.8em] text-[10px] text-slate-600 border border-slate-700 hover:text-white transition-all shadow-2xl active:scale-95">End Mission Deployment & System Reset</button>
    </div>
  );
};

export default App;
