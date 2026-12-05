let recognition;
let dialogues = {};
let selectedVoice = null;
let isSpeaking = false;

// Load voices and prioritize a sweet female Bengali voice
window.speechSynthesis.onvoiceschanged = () => {
    const voices = window.speechSynthesis.getVoices();
    selectedVoice = voices.find(v => v.lang.includes('bn') && (v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('girl') || v.name.toLowerCase().includes('mitra'))) || 
                    voices.find(v => v.lang.includes('bn')) || 
                    voices[0];
};

async function init() {
    try {
        const responseData = await fetch('dialogues.json');
        dialogues = await responseData.json();
    } catch (e) {
        console.error("Dialogue load error", e);
    }
}

// Update star display
function updateStars() {
    const stars = localStorage.getItem('stars') || 0;
    const starIndicator = document.getElementById('star-indicator');
    if (starIndicator) {
        starIndicator.innerText = `⭐ স্টার: ${stars}`;
    }
}

// Optimized speak function for more natural voice
function speak(text, isHit = false, overrideAnim = null) {
    if (isSpeaking) {
        window.speechSynthesis.cancel();
        isSpeaking = false;
    }
    isSpeaking = true;

    const box = document.getElementById('dialogue-box');
    const robot = document.getElementById('robot');
    const status = document.getElementById('status-indicator');

    status.innerText = isHit ? "ব্যথা পেয়েছে!" : "কথা বলছে...";
    
    // Improved animation logic: Use existing animations from RobotExpressive.glb
    // Available animations: 'Dance', 'Wave', 'Yes', 'No', 'ThumbsUp', 'LookAround'
    const hitAnims = ['No', 'LookAround', 'Wave', 'Yes', 'Dance'];
    const animations = ['Wave', 'Yes', 'ThumbsUp', 'LookAround', 'Dance'];
    
    let animationToPlay = overrideAnim;
    if (!animationToPlay) {
        animationToPlay = isHit ? hitAnims[Math.floor(Math.random() * hitAnims.length)] : animations[Math.floor(Math.random() * animations.length)];
    }
    
    // Reset animation to ensure new one plays
    robot.setAttribute('animation-name', '');
    setTimeout(() => {
        robot.setAttribute('animation-name', animationToPlay);
    }, 10);

    const utterance = new SpeechSynthesisUtterance(text);
    if (selectedVoice) utterance.voice = selectedVoice;
    
    utterance.lang = 'bn-BD';
    // Slightly more child-friendly pitch and rate - adjust rate for clarity
    utterance.pitch = isHit ? 1.0 : 1.1; 
    utterance.rate = isHit ? 0.6 : 0.7; // Reduced rate even more for maximum clarity

    utterance.onend = () => {
        isSpeaking = false;
        status.innerText = "শুনছে...";
        robot.setAttribute('animation-name', 'Dance');
        try { recognition.start(); } catch(e) {}
    };

    window.speechSynthesis.speak(utterance);
}

// Fuzzy logic for matching kid's fragmented speech
function findBestMatch(transcript) {
    const keys = Object.keys(dialogues);
    for (let key of keys) {
        if (!Array.isArray(dialogues[key])) continue;
        if (key.split('_').some(part => transcript.includes(part.toLowerCase()))) {
            return {
                key: key,
                response: dialogues[key][Math.floor(Math.random() * dialogues[key].length)]
            };
        }
    }
    return null;
}

function startInteraction() {
    const box = document.getElementById('dialogue-box');
    const status = document.getElementById('status-indicator');
    const btn = document.getElementById('start-btn');
    const robot = document.getElementById('robot');

    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        box.innerText = "দুঃখিত, এই ব্রাউজারে কথা বলা যাবে না। ক্রোম ব্যবহার করো।";
        return;
    }

    btn.style.display = 'none';
    playBackgroundMusic(); // Start background music
    updateStars(); // Initialize stars display
    speak("সুস্বাগতম বন্ধু! আমি তোমার বন্ধু। আমি শুনছি, কিছু বলো!");

    // Hit detection logic - Improved
    robot.onclick = () => {
        // Stop current speech/animation to prevent glitching
        if (isSpeaking) {
            window.speechSynthesis.cancel();
            isSpeaking = false;
        }

    const hitAnims = dialogues.hit_animations;
    const anim = hitAnims[Math.floor(Math.random() * hitAnims.length)];
    console.log("Triggering hit animation:", anim);
    // Directly set animation without complex resets
    robot.setAttribute('animation-name', anim);
        
    // Use the specific hit dialogue based on animation
    const response = dialogues.hit_dialogues[anim][Math.floor(Math.random() * dialogues.hit_dialogues[anim].length)];
    box.innerText = response;
    speak(response, true, anim);
    };

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.lang = 'bn-BD';
    recognition.continuous = true;
    recognition.interimResults = true; // Set to true for better sensitivity to short sounds

    recognition.onstart = () => {
        status.innerText = "শুনছে...";
        box.classList.add('listening');
    };

    recognition.onresult = (event) => {
        if (isSpeaking) return;

        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
        console.log("Child said:", transcript);
        box.innerText = `শুনেছি: "${transcript}"...`; // Visual feedback for what was heard
        
        // Use fuzzy logic
        const match = findBestMatch(transcript);
        let response = "";
        
        if (match) {
            const currentStars = parseInt(localStorage.getItem('stars') || 0) + 1;
            localStorage.setItem('stars', currentStars);
            updateStars();
            response = `${match.response} (তুমি ১টি স্টার পেয়েছো! ✨)`;
        } else {
            // Active Learning: If vague, pick a random word to teach from the database
            const categories = Object.keys(dialogues.word_database);
            const randomCat = categories[Math.floor(Math.random() * categories.length)];
            const randomWord = dialogues.word_database[randomCat][Math.floor(Math.random() * dialogues.word_database[randomCat].length)];
            const prompts = [
                `বাহ! দারুন শব্দ! চলো একটা নতুন শব্দ শিখি... ${randomWord}। এটা বলো তো!`,
                `তুমি খুব ভালো করছো! আরেকটি মজার শব্দ শিখি, ${randomWord}! পারবে বলতে?`,
                `সাবাস! এবার এই শব্দটি বলো তো, ${randomWord}?`,
                `দেখি তো এই শব্দটি বলতে পারো কি না: ${randomWord}। বলো তো দেখি!`,
                `মজার একটি শব্দ আছে আমার কাছে! শব্দটি হলো ${randomWord}, আমার সাথে সাথে বলো তো?`,
                `তুমি তো দারুণ শিখছো! চলো, ${randomWord} শব্দটা চেষ্টা করি।`,
                `আমাদের ছোট্ট বন্ধুর জন্য নতুন শব্দ: ${randomWord}। চলো তো বলি!`,
                `তুমি কি ${randomWord} বলতে পারো? চলো শুনি তোমার কণ্ঠে!`
            ];
            response = prompts[Math.floor(Math.random() * prompts.length)];
        }

        // Generate personalized combined response
        const interjections = ["আহা,", "ইশ,", "বাহ,", "ওহ,", "আচ্ছা,", "চলো,", "শোনো,"];
        const responseWithInterjection = Math.random() > 0.5 ? `${interjections[Math.floor(Math.random() * interjections.length)]} ${response}` : response;
        const combinedResponse = responseWithInterjection;

        box.innerText = combinedResponse;
        recognition.stop();
        speak(combinedResponse);
    };

    recognition.onend = () => {
        if (!isSpeaking) {
            try { recognition.start(); } catch(e) {}
        }
    };

    recognition.start();
}

window.onload = init;
document.getElementById('start-btn').onclick = startInteraction;
