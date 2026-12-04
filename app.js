async function loadDialogues() {
    const response = await fetch('dialogues.json');
    return await response.json();
}

async function sendMessage() {
    const input = document.getElementById('user-input').value.toLowerCase();
    const dialogues = await loadDialogues();
    const box = document.getElementById('dialogue-box');

    if (input.includes("হ্যালো")) {
        box.innerText = dialogues.greetings[0];
    } else {
        box.innerText = "বাহ! দারুণ বলেছো!";
    }
}