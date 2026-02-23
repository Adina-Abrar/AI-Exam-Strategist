
import { GoogleGenAI, Type } from "@google/genai";
import { 
  ExamSetup, 
  TopicAnalysis, 
  StudyPlanDay, 
  QuizQuestion, 
  WeaknessAnalysis, 
  UpdatedStudyPlanDay,
  Flashcard,
  QuestionType,
  HighlightedConcept,
  QuizFeedback
} from "../types";

let aiInstance: GoogleGenAI | null = null;

function getAI() {
  if (!aiInstance) {
    const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("Gemini API Key is missing. Please set GEMINI_API_KEY in your environment variables.");
    }
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
}

export interface FileData {
  data: string;
  mimeType: string;
}

export const geminiService = {
  async generateIntroImage(): Promise<string | null> {
    try {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: "A professional 3D isometric illustration of a strategic study ecosystem. Central glowing digital brain, calendar, and textbooks. Indigo and emerald accents. 16:9 aspect ratio." }],
        },
        config: { imageConfig: { aspectRatio: "16:9" } }
      });
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
      }
      return null;
    } catch (err) { return null; }
  },

  async analyzeNotes(notes: string, files: FileData[]): Promise<TopicAnalysis[]> {
    const ai = getAI();
    const parts: any[] = [{ text: `Analyze this material and return JSON topics. Notes: ${notes}` }];
    files.forEach(file => parts.push({ inlineData: { data: file.data, mimeType: file.mimeType } }));

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts },
      config: {
        systemInstruction: "Extract main study topics with Priority, Reason, and Teacher Notes. Anchor strictly to the provided material. Do not use external facts.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              topic: { type: Type.STRING },
              priority: { type: Type.STRING },
              exam_reason: { type: Type.STRING },
              teacher_notes: { type: Type.STRING }
            },
            required: ["topic", "priority", "exam_reason", "teacher_notes"]
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  },

  async generateStudyPlan(setup: ExamSetup, topics: TopicAnalysis[]): Promise<StudyPlanDay[]> {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Plan for ${setup.subject}. Topics: ${JSON.stringify(topics)}`,
      config: {
        systemInstruction: "Generate a study schedule based strictly on the provided topics. JSON array of StudyPlanDay.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              day: { type: Type.STRING },
              topics: { type: Type.ARRAY, items: { type: Type.STRING } },
              allocated_hours: { type: Type.STRING },
              study_goal: { type: Type.STRING }
            },
            required: ["day", "topics", "allocated_hours", "study_goal"]
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  },

  async getHint(question: string, type: string): Promise<string> {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Provide a helpful Socratic hint for this question: "${question}".`,
      config: { 
        systemInstruction: "You are a tutor. Guide the student to the answer without telling them. Remind them of core principles found in their notes. Under 50 words." 
      }
    });
    return response.text || "Look for the core definition in your notes.";
  },

  async gradeAnswer(question: QuizQuestion, userAnswer: string): Promise<QuizFeedback> {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Question: ${question.question}. Correct Answer: ${question.correct_answer}. User Answer: ${userAnswer}`,
      config: {
        systemInstruction: "Evaluate if the user answer is conceptually correct. Return JSON with isCorrect, feedback, and suggestion.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isCorrect: { type: Type.BOOLEAN },
            feedback: { type: Type.STRING },
            suggestion: { type: Type.STRING }
          },
          required: ["isCorrect", "feedback", "suggestion"]
        }
      }
    });
    return JSON.parse(response.text || '{}');
  },

  async generateCustomQuiz(notes: string, topics: string[], types: QuestionType[]): Promise<QuizQuestion[]> {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Topics: ${topics.join(', ')}. Requested Types: ${types.join(', ')}. Source Material: ${notes}`,
      config: {
        systemInstruction: `Generate 10 exam questions. Use ONLY requested types: ${types.join(', ')}. QUESTIONS MUST ONLY BE ABOUT THE PROVIDED SOURCE MATERIAL. Do not ask about general trivia. Return JSON array.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              type: { type: Type.STRING },
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
              correct_answer: { type: Type.STRING },
              explanation: { type: Type.STRING }
            },
            required: ["id", "type", "question", "correct_answer", "explanation"]
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  },

  async analyzeWeaknesses(quiz: QuizQuestion[], userAnswers: string[]): Promise<WeaknessAnalysis[]> {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Results: ${JSON.stringify(quiz.map((q, i) => ({ q: q.question, a: userAnswers[i] })))}`,
      config: {
        systemInstruction: "Identify gaps. Return JSON WeaknessAnalysis array.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              weak_topic: { type: Type.STRING },
              reason: { type: Type.STRING },
              remedy: { type: Type.STRING },
              difficulty_score: { type: Type.NUMBER }
            },
            required: ["weak_topic", "reason", "remedy", "difficulty_score"]
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  },

  async getHighlightedConcepts(notes: string): Promise<HighlightedConcept[]> {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Notes Source: ${notes}`,
      config: {
        systemInstruction: "Identify 5 key concepts MENTIONED IN THE NOTES. If the notes are about Biology, do not mention History or general science unless it is in the notes. Return JSON HighlightedConcept array.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              concept: { type: Type.STRING },
              explanation: { type: Type.STRING },
              importance: { type: Type.STRING }
            },
            required: ["concept", "explanation", "importance"]
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  },

  async updateStudyPlan(oldPlan: StudyPlanDay[], weaknesses: WeaknessAnalysis[]): Promise<UpdatedStudyPlanDay[]> {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Fix weaknesses: ${JSON.stringify(weaknesses)}`,
      config: {
        systemInstruction: "Optimize existing plan. Return JSON UpdatedStudyPlanDay array.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              day: { type: Type.STRING },
              updated_topics: { type: Type.ARRAY, items: { type: Type.STRING } },
              allocated_hours: { type: Type.STRING },
              focus_reason: { type: Type.STRING }
            },
            required: ["day", "updated_topics", "allocated_hours", "focus_reason"]
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  },

  async getFlashcards(notes: string): Promise<Flashcard[]> {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Source Content: ${notes}`,
      config: {
        systemInstruction: "Generate 8 flashcards based EXCLUSIVELY on the provided Source Content. Do not use external knowledge. Return JSON Flashcard array.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: { front: { type: Type.STRING }, back: { type: Type.STRING } },
            required: ["front", "back"]
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  }
};
