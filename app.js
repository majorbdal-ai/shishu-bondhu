async function startInteraction() {
    const box = document.getElementById('dialogue-box');
    const dialogues = await (await fetch('dialogues.json')).json();

    // Web Speech API: Listen to the child
    const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    recognition.lang = 'bn-BD';
    recognition.continuous = true;

    recognition.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        console.log("Child said:", transcript);
        
        // Simple logic to respond
        let response = dialogues.default[0];
        if (transcript.includes("হ্যালো")) response = dialogues.greetings[0];
        
        box.innerText = response;
        speak(response);
    };

    recognition.start();
}

function speak(text) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'bn-BD';
    window.speechSynthesis.speak(utterance);
}

// Start on click to bypass browser restrictions
document.getElementById('character').onclick = startInteraction;
