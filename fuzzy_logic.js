// Advanced logic for fuzzy matching and sentence building
function getBestResponse(transcript, dialogues) {
    // 1. Fuzzy keyword matching
    const keywords = {
        'অভিবাদন': ['হ্যালো', 'ওহে', 'হাই', 'আসসালাম'],
        'কী_করছো': ['কী কর', 'কি কর', 'করছ', 'কী করো'],
        'খেলা': ['খেলা', 'খেলবো', 'খেলব', 'খেলো'],
        'বিদায়': ['বিদায়', 'টাটা', 'যাব', 'বাই']
    };

    let matchedCategory = 'default';
    for (const [category, words] of Object.entries(keywords)) {
        if (words.some(word => transcript.includes(word))) {
            matchedCategory = category;
            break;
        }
    }

    // 2. Build response: Acknowledge transcript + provide category response
    let baseResponse = "";
    if (matchedCategory !== 'default') {
        const options = dialogues[matchedCategory] || (dialogues.প্রশ্ন ? dialogues.প্রশ্ন[matchedCategory] : []);
        baseResponse = options[Math.floor(Math.random() * options.length)];
    } else {
        baseResponse = dialogues.default[Math.floor(Math.random() * dialogues.default.length)];
    }

    // Constructive feedback: Acknowledge what the child said + respond
    return `তুমি বলেছো "${transcript}". ${baseResponse}`;
}

// Update the recognition.onresult in app.js
recognition.onresult = (event) => {
    if (isSpeaking) return;

    const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
    console.log("Child said:", transcript);
    
    // Generate context-aware response
    const response = getBestResponse(transcript, dialogues);
    
    document.getElementById('dialogue-box').innerText = response;
    recognition.stop();
    speak(response);
};
