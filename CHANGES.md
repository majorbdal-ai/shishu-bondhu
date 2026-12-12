# পরিবর্তন (৫–৭ বছরের কথা-শেখা শিশুদের জন্য)

- খেলার ধরন বদলে **শব্দ-বলার অনুশীলন** করা হয়েছে: ২০টি সহজ শব্দ, ছবি, ভাঙা উচ্চারণ, ধীর (rate 0.7) কণ্ঠ।
- **নেতিবাচক প্রতিক্রিয়া নেই:** ঠিক/কাছাকাছি/চেষ্টা; ৩ চেষ্টার পর নরমভাবে পরের শব্দে, চেষ্টার জন্য স্টার।
- **কথা চেনা:** recognizer-এর ৫ বিকল্প ও Levenshtein সাদৃশ্য; ছোট শব্দে ("মা", "আম") ভুল মিল (আমার) এড়ানো।
- **বাটন বিকল্প:** 🔊 শোনো, ✅ বলেছি, ⏭ পরের, ⏸ থামো — মাইক না থাকলেও খেলা চলে, SpeechRecognition না থাকা ব্রাউজারেও।
- **ধৈর্য:** চুপ থাকলে ১২ সেকেন্ড পর আস্তে মনে করানো (সর্বোচ্চ ৩ বার), তারপর বিশ্রাম।
- **ছোঁয়া:** টেনে ঘোরালে আর কথা বলে ওঠে না।
- **UI:** বড় ছবি/শব্দ/বাটন (৮০px), স্ক্রল-যোগ্য পেজ, অভিভাবক নোট।
- আগের সংশোধনগুলো বহাল: ডুপ্লিকেট অডিও বাগ নেই, speech watchdog, বাংলা ভয়েস না থাকলে হিন্ট, `dialogues.json` ব্যাকআপ।


## 2026-12-09 — Animation and voice interaction update

- Added touch-zone heuristics for head, belly, hands, and feet, plus long-press and swipe reactions.
- Added short CSS shake, squish, bounce, spin, and wiggle effects with a repeated-touch dizzy reaction.
- Touch feedback uses a small WebAudio chime and no longer calls `speak()`, so it does not intentionally cancel the current prompt or stop microphone recognition.
- Model animations now prefer available animation names and request one repetition for non-idle animations, returning to Idle after completion (with a fallback timer).
- Added parent voice selector and preview for Bengali voices installed on the current device; selection is stored locally.
- Adjusted speech rate/pitch to a less exaggerated setting and made the main controls more visible.
- Blender hit reactions now have multiple recoil/recovery keyframes and child-friendly names (Flinch, Tickle, Dizzy, Hide, Ouch).
- Limitations: no Google Gemini TTS audio was generated; female/natural voice quality remains device-dependent. No custom GLB was generated or integrated. The model and model-viewer library still load from remote URLs.


## v2 — Playful buddy behaviors
- Added four child-friendly mini-games: dance, peekaboo, mimic-me and giggle.
- Added optional idle-time playful actions with a parent toggle; idle actions wait for a quiet period and do not intentionally interrupt active speech.
- Updated roadmap and public caption to remove unverified claims.
- Device/browser, voice quality and Blender export still require real-world verification.


## v3 — Original playful additions
- Added three original CSS character motion effects: happy, sleepy, and heart-bounce.
- Added a six-balloon tap mini-game with a short round timer and a three-star completion reward.
- No Talking Tom/Outfit7 source code, model, voice, texture, or other proprietary asset was copied.

## v7 — ইন্টারফেস সরলীকরণ ও প্রতিক্রিয়া
- মজার খেলার বাটন (নাচি, লুকোচুরি, আমাকে নকল করো, হাসির খেলা, বেলুন ধরো) সরানো হয়েছে।
- এই খেলাগুলো এখন `dialogues.json`-এর `idle_bits`-এ; রোবট নিজে থেকে বলে ও করে। অভিভাবকের টিকবক্স দিয়ে বন্ধ করা যায়।
- বেলুনের খেলা আগে কোনো বাটন ছাড়া চালু হতো না; এখন `idle_bits`-এর সংলাপ থেকে শুরু হয়।
- অভিভাবকের বাটন (শোনো, বলেছি, পরের, থামো) ছোট ও ঝাপসা; ছোঁয়া বা ফোকাস করলে স্পষ্ট হয়।
- খালি জায়গা ভরতে রোবটের দৃশ্যমান এলাকা বড় করা হয়েছে।
- রোবটে ট্যাপ করা জায়গায় ঢেউ ও ঝিলিকের অ্যানিমেশন যোগ হয়েছে (reduced-motion সেটিংয়ে বন্ধ থাকে)।
- README.md ও CHANGES.md বর্তমান সংস্করণ অনুযায়ী আপডেট।
- `__pycache__` ও প্রয়োজনহীন ফাইল জিপ থেকে বাদ।
- পুরনো বাগ ঠিক: বেলুনের খেলা শুরু না হওয়া; অব্যবহৃত playPeekaboo ফাংশন সরানো।

**পরীক্ষা বাকি:** Android Chrome-এ স্পর্শ, মাইক, বাংলা ভয়েস ও বড় রোবটের লেআউট বাস্তব ফোনে দেখতে হবে।

## v8 — বাটন ও লেআউট সংশোধন
- অভিভাবকের বাটনে আগের ওভাররাইড কাজ করেনি (স্থির `width/height`); এখন ৫২×৩৪px, আধা-স্বচ্ছ ও ঝাপসা।
- রোবটের স্থির উচ্চতা সরিয়ে স্ক্রিনের বাকি জায়গা নেওয়ানো হয়েছে; শব্দ-কার্ড ও সংলাপের বাক্স নিচে নেমেছে।
- অব্যবহৃত মিনি-গেম CSS সরানো। `V3_BUILD_REPORT.md` বর্তমান অবস্থা অনুযায়ী আপডেট।
- লেআউট কোনো ব্রাউজারে রেন্ডার করে দেখা হয়নি; আসল ফোনে পরীক্ষা বাকি।
