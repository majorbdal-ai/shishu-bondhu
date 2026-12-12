/* Created by BCF Shamim */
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

// মডেলে থাকা অ্যানিমেশন থাকলে সেটি চালাই; না থাকলে CSS reaction fallback চলে।
const ANIM_ALIASES = {
    Idle: ['Idle', 'Idle_Gentle_Sway'], Dance: ['Dance'], Wave: ['Wave', 'Wave_Greeting'],
    Yes: ['Yes', 'ThumbsUp'], ThumbsUp: ['ThumbsUp', 'Yes'], Jump: ['Jump'],
    Tickle: ['Tickle', 'Dance', 'Jump'], Flinch: ['Flinch', 'No', 'Jump'], Dizzy: ['Dizzy', 'Dance', 'No']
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
let lastTapAt = 0;
let tapStreak = 0;
let reactionUntil = 0;
let reactionTimer = null;
let animationFallbackTimer = null;
let animationFinishedHandler = null;
let idlePlayTimer = null;
let lastUserActionAt = 0;
let idlePlayEnabled = true;
let peekabooTimer = null;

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
const showText = (t) => { const el = $('dialogue-box'); if (el) el.textContent = t; };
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

// ---------- অ্যানিমেশন ও স্পর্শ প্রতিক্রিয়া ----------
function resolveAnim(name) {
    const robot = $('robot');
    const available = (robot && robot.availableAnimations) || [];
    const choices = ANIM_ALIASES[name] || [name];
    return choices.find((candidate) => available.includes(candidate)) || '';
}
function playAnim(name) {
    const robot = $('robot');
    if (!robot) return;
    const resolved = resolveAnim(name);
    if (!resolved) return;
    clearTimeout(animationFallbackTimer);
    if (animationFinishedHandler) robot.removeEventListener('finished', animationFinishedHandler);
    robot.animationName = resolved;
    if (name === 'Idle') {
        robot.autoplay = true;
        robot.play();
        return;
    }
    robot.autoplay = false;
    const returnToIdle = () => {
        clearTimeout(animationFallbackTimer);
        if (animationFinishedHandler) robot.removeEventListener('finished', animationFinishedHandler);
        animationFinishedHandler = null;
        if (robot.isConnected) playAnim('Idle');
    };
    animationFinishedHandler = returnToIdle;
    robot.addEventListener('finished', returnToIdle, { once: true });
    robot.play({ repetitions: 1 });
    // Some model files/browsers do not emit `finished`; use a safe fallback.
    animationFallbackTimer = setTimeout(returnToIdle, 4800);
}
function pulseCharacter(className, duration = 720) {
    const robot = $('robot');
    if (!robot) return;
    robot.classList.remove('react-shake', 'react-squish', 'react-bounce', 'react-spin', 'react-wiggle', 'react-peek', 'react-happy', 'react-sleepy', 'react-heart');
    void robot.offsetWidth;
    robot.classList.add(className);
    clearTimeout(reactionTimer);
    reactionTimer = setTimeout(() => robot.classList.remove(className), duration);
}
function playTouchChime(kind = 'soft') {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const notes = kind === 'dizzy' ? [523.25, 659.25, 783.99] : [659.25, 880];
        notes.forEach((frequency, index) => {
            const osc = ctx.createOscillator(); const gain = ctx.createGain();
            osc.type = 'sine'; osc.frequency.value = frequency;
            gain.gain.setValueAtTime(0.0001, now + index * 0.075);
            gain.gain.exponentialRampToValueAtTime(0.065, now + index * 0.075 + 0.018);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.075 + 0.19);
            osc.connect(gain); gain.connect(ctx.destination);
            osc.start(now + index * 0.075); osc.stop(now + index * 0.075 + 0.21);
        });
        setTimeout(() => ctx.close().catch(() => {}), 650);
    } catch (e) { /* sound optional */ }
}
function reactToCharacter(zone, gesture) {
    const now = Date.now();
    if (now < reactionUntil) return;
    reactionUntil = now + 420;
    tapStreak = (now - lastTapAt < 1900) ? tapStreak + 1 : 1;
    lastTapAt = now;

    let dialogueText = '';
    let animName = '';

    if (tapStreak >= 4) {
        tapStreak = 0;
        dialogueText = 'ওইই! মাথা ঘুরছে! হি হি! একটু বিশ্রাম নিই!';
        animName = 'Dizzy';
        pulseCharacter('react-spin', 1050);
        playTouchChime('dizzy');
    } else if (gesture === 'swipe') {
        dialogueText = 'ইয়েই! কী সুন্দর করে ঘুরিয়ে দিলে!';
        animName = 'Dance';
        pulseCharacter('react-spin', 800);
    } else if (gesture === 'long') {
        dialogueText = 'হি হি হি! এত সুড়সুড়ি দিও না!';
        animName = 'Tickle';
        pulseCharacter('react-wiggle', 900);
    } else if (zone === 'head') {
        dialogueText = pick(['উফ! মাথায় টোকা লাগল! হি হি!', 'এই যে! মাথায় হাত বুলিয়ে দাও!', 'আহা! কী মজার টোকা!']);
        animName = 'Flinch';
        pulseCharacter('react-shake', 700);
    } else if (zone === 'hand') {
        dialogueText = 'হ্যালো বন্ধু! হাই-ফাইভ!';
        animName = 'Wave';
        pulseCharacter('react-bounce', 760);
    } else if (zone === 'feet') {
        dialogueText = 'ওহো! পায়ে টোকা! লাফ দিই!';
        animName = 'Jump';
        pulseCharacter('react-bounce', 760);
    } else {
        dialogueText = pick(lines('touch'));
        animName = 'Tickle';
        pulseCharacter('react-squish', 760);
    }

    if (dialogueText) {
        speak(dialogueText, { anim: animName, status: 'হি হি!' });
    }
    playTouchChime();
}
function classifyTouch(clientX, clientY, downAt, upAt, moved) {
    const rect = $('robot').getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    if (moved > 38) return { zone: 'body', gesture: 'swipe' };
    if (upAt - downAt > 620) return { zone: y < 0.42 ? 'head' : 'body', gesture: 'long' };
    if (y < 0.38) return { zone: 'head', gesture: 'tap' };
    if (y > 0.78) return { zone: 'feet', gesture: 'tap' };
    if (x < 0.22 || x > 0.78) return { zone: 'hand', gesture: 'tap' };
    return { zone: 'belly', gesture: 'tap' };
}


// ট্যাপের জায়গায় ছোট ঢেউ ও ঝিলিক (স্পর্শের স্থান থেকে)।
function showTapRipple(clientX, clientY) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wrap = document.createElement('div');
    wrap.className = 'tap-fx';
    wrap.style.left = `${clientX}px`;
    wrap.style.top = `${clientY}px`;
    const ring = document.createElement('span');
    ring.className = 'tap-ring';
    wrap.appendChild(ring);
    for (let i = 0; i < 6; i++) {
        const spark = document.createElement('span');
        spark.className = 'tap-spark';
        const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
        const dist = 26 + Math.random() * 14;
        spark.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
        spark.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
        wrap.appendChild(spark);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 700);
}

// ---------- ভয়েস ----------
function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;
    const bn = voices.filter((voice) => /^bn([_-]|$)/i.test(voice.lang));
    const savedURI = store.get('preferredVoiceURI', '');
    selectedVoice = bn.find((voice) => voice.voiceURI === savedURI)
        || bn.find((voice) => /female|girl|nabanita|tanishaa/i.test(voice.name)) || bn[0] || null;
    const selector = $('voice-select');
    if (selector) {
        const previous = selector.value || savedURI;
        selector.replaceChildren();
        const first = document.createElement('option'); first.value = '';
        first.textContent = bn.length ? 'স্বয়ংক্রিয় বাংলা কণ্ঠ' : 'এই ডিভাইসে বাংলা কণ্ঠ নেই';
        selector.appendChild(first);
        bn.forEach((voice) => {
            const option = document.createElement('option');
            option.value = voice.voiceURI; option.textContent = `${voice.name} (${voice.lang})`;
            selector.appendChild(option);
        });
        selector.value = bn.some((voice) => voice.voiceURI === previous) ? previous : (selectedVoice?.voiceURI || '');
    }
    if (started && !selectedVoice) setHint('এই ডিভাইসে বাংলা কণ্ঠ পাওয়া যায়নি। অভিভাবক ফোনের Text-to-speech সেটিংসে বাংলা কণ্ঠ ইনস্টল করতে পারেন।');
}
if ('speechSynthesis' in window) { window.speechSynthesis.onvoiceschanged = loadVoices; loadVoices(); }

// ---------- কথা বলা (ধীরে, স্পষ্টভাবে) ----------
function speak(text, opts = {}) {
    const id = ++speakId;
    isSpeaking = true;
    document.body.classList.add('speaking');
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
        document.body.classList.remove('speaking');
        playAnim('Idle');
        if (started) {
            setStatus(recognition && !micBlocked ? 'তোমার পালা! 🎤' : 'তোমার পালা');
            startListening();
            armSilence();
            scheduleIdlePlay();
        } else {
            setStatus('প্রস্তুত');
        }
    };

    if (!('speechSynthesis' in window)) { setTimeout(finish, 2500); return; }

    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (selectedVoice) u.voice = selectedVoice;
    u.lang = (selectedVoice && selectedVoice.lang) || 'bn-BD';
    u.pitch = 1.08;
    u.rate = 0.88;                 // স্বাভাবিকের কাছাকাছি গতি
    u.onend = finish;
    u.onerror = finish;

    setTimeout(() => { if (id === speakId) { try { window.speechSynthesis.resume(); } catch (e) {} window.speechSynthesis.speak(u); } }, 300); // মাইক বন্ধ হওয়ার সময় দিই, নইলে Android-এ কথা নীরব হয়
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
    burst();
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
function userActive() {
    silenceCount = 0;
    lastUserActionAt = Date.now();
    scheduleIdlePlay();
}

// শিশুবন্ধু মাঝে মাঝে নিজে থেকেই মজার অঙ্গভঙ্গি করে; শিশুর সক্রিয়তার সময় বিরক্ত করে না।
const IDLE_PLAY_MIN_MS = 26000;
const IDLE_PLAY_MAX_MS = 42000;
const IDLE_BITS = [
    { line: 'এই যে বন্ধু! আমাকে দেখো—আমি নাচতে পারি! হি হি!', anim: 'Dance', css: 'react-wiggle' },
    { line: 'আচ্ছু! ওহো, আমার নাকে কী হলো!', anim: 'Jump', css: 'react-bounce' },
    { line: 'হাইইই! তোমাকে দেখে আমার খুব আনন্দ হচ্ছে!', anim: 'Wave', css: 'react-bounce' },
    { line: 'উম… একটু ঘুম পাচ্ছে… হুঁউ… আবার জেগে গেলাম!', anim: 'Idle', css: 'react-squish' },
    { line: 'চলো, একসাথে মাথা দোলাই! এদিকে… ওদিকে!', anim: 'Dance', css: 'react-wiggle' },
    { line: 'নাচের খেলা! তুমি কি আমার মতো নাচতে পারো? এক… দুই… তিন!', anim: 'Dance', css: 'react-wiggle' },
    { line: 'চোখ বন্ধ করো… এক… দুই… তিন! এই যে আমি! লুকোচুরি!', anim: 'Wave', css: 'react-peek' },
    { line: 'আমাকে নকল করো! আগে মাথা দোলাও… এবার হাত নাড়াও… বাহ!', anim: 'Yes', css: 'react-wiggle' },
    { line: 'হি হি হি! তোমার হাসি কোথায়? এবার আমরা দুজনেই হাসি—হা হা হা!', anim: 'Dance', css: 'react-squish' },
    { line: 'বেলুন ধরার খেলা! দেখো দেখো, কত বেলুন! ধরতে পারো?', anim: 'Jump', css: 'react-bounce', game: 'balloons' }
];
function scheduleIdlePlay() {
    clearTimeout(idlePlayTimer);
    if (!started || !idlePlayEnabled) return;
    const delay = IDLE_PLAY_MIN_MS + Math.random() * (IDLE_PLAY_MAX_MS - IDLE_PLAY_MIN_MS);
    idlePlayTimer = setTimeout(() => {
        if (!started || document.hidden || isSpeaking || Date.now() - lastUserActionAt < IDLE_PLAY_MIN_MS - 1000) {
            scheduleIdlePlay(); return;
        }
        const bitList = (Array.isArray(dialogues.idle_bits) && dialogues.idle_bits.length) ? dialogues.idle_bits : IDLE_BITS;
        const bit = pick(bitList);
        if (bit.game === 'balloons') startBalloonGame();
        showText(bit.line);
        pulseCharacter(bit.css, 1100);
        playAnim(bit.anim);
        playTouchChime();
        // অটো-দুষ্টুমি শুধু একবারে একটি ছোট বাক্য; এরপর আবার বিরতি।
        speak(bit.line, { anim: bit.anim, status: 'খেলছি! 😄' });
    }, delay);
}

let balloonGameTimer = null;
let balloonsCaught = 0;
function clearBalloonGame() {
    clearTimeout(balloonGameTimer);
    const layer = $('balloon-layer');
    if (layer) { layer.replaceChildren(); layer.hidden = true; }
}
function startBalloonGame() {
    clearBalloonGame();
    const layer = $('balloon-layer');
    if (!layer) return;
    balloonsCaught = 0;
    layer.hidden = false;
    const positions = [
        [8, 12], [68, 8], [37, 42], [12, 63], [72, 58], [48, 18]
    ];
    positions.forEach(([left, top], index) => {
        const balloon = document.createElement('button');
        balloon.type = 'button';
        balloon.className = 'balloon-target';
        balloon.textContent = '🎈';
        balloon.setAttribute('aria-label', `বেলুন ${index + 1} ধরো`);
        balloon.style.left = `${left}%`;
        balloon.style.top = `${top}%`;
        balloon.addEventListener('click', () => {
            if (balloon.disabled) return;
            balloon.disabled = true;
            balloon.textContent = '✨';
            balloon.style.transform = 'scale(0)';
            balloon.style.opacity = '0';
            balloonsCaught += 1;
            playTouchChime();
            pulseCharacter('react-heart', 700);
            if (balloonsCaught === positions.length) {
                addStar(3);
                burst();
                showText('ইয়েই! সব বেলুন ধরেছো! তুমি দারুণ খেলেছো! ⭐⭐⭐');
                clearBalloonGame();
            } else {
                showText(`বাহ! ${toBn(balloonsCaught)}টা বেলুন ধরেছো! আরও ${toBn(positions.length - balloonsCaught)}টা বাকি!`);
            }
        }, { once: true });
        layer.appendChild(balloon);
    });
    balloonGameTimer = setTimeout(() => {
        if (balloonsCaught < positions.length) {
            showText(`খুব ভালো চেষ্টা! তুমি ${toBn(balloonsCaught)}টা বেলুন ধরেছো। আবার খেলবে?`);
            clearBalloonGame();
        }
    }, 18000);
}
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
function onTouch(zone = 'belly', gesture = 'tap') {
    userActive();
    reactToCharacter(zone, gesture);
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
        userActive();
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
    lastUserActionAt = Date.now();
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
    scheduleIdlePlay();
}

function stopSession() {
    started = false;
    clearTimeout(idlePlayTimer);
    clearTimeout(peekabooTimer);
    clearBalloonGame();
    speakId += 1;
    clearSilence();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    isSpeaking = false;
    document.body.classList.remove('speaking');
    stopListening();
    $('controls').hidden = true;
    const btn = $('start-btn');
    btn.hidden = false;
    btn.innerText = '▶ আবার খেলি';
    setStatus('প্রস্তুত');
    showText(pick(lines('goodbye')));
    playAnim('Idle');
}

function burst() {
    for (let i = 0; i < 10; i++) {
        const s = document.createElement('span');
        s.className = 'burst'; s.textContent = ['⭐', '✨', '🎉'][i % 3];
        s.style.left = `${10 + Math.random() * 80}%`; s.style.animationDelay = `${i * 60}ms`;
        document.body.appendChild(s); setTimeout(() => s.remove(), 1900);
    }
}

// ---------- ইনিশ ----------
async function init() {
    try {
        const res = await fetch('data/dialogues.json');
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
        // Tap/long-press/swipe আলাদা; model-viewer-এর drag rotation অক্ষত থাকে।
        let down = null;
        robot.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId }; showTapRipple(e.clientX, e.clientY); });
        robot.addEventListener('pointerup', (e) => {
            if (!down || down.id !== e.pointerId) return;
            const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
            const startedAt = down.t; down = null;
            {
                const touch = classifyTouch(e.clientX, e.clientY, startedAt, Date.now(), moved);
                onTouch(touch.zone, touch.gesture);
            }
        });
        robot.addEventListener('pointercancel', () => { down = null; });
    }
    $('start-btn').addEventListener('click', startSession);
    $('stop-btn').addEventListener('click', stopSession);
    $('listen-btn').addEventListener('click', onListen);
    $('said-btn').addEventListener('click', onSaid);
    $('next-btn').addEventListener('click', onNext);
    const idleToggle = $('idle-play-toggle');
    if (idleToggle) {
        idlePlayEnabled = store.get('idlePlayEnabled', true);
        idleToggle.checked = idlePlayEnabled;
        idleToggle.addEventListener('change', () => {
            idlePlayEnabled = idleToggle.checked;
            store.set('idlePlayEnabled', idlePlayEnabled);
            if (idlePlayEnabled) scheduleIdlePlay(); else clearTimeout(idlePlayTimer);
        });
    }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

/* ---------- লক (এক চাপে লক, আবার চাপে আনলক) ---------- */
(function () {
    const K_LOCK = 'childLockOn';
    let locked = false, wake = null;
    const el = (id) => document.getElementById(id);
    function toast(t) { const m = el('lock-toast'); if (!m) return; m.textContent = t; m.classList.add('show'); setTimeout(() => m.classList.remove('show'), 2000); }
    async function fs() {
        try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) {}
        try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('portrait'); } catch (e) {}
    }
    async function awake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) {} }
    const onPop = () => { history.pushState({ lock: 1 }, ''); toast('🔒 লক চালু আছে'); };
    const onBefore = (e) => { e.preventDefault(); e.returnValue = ''; };
    const noCtx = (e) => e.preventDefault();
    function apply(on, byUser) {
        locked = on; document.body.classList.toggle('locked', on); store.set(K_LOCK, on);
        const b = el('lock-btn'); if (b) { b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'আনলক করো' : 'লক করো'); }
        if (on) {
            history.pushState({ lock: 1 }, ''); history.pushState({ lock: 1 }, '');
            window.addEventListener('popstate', onPop); window.addEventListener('beforeunload', onBefore); document.addEventListener('contextmenu', noCtx);
            if (byUser) fs(); awake();
        } else {
            window.removeEventListener('popstate', onPop); window.removeEventListener('beforeunload', onBefore); document.removeEventListener('contextmenu', noCtx);
            if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
            if (wake) { wake.release().catch(() => {}); wake = null; }
        }
    }
    function setup() {
        const b = el('lock-btn'); if (!b) return;
        b.addEventListener('click', () => { apply(!locked, true); toast(locked ? '🔒 লক হয়েছে' : '🔓 আনলক হয়েছে'); });
        document.addEventListener('pointerdown', () => { if (locked) { if (!document.fullscreenElement) fs(); awake(); } }, { passive: true });
        document.addEventListener('visibilitychange', () => { if (locked && !document.hidden) awake(); });
        if (store.get(K_LOCK, false)) apply(true, false);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();
