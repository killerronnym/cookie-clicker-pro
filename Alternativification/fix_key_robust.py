
import json
import re

# The raw string directly from the user's paste (with the \N fix applied)
pk_raw = r"-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDsE+JdvfgYoaZD\nna4lMu5YFYoLLwjfHejVm4HbBVkm4rlF3HBNt/DaZ+36OqKYzepyDD8WoR4B+/e3\n9igiWbf3XBI+M9p4Oj/UJtJPWMLwvqs5lQvDhoWUT9Y/LoAUmDW+2ca0guDfoVaK\nSlxE1UgxS7itcvnRnC+xl+qKlTjxo0N1fD9c4NzAJ6eOi2xTqY9orUxxBJgH+U8K\nr9hCeV4Y1zGqbps/GIi/BZhQQs+C1o2tB5Rj0OeimNzRKM3nF6nUByOxNjVrBZ06\njw6CfWZ8g6SJuYpxxOP+t3t8vrx8gLJXazz9Lrbt9B5+SWW58ks49Kwhlxef00Lp\na+5Z/J7PAgMBAAECggEADdou1qxOcfeOP3pxnPorlRyScIyOezUQk/QffwAF1qvI\nDkrchhrsdYxSoPOu1cODZbTFQOksTxZ/VxqJCVb1XfzXjzHQuGxGkYbDoWdGbQTr\nHCJcQdlTXjv/CM8MMekqgivaJn5lfonDf7LUTi+roETercLI2N1OyR9uYjpWUItU\nkA/Jqg0RwpmItZ1LknJ0d/v0KVKlSKnd4BxDBVps+audgdWySGljt43p6EhF0m/6\nh/00tgt56iSceLeUNFq2FViUhPqv/aPzUohnNgOOGoeVNgGetGiQJPcMqq1QtrWe\naaaFus++6btUXL7X5Za5JSQP+Y/cNUcGqh3qkKDOwBQKBgQD5Zm+dWnMstiGCB++d\nk+QK2Meawpq9CJpOrl6FejY94nK4Ilruuu06UVSXAnyzfNNV2wh3TDQEnkdmnXa7\nl/MYDqghBoKCplrJf2f8lejyX0flxEpVPn3WR8+RExXtJN9T0YUQb6EIsdGdxrIX\niw4lUFtEguLbqsfRqZG9B9h7uwKBgQDyUzHuWB+csF273gQ2WepnaGz1EPw0lPro\nqaoWZPmCZhW1hACgbShE0Aq2ZeTbxKceZGeEdfcX92bS0GavSewwClyF3/p/uDBn\np1UniDS3WHgtCmneORWv+u3MaEM6uF6flHSMQghp3LQGxY9xWxUUi/JZrQ3R/QjC\nsJRZrGwV/QKBgQDQq4ajz7QiKtlqZJ116PGaqbqIoF6732DMiFSJtbGAoeF+czBG\nIpyueLIgD3Kq8rwYT8WLm3TCkHQJRaK8XuyEqm6+AyZbjjjT8wfcbMmVUWdktZHE\nNR8wlLD1H1TvMDSzetCs6dmA3tcV/dOwoyZYzh0u+5w4U3IQ2KIZ2WCmVQKBgF9J\nC3c3O6b3SsRWtr1QefWTgFSVCzb55feaz4Diz6HQ1nR7pWtvwMfeLngudOFd4ID4\n5iOV50WLSOlYfSgsHy18xYj2259hI9d+WuOikWgO56J+V8bEF50NRHh9/wGWAc8q\nJvIH/RrzZ+7JvG/MauubY/6TJ74Mi2dS2+KvBAlZAoGAZlpI/dZ+SJXLSzLByrJf\nQVtHjE8lOvQ2d7wzsN38WYYhLFscKptnbLd8vrGGw7cXVpSsbX4Tn0SdswR/w0+h\nt+LFiQLu3jb7w5wELz88zzvrgbpTrqKvjZ1RyHnGFwFrshsQB8AZ123EvtkaJkMJ\n/MTSr9oqrV088tvzRVf022s=\n-----END PRIVATE KEY-----\n"

# Remove headers and extract only the base64 part
# We also remove \n sequences, capital \N sequences, and any literal newlines/spaces
b64_part = pk_raw.replace("-----BEGIN PRIVATE KEY-----", "").replace("-----END PRIVATE KEY-----", "")
b64_part = b64_part.replace(r"\n", "").replace(r"\N", "").replace("\n", "").replace(" ", "").strip()

# Reformat the base64 part into 64-character lines
lines = [b64_part[i:i+64] for i in range(0, len(b64_part), 64)]
final_pk = "-----BEGIN PRIVATE KEY-----\n" + "\n".join(lines) + "\n-----END PRIVATE KEY-----\n"

data = {
  "type": "service_account",
  "project_id": "studio-642018423-77ae9",
  "private_key_id": "569265654bb1d3fc8ef278f80cbefa1e9feeeecd",
  "private_key": final_pk,
  "client_email": "firebase-adminsdk-fbsvc@studio-642018423-77ae9.iam.gserviceaccount.com",
  "client_id": "115551470440021508864",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40studio-642018423-77ae9.iam.gserviceaccount.com",
  "universe_domain": "googleapis.com"
}

file_path = r'c:\Users\Ronny M PC\Documents\Cookie clicker Notification\serviceAccountKey.json'

with open(file_path, 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2)

print("✅ serviceAccountKey.json was successfully cleaned and reformatted.")
