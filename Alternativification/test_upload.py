import requests

url = "http://localhost:9009/broadcast"
data = {
    "message": "Test Message from Script",
    "is_test": "on"
}

# Create a dummy image file
dummy_image = b'GIF89a\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00!\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;'
files = {
    "image_file": ("test.gif", dummy_image, "image/gif")
}

print("Sending POST request to /broadcast...")
try:
    res = requests.post(url, data=data, files=files)
    print("Status Code:", res.status_code)
    print("Response JSON:", res.json())
except Exception as e:
    print("Error:", e)
