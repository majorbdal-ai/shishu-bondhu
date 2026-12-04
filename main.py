import time
import sys

def shishu_bondhu():
    # Robust conversation loop with error handling
    print("শিশুবন্ধু: হ্যালো সোনা! আমি তোমার বন্ধু। চলো কথা বলি!")
    
    brain = {
        "hello": "কেমন আছো তুমি? আজ কী করলে?",
        "kemon": "আমি ভালো আছি! তুমি কী করছো বলো?",
        "khelbo": "হ্যাঁ! চলো আমরা লুকাচুরি খেলি!",
        "bye": "টাটা! আবার কথা হবে কিন্তু!"
    }

    while True:
        try:
            # Automatic response logic
            user_input = input("তুমি: ").lower().strip()
            
            if user_input in brain:
                print(f"শিশুবন্ধু: {brain[user_input]}")
                if user_input == "bye":
                    break
            else:
                print("শিশুবন্ধু: ইশ, আমি এটা ঠিক বুঝলাম না! তুমি কি অন্য কিছু বলবে?")
                
        except (EOFError, KeyboardInterrupt):
            # Keep running even if input fails (auto-restart behavior)
            print("\nশিশুবন্ধু: ওহ! তুমি কি একটু বিরতি নিলে? আমি আছি, আবার বলো!")
            continue
        except Exception as e:
            print(f"শিশুবন্ধু (System Error): {e}. কিন্তু আমি থেমে থাকব না, তুমি আবার বলো!")
            continue

if __name__ == "__main__":
    # Self-calling loop to ensure continuous availability
    while True:
        try:
            shishu_bondhu()
            break # Exit loop if shishu_bondhu returns naturally
        except Exception:
            print("শিশুবন্ধু: সিস্টেম পুনরায় চালু হচ্ছে...")
            time.sleep(1) # Small delay before restart
