let recognition;
let dialogues = {};
let selectedVoice = null;

// Load voices when they are ready
window.speechSynthesis.onvoiceschanged = () => {
    const voices = window.speechSynthesis.getVoices();
    // Prioritize Bengali Female voice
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

function speak(text) {
    const box = document.getElementById('dialogue-box');
    const robot = document.getElementById('robot');
    const status = document.getElementById('status-indicator');

    status.innerText = "কথা বলছে...";
    // Give some random "listening/speaking" animations
    const animations = ['Wave', 'Yes', 'ThumbsUp'];
    const randomAnim = animations[Math.floor(Math.random() * animations.length)];
    robot.setAttribute('animation-name', randomAnim);

    const utterance = new SpeechSynthesisUtterance(text);
    if (selectedVoice) utterance.voice = selectedVoice;
    
    utterance.lang = 'bn-BD';
    utterance.pitch = 1.4; // Sweet child-like/female pitch
    utterance.rate = 0.85; // Slightly slower to be clear and emotional

    utterance.onend = () => {
        status.innerText = "শুনছে...";
        robot.setAttribute('animation-name', 'Dance');
    };

    window.speechSynthesis.speak(utterance);
}

function startInteraction() {
    const box = document.getElementById('dialogue-box');
    const status = document.getElementById('status-indicator');
    const btn = document.getElementById('start-btn');

    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        box.innerText = "দুঃখিত, এই ব্রাউজারে কথা বলা যাবে না। ক্রোম ব্যবহার করো।";
        return;
    }

    btn.style.display = 'none';
    speak("সুস্বাগতম সোনা! আমি তোমার বন্ধু। আমি শুনছি, কিছু বলো!");

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.lang = 'bn-BD';
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onstart = () => {
        status.innerText = "শুনছে...";
    };

    recognition.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
        console.log("Child said:", transcript);
        
        let response = "বাহ! দারুণ বলেছো! আমি শুনছি সোনা।";

        // Improved Matching Logic
        if (transcript.includes("হ্যালো") || transcript.includes("ওহে")) {
            response = dialogues.অভিবাদন[Math.floor(Math.random() * dialogues.অভিবাদন.length)];
        } else if (transcript.includes("কেমন আছো") || transcript.includes("কি খবর")) {
            response = dialogues.প্রশ্ন.কী_করছো;
        } else if (transcript.includes("খেলবো") || transcript.includes("খেলা")) {
            response = dialogues.প্রশ্ন.খেলা_খেলা;
        } else if (transcript.includes("বিদায়") || transcript.includes("টাটা")) {
            response = dialogues.বিদায়[Math.floor(Math.random() * dialogues.বিদায়.length)];
        }

        box.innerText = response;
        speak(response);
    };

    recognition.onerror = (event) => {
        console.warn("Speech recognition error", event.error);
        if (event.error === 'not-allowed') {
            box.innerText = "দয়া করে মাইক্রোফোন ব্যবহারের অনুমতি দাও সোনা!";
        }
    };

    recognition.onend = () => {
        recognition.start(); // Keep listening forever
    };

    recognition.start();
}

window.onload = init;
document.getElementById('start-btn').onclick = startInteraction;