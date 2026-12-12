# Shishu Bondhu

A Bengali speech practice game for children aged 5–7 who are still learning to speak clearly. A robot friend speaks a word along with a picture, the child tries to speak, and the robot always offers encouragement.

## Rules of Play
- The robot speaks words (capital letters + picture + broken pronunciation, e.g., "Pa · khi"). Speech is spoken slowly.
- The child receives encouragement for any attempt. **"Wrong" is never said.**
- If correct, ⭐⭐ and a new word are given. If close, "Almost there!" is said. If tried 3 times on the same word, it gently moves to the next word, giving ⭐ for the effort.
- It does not rush if silent; after 12 seconds, it gently reminds, then goes to rest.
- When you touch the robot, it reacts with ripples and sparkles, with different reactions for head/belly/hand/feet. Pulling or long-pressing also triggers different reactions.
- If inactive for a while, the robot dances, plays peek-a-boo, asks to mimic gestures, plays laughing games, or starts a balloon-popping game. Parents can turn this off.
- 🎈 Catch Balloons: Catching six balloons earns 3 ⭐; if not finished in 18 seconds, an encouraging message is shown.

## For Parents
- Parent buttons (🔊 Listen, ✅ Said, ⏭ Next, ⏸ Stop) are small and faded, so the child doesn't press them easily. Parents can press them; they become clear when touched or focused.
- You can play even if the microphone doesn't work.
- If Bengali voice is missing: Install Bengali voice in phone Settings → Text-to-speech. There is a feature within the app to select and test Bengali voices.
- Voice recognition in Chrome may go to Google's servers; the app itself does not collect or send data.
- This is not a substitute for speech therapy. If you have concerns about the child's speech, consult a speech-language therapist or pediatrician.

## Live Demo
Check out the live game here: [https://majorbdal-ai.github.io/shishu-bondhu/](https://majorbdal-ai.github.io/shishu-bondhu/)

## Running Instructions
1. Upload **all files inside** (not the folder) to the GitHub repo root.
2. Settings → Pages → Branch `main`, folder `/ (root)` → Save.
3. Open the `https://` link in **Chrome** on Android/PC and grant microphone permissions.

Local testing: Run `python3 -m http.server 8000` and open `http://localhost:8000`.

**Note:** The robot's model (RobotExpressive.glb) and model-viewer library load from the internet, so the robot will not show offline, but the rest of the game will work.

## Changing Words and Dialogues
All text is in `dialogues.json`:
- `words`: List of words. To add a new word, write `{ "w": "word", "e": "😀", "p": ["broken","part"] }`. Keep the list in order from easy to difficult.
- `praise`, `close`, `attempt`, `skip`, `wait`, `touch`, `goodbye`: Encouragement and response sentences.
- `idle_bits`: What the robot says and does on its own (dancing, peek-a-boo, mimicking, laughing, balloons). If `game: "balloons"` is present, the balloon game starts with that dialogue.

## Files
| File | Function |
|---|---|
| `index.html`, `css/style.css` | Page, large robot and large-button/faded-button design, touch ripples |
| `scripts/app.js` | Game logic, speech recognition, stars, touch, balloon game |
| `data/dialogues.json` | Words and all dialogues |
| `scripts/blender_companion_character.py` | Blender script for creating custom characters (optional, run in Blender) |
| `scripts/main.py` | Separate terminal demo, not used in web app |
| `test_speech.html` | Page for testing speech recognition in the browser |

## Credits
The app's CSS and JavaScript were written for this project. The remote robot model and model-viewer library are subject to their own licenses.
