
export enum Step {
  SETUP = 1,
  ANALYSIS = 2,
  PLAN = 3,
  QUIZ_CONFIG = 4,
  QUIZ_EXECUTION = 5,
  WEAKNESS = 6,
  ADAPTIVE_PLAN = 7,
  WAR_ROOM = 8
}

export interface ExamSetup {
  subject: string;
  examDate: string;
  dailyHours: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export interface TopicAnalysis {
  topic: string;
  priority: 'High' | 'Medium' | 'Low';
  exam_reason: string;
  teacher_notes: string;
  confidence?: 'Low' | 'Neutral' | 'High';
}

export interface StudyPlanDay {
  day: string;
  topics: string[];
  allocated_hours: string;
  study_goal: string;
}

export type QuestionType = 'MCQ' | 'True/False' | 'Short Answer' | 'Long Answer' | 'Mathematical' | 'Drawing-based';

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  question: string;
  options?: string[]; // Only for MCQ/TF
  correct_answer: string;
  explanation: string;
}

export interface QuizFeedback {
  isCorrect: boolean;
  feedback: string;
  suggestion?: string;
}

export interface DiagramShape {
  id: string;
  type: 'rect' | 'circle' | 'diamond';
  x: number;
  y: number;
  text: string;
}

export interface WeaknessAnalysis {
  weak_topic: string;
  reason: string;
  remedy: string;
  difficulty_score: number; // 1-10
}

export interface UpdatedStudyPlanDay {
  day: string;
  updated_topics: string[];
  allocated_hours: string;
  focus_reason: string;
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface HighlightedConcept {
  concept: string;
  explanation: string;
  importance: string;
}
