/* ==========================================
   ExamForge — Frontend Logic
   ========================================== */

// ── State ──────────────────────────────────
const state = {
  mode: 'topics',        // topics | subtopics | notes
  genType: null,         // mcq | short | long | full
  difficulty: 'medium',
  paperContent: '',
  keyContent: '',
};

// ── DOM Refs ───────────────────────────────
const $ = id => document.getElementById(id);

// ── Init ───────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initModeTabs();
  initDifficulty();
  initGenButtons();
  initSubtopicsBuilder();
  initUploadZone();
  initOutputTabs();
  $('generateBtn').addEventListener('click', handleGenerate);
  $('downloadPaper').addEventListener('click', () => downloadFile('Question_Paper.txt', state.paperContent));
  $('downloadKey').addEventListener('click', () => downloadFile('Answer_Key.txt', state.keyContent));
});

// ── Mode Tabs ──────────────────────────────
function initModeTabs() {
  document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.mode-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      state.mode = tab.dataset.mode;
      $(`mode-${state.mode}`).classList.add('active');
    });
  });
}

// ── Difficulty ─────────────────────────────
function initDifficulty() {
  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.difficulty = btn.dataset.level;
    });
  });
}

// ── Gen Buttons ────────────────────────────
function initGenButtons() {
  document.querySelectorAll('.gen-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.gen-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.genType = btn.dataset.type;
      $('fullPaperOpts').style.display = state.genType === 'full' ? 'block' : 'none';
    });
  });
}

// ── Subtopics Builder ──────────────────────
function initSubtopicsBuilder() {
  $('addTopicRow').addEventListener('click', () => {
    const row = document.createElement('div');
    row.className = 'topic-row';
    row.innerHTML = `
      <input type="text" class="field-input topic-name" placeholder="Topic" />
      <input type="text" class="field-input subtopic-name" placeholder="Subtopics" />
      <button class="icon-btn remove-row" title="Remove">✕</button>`;
    $('subtopicsBuilder').appendChild(row);
    row.querySelector('.remove-row').addEventListener('click', () => row.remove());
  });

  // First row remove
  document.querySelector('.remove-row').addEventListener('click', function() {
    if ($('subtopicsBuilder').querySelectorAll('.topic-row').length > 1)
      this.closest('.topic-row').remove();
  });
}

// ── Upload Zone ────────────────────────────
function initUploadZone() {
  const zone = $('uploadZone');
  const fileInput = $('fileInput');

  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault(); zone.classList.remove('drag-over');
    handleFile(e.dataTransfer.files[0]);
  });

  fileInput.addEventListener('change', () => handleFile(fileInput.files[0]));
}

function handleFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => { $('notesInput').value = e.target.result; };
  reader.readAsText(file);
  $('uploadZone').querySelector('.upload-title').textContent = `✓ ${file.name}`;
}

// ── Output Tabs ────────────────────────────
function initOutputTabs() {
  document.querySelectorAll('.out-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.out-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.output-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      $(`panel-${tab.dataset.panel}`).classList.add('active');
    });
  });
}

// ── Collect Input ──────────────────────────
function collectInput() {
  const subject    = $('subject').value.trim();
  const classLevel = $('classLevel').value;
  const language   = $('language').value;
  const diff       = state.difficulty;
  let topicText    = '';

  if (state.mode === 'topics') {
    topicText = $('topicsInput').value.trim();
  } else if (state.mode === 'subtopics') {
    const rows = document.querySelectorAll('.topic-row');
    const parts = [];
    rows.forEach(row => {
      const t = row.querySelector('.topic-name').value.trim();
      const s = row.querySelector('.subtopic-name').value.trim();
      if (t) parts.push(s ? `${t} (subtopics: ${s})` : t);
    });
    topicText = parts.join('; ');
  } else {
    topicText = '[FROM_NOTES]';
  }

  const notes = $('notesInput').value.trim();

  return { subject, classLevel, language, difficulty: diff, topicText, notes };
}

// ── Build Prompt ───────────────────────────
function buildPrompt(input, genType) {
  const { subject, classLevel, language, difficulty, topicText, notes } = input;
  const meta = `Subject: ${subject || 'General'} | Level: ${classLevel || 'Not specified'} | Difficulty: ${difficulty} | Language: ${language}`;

  const bloomNote = `Each question MUST include a Bloom's Taxonomy tag in brackets: [Remember], [Understand], [Apply], [Analyze], [Evaluate], or [Create]. Distribute tags across all 6 levels as evenly as possible.`;

  const sourceNote = notes
    ? `You MUST generate questions ONLY from the following notes. Do NOT use outside knowledge or hallucinate information.\n\n--- NOTES START ---\n${notes.substring(0, 6000)}\n--- NOTES END ---`
    : `Topics: ${topicText}\nUse your academic knowledge to generate accurate, factual questions on these topics.`;

  const formatInstructions = {
    mcq: `Generate 10 high-quality Multiple Choice Questions (MCQs).
Format each as:
Q[N]. [Question text] [BloomTag]
(A) Option A
(B) Option B
(C) Option C
(D) Option D
[Marks: 1]

Then after ALL questions, add a section titled "=== ANSWER KEY ===" and list:
Q[N]: [Correct letter] - [Brief reason]`,

    short: `Generate 8 Short Answer Questions.
Format each as:
Q[N]. [Question text] [BloomTag] [Marks: 3]

Then after ALL questions, add a section titled "=== ANSWER KEY ===" and list:
Q[N]: [Concise answer in 2-4 sentences]`,

    long: `Generate 5 Long/Essay Questions.
Format each as:
Q[N]. [Question text] [BloomTag] [Marks: 10]

Then after ALL questions, add a section titled "=== ANSWER KEY ===" and list:
Q[N]: [Detailed answer outline in 8-12 sentences covering key points]`,

    full: `Generate a COMPLETE EXAM PAPER with:
- ${$('numMCQ')?.value || 10} MCQs (1 mark each)
- ${$('numShort')?.value || 5} Short Questions (3-5 marks each)
- ${$('numLong')?.value || 3} Long Questions (10 marks each)
- Total Marks: ${$('totalMarks')?.value || 100}

Structure:
EXAM HEADER with subject, class, total marks, time allowed (2 hours)

SECTION A: MULTIPLE CHOICE QUESTIONS
[MCQs with options A/B/C/D and Bloom tags]

SECTION B: SHORT ANSWER QUESTIONS
[Short questions with marks indicated]

SECTION C: LONG ANSWER QUESTIONS
[Long questions with marks indicated]

Then add a completely separate section titled:
=== ANSWER KEY ===
Section A Answers: List Q[N]: [Correct letter] - [Brief reason]
Section B Answers: List Q[N]: [Concise 2-4 sentence answer]
Section C Answers: List Q[N]: [Detailed 8-12 sentence answer]`,
  };

  return `You are an expert academic exam paper generator.

${meta}
${bloomNote}

${sourceNote}

TASK: ${formatInstructions[genType]}

IMPORTANT RULES:
- Every question must be factually accurate
- Questions must be appropriate for the class level
- Distribute Bloom's Taxonomy levels evenly
- Keep language clear and academic
- Ensure answer key is complete and accurate
- Do NOT mix answers with questions in the question section`;
}

// ── Main Generate Handler ──────────────────
async function handleGenerate() {
  if (!state.genType) {
    showNotification('Please select a question type first', 'warn');
    return;
  }

  const input = collectInput();

  if (state.mode !== 'notes' && !input.topicText) {
    showNotification('Please enter topics or upload notes', 'warn');
    return;
  }
  if (state.mode === 'notes' && !input.notes) {
    showNotification('Please upload or paste your notes', 'warn');
    return;
  }

  showLoading(true);
  simulateProgress();

  try {
    const prompt = buildPrompt(input, state.genType);
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, genType: state.genType }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || `Server error: ${response.status}`);
    }

    const data = await response.json();
    processAndDisplay(data.content, input, state.genType);

  } catch (err) {
    showLoading(false);
    showNotification(`Error: ${err.message}`, 'error');
    console.error(err);
  }
}

// ── Process & Display Output ───────────────
function processAndDisplay(rawContent, input, genType) {
  // Split on answer key separator
  const splitMarker = '=== ANSWER KEY ===';
  const parts = rawContent.split(splitMarker);
  const questionsPart = parts[0] || rawContent;
  const answerPart = parts[1] || '';

  state.paperContent = buildPaperText(questionsPart, input, genType);
  state.keyContent   = buildKeyText(answerPart, input, genType);

  $('paperContent').innerHTML = renderHTML(questionsPart, genType, false);
  $('keyContent').innerHTML   = renderHTML(answerPart, genType, true);

  $('outputMeta').textContent = `${input.subject || 'Exam'} · ${input.classLevel || ''} · ${capitalize(genType)} Paper`;
  $('outputSection').style.display = 'block';
  $('outputSection').scrollIntoView({ behavior: 'smooth', block: 'start' });

  showLoading(false);
}

// ── Render HTML ────────────────────────────
function renderHTML(text, genType, isKey) {
  if (!text.trim()) return '<p style="color:var(--text-muted)">No content generated.</p>';

  let html = '';
  const lines = text.trim().split('\n');

  lines.forEach(line => {
    const l = line.trim();
    if (!l) { html += '<br/>'; return; }

    // Section headers
    if (/^(SECTION [A-Z]:|EXAM HEADER|MULTIPLE CHOICE|SHORT ANSWER|LONG ANSWER)/i.test(l)) {
      html += `<h2>${escapeHtml(l)}</h2>`;
      return;
    }
    // Sub headers
    if (/^(Section [A-Z] Answers:|Section \w+:)/i.test(l)) {
      html += `<h3>${escapeHtml(l)}</h3>`;
      return;
    }
    // Marks info (---) 
    if (/^[-=]{3,}$/.test(l)) {
      html += '<hr class="section-divider"/>';
      return;
    }

    // Question lines
    const qMatch = l.match(/^(Q\d+\.)\s*(.+)/);
    if (qMatch) {
      const bloom = extractBloom(qMatch[2]);
      const qText = qMatch[2].replace(/\[(Remember|Understand|Apply|Analyze|Evaluate|Create)\]/gi, '');
      const marksMatch = qText.match(/\[Marks:\s*(\d+)\]/);
      const marks = marksMatch ? `<span class="marks">[${marksMatch[1]} mark${marksMatch[1] > 1 ? 's' : ''}]</span>` : '';
      const cleanQ = qText.replace(/\[Marks:\s*\d+\]/gi, '');
      html += `<p><span class="q-num">${escapeHtml(qMatch[1])}</span> ${escapeHtml(cleanQ.trim())} ${bloom}${marks}</p>`;
      return;
    }

    // Answer key Q[N]: format
    const akMatch = l.match(/^(Q\d+):\s*(.+)/);
    if (akMatch && isKey) {
      html += `<div class="answer-block"><strong class="q-num">${escapeHtml(akMatch[1])}:</strong> ${escapeHtml(akMatch[2])}</div>`;
      return;
    }

    // MCQ options
    const optMatch = l.match(/^\(([A-D])\)\s*(.+)/);
    if (optMatch) {
      html += `<p class="option">(${optMatch[1]}) ${escapeHtml(optMatch[2])}</p>`;
      return;
    }

    // Default paragraph
    html += `<p>${escapeHtml(l)}</p>`;
  });

  return html;
}

function extractBloom(text) {
  const levels = ['Remember','Understand','Apply','Analyze','Evaluate','Create'];
  for (const lvl of levels) {
    if (text.includes(`[${lvl}]`)) {
      return `<span class="bloom-tag bloom-${lvl.toLowerCase()}">${lvl}</span>`;
    }
  }
  return '';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Build Plain Text for Download ─────────
function buildPaperText(content, input, genType) {
  const header = [
    '='.repeat(60),
    `  QUESTION PAPER`,
    `  Subject: ${input.subject || 'N/A'}  |  Class: ${input.classLevel || 'N/A'}`,
    `  Difficulty: ${input.difficulty}  |  Language: ${input.language}`,
    `  Generated by ExamForge`,
    '='.repeat(60),
    '',
  ].join('\n');
  return header + content;
}

function buildKeyText(content, input, genType) {
  const header = [
    '='.repeat(60),
    `  ANSWER KEY  —  CONFIDENTIAL`,
    `  Subject: ${input.subject || 'N/A'}  |  Class: ${input.classLevel || 'N/A'}`,
    `  Generated by ExamForge`,
    '='.repeat(60),
    '',
  ].join('\n');
  return header + (content || 'Answer key not generated separately.');
}

// ── Download ───────────────────────────────
function downloadFile(filename, content) {
  if (!content) { showNotification('No content to download yet', 'warn'); return; }
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ── Loading ────────────────────────────────
function showLoading(show) {
  $('loadingOverlay').style.display = show ? 'flex' : 'none';
  $('generateBtn').disabled = show;
}

const loadingMessages = [
  'Connecting to Groq API…',
  'Crafting questions with LLaMA…',
  'Applying Bloom\'s Taxonomy…',
  'Generating answer key…',
  'Finalizing your exam paper…',
];
let _loadingTimer;
function simulateProgress() {
  let progress = 0, step = 0;
  const fill = $('loadingFill');
  const status = $('loadingStatus');
  clearInterval(_loadingTimer);
  _loadingTimer = setInterval(() => {
    progress = Math.min(progress + Math.random() * 18, 90);
    fill.style.width = progress + '%';
    const msgIdx = Math.floor((progress / 90) * (loadingMessages.length - 1));
    status.textContent = loadingMessages[Math.min(msgIdx, loadingMessages.length - 1)];
    if (progress >= 90) clearInterval(_loadingTimer);
  }, 600);
}

// ── Notifications ──────────────────────────
function showNotification(msg, type = 'info') {
  const existing = document.querySelector('.notif');
  if (existing) existing.remove();

  const colors = { warn: 'var(--gold)', error: 'var(--rose)', info: 'var(--teal)' };
  const n = document.createElement('div');
  n.className = 'notif';
  n.textContent = msg;
  Object.assign(n.style, {
    position: 'fixed', bottom: '2rem', right: '2rem', zIndex: '300',
    background: 'var(--card)', border: `1px solid ${colors[type]}`,
    color: colors[type], padding: '0.8rem 1.4rem',
    borderRadius: '10px', fontSize: '0.88rem', fontWeight: '600',
    boxShadow: 'var(--shadow-lg)',
    animation: 'fade-up 0.3s ease',
    maxWidth: '320px',
  });
  document.body.appendChild(n);
  setTimeout(() => n.remove(), 3500);
}

function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : ''; }
