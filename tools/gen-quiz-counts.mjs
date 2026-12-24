/* GENERATED-FROM: questions.js — the only source of truth for how many
   questions and parts each quiz has. Run `node tools/gen-quiz-counts.mjs` from
   the repo root whenever questions.js changes; it rewrites
   assets/quiz-counts.json, which is what the home-page cards read. Never edit
   the JSON by hand. */
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url);
const source = readFileSync(new URL('questions.js', root), 'utf8');
const context = {};
vm.createContext(context);
vm.runInContext(source + ';this.allQuizzesData = allQuizzesData;', context);
const data = context.allQuizzesData;

function partsOf(quiz) {
  return Object.keys(quiz)
    .filter((key) => /^part\d+$/.test(key))
    .sort((a, b) => Number(a.slice(4)) - Number(b.slice(4)));
}

const quizzes = {};
for (const key of Object.keys(data)) {
  const quiz = data[key];
  if (!quiz || typeof quiz !== 'object') continue;
  const parts = partsOf(quiz);
  let questions = 0;
  if (parts.length) {
    for (const part of parts) {
      if (Array.isArray(quiz[part])) questions += quiz[part].length;
    }
  } else if (Array.isArray(quiz.comprehensive)) {
    questions = quiz.comprehensive.length;
  }
  if (!questions) continue;
  quizzes[key] = { questions, parts: parts.length };
}

const out = {
  _note: 'GENERATED from questions.js by tools/gen-quiz-counts.mjs — regenerate when questions.js changes, do not edit by hand.',
  quizzes
};
writeFileSync(new URL('assets/quiz-counts.json', root), JSON.stringify(out, null, 2) + '\n');
console.log('wrote assets/quiz-counts.json:', Object.keys(quizzes).length, 'quizzes');
