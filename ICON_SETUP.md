# App Icon Setup Guide

## Quick Setup Steps

### Option 1: Automatic Generation (Recommended)

1. **Save the source image**: Save the Craze Music logo image you provided as `source-icon.png` in the project root directory (same level as `package.json`)

2. **Install Pillow** (if not already installed):
   ```bash
   pip install pillow
   ```

3. **Run the icon generation script**:
   ```bash
   python setup-icons.py
   ```

This will automatically generate all required icon sizes for:
- Web (192x192, 512x512)
- Android (various densities)
- Favicon (32x32)

### Option 2: Manual Setup

If you prefer to create icons manually:

1. **Create these icon sizes** from your Craze Music logo:
   - `public/icons/icon-192x192.png`
   - `public/icons/icon-512x512.png`
   - `public/icons/favicon.png` (32x32)

2. **For Android**, place icons in:
   - `android/app/src/main/res/mipmap-hdpi/ic_launcher.png` (72x72)
   - `android/app/src/main/res/mipmap-xhdpi/ic_launcher.png` (96x96)
   - `android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png` (144x144)
   - `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png` (192x192)

### Configuration Updates

The following files have been automatically updated:
- ✅ `public/manifest.json` - Added favicon reference
- ✅ `index.html` - Added favicon link tag

## Icon Files Needed

| Purpose | Size | Location |
|---------|------|----------|
| Web Manifest | 192x192 | `public/icons/icon-192x192.png` |
| Web Manifest | 512x512 | `public/icons/icon-512x512.png` |
| Browser Tab | 32x32 | `public/icons/favicon.png` |
| Android HDPI | 72x72 | `android/app/src/main/res/mipmap-hdpi/ic_launcher.png` |
| Android XHDPI | 96x96 | `android/app/src/main/res/mipmap-xhdpi/ic_launcher.png` |
| Android XXHDPI | 144x144 | `android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png` |
| Android XXXHDPI | 192x192 | `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png` |

## Tools for Icon Creation

If you need to resize/create icons:
- **Online**: https://convertio.co/png-ico/ or https://icoconvert.com/
- **Desktop**: Photoshop, GIMP, or Affinity Photo
- **CLI**: ImageMagick (`convert source-icon.png -resize 192x192 icon-192x192.png`)
- **Python**: Using the provided `setup-icons.py` script

## Desktop App (Electron)

For the desktop build, update `desktop/main.js`:
```javascript
mainWindow = new BrowserWindow({
  webPreferences: {
    preload: path.join(__dirname, 'preload.js'),
  },
  icon: path.join(__dirname, '../public/icons/icon-512x512.png')
});
```

## Next Steps

1. Save the source image as `source-icon.png`
2. Run the setup script OR manually place icon files
3. Rebuild/restart your app
4. Test icon appears in:
   - Browser tabs
   - App stores (Android/iOS)
   - Desktop shortcuts
