//navbar
const navContainer = document.querySelector(".nav-links");
const navLinks = document.querySelectorAll(".nav-links a");

const navTargets = [...document.querySelectorAll("main > section, #links")];
const introSection = document.getElementById("intro");
const contactLinks = document.getElementById("links");

//just under the sticky header (nav links land sections at 80px; see scroll-margin-top in base.css)
const READING_LINE = 84;

function setActiveLink(id) {
    navLinks.forEach(link => {
        link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
    });
}

//true when the page sits where a link to the target takes it: the target's top 80px under the header, or the end of the page if it can't scroll that far
function isWhereLinkLands(target) {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const spot = Math.min(Math.max(window.scrollY + target.getBoundingClientRect().top - margin, 0), maxScroll);

    return Math.abs(spot - window.scrollY) < 2;
}

function findCurrentSection() {
    const viewHeight = window.innerHeight;
    const maxScroll = document.documentElement.scrollHeight - viewHeight;

    //a link you followed (a nav link, a shared link like jaredeller.dev/#cards, or the back button) stays lit while the page is still where it took you.
    //on a tall screen, several links end at the very bottom of the page, and this keeps the one you clicked
    const linked = navTargets.find(target => `#${target.id}` === window.location.hash);

    if (linked && isWhereLinkLands(linked)) {
        return linked;
    }

    //the contact links are in the footer, which can't scroll up to the header, so Contact is lit at the very bottom of the page
    if (maxScroll > 0 && window.scrollY >= maxScroll - 1) {
        return contactLinks;
    }

    //otherwise it's the last section whose top has scrolled up past the reading line.
    //the line moves down the window as the page scrolls, slowly at first (squared), so the sections near the end that can't scroll up to the header still get a turn
    const progress = maxScroll > 0 ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1) : 0;
    const line = READING_LINE + (viewHeight - READING_LINE) * progress ** 2;

    let current = introSection;

    navTargets.forEach(target => {
        if (target !== contactLinks && target.getBoundingClientRect().top <= line) {
            current = target;
        }
    });

    //the intro is short, so on a phone About fills most of the screen long before its top reaches the line; About takes over once the middle of the intro has passed the line
    if (current === introSection) {
        const intro = introSection.getBoundingClientRect();

        if ((intro.top + intro.bottom) / 2 < line) {
            current = document.getElementById("about");
        }
    }

    return current;
}

function updateActiveLink() {
    setActiveLink(findCurrentSection().id);
}

//scrolling, resizing, the page changing height (View More opening up the project grid) and a new #section in the address bar can each change the current section
window.addEventListener("scroll", updateActiveLink, { passive: true });
window.addEventListener("resize", updateActiveLink);
window.addEventListener("hashchange", updateActiveLink);
new ResizeObserver(updateActiveLink).observe(document.body);

updateActiveLink();

//hamburger menu for touchscreens
const navHeader = document.querySelector(".nav-header");
const navToggle = document.querySelector(".nav-toggle");
let navFocusTrapController = null;

function trapNavFocus() {
    navFocusTrapController = new AbortController();
    const signal = navFocusTrapController.signal;

    const focusable = Array.from(navHeader.querySelectorAll("a[href], button"));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    navHeader.addEventListener("keydown", e => {
        if (e.key !== "Tab") return;

        if (e.shiftKey) {
            if (document.activeElement === first) {
                e.preventDefault();
                last.focus();
            }
        } else {
            if (document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    }, { signal });

    document.addEventListener("keydown", e => {
        if (e.key === "Escape") {
            closeNav();
            navToggle.focus();
        }
    }, { signal });
}

function releaseNavFocus() {
    if (navFocusTrapController) {
        navFocusTrapController.abort();
        navFocusTrapController = null;
    }
}

function closeNav() {
    releaseNavFocus();
    navContainer.classList.remove("open");
    navToggle.classList.remove("active");
    navToggle.setAttribute("aria-expanded", "false");
}

navToggle.addEventListener("click", () => {
    const isOpen = navContainer.classList.contains("open");

    if (isOpen) {
        closeNav();
    } else {
        navContainer.classList.add("open");
        navToggle.classList.add("active");
        navToggle.setAttribute("aria-expanded", "true");
        trapNavFocus();
    }
});

navLinks.forEach(link => {
    link.addEventListener("click", () => {
        closeNav();
    });
});

document.addEventListener("click", e => {
    if (!e.target.closest(".nav-header") && navContainer.classList.contains("open")) {
        closeNav();
    }
});

//must match the hamburger media query in alternative.css; if the window grows past it with the menu open (resizing, zooming out), close the menu so its focus trap goes with it
const hamburgerQuery = window.matchMedia("(max-width: 1200px), (hover: none) and (pointer: coarse)");

hamburgerQuery.addEventListener("change", e => {
    if (!e.matches && navContainer.classList.contains("open")) {
        closeNav();
    }
});

//light/dark mode; theme-init.js has already applied the starting theme
const toggle = document.getElementById("theme-toggle");
const icon = document.getElementById("theme-icon");
const root = document.documentElement;

//browser privacy settings can block storage, so reading or saving the theme must never throw
function readSavedTheme() {
    try {
        return localStorage.getItem("theme");
    } catch {
        return null;
    }
}

function saveTheme(theme) {
    try {
        localStorage.setItem("theme", theme);
    } catch {
        //the toggle still works; the choice just won't be remembered
    }
}

function updateIcon() {
    if (root.classList.contains("dark-mode")) {
        icon.src = "img/other/sun.svg";
        icon.alt = "A sun icon";
        toggle.setAttribute("aria-pressed", "true");
    }
    else {
        icon.src = "img/other/moon.svg";
        icon.alt = "A moon icon";
        toggle.setAttribute("aria-pressed", "false");
    }
}

toggle.addEventListener("click", () => {
    root.classList.toggle("dark-mode");
    saveTheme(root.classList.contains("dark-mode") ? "dark" : "light");
    updateIcon();
});

//follow OS theme changes while the page is open, unless the visitor has picked a theme on this site
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
    if (readSavedTheme()) {
        return;
    }

    root.classList.toggle("dark-mode", e.matches);
    updateIcon();
});

updateIcon();