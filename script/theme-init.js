//applies the saved or OS theme before the page is first drawn, so dark-mode visitors never see a flash of the light theme
//CSP blocks inline scripts, so this lives in head of HTML w/o defer instead of being in nav.js
(function () {
    let savedTheme = null;

    try {
        savedTheme = localStorage.getItem("theme");
    } catch {
        //storage is blocked by the browser's privacy settings; fall back to the OS preference
    }

    if (savedTheme === "dark" || (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark-mode");
    }
})();
