import os
from dotenv import load_dotenv
from groq import Groq

# Load dotenv
load_dotenv()

key = os.getenv("GROQ_API_KEY")
print(f"Loaded key: {key}")
print(f"Key length: {len(key) if key else 0}")
print(f"Starts with: {key[:10] if key else ''}")
print(f"Ends with: {key[-10:] if key else ''}")

try:
    client = Groq(api_key=key)
    chat_completion = client.chat.completions.create(
        messages=[
            {
                "role": "user",
                "content": "Hello",
            }
        ],
        model="llama-3.3-70b-versatile",
    )
    print("Success!")
    print(chat_completion.choices[0].message.content)
except Exception as e:
    print(f"Error occurred: {type(e).__name__}: {e}")
