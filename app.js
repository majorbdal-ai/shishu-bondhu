/* Created by BCF Shamim with Elysia AI */
'use strict';
/*
 * শিশুবন্ধু — ৫–৭ বছরের, স্পষ্ট কথা বলতে শিখছে এমন শিশুদের শব্দ-বলার খেলা।
 * সম্পূর্ণ ক্লায়েন্ট-সাইড: কোনো ডাটাবেস, সার্ভার বা API key লাগে না।
 *  - কথা শোনা/বলা: ব্রাউজারের Web Speech API
 *  - স্টার ও শেখা শব্দ: ব্রাউজারের localStorage
 * নীতি: কখনো "ভুল" বলা হয় না; যেকোনো চেষ্টায় উৎসাহ; মাইক কাজ না করলেও বাটন দিয়ে খেলা যায়।
 */

const FALLBACK = {
    welcome: 'হ্যালো বন্ধু! চলো, আমরা একসাথে মজার শব্দ বলি!',
    say_prefix: 'আমার সাথে বলো',
    words: [
        { w: 'মা', e: '👩', p: ['মা'] },
        { w: 'বাবা', e: '👨', p: ['বা', 'বা'] },
        { w: 'ভাত', e: '🍚', p: ['ভাত'] },
        { w: 'পানি', e: '🚰', p: ['পা', 'নি'] }
    ],
    praise: ['শাবাশ! তুমি পেরেছো!'],
    close: ['প্রায় হয়ে গেছে! আরেকবার বলো।'],
    attempt: ['বাহ, তুমি বললে! চলো আরেকবার।'],
    skip: ['তুমি খুব ভালো চেষ্টা করেছো! চলো, নতুন একটা শব্দ বলি।'],
    wait: ['আমি অপেক্ষা করছি। ধীরে ধীরে বলো।'],
    touch: ['হি হি! সুড়সুড়ি লাগছে!'],
    goodbye: ['টাটা বন্ধু! আবার খেলবো।']
};

// ওয়েব অ্যানিমেশন নাম → মডেলে থাকতে পারে এমন বিকল্প নাম
// (RobotExpressive এবং Blender-এর companion_character.glb — দুটোই সাপোর্ট করে)
const ANIM_ALIASES = {
    Idle:     ['Idle', 'Idle_Gentle_Sway'],
    Dance:    ['Dance', 'Idle_Gentle_Sway'],
    Wave:     ['Wave', 'Wave_Greeting'],
    Yes:      ['Yes', 'Wave_Greeting'],
    ThumbsUp: ['ThumbsUp', 'Wave_Greeting'],
    Cry:      ['No', 'Idle_Gentle_Sway'],
    Fall:     ['Sitting', 'Idle']
};
const HAPPY_ANIMS = ['Dance', 'ThumbsUp', 'Wave', 'Yes'];

const MAX_TRIES = 3;          // একই শব্দে ৩ বার চেষ্টার পর নরমভাবে পরের শব্দে যাই
const SILENCE_MS = 12000;     // এতক্ষণ চুপ থাকলে আস্তে আস্তে মনে করাই
const MAX_SILENT_PROMPTS = 3; // তারপর বিশ্রামে যাই (তাড়া নেই)

let dialogues = FALLBACK;
let recognition = null;
let selectedVoice = null;
let started = false;
let micBlocked = false;
let isSpeaking = false;
let speakId = 0;
let currentWord = null;
let tries = 0;
let skipped = [];
let silenceTimer = null;
let silenceCount = 0;

const $ = (id) => document.getElementById(id);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const lines = (key) => (Array.isArray(dialogues[key]) && dialogues[key].length) ? dialogues[key] : FALLBACK[key];
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

// ---------- localStorage (ব্লক থাকলেও ক্র্যাশ করবে না) ----------
const store = {
    get(key, def) {
        try { const v = localStorage.getItem(key); return v === null ? def : JSON.parse(v); }
        catch (e) { return def; }
    },
    set(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* উপেক্ষা */ }
    }
};

// ---------- UI ----------
const setStatus = (t) => { const el = $('status-indicator'); if (el) el.innerText = t; };
const showText = (t) => { const el = $('dialogue-box'); if (el) el.innerText = t; };
const setHint = (t) => { const el = $('hint'); if (el) el.innerText = t || ''; };
const setHeard = (t) => { const el = $('heard'); if (el) el.innerText = t || ''; };
const setListeningUI = (on) => { const el = $('dialogue-box'); if (el) el.classList.toggle('listening', on); };

function toBn(n) { return String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]); }
function updateStars() {
    const el = $('star-indicator');
    if (el) el.innerText = `⭐ ${toBn(store.get('stars', 0))}  ·  শেখা শব্দ ${toBn(store.get('learnedWords', []).length)}`;
}
function addStar(n) { store.set('stars', store.get('stars', 0) + n); updateStars(); }

function showWordCard(wd) {
    $('card-emoji').innerText = wd.e;
    $('card-word').innerText = wd.w;
    $('card-parts').innerText = wd.p.length > 1 ? wd.p.join(' · ') : '';
}

// ---------- অ্যানিমেশন ----------
function resolveAnim(name) {
    const robot = $('robot');
    const avail = (robot && robot.availableAnimations) || [];
    
    // নতুন এনিমেশন নামগুলো যোগ করা হলো এবং ম্যাপ করা হলো
    const mapping = {
        'Dance': 'Dance',
        'ThumbsUp': 'ThumbsUp',
        'Wave': 'Wave',
        'Yes': 'Yes',
        'Cry': 'Idle', // কান্না হিসেবে Idle বা সোজা হয়ে থাকা
        'Fall': 'Idle'          // পড়ে যাওয়ার বদলে Idle বা স্থির হয়ে থাকা
    };

    const target = mapping[name] || name;
    if (avail.includes(target)) return target;
    return avail[0] || 'Idle';
}
function playAnim(name) {
    const robot = $('robot');
    if (!robot) return;
    const resolved = resolveAnim(name);
    if (!resolved) return;
    robot.animationName = '';
    setTimeout(() => { robot.animationName = resolved; }, 30);
}

// ---------- ভয়েস ----------
function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;
    // একদম ফিক্সড নারী কন্ঠ জোর করে সেট করা
    const bn = voices.filter((v) => /^bn/i.test(v.lang));
    // নাম দিয়ে জোর করে খোঁজা, নাহলে প্রথম বাংলা ভয়েস
    selectedVoice = bn.find((v) => /female|girl|mitra|nabanita|tanishaa|google|samantha/i.test(v.name)) || bn[0] || null;
    if (started && !selectedVoice) {
        setHint('এই ডিভাইসে বাংলা ভয়েস পাওয়া যায়নি। ফোনের Text-to-speech সেটিংসে বাংলা ভয়েস ইনস্টল করো।');
    }
}
if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices();
}

// ---------- কথা বলা (ধীরে, স্পষ্টভাবে) ----------
function speak(text, opts = {}) {
    const id = ++speakId;
    isSpeaking = true;
    clearSilence();
    stopListening();
    setStatus(opts.status || 'বলছে...');
    showText(text);
    playAnim(opts.anim || pick(HAPPY_ANIMS));

    let done = false;
    const finish = () => {
        if (done || id !== speakId) return;
        done = true;
        isSpeaking = false;
        playAnim('Idle');
        if (started) {
            setStatus(recognition && !micBlocked ? 'তোমার পালা! 🎤' : 'তোমার পালা');
            startListening();
            armSilence();
        } else {
            setStatus('প্রস্তুত');
        }
    };

    if (!('speechSynthesis' in window)) { setTimeout(finish, 2500); return; }

    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (selectedVoice) u.voice = selectedVoice;
    u.lang = (selectedVoice && selectedVoice.lang) || 'bn-BD';
    u.pitch = 1.15;
    u.rate = 0.7;                 // ধীরগতি — শিশুর বুঝতে সুবিধা
    u.onend = finish;
    u.onerror = finish;

    setTimeout(() => { if (id === speakId) window.speechSynthesis.speak(u); }, 60);
    setTimeout(() => {            // onend না এলেও যেন আটকে না থাকে
        if (id === speakId && !done) { window.speechSynthesis.cancel(); finish(); }
    }, 9000 + text.length * 300);
}

// ---------- মাইক ----------
function startListening() {
    if (!recognition || !started || micBlocked || isSpeaking) return;
    try { recognition.start(); } catch (e) { /* ইতিমধ্যে চালু */ }
}
function stopListening() {
    if (!recognition) return;
    try { recognition.stop(); } catch (e) { /* উপেক্ষা */ }
    setListeningUI(false);
}
function armSilence() {
    clearSilence();
    if (!started) return;
    silenceTimer = setTimeout(onSilence, SILENCE_MS);
}
function clearSilence() {
    if (silenceTimer) { clearTimeout(silenceTimer); silenceTimer = null; }
}
function onSilence() {
    if (!started || isSpeaking) return;
    silenceCount += 1;
    if (silenceCount > MAX_SILENT_PROMPTS) {
        stopListening();
        setStatus('বিশ্রাম 😴');
        showText('কোনো তাড়া নেই! যখন ইচ্ছা হবে 🔊 চাপো, আমি আবার বলবো।');
        return;
    }
    speak(`${pick(lines('wait'))} ${promptText(currentWord)}`, { anim: 'Wave' });
}

// ---------- শব্দ ও বিচার ----------
function promptText(wd) {
    const parts = wd.p.length > 1 ? wd.p.join('... ') + '... ' : '';
    return `${dialogues.say_prefix || FALLBACK.say_prefix}... ${parts}${wd.w}!`;
}
function wordList() {
    return (Array.isArray(dialogues.words) && dialogues.words.length) ? dialogues.words : FALLBACK.words;
}
function nextWord() {
    const learned = store.get('learnedWords', []);
    const all = wordList();
    let pool = all.filter((x) => !learned.includes(x.w) && !skipped.includes(x.w) && x !== currentWord);
    if (!pool.length) {                         // সব শেখা বা এড়ানো হলে আবার ঘুরে আসি
        skipped = [];
        pool = all.filter((x) => x !== currentWord);
        if (!pool.length) pool = all;
        return pick(pool);
    }
    return pool[0];                              // সহজ থেকে কঠিন ক্রমে
}

function normalize(s) {
    return String(s || '').toLowerCase()
        .replace(/[“”"'‘’.,!?।;:()\-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
const cps = (s) => Array.from(s);
function lev(a, b) {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
    }
    return dp[a.length][b.length];
}
function similarity(a, b) {
    const A = cps(a), B = cps(b);
    const m = Math.max(A.length, B.length);
    return m ? 1 - lev(A, B) / m : 1;
}
/* বিচার: 'correct' | 'close' | 'attempt' — কখনো "ভুল" নয়।
 * শিশুর উচ্চারণ অস্পষ্ট হতে পারে, তাই recognizer-এর সব বিকল্প (alternatives) দেখা হয়। */
function judge(candidates, word) {
    const W = cps(word);
    let best = 'attempt';
    for (const cand of candidates) {
        const tokens = normalize(cand).split(' ').filter(Boolean);
        for (const tk of tokens) {
            const T = cps(tk);
            if (tk === word) return 'correct';
            if (W.length > 2 && tk.includes(word)) return 'correct';
            if (W.length <= 2 && tk.startsWith(word) && T.length <= W.length + 1) return 'correct';
            const sameStart = W.length >= 3 && T.slice(0, 2).join('') === W.slice(0, 2).join('');
            if (similarity(tk, word) >= 0.5 || sameStart) best = 'close';
        }
    }
    return best;
}

// ---------- খেলার ধাপ ----------
function presentWord(wd, prefix) {
    currentWord = wd;
    tries = 0;
    showWordCard(wd);
    speak(`${prefix ? prefix + ' ' : ''}${promptText(wd)}`, { anim: prefix ? undefined : 'Wave' });
}

function succeed(viaTap) {
    const learned = store.get('learnedWords', []);
    if (!learned.includes(currentWord.w)) { learned.push(currentWord.w); store.set('learnedWords', learned); }
    addStar(2);
    const next = nextWord();
    presentWord(next, pick(lines('praise')));
    if (viaTap) setHeard('');
}

function giveUpGently() {
    addStar(1);                    // চেষ্টার জন্যও স্টার
    skipped.push(currentWord.w);
    presentWord(nextWord(), pick(lines('skip')));
}

function onAttempt(candidates) {
    silenceCount = 0;
    const verdict = judge(candidates, currentWord.w);
    if (verdict === 'correct') { succeed(false); return; }
    tries += 1;
    if (tries >= MAX_TRIES) { giveUpGently(); return; }
    const msg = verdict === 'close' ? pick(lines('close')) : pick(lines('attempt'));
    speak(`${msg} ${promptText(currentWord)}`, { anim: 'Yes' });
}

// ---------- বাটন ----------
function userActive() { silenceCount = 0; }
function onListen() {
    if (!started || !currentWord) return;
    userActive();
    speak(promptText(currentWord), { anim: 'Wave' });
}
function onSaid() {
    if (!started || !currentWord) return;
    userActive();
    succeed(true);
}
function onNext() {
    if (!started || !currentWord) return;
    userActive();
    skipped.push(currentWord.w);
    presentWord(nextWord(), '');
}
function onTouch() {
    userActive();
    // রেন্ডমলি নাচবে, কাঁদবে বা পড়ে যাবে! 
    const anims = ['Dance', 'ThumbsUp', 'Wave', 'Yes', 'Cry', 'Fall']; 
    speak(pick(lines('touch')), { anim: pick(anims) });
}

// ---------- শুরু / থামা ----------
function setupRecognition() {
    if (!SR || recognition) return;
    recognition = new SR();
    recognition.lang = 'bn-BD';
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.maxAlternatives = 5;

    recognition.onstart = () => setListeningUI(true);
    recognition.onresult = (event) => {
        if (isSpeaking || !started) return;
        const res = event.results[event.results.length - 1];
        if (!res) return;
        const cands = [];
        for (let i = 0; i < res.length; i++) cands.push(res[i].transcript);
        setHeard(`শুনেছি: “${(cands[0] || '').trim()}”`);
        onAttempt(cands);
    };
    recognition.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
            micBlocked = true;
            setListeningUI(false);
            setHint('মাইকের অনুমতি দেওয়া নেই। অভিভাবক অনুমতি দিতে পারেন; ততক্ষণ 🔊 ✅ ⏭ বাটন দিয়ে খেলো।');
        } else if (e.error === 'network') {
            setHint('কথা বোঝার জন্য ইন্টারনেট লাগে। এখন বাটন দিয়ে খেলো।');
        } else if (e.error === 'audio-capture') {
            setHint('কোনো মাইক্রোফোন পাওয়া যায়নি। বাটন দিয়ে খেলো।');
        }
        // no-speech / aborted স্বাভাবিক — onend-এ আবার চালু হবে
    };
    recognition.onend = () => {
        setListeningUI(false);
        if (started && !micBlocked && !isSpeaking && silenceCount <= MAX_SILENT_PROMPTS) {
            setTimeout(startListening, 300);
        }
    };
}

function startSession() {
    started = true;
    micBlocked = false;
    silenceCount = 0;
    skipped = [];
    setHint(SR ? '' : 'এই ব্রাউজারে কথা শোনা যায় না। রোবটের কথা শুনে 🔊 ✅ ⏭ বাটন দিয়ে খেলো। (কথা শোনার জন্য Chrome ভালো)');
    $('start-btn').hidden = true;
    $('controls').hidden = false;
    updateStars();
    loadVoices();
    setupRecognition();
    presentWord(nextWord(), dialogues.welcome || FALLBACK.welcome);
}

function stopSession() {
    started = false;
    speakId += 1;
    clearSilence();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    isSpeaking = false;
    stopListening();
    $('controls').hidden = true;
    const btn = $('start-btn');
    btn.hidden = false;
    btn.innerText = '▶ আবার খেলি';
    setStatus('প্রস্তুত');
    showText(pick(lines('goodbye')));
    playAnim('Idle');
}

// ---------- ইনিশ ----------
async function init() {
    try {
        const res = await fetch('dialogues.json');
        if (!res.ok) throw new Error(res.status);
        dialogues = Object.assign({}, FALLBACK, await res.json());
    } catch (e) {
        console.error('dialogues.json লোড হয়নি, ব্যাকআপ ব্যবহার হচ্ছে', e);
        dialogues = FALLBACK;
    }
    updateStars();

    const robot = $('robot');
    if (robot) {
        robot.addEventListener('load', () => playAnim('Idle'));
        robot.addEventListener('error', () => setHint('রোবটের মডেল লোড হয়নি। ইন্টারনেট চেক করে পেজ রিফ্রেশ করো। খেলা তবুও চলবে।'));
        // টেনে ঘোরানো আর ছোঁয়া আলাদা: নড়াচড়া কম হলে তবেই "ছোঁয়া"
        let down = null;
        robot.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: Date.now() }; });
        robot.addEventListener('pointerup', (e) => {
            if (!down) return;
            const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
            const dt = Date.now() - down.t;
            down = null;
            if (moved < 8 && dt < 500) onTouch();
        });
    }
    $('start-btn').addEventListener('click', startSession);
    $('stop-btn').addEventListener('click', stopSession);
    $('listen-btn').addEventListener('click', onListen);
    $('said-btn').addEventListener('click', onSaid);
    $('next-btn').addEventListener('click', onNext);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
