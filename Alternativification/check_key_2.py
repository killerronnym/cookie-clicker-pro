import json

key_path = r'c:\Users\Ronny M PC\Documents\Cookie clicker Notification\serviceAccountKey.json'

with open(key_path, 'r', encoding='utf-8') as f:
    data = json.load(f)

pk = data['private_key']

pos = 1625
start = max(0, pos - 50)
end = min(len(pk), pos + 50)
print(f"Context around {pos}: ...{repr(pk[start:end])}...")
print(f"Char at {pos}: {repr(pk[pos])}")
