let recognition;
let dialogues = {};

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
    robot.setAttribute('animation-name', 'Wave');

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'bn-BD';
    utterance.pitch = 1.3;
    utterance.rate = 0.9;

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

    btn.style.display = 'none'; // Hide button after start
    speak("সুস্বাগতম সোনা! আমি তোমার বন্ধু। আমি শুনছি, কিছু বলো!");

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
        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
        console.log("Input:", transcript);
        
        let response = dialogues.default ? dialogues.default[0] : "বাহ! দারুণ বলেছো!";

        if (transcript.includes("হ্যালো") || transcript.includes("ওহে")) {
            response = dialogues.অভিবাদন[Math.floor(Math.random() * dialogues.অভিবাদন.length)];
        } else if (transcript.includes("কেমন আছো") || transcript.includes("কি খবর")) {
            response = dialogues.কী_করছো[0];
        } else if (transcript.includes("খেলবো") || transcript.includes("খেলা")) {
            response = dialogues.খেলা[0];
        } else if (transcript.includes("বিদায়") || transcript.includes("টাটা")) {
            response = dialogues.বিদায়[0];
        }

        box.innerText = response;
        speak(response);
    };

    recognition.onerror = (event) => {
        console.error("Speech error", event.error);
        if (event.error === 'no-speech') {
            status.innerText = "আবার বলো সোনা...";
        }
    };

    recognition.onend = () => {
        recognition.start(); // Auto-restart listening
    };

    recognition.start();
}

window.onload = init;
document.getElementById('start-btn').onclick = startInteraction;
