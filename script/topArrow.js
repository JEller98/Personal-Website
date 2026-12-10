//scroll arrow
const topScroll = document.getElementById("top-arrow");

//the "visible" class fades the arrow in; without it, CSS hides the arrow with visibility, which also keeps it out of the tab order and away from screen readers
function updateTopArrow() {
    topScroll.classList.toggle("visible", window.scrollY > 300);
}

window.addEventListener("scroll", updateTopArrow, { passive: true });

//a reload can restore the scroll position, so set the starting state without waiting for a scroll event
updateTopArrow();
