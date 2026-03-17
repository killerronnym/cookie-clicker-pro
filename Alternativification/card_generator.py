from PIL import Image, ImageDraw, ImageFont, ImageOps
import os
import requests
from io import BytesIO
import random

# Config paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ASSETS_DIR = os.path.join(BASE_DIR, "assets")

# Font prioritization
FONT_PATHS = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "C:\\Windows\\Fonts\\arialbd.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
]

def get_font(size):
    for p in FONT_PATHS:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def create_circular_mask(size):
    mask = Image.new('L', size, 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0) + size, fill=255)
    return mask

def draw_cookie(draw, x, y, radius):
    # Cookie body
    cookie_color = (194, 140, 71) # Brown
    draw.ellipse((x-radius, y-radius, x+radius, y+radius), fill=cookie_color)
    # Chocolate chips
    chip_color = (71, 45, 18) # Dark brown
    for _ in range(5):
        cx = x + random.randint(-radius//2, radius//2)
        cy = y + random.randint(-radius//2, radius//2)
        draw.ellipse((cx-2, cy-2, cx+2, cy+2), fill=chip_color)

def generate_pride_card(user_data, photo_ref=None, bot_token=None):
    """
    Generates an animated Pride Card GIF for a user.
    `photo_ref` can be a Telegram file_id (string) OR a web URL (starts with http).
    """
    width, height = 1000, 600
    frames = []
    num_frames = 10
    
    # Pre-calculate cookie positions for animation
    cookie_count = 25
    cookies = []
    for _ in range(cookie_count):
        cookies.append({
            'x': random.randint(0, width),
            'y': random.randint(-height, height),
            'speed': random.randint(15, 30),
            'radius': random.randint(10, 20)
        })

    # Fetch profile photo ONCE
    profile_img = None
    photo_size = (300, 300)
    
    if photo_ref:
        try:
            if photo_ref.startswith('http') or "avatar_" in photo_ref:
                # Local Path Optimization
                if "avatar_" in photo_ref:
                    filename = photo_ref.split('/')[-1].split('?')[0]
                    local_path = os.path.join(BASE_DIR, "uploads", filename)
                    local_path = os.path.normpath(local_path)
                    if os.path.exists(local_path):
                        profile_img = Image.open(local_path).convert("RGBA")
                
                if not profile_img and photo_ref.startswith('http'):
                    img_res = requests.get(photo_ref, timeout=5)
                    profile_img = Image.open(BytesIO(img_res.content)).convert("RGBA")
            elif bot_token:
                # Handle Telegram File ID
                file_url = f"https://api.telegram.org/bot{bot_token}/getFile?file_id={photo_ref}"
                res = requests.get(file_url).json()
                if res['ok']:
                    f_path = res['result']['file_path']
                    img_res = requests.get(f"https://api.telegram.org/file/bot{bot_token}/{f_path}", timeout=5)
                    profile_img = Image.open(BytesIO(img_res.content)).convert("RGBA")
        except Exception as e:
            print(f"Failed to fetch profile photo ({photo_ref}): {e}")

    if not profile_img:
        profile_img = Image.new('RGBA', photo_size, (60, 60, 80, 255))
        draw_p = ImageDraw.Draw(profile_img)
        draw_p.ellipse((50, 50, 250, 250), fill=(255, 215, 0))

    # Scale and Crop (Maintain Aspect Ratio)
    profile_img = ImageOps.fit(profile_img, photo_size, method=Image.Resampling.LANCZOS)
    mask = create_circular_mask(photo_size)
    profile_img.putalpha(mask)

    # Fonts
    font_title = get_font(50)
    font_name = get_font(42)
    font_stats = get_font(32)

    for i in range(num_frames):
        # Frame background
        frame = Image.new('RGB', (width, height), color=(10, 10, 18))
        draw = ImageDraw.Draw(frame)
        
        # 1. Background Gradient (Pseudo)
        for y in range(height):
            c = 10 + (y // 30)
            draw.line([(0, y), (width, y)], fill=(c, c, c + 10))

        # 2. Cookie Rain
        for c_data in cookies:
            current_y = (c_data['y'] + (i * c_data['speed'])) % height
            draw_cookie(draw, c_data['x'], current_y, c_data['radius'])

        # 3. Golden Ring & Profile Photo
        ring_color = (255, 215, 0) # Gold
        ring_x, ring_y = width//2, 200
        draw.ellipse((ring_x - 160, ring_y - 160, ring_x + 160, ring_y + 160), outline=ring_color, width=12)
        frame.paste(profile_img, (ring_x - 150, ring_y - 150), profile_img)

        # 4. Content Area
        name = user_data.get('firstName', 'Player')
        level = user_data.get('level', 1)
        cookies_val = user_data.get('score', 0)
        
        draw.rectangle([200, 380, 800, 580], fill=(0, 0, 0, 150))
        text_y = 420
        draw.text((width//2, text_y), f"{name}'s Cookie-Profil", fill=(255, 255, 255), anchor="mm", font=font_title)
        draw.text((width//2, text_y + 65), f"Level: {level}", fill=(255, 215, 0), anchor="mm", font=font_name)
        draw.text((width//2, text_y + 115), f"Gesamte Kekse: {int(cookies_val):,}", fill=(200, 200, 200), anchor="mm", font=font_stats)
        frames.append(frame)

    # Save as GIF
    out_bio = BytesIO()
    first_frame = frames[0]
    other_frames = frames[1:]
    first_frame.save(out_bio, format='GIF', save_all=True, append_images=other_frames, duration=100, loop=0)
    out_bio.seek(0)
    return out_bio

def generate_leaderboard_card(top_users, bot_token=None):
    """
    Generates an animated GIF for the Top 10 leaderboard.
    """
    count = len(top_users)
    width = 800
    # Dynamic height
    height = 450 + (count * 80) if count > 3 else 600
    
    frames = []
    num_frames = 10 # More frames for smoother anim
    
    # Pre-calculate cookie positions
    cookie_count = 25
    cookies = []
    for _ in range(cookie_count):
        cookies.append({
            'x': random.randint(0, width),
            'y': random.randint(-height, height),
            'speed': random.randint(15, 30),
            'radius': random.randint(8, 15)
        })

    # Fetch all profile photos
    user_images = []
    photo_size = (60, 60)
    mask = create_circular_mask(photo_size)
    
    for u in top_users:
        p_img = None
        photo_ref = u.get('photoUrl')
        if photo_ref:
            try:
                if photo_ref.startswith('http') or photo_ref.startswith('/bot-uploads'):
                    if "/bot-uploads/" in photo_ref and "avatar_" in photo_ref:
                        filename = photo_ref.split('/')[-1].split('?')[0]
                        local_path = os.path.join(ASSETS_DIR, "..", "uploads", filename)
                        local_path = os.path.normpath(local_path)
                        if os.path.exists(local_path):
                            p_img = Image.open(local_path).convert("RGBA")
                    
                    if not p_img:
                        img_res = requests.get(photo_ref, timeout=3)
                        p_img = Image.open(BytesIO(img_res.content)).convert("RGBA")
            except: pass
        
        if not p_img:
            p_img = Image.new('RGBA', photo_size, (60, 60, 80, 255))
            draw_p = ImageDraw.Draw(p_img)
            draw_p.ellipse((5, 5, 55, 55), fill=(255, 215, 0))
        
        p_img = ImageOps.fit(p_img, photo_size, method=Image.Resampling.LANCZOS)
        p_img.putalpha(mask)
        user_images.append(p_img)

    # Fonts
    font_title = get_font(60)
    font_header = get_font(30)
    font_row = get_font(34)
    font_small = get_font(24)

    for i in range(num_frames):
        frame = Image.new('RGB', (width, height), color=(10, 10, 18))
        draw = ImageDraw.Draw(frame)
        
        # Background gradient
        for y in range(height):
            c = 10 + (y // 50)
            draw.line([(0, y), (width, y)], fill=(c, c, c + 10))

        # Cookie Rain
        for c_data in cookies:
            current_y = (c_data['y'] + (i * c_data['speed'])) % height
            # Use alpha for smoother cookies
            draw.ellipse((c_data['x']-c_data['radius'], current_y-c_data['radius'], 
                          c_data['x']+c_data['radius'], current_y+c_data['radius']), 
                         fill=(210, 105, 30, 100))

        # Header
        title_text = f"TOP {count} KEKS-MEISTER" if count > 3 else "DIE TOP DREI"
        draw.text((width//2, 80), title_text, fill=(255, 215, 0), anchor="mm", font=font_title)
        draw.line([100, 130, 700, 130], fill=(255, 215, 0), width=3)
        
        # Table Headers
        draw.text((80, 180), "Rang", fill=(150, 150, 150), font=font_header)
        draw.text((150, 180), "Spieler", fill=(150, 150, 150), font=font_header)
        draw.text((600, 180), "Kekse", fill=(150, 150, 150), font=font_header)

        # Rows
        start_y = 240
        row_height = 80
        for idx, u in enumerate(top_users):
            y = start_y + (idx * row_height)
            
            # Highlight top 3
            text_color = (255, 255, 255)
            if idx == 0: text_color = (255, 215, 0) # Gold
            elif idx == 1: text_color = (192, 192, 192) # Silver
            elif idx == 2: text_color = (205, 127, 50) # Bronze

            # Rank
            draw.text((80, y + 30), f"#{idx+1}", fill=text_color, anchor="lm", font=font_row)
            
            # Avatar
            frame.paste(user_images[idx], (150, y), user_images[idx])
            
            # Name & Level
            name = u.get('firstName', 'Player')[:15]
            lvl = u.get('level', 1)
            draw.text((230, y + 15), name, fill=text_color, font=font_row)
            draw.text((230, y + 45), f"Level {lvl}", fill=(180, 180, 180), font=font_small)
            
            # Score
            score = int(u.get('score', 0))
            draw.text((width - 80, y + 30), f"{score:,}", fill=text_color, anchor="rm", font=font_row)
            
            # Row line
            draw.line([80, y + row_height - 10, width - 80, y + row_height - 10], fill=(255, 255, 255, 20), width=1)

        frames.append(frame)

    out_bio = BytesIO()
    first_frame = frames[0]
    other_frames = frames[1:]
    first_frame.save(out_bio, format='GIF', save_all=True, append_images=other_frames, duration=120, loop=0)
    out_bio.seek(0)
    return out_bio

if __name__ == "__main__":
    test_user = {'firstName': 'Ronny', 'level': 42, 'score': 1500000}
    card = generate_pride_card(test_user)
    with open("test_url_card.gif", "wb") as f:
        f.write(card.read())
    print("Test card generated.")
