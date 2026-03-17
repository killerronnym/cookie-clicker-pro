import firebase_admin
from firebase_admin import credentials
import json

# Use the EXACT text from the user, but fix the \N typo
pk_raw = r"-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDsE+JdvfgYoaZD\nna4lMu5YFYoLLwjfHejVm4HbBVkm4rlF3HBNt/DaZ+36OqKYzepyDD8WoR4B+/e3\n9igiWbf3XBI+M9p4Oj/UJtJPWMLwvqs5lQvDhoWUT9Y/LoAUmDW+2ca0guDfoVaK\nSlxE1UgxS7itcvnRnC+xl+qKlTjxo0N1fD9c4NzAJ6eOi2xTqY9orUxxBJgH+U8K\nr9hCeV4Y1zGqbps/GIi/BZhQQs+C1o2tB5Rj0OeimNzRKM3nF6nUByOxNjVrBZ06\njw6CfWZ8g6SJuYpxxOP+t3t8vrx8gLJXazz9Lrbt9B5+SWW58ks49Kwhlxef00Lp\na+5Z/J7PAgMBAAECggEADdou1qxOcfeOP3pxnPorlRyScIyOezUQk/QffwAF1qvI\nDkrchhrsdYxSoPOu1cODZbTFQOksTxZ/VxqJCVb1XfzXjzHQuGxGkYbDoWdGbQTr\nHCJcQdlTXjv/CM8MMekqgivaJn5lfonDf7LUTi+roETercLI2N1OyR9uYjpWUItU\nkA/Jqg0RwpmItZ1LknJ0d/v0KVKlSKnd4BxDBVps+audgdWySGljt43p6EhF0m/6\nh/00tgt56iSceLeUNFq2FViUhPqv/aPzUohnNgOOGoeVNgGetGiQJPcMqq1QtrWe\naaaFus++6btUXL7X5Za5JSQP+Y/cNUcGqh3qkKDOwBQKBgQD5Zm+dWnMstiGCB++d\nk+QK2Meawpq9CJpOrl6FejY94nK4Ilruuu06UVSXAnyzfNNV2wh3TDQEnkdmnXa7\nl/MYDqghBoKCplrJf2f8lejyX0flxEpVPn3WR8+RExXtJN9T0YUQb6EIsdGdxrIX\niw4lUFtEguLbqsfRqZG9B9h7uwKBgQDyUzHuWB+csF273gQ2WepnaGz1EPw0lPro\nqaoWZPmCZhW1hACgbShE0Aq2ZeTbxKceZGeEdfcX92bS0GavSewwClyF3/p/uDBn\np1UniDS3WHgtCmneORWv+u3MaEM6uF6flHSMQghp3LQGxY9xWxUUi/JZrQ3R/QjC\nsJRZrGwV/QKBgQDQq4ajz7QiKtlqZJ116PGaqbqIoF6732DMiFSJtbGAoeF+czBG\nIpyueLIgD3Kq8rwYT8WLm3TCkHQJRaK8XuyEqm6+AyZbjjjT8wfcbMmVUWdktZHE\nNR8wlLD1H1TvMDSzetCs6dmA3tcV/dOwoyZYzh0u+5w4U3IQ2KIZ2WCmVQKBgF9J\nC3c3O6b3SsRWtr1QefWTgFSVCzb55feaz4Diz6HQ1nR7pWtvwMfeLngudOFd4ID4\n5iOV50WLSOlYfSgsHy18xYj2259hI9d+WuOikWgO56J+V8bEF50NRHh9/wGWAc8q\nJvIH/RrzZ+7JvG/MauubY/6TJ74Mi2dS2+KvBAlZAoGAZlpI/dZ+SJXLSzLByrJf\nQVtHjE8lOvQ2d7wzsN38WYYhLFscKptnbLd8vrGGw7cXVpSsbX4Tn0SdswR/w0+h\nt+LFiQLu3jb7w5wELz88zzvrgbpTrqKvjZ1RyHnGFwFrshsQB8AZ123EvtkaJkMJ\n/MTSr9oqrV088tvzRVf022s=\n-----END PRIVATE KEY-----\n"

# In a dictionary passed to credentials.Certificate, \n must be actual newline characters
pk = pk_raw.replace(r"\n", "\n").replace(r"\N", "\n")

cert_dict = {
  "type": "service_account",
  "project_id": "studio-642018423-77ae9",
  "private_key_id": "569265654bb1d3fc8ef278f80cbefa1e9feeeecd",
  "private_key": pk,
  "client_email": "firebase-adminsdk-fbsvc@studio-642018423-77ae9.iam.gserviceaccount.com",
  "token_uri": "https://oauth2.googleapis.com/token"
}

try:
    cred = credentials.Certificate(cert_dict)
    firebase_admin.initialize_app(cred)
    print("✅ SUCCESS: Firebase Admin SDK initialized with dictionary.")
except Exception as e:
    print(f"❌ FAILED: {e}")
