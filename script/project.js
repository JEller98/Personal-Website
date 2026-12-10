//reading in modal data
let projects = {};

fetch("data/data.json")
.then(response => response.json()).then(data => {
    projects = data.projects;

    //attempting to force card init only after json loads
    initCards();
})
.catch(error => {
    console.error("JSON loading error: ", error);

    //notify the user that project data failed to load
    const grid = document.querySelector(".project-grid");
    if (grid) {
        grid.innerHTML = "<p>Projects failed to load. Please try refreshing the page.</p>";
    }

    //the cards are gone, so this hides the View More button
    updateProjectVisibility();
});

//"View More"/"View Less" buttons for project card grid
const moreBtn = document.getElementById("more-btn");
const projectGrid = document.querySelector(".project-grid");

let expanded = false;

//collapsed, the grid shows two rows of cards
function updateProjectVisibility() {
    const projectCards = [...projectGrid.querySelectorAll(".project-card")];

    //the grid is repeat(auto-fit, 300px), which the browser resolves to one track per column that fits, so counting tracks gives the column count without measuring any cards
    const columns = getComputedStyle(projectGrid).gridTemplateColumns.split(" ").length;
    const collapsedCount = columns * 2;
    const needsButton = projectCards.length > collapsedCount;
    const shouldHide = index => !expanded && index >= collapsedCount;

    //focus has to move off anything before it's hidden, or it drops back to the top of the page,
    //so everything that should show is shown first, then focus moves, then everything else is hidden
    if (needsButton) {
        moreBtn.style.display = "block";
    }

    projectCards.forEach((card, index) => {
        if (!shouldHide(index)) {
            card.classList.remove("hidden-project");
        }
    });

    const focusedIndex = projectCards.indexOf(document.activeElement);

    if (focusedIndex !== -1 && shouldHide(focusedIndex)) {
        //a narrower window is hiding the focused card; View More sits where it was
        moreBtn.focus();
    }
    else if (!needsButton && document.activeElement === moreBtn && projectCards.length) {
        //a wider window makes View More unnecessary; the last card sits just above it
        projectCards[projectCards.length - 1].focus();
    }

    projectCards.forEach((card, index) => {
        if (shouldHide(index)) {
            card.classList.add("hidden-project");
        }
    });

    if (!needsButton) {
        moreBtn.style.display = "none";
    }
}

moreBtn.addEventListener("click", () => {
    expanded = !expanded;

    moreBtn.textContent = expanded ? "View Less" : "View More";
    moreBtn.setAttribute("aria-expanded", expanded);

    updateProjectVisibility();
});

let resizeTimer;
window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(updateProjectVisibility, 150);
});

//wait until the page has loaded: hiding cards or the View More button any sooner changes the page's height while Firefox is still scrolling to a link like #links, and it stops short
window.addEventListener("load", () => {
    updateProjectVisibility();
});

//this function shows the modal window and locks window scrolling while the modal is open
const modal = document.getElementById("project-modal");
let lastFocused;
let focusTrapController = null;

//everything beside the modal at the top level of <body>: the skip link, header, main, footer, and back-to-top arrow
const pageRegions = [...document.body.children].filter(el => el !== modal && el.tagName !== "SCRIPT");

function openModal() {
    lastFocused = document.activeElement;

    modal.classList.add("active");

    //browsers remember how far the modal was scrolled when it last closed; reset scroll
    modal.querySelector(".modal-content").scrollTop = 0;

    modal.removeAttribute("aria-hidden");
    document.body.style.overflow = "hidden";

    //take the rest of the page out of reach of the keyboard and screen readers while the modal window is active
    pageRegions.forEach(el => el.inert = true);

    trapFocus();
}


function closeModal() {
    if (focusTrapController) {
        focusTrapController.abort();
        focusTrapController = null;
    }

    modal.classList.remove("active");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";

    //window is closing, restore the page
    pageRegions.forEach(el => el.inert = false);

    //a resize while the modal was open (rotating a phone, say) can hide the card that opened it; View More sits where that card was
    if (lastFocused && lastFocused.getClientRects().length) {
        lastFocused.focus();
    }
    else {
        moreBtn.focus();
    }
}

//populate a given project with its respective data from JSON file
const modalTitle = document.getElementById("modal-title");
const modalImage = document.getElementById("modal-img");
const modalDescription = document.getElementById("modal-description");
const modalToolsContainer = document.querySelector(".modal-tools");
const modalLinksContainer = document.querySelector(".modal-links");

function initCards() {
    const cards = document.querySelectorAll(".project-card");

    cards.forEach(card => {
        card.addEventListener("click", () => {
            const key = card.dataset.project;
            const data = projects[key];

            if (!data) {
                return;
            }

            modalTitle.textContent = data.title;

            //clear project image before loading new one
            modalImage.removeAttribute("src");
            modalImage.src = data.image;
            modalImage.alt = data.alt || data.title || "Project Image";
            modalDescription.textContent = data.description;

            //clear lingering tools
            modalToolsContainer.innerHTML = "";
            if (data.tools && data.tools.length) {
                const toolsHeader = document.createElement("h3");
                toolsHeader.textContent = "Tools Used";
                modalToolsContainer.appendChild(toolsHeader);

                const row = document.createElement("div");
                row.classList.add("modal-tools-row");

                data.tools.forEach(tool => {
                    const img = document.createElement("img");
                    img.src = tool.img;
                    img.alt = tool.alt;
                    img.title = tool.alt;

                    //optional, same as on links (e.g. "invertible" for all-black logos)
                    if (tool.class) {
                        img.classList.add(tool.class);
                    }

                    row.appendChild(img);

                    //optional dark-mode file for multi-color logos that a plain invert would recolor; CSS shows whichever copy matches the theme
                    if (tool.imgDark) {
                        img.classList.add("light-theme-only");

                        const darkImg = img.cloneNode();
                        darkImg.src = tool.imgDark;
                        darkImg.classList.replace("light-theme-only", "dark-theme-only");
                        row.appendChild(darkImg);
                    }
                });

                modalToolsContainer.appendChild(row);
            }

            //clear lingering links
            modalLinksContainer.innerHTML = "";

            //build links
            if (Array.isArray(data.links)) {
                data.links.forEach(linkObj => {
                    const anchorLink = document.createElement("a");
                    anchorLink.href = linkObj.href || "#";
                    anchorLink.target = "_blank";
                    anchorLink.rel = "noopener noreferrer";
                    anchorLink.classList.add("modal-link");

                    if (linkObj.img) {
                        const img = document.createElement("img");
                        img.src = linkObj.img;
                        img.alt = linkObj.alt || "";
                        img.title = linkObj.title || "";

                        //classList.add("") throws, so only add a class when the link has one
                        if (linkObj.class) {
                            img.classList.add(linkObj.class);
                        }

                        anchorLink.appendChild(img);
                    }
                    else if (linkObj.text) {
                        anchorLink.textContent = linkObj.text;
                    }

                    modalLinksContainer.appendChild(anchorLink);
                });
            }
            
            openModal();
        });
    });
}

//trap tab focus in modal window; focus is placed on project title by default
function trapFocus() {
    focusTrapController = new AbortController();

    document.addEventListener("keydown", e => {
        if (e.key !== "Tab") {
            return;
        }

        //only what Tab can actually land on; the title's tabindex="-1" lets code focus it, but Tab skips it
        const tabbable = [...modal.querySelectorAll("a[href], button:not([disabled])")]
            .filter(el => el.getClientRects().length);

        if (!tabbable.length) {
            return;
        }

        const first = tabbable[0];
        const last = tabbable[tabbable.length - 1];
        const current = document.activeElement;

        //if focus has left the modal (clicking its plain text drops focus to the page body), bring it back in
        if (!modal.contains(current)) {
            e.preventDefault();
            (e.shiftKey ? last : first).focus();
            return;
        }

        //wrap around at either end; this also covers starting on the title, which isn't in the list
        const hasNext = tabbable.some(el => current.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
        const hasPrevious = tabbable.some(el => current.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);

        if (e.shiftKey && !hasPrevious) {
            e.preventDefault();
            last.focus();
        }
        else if (!e.shiftKey && !hasNext) {
            e.preventDefault();
            first.focus();
        }
    }, { signal: focusTrapController.signal });

    modalTitle.focus();
}

//on very short screens (high zoom), a screenshot that arrives after the modal opens pushes the title below the bottom of the modal, so this brings the title back into view
modalImage.addEventListener("load", () => {
    if (document.activeElement === modalTitle) {
        modalTitle.scrollIntoView({ block: "nearest" });
    }
});

//close button listeners for modal window
const closeBtn = document.querySelector(".close-btn");

closeBtn.addEventListener("click", () => {
    closeModal();
});

modal.addEventListener("click", e => {
    if (e.target === modal) {
        closeModal();
    }
});

window.addEventListener("keydown", e => {
    if (e.key === "Escape" && modal.classList.contains("active")) {
        closeModal();
    }
});