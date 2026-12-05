// Add background music functionality
const backgroundMusic = new Audio('sounds/background.mp3');
backgroundMusic.loop = true;
backgroundMusic.volume = 0.2;

function playBackgroundMusic() {
    backgroundMusic.play().catch(e => console.log("Music play blocked, user interaction required."));
}

// Add to startInteraction
// playBackgroundMusic();
