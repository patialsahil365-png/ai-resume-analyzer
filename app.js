const $ = (id) => document.getElementById(id);
const resumeEl = $('resume'), jdEl = $('jd'), msg = $('msg'), analyzeBtn = $('analyze');
let lastReport = null;

const SAMPLE_RESUME = `Aarav Sharma
Frontend Developer | Pune, India | aarav@example.com

SUMMARY
Web developer with 2 years of experience building responsive interfaces for e-commerce clients.

EXPERIENCE
Junior Web Developer, PixelCraft Studio (2023 - Present)
- Built product pages in HTML, CSS and JavaScript for 6 client stores
- Worked with React to create reusable components for a dashboard
- Fixed bugs reported by testers and improved page load speed
- Collaborated with designers using Figma files

SKILLS
HTML, CSS, JavaScript, React, Git, Figma, Bootstrap

EDUCATION
B.Sc. Computer Science, Savitribai Phule Pune University (2022)`;

const SAMPLE_JD = `Frontend Engineer (React)

We are hiring a Frontend Engineer to build fast, accessible web apps.

Requirements:
- 2+ years of experience with React and TypeScript
- Strong knowledge of HTML, CSS and responsive design
- Experience consuming REST APIs and managing state (Redux or Context)
- Unit testing with Jest and React Testing Library
- Familiarity with CI/CD and Git workflows
- Understanding of web accessibility (WCAG)
- Bachelor's degree in Computer Science or equivalent

Nice to have: Next.js, performance optimisation, Agile teams.`;

function setMsg(text, isError) { msg.textContent = text; msg.className = 'msg' + (isError ? ' error' : ''); }
function counts() {
  $('resumeCount').textContent = resumeEl.value.length.toLocaleString() + ' characters';
  $('jdCount').textContent = jdEl.value.length.toLocaleString() + ' characters';
}
resumeEl.addEventListener('input', counts);
jdEl.addEventListener('input', counts);

$('sample').onclick = () => { resumeEl.value = SAMPLE_RESUME; jdEl.value = SAMPLE_JD; counts(); setMsg('Sample loaded. Press Analyze match.'); };
$('clear').onclick = () => { resumeEl.value = jdEl.value = ''; counts(); setMsg(''); $('results').hidden = true; };

// ---------- File upload (PDF parsed in the browser with pdf.js) ----------
function loadScript(src) {
  return new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
}
$('file').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    setMsg('Reading file…');
    let text = '';
    if (f.name.toLowerCase().endsWith('.pdf')) {
      if (!window.pdfjsLib) {
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }
      const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        text += (await page.getTextContent()).items.map((t) => t.str).join(' ') + '\n';
      }
    } else { text = await f.text(); }
    if (text.trim().length < 80) throw new Error('empty');
    resumeEl.value = text.trim(); counts(); setMsg('File loaded.');
  } catch (_) {
    setMsg('Could not read text from that file. If it is a scanned PDF, paste the text instead.', true);
  }
  e.target.value = '';
});

// ---------- Analyze ----------
analyzeBtn.onclick = async () => {
  setMsg('');
  if (resumeEl.value.trim().length < 80 || jdEl.value.trim().length < 80) return setMsg('Add both your resume and the job description first.', true);
  analyzeBtn.disabled = true; analyzeBtn.textContent = 'Analyzing…';
  setMsg('Comparing your resume with the job. This takes 5 to 15 seconds.');
  try {
    const r = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resume: resumeEl.value, jobDescription: jdEl.value }) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Something went wrong. Try again.');
    lastReport = data; render(data); setMsg('');
    $('results').scrollIntoView({ behavior: 'smooth' });
  } catch (err) { setMsg(err.message, true); }
  finally { analyzeBtn.disabled = false; analyzeBtn.textContent = 'Analyze match'; }
};

// ---------- Render ----------
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
function fill(id, nodes, emptyText) { const box = $(id); box.replaceChildren(...(nodes.length ? nodes : [el('p', 'empty', emptyText)])); }

function render(d) {
  $('results').hidden = false;
  const color = d.score >= 75 ? 'var(--green)' : d.score >= 50 ? 'var(--amber)' : 'var(--red)';
  const ring = $('ringFg'); ring.style.stroke = color;
  ring.style.strokeDashoffset = 326.7;
  requestAnimationFrame(() => requestAnimationFrame(() => { ring.style.strokeDashoffset = 326.7 * (1 - d.score / 100); }));
  $('scoreNum').textContent = d.score;
  $('label').textContent = d.label;
  $('summary').textContent = d.summary;

  const names = { skills: 'Skills', experience: 'Experience', keywords: 'Keywords', education: 'Education' };
  fill('bars', Object.keys(names).map((k) => {
    const row = el('div'), top = el('div', 'bar-top'), bar = el('div', 'bar'), fillEl = el('i');
    top.append(el('span', null, names[k]), el('b', null, d.breakdown[k] + '%'));
    bar.append(fillEl); row.append(top, bar);
    requestAnimationFrame(() => requestAnimationFrame(() => { fillEl.style.width = d.breakdown[k] + '%'; }));
    return row;
  }), '');

  fill('matched', d.matched_keywords.map((k) => el('span', 'chip have', k)), 'No matching keywords found.');
  fill('missing', d.missing_keywords.map((k) => el('span', 'chip need', k)), 'Nothing major is missing.');
  fill('strengths', d.strengths.map((s) => el('li', null, s)), 'No strengths listed.');
  fill('gaps', d.gaps.map((s) => el('li', null, s)), 'No gaps listed.');
  fill('tips', d.tips.map((t) => { const li = el('li'); li.append(el('span', 'pri ' + t.priority, t.priority[0].toUpperCase() + t.priority.slice(1)), el('span', null, t.tip)); return li; }), 'No tips returned.');
  fill('rewrites', d.rewrites.map((r) => {
    const w = el('div', 'rw'), a = el('div', 'before'), b = el('div', 'after');
    a.append(el('b', null, 'Before'), document.createTextNode(r.original));
    b.append(el('b', null, 'After'), document.createTextNode(r.improved));
    w.append(a, b); return w;
  }), 'No rewrites suggested.');
}

$('copy').onclick = async () => {
  if (!lastReport) return;
  const d = lastReport;
  const text = [`Match score: ${d.score}/100 (${d.label})`, d.summary, '',
    'Missing keywords: ' + (d.missing_keywords.join(', ') || 'none'), '',
    'Tips:', ...d.tips.map((t) => `- [${t.priority}] ${t.tip}`)].join('\n');
  try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; setTimeout(() => ($('copy').textContent = 'Copy report'), 1500); }
  catch (_) { setMsg('Could not copy. Select the text manually.', true); }
};
counts();
