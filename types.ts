export enum DifficultyLevel {
  A1 = 'A1 (Principiante)',
  A2 = 'A2 (Elemental)',
  B1 = 'B1 (Intermedio)',
  B2 = 'B2 (Intermedio Alto)',
  C1 = 'C1 (Avanzado)',
  C2 = 'C2 (Dominio)',
}

export enum Dialect {
  US = 'Inglés Americano',
  UK = 'Inglés Británico',
  AU = 'Inglés Australiano',
}

export enum VoiceCharacter {
  Puck = 'Puck (Masculino, Suave)',
  Charon = 'Charon (Masculino, Profundo)',
  Kore = 'Kore (Femenino, Calmado)',
  Fenrir = 'Fenrir (Masculino, Intenso)',
  Zephyr = 'Zephyr (Femenino, Energético)',
}

// Internal mapping for the API
export const VOICE_NAME_MAP: Record<VoiceCharacter, string> = {
  [VoiceCharacter.Puck]: 'Puck',
  [VoiceCharacter.Charon]: 'Charon',
  [VoiceCharacter.Kore]: 'Kore',
  [VoiceCharacter.Fenrir]: 'Fenrir',
  [VoiceCharacter.Zephyr]: 'Zephyr',
};

export interface ScriptResponse {
  title: string;
  content: string;
  comprehensionQuestions: Array<{
    question: string;
    options: string[];
    correctAnswer: number; // Index
  }>;
}

export interface GenerationState {
  isGeneratingScript: boolean;
  isSynthesizingAudio: boolean;
  error: string | null;
}