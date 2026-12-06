# শিশুবন্ধু — টার্মিনাল ডেমো (ওয়েব অ্যাপ থেকে সম্পূর্ণ আলাদা; GitHub Pages-এ এটি চলে না)
# চালানো: python3 main.py

BRAIN = [
    (("hello", "hi", "হ্যালো", "হাই"), "কেমন আছো? আজ কী করলে?"),
    (("kemon", "কেমন"), "আমি ভালো আছি! তুমি কী করছো বলো?"),
    (("khelbo", "খেলবো", "খেলি", "খেলা"), "হ্যাঁ! চলো আমরা লুকোচুরি খেলি!"),
]
BYE_WORDS = ("bye", "বিদায়", "টাটা")


def reply(text):
    words = text.lower().replace("?", " ").replace("!", " ").replace("।", " ").split()
    if any(w in BYE_WORDS for w in words):
        return "টাটা! আবার কথা হবে কিন্তু!", True
    for keys, answer in BRAIN:
        if any(w in keys for w in words):
            return answer, False
    return "ইশ, আমি এটা ঠিক বুঝলাম না! তুমি কি অন্য কিছু বলবে?", False


def main():
    print("শিশুবন্ধু: হ্যালো সোনা! আমি তোমার বন্ধু। চলো কথা বলি! (বন্ধ করতে 'বিদায়' লেখো)")
    while True:
        try:
            text = input("তুমি: ").strip()
        except EOFError:
            break
        except KeyboardInterrupt:
            print("\nশিশুবন্ধু: ওহ! তুমি কি একটু বিরতি নিলে? আমি আছি, আবার বলো!")
            continue
        if not text:
            continue
        answer, bye = reply(text)
        print(f"শিশুবন্ধু: {answer}")
        if bye:
            break


if __name__ == "__main__":
    main()
