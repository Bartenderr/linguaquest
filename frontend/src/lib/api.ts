const BASE_URL = '/api';

function getToken(): string | null {
  return sessionStorage.getItem('sessionToken');
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> ?? {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers, credentials: 'include' });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: 'UNKNOWN' }));
    throw Object.assign(new Error(body.error ?? 'Request failed'), { status: res.status, body });
  }

  return res.json();
}

// ─── Auth ─────────────────────────────────────────────────────────────────

export interface LanguageSet {
  id: string;
  name: string;
  code: string;
  instructionAudioUrl: string | null;
  instructionText: string | null;
}

export interface ValidateCodeResponse {
  sessionToken: string;
  sessionId: string;
  languageSet: LanguageSet;
}

export const api = {
  auth: {
    validateCode: (code: string) =>
      request<ValidateCodeResponse>('/auth/validate-code', {
        method: 'POST',
        body: JSON.stringify({ code }),
      }),

    adminLogin: (email: string, password: string, totp?: string) =>
      request<{ success: boolean; totpSetupRequired?: boolean; totpSetupData?: { qrCode: string; secret: string } }>(
        '/auth/admin/login',
        { method: 'POST', body: JSON.stringify({ email, password, totp }) }
      ),

    adminLogout: () =>
      request<{ success: boolean }>('/auth/admin/logout', { method: 'POST' }),
  },

  session: {
    getState: () =>
      request<{ sessionId: string; currentLevel: string; totalScore: number; badge: string | null; easyScore: number | null; mediumScore: number | null; hardScore: number | null }>('/session/state'),

    updateLevel: (level: string) =>
      request<{ success: boolean }>('/session/level', {
        method: 'PATCH',
        body: JSON.stringify({ level }),
      }),

    complete: () =>
      request<{ mainProjectUrl: string; badge: string; totalScore: number }>('/session/complete', {
        method: 'POST',
        body: JSON.stringify({ sessionId: sessionStorage.getItem('sessionId') }),
      }),
  },

  questions: {
    easy: () =>
      request<{ questionId: string; audioUrl: string; options: { id: string; text: string }[] }>('/questions/easy'),

    medium: () =>
      request<{ questionId: string; audioUrl: string; durationSeconds: number | null }>('/questions/medium'),

    hard: () =>
      request<{
        questionId: string;
        audioUrl: string;
        subMode: 'full' | 'gap_fill' | 'correction';
        durationSeconds: number | null;
        template?: { template: string; gaps?: { index: number; answer: string }[]; errors?: { start: number; end: number; correct: string }[] };
      }>('/questions/hard'),
  },

  validate: {
    easy: (questionId: string, selectedOptionId: string, timeTakenMs?: number) =>
      request<{ isCorrect: boolean; correctOptionId: string; explanation: string; points: number }>(
        '/validate/easy',
        { method: 'POST', body: JSON.stringify({ questionId, selectedOptionId, timeTakenMs }) }
      ),

    medium: (questionId: string, userInput: string, timeTakenMs?: number) =>
      request<{
        score: number;
        isPassing: boolean;
        feedbackType: string;
        diff: { word: string; userWord: string; status: string }[];
        correctAnswer: string;
        message: string;
      }>('/validate/medium', { method: 'POST', body: JSON.stringify({ questionId, userInput, timeTakenMs }) }),

    hard: (questionId: string, subMode: string, userInput: string | string[] | Record<string, string>, timeTakenMs?: number) =>
      request<{
        score: number;
        feedbackType: string;
        diff: unknown[];
        correctAnswer: string;
        message: string;
        isFlagged: boolean;
      }>('/validate/hard', { method: 'POST', body: JSON.stringify({ questionId, subMode, userInput, timeTakenMs }) }),
  },

  admin: {
    getAudio: () => request<unknown[]>('/admin/audio'),
    getAnalytics: () => request<unknown>('/admin/analytics'),
    getCodes: () => request<unknown[]>('/admin/codes'),
    getSessions: () => request<unknown[]>('/admin/sessions'),
    getLanguageSets: () => request<{ id: string; name: string; code: string }[]>('/admin/language-sets'),

    generateCodes: (data: { count: number; languageSetId: string; type: string; maxUses?: number; expiresAt?: string }) =>
      request<{ codes: unknown[] }>('/admin/codes', { method: 'POST', body: JSON.stringify(data) }),

    revokeCode: (id: string) =>
      request<{ success: boolean }>(`/admin/codes/${id}/revoke`, { method: 'PATCH' }),

    toggleAudio: (id: string, isActive: boolean) =>
      request<unknown>(`/admin/audio/${id}`, { method: 'PATCH', body: JSON.stringify({ isActive }) }),

    uploadAudio: (formData: FormData) => {
      const token = getToken();
      return fetch(`${BASE_URL}/admin/audio`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
        body: formData,
      }).then(r => r.json());
    },
  },
};
