import re
import os

files_to_modify = [
    'about.html',
    'operatives.html',
    'operations.html',
    'equipment.html',
    'protocols.html',
    'contact.html'
]

# We want to insert the greeting right inside the .*-hero-content div, before the <h1>
# e.g., <div class="about-hero-content">
#           <p id="hero-personal-greeting" class="hero-subtitle hero-greeting" style="font-size: 0.9rem; margin-bottom: 0.5rem; letter-spacing: 2px;">// CONECTANDO CON SERVIDORES DISCORD... //</p>
#           <h1>...</h1>

greeting_html = '\n            <p id="hero-personal-greeting" class="hero-subtitle hero-greeting" style="font-size: 0.9rem; margin-bottom: 0.5rem; letter-spacing: 2px; color: var(--color-cyan);">// CONECTANDO CON SERVIDORES DISCORD... //</p>'

for file in files_to_modify:
    if not os.path.exists(file):
        continue
        
    with open(file, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
        
    if 'hero-personal-greeting' not in content:
        # Find the hero-content div. Usually ends with `-hero-content">`
        # e.g. <div class="contact-hero-content">
        pattern = r'(class="[a-z-]+-hero-content">)'
        match = re.search(pattern, content)
        if match:
            # Replace the match with the match + greeting
            content = content[:match.end()] + greeting_html + content[match.end():]
            
            with open(file, 'w', encoding='utf-8') as f:
                f.write(content)
            print(f"Injected greeting into {file}")
        else:
            print(f"Could not find hero-content in {file}")
