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

function speak(text, isHit = false) {
    if (isSpeaking) {
        window.speechSynthesis.cancel();
        isSpeaking = false;
    }
    isSpeaking = true;

    const box = document.getElementById('dialogue-box');
    const robot = document.getElementById('robot');
    const status = document.getElementById('status-indicator');

    status.innerText = isHit ? "ব্যথা পেয়েছে!" : "কথা বলছে...";
    
    // Animation logic
    if (isHit) {
        robot.setAttribute('animation-name', 'Death'); // Sad/Hurt animation
    } else {
        const animations = ['Wave', 'Yes', 'ThumbsUp'];
        const randomAnim = animations[Math.floor(Math.random() * animations.length)];
        robot.setAttribute('animation-name', randomAnim);
    }

    const utterance = new SpeechSynthesisUtterance(text);
    if (selectedVoice) utterance.voice = selectedVoice;
    
    utterance.lang = 'bn-BD';
    utterance.pitch = isHit ? 1.1 : 1.4; // Deeper pitch when sad
    utterance.rate = isHit ? 0.8 : 0.85;

    utterance.onend = () => {
        isSpeaking = false;
        status.innerText = "শুনছে...";
        robot.setAttribute('animation-name', 'Dance');
        try { recognition.start(); } catch(e) {}
    };

    window.speechSynthesis.speak(utterance);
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
    speak("সুস্বাগতম বন্ধু! আমি তোমার বন্ধু। আমি শুনছি, কিছু বলো!");

    // Hit detection logic
    robot.onclick = () => {
        const hitResponses = dialogues.আঘাত;
        const response = hitResponses[Math.floor(Math.random() * hitResponses.length)];
        box.innerText = response;
        if (recognition) recognition.stop();
        speak(response, true);
    };

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.lang = 'bn-BD';
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onstart = () => {
        status.innerText = "শুনছে...";
        box.classList.add('listening');
    };

    recognition.onresult = (event) => {
        if (isSpeaking) return;

        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
        console.log("Child said:", transcript);
        
        let response = dialogues.default[Math.floor(Math.random() * dialogues.default.length)];

        // Logic processing
        if (transcript.includes("হ্যালো") || transcript.includes("ওহে")) {
            response = dialogues.অভিবাদন[Math.floor(Math.random() * dialogues.অভিবাদন.length)];
        } else if (transcript.includes("কেমন আছো") || transcript.includes("কি খবর")) {
            response = "আমি খুব ভালো আছি বন্ধু! তুমি কি আমার সাথে গল্প করবে?";
        } else if (transcript.includes("কী করছো")) {
            response = "আমি তোমার সাথে খেলার অপেক্ষায় আছি! তুমি কি আমার সাথে খেলবে?";
        } else if (transcript.includes("হ্যাঁ") || transcript.includes("চলো") || transcript.includes("হুম") || transcript.includes("খেলবো")) {
            response = dialogues.খেলা[Math.floor(Math.random() * dialogues.খেলা.length)];
        } else if (transcript.includes("না") || transcript.includes("এখন না") || transcript.includes("না খেলবো না")) {
            response = "আচ্ছা বন্ধু, তোমার যখন মন চাইবে তখনই আমরা খেলবো। এখন তুমি কী করতে চাও?";
        } else if (transcript.includes("বিদায়") || transcript.includes("টাটা")) {
            response = dialogues.বিদায়[Math.floor(Math.random() * dialogues.বিদায়.length)];
        }

        box.innerText = response;
        recognition.stop();
        speak(response);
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
