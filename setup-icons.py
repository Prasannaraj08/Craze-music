#!/usr/bin/env python3
"""
Generate app icons in various sizes from a source image or create a default music icon.
Requires: pillow (PIL)
Install with: pip install pillow
"""

from PIL import Image, ImageDraw, ImageFont
import os
from pathlib import Path

# Source image path
SOURCE_IMAGE = "source-icon.png"  # Place your source icon here
OUTPUT_DIR = "public/icons"

# Icon sizes needed for different platforms
ICON_SIZES = {
    "web": [192, 512],  # Web manifest
    "android": [72, 96, 144, 192, 256, 512],  # Android resources
    "desktop": [256, 512],  # Windows/macOS desktop
    "favicon": [32, 64, 128],  # Favicon sizes
}

def create_music_icon(size):
    """Create a simple music note icon programmatically."""
    # Create a new image with transparent background
    img = Image.new('RGBA', (size, size), (26, 26, 26, 255))  # Dark background
    draw = ImageDraw.Draw(img)
    
    # Colors
    accent_color = (29, 185, 84, 255)  # Spotify green
    white = (255, 255, 255, 255)
    
    # Draw a simple music note
    center_x, center_y = size // 2, size // 2
    
    # Note head (oval)
    note_head_width = size // 3
    note_head_height = size // 4
    note_head_x = center_x - note_head_width // 2
    note_head_y = center_y - note_head_height // 2
    
    draw.ellipse([note_head_x, note_head_y, note_head_x + note_head_width, note_head_y + note_head_height], 
                fill=accent_color)
    
    # Note stem
    stem_width = size // 20
    stem_height = size // 2
    stem_x = note_head_x + note_head_width - stem_width // 2
    stem_y = note_head_y
    
    draw.rectangle([stem_x, stem_y - stem_height, stem_x + stem_width, stem_y], 
                  fill=white)
    
    # Note flag/beam
    flag_width = size // 8
    flag_height = size // 6
    flag_x = stem_x + stem_width
    flag_y = stem_y - stem_height
    
    draw.rectangle([flag_x, flag_y, flag_x + flag_width, flag_y + flag_height], 
                  fill=white)
    
    return img

def generate_icons():
    """Generate icons in all required sizes."""
    
    # Create output directory if it doesn't exist
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    try:
        # Check if source image exists
        if os.path.exists(SOURCE_IMAGE):
            # Use provided source image
            img = Image.open(SOURCE_IMAGE)
            print(f"Using source image: {img.size}")
            
            # Convert to RGBA for better compatibility
            if img.mode != 'RGBA':
                img = img.convert('RGBA')
        else:
            # Create default music icon
            print("No source image found. Creating default music icon...")
            img = create_music_icon(512)  # Create at high resolution
        
        # Generate web icons
        print("\nGenerating web icons...")
        for size in ICON_SIZES["web"]:
            icon = img.resize((size, size), Image.Resampling.LANCZOS)
            output_path = os.path.join(OUTPUT_DIR, f"icon-{size}x{size}.png")
            icon.save(output_path, "PNG")
            print(f"  ✓ Created {size}x{size} web icon")
        
        # Generate favicon
        print("\nGenerating favicon...")
        icon_32 = img.resize((32, 32), Image.Resampling.LANCZOS)
        favicon_path = os.path.join(OUTPUT_DIR, "favicon.png")
        icon_32.save(favicon_path, "PNG")
        print(f"  ✓ Created favicon")
        
        # Generate Android icons
        print("\nGenerating Android icons...")
        for size in ICON_SIZES["android"]:
            android_dir = f"android/app/src/main/res/mipmap-{get_android_density(size)}"
            os.makedirs(android_dir, exist_ok=True)
            icon = img.resize((size, size), Image.Resampling.LANCZOS)
            output_path = os.path.join(android_dir, "ic_launcher.png")
            icon.save(output_path, "PNG")
            print(f"  ✓ Created Android {size}x{size} icon")
        
        print("\n✓ All icons generated successfully!")
        return True
        
    except Exception as e:
        print(f"Error generating icons: {e}")
        return False

def get_android_density(size):
    """Map icon size to Android density folder."""
    density_map = {
        72: "hdpi",
        96: "xhdpi",
        144: "xxhdpi",
        192: "xxxhdpi",
        256: "xxxxhdpi",
        512: "xxxhdpi-v33",
    }
    return density_map.get(size, "xxxhdpi")

if __name__ == "__main__":
    success = generate_icons()
    exit(0 if success else 1)
