import sys

def patch_page():
    file_path = r'frontend\src\app\comms\room\[roomId]\page.tsx'
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    target = 'setInputValue(""); setSelectedTools([]); setIsPaletteOpen(false);'
    rep = 'setInputValue(""); setSelectedTools([]); setIsPaletteOpen(false); if (inputRef.current) inputRef.current.style.height = "auto";'
    
    if target in content:
        content = content.replace(target, rep)
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)
        print("Patched handleSend successfully!")
    else:
        print("Target not found in page.tsx!")

if __name__ == "__main__":
    patch_page()
