async function startInteraction() {
    const box = document.getElementById('dialogue-box');
    try {
        const responseData = await fetch('dialogues.json');
        const dialogues = await responseData.json();

        // Web Speech API: Listen to the child
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            box.innerText = "দুঃখিত, তোমার ব্রাউজার কথা শোনা সাপোর্ট করছে না।";
            return;
        }
        const recognition = new SpeechRecognition();
        recognition.lang = 'bn-BD';
        recognition.continuous = true;
        recognition.interimResults = false;

        recognition.onresult = (event) => {
            const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
            console.log("Child said:", transcript);
            
            // Logic to respond based on updated JSON keys
            let response = "দারুণ বলেছো!";
            if (transcript.includes("হ্যালো")) response = dialogues.অভিবাদন[0];
            else if (transcript.includes("কী করছো")) response = dialogues.প্রশ্ন.কী_করছো;
            else if (transcript.includes("খেলা")) response = dialogues.প্রশ্ন.খেলা_খেলা;
            else if (transcript.includes("বিদায়")) response = dialogues.বিদায়[0];
            
            box.innerText = response;
            speak(response);
        };

        recognition.onerror = (event) => {
            box.innerText = "আমি শুনতে পাচ্ছি না, আরেকবার বলবে?";
        };

        recognition.start();
        box.innerText = "আমি শুনছি, কথা বলো সোনা!";
    } catch (error) {
        console.error("Error loading dialogues:", error);
    }
}

function speak(text) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'bn-BD';
    utterance.pitch = 1.2; // Slightly higher pitch for child-friendly voice
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
}

// Start on click to bypass browser restrictions
document.getElementById('start-btn').onclick = startInteraction;
