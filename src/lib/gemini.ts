/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Evaluation, Teacher } from "../types";

async function postAiEndpoint(url: string, body: unknown, fallbackMessage: string) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('خدمة التحليل الذكي غير متاحة في الاستضافة الثابتة، بينما تعمل جميع ميزات النظام والحفظ في المتصفح بشكل كامل.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || fallbackMessage);
  }

  return data.result;
}

export async function analyzeTeacherPerformance(
  teacher: Teacher,
  evaluation: Evaluation,
  history: Evaluation[] = [],
  criteria?: any[]
) {
  try {
    return await postAiEndpoint(
      '/api/ai/analyze-teacher',
      { teacher, evaluation, history, criteria },
      'تعذر إتمام التحليل الذكي للأداء'
    );
  } catch (error: any) {
    console.error("AI Analysis Error:", error);
    throw error;
  }
}

export async function analyzeOverallPerformance(
  teachers: Teacher[],
  evaluations: Evaluation[],
  prompt?: string
) {
  try {
    return await postAiEndpoint(
      '/api/ai/analyze-overall',
      { teachers, evaluations, prompt },
      'تعذر إتمام التحليل العام للأداء'
    );
  } catch (error: any) {
    console.error("Overall AI Analysis Error:", error);
    throw error;
  }
}
