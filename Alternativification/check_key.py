import json

key_path = r'c:\Users\Ronny M PC\Documents\Cookie clicker Notification\serviceAccountKey.json'

with open(key_path, 'r', encoding='utf-8') as f:
    data = json.load(f)

pk = data['private_key']

print(f"Total length: {len(pk)}")
backslashes = [i for i, char in enumerate(pk) if char == '\\']
print(f"Backslashes found at positions: {backslashes}")

# Print context around each backslash
for pos in backslashes:
    start = max(0, pos - 10)
    end = min(len(pk), pos + 10)
    print(f"Pos {pos}: ...{pk[start:pos]} >>>{pk[pos]}<<< {pk[pos+1:end]}...")

if not backslashes:
    print("✅ No backslashes found in the parsed private_key string.")
else:
    print("❌ Backslashes found! This is not allowed in a PEM key string.")
