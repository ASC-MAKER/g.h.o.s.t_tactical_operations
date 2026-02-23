import os

with open('assets/css/style.css', 'rb') as f:
    content = f.read()

# Find the end of the previous correct css block
clean_text = b'    .tactical-nav .nav-container {\r\n        flex-wrap: wrap;\r\n    }\r\n}'
clean_text_2 = b'    .tactical-nav .nav-container {\n        flex-wrap: wrap;\n    }\n}'

index = content.find(clean_text)
if index != -1:
    content = content[:index + len(clean_text)]
else:
    index = content.find(clean_text_2)
    if index != -1:
        content = content[:index + len(clean_text_2)]

css_to_append = b"""

/* ========================================
   GLOBAL TOAST NOTIFICATIONS
   ======================================== */

.ghost-toast-container {
    position: fixed;
    bottom: 2rem;
    right: 2rem;
    z-index: 9999;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    pointer-events: none;
}

.ghost-toast {
    background: rgba(13, 13, 13, 0.95);
    border-left: 4px solid var(--color-cyan);
    color: #fff;
    padding: 1rem 1.5rem;
    font-family: var(--font-primary);
    font-size: 0.9rem;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    gap: 1rem;
    pointer-events: auto;
    animation: toast-slide-in 0.3s ease forwards;
    position: relative;
    overflow: hidden;
}

.ghost-toast.warning {
    border-color: var(--color-sand);
}

.ghost-toast.error {
    border-color: var(--color-red);
}

.ghost-toast-icon {
    font-size: 1.2rem;
}

.ghost-toast-message {
    font-weight: 500;
    letter-spacing: 0.5px;
}

.ghost-toast-close {
    background: transparent;
    border: none;
    color: var(--color-sand);
    cursor: pointer;
    font-size: 1rem;
    margin-left: 1rem;
    transition: var(--transition-tactical);
}

.ghost-toast-close:hover {
    color: #fff;
}

.ghost-toast-progress {
    position: absolute;
    bottom: 0;
    left: 0;
    height: 2px;
    background: var(--color-cyan);
    animation: toast-progress 5s linear forwards;
}

.ghost-toast.warning .ghost-toast-progress { background: var(--color-sand); }
.ghost-toast.error .ghost-toast-progress { background: var(--color-red); }

@keyframes toast-slide-in {
    from { transform: translateX(120%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
}

@keyframes toast-slide-out {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(120%); opacity: 0; }
}

@keyframes toast-progress {
    from { width: 100%; }
    to { width: 0%; }
}

@media (max-width: 768px) {
    .ghost-toast-container {
        bottom: 1rem;
        right: 1rem;
        left: 1rem;
    }
    .ghost-toast {
        width: 100%;
    }
}
"""

with open('assets/css/style.css', 'wb') as f:
    f.write(content + css_to_append)
