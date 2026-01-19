// Smart Navigation Behavior
// Hides header on scroll down, shows on scroll up

document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.tactical-nav');
    let lastScrollY = window.scrollY;

    // Add transition style dynamically
    if (nav) {
        nav.style.transition = 'transform 0.4s cubic-bezier(0.165, 0.84, 0.44, 1)';
    }

    window.addEventListener('scroll', () => {
        const currentScrollY = window.scrollY;

        // Threshold to prevent jitter at top
        if (Math.abs(currentScrollY - lastScrollY) < 10) return;

        if (currentScrollY > lastScrollY && currentScrollY > 100) {
            // Scrolling DOWN -> Hide
            nav.style.transform = 'translateY(-100%)';
        } else {
            // Scrolling UP -> Show
            nav.style.transform = 'translateY(0)';
        }

        lastScrollY = currentScrollY;
    });
});
