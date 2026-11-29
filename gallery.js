
const gallery = document.getElementById("photo-gallery");
const search = document.getElementById("photo-search");
const count = document.getElementById("photo-count");
const sort = document.getElementById("photo-sort");

let allPhotos = [];
let visiblePhotos = [];
let browsingPhotos = [];
let currentIndex = 0;
let activeTag = null;

const sentinel = document.getElementById("gallery-sentinel");
const BATCH_SIZE = 60;
let renderedCount = 0;

// load potos
fetch("photos.json")
    .then(response => {
        if (!response.ok) {
            throw new Error("Could not load catalog");
        }
        return response.json();
    })
    .then(photos => {
        allPhotos = photos;
        searchPhotos();
    })
    .catch(error => {
        console.error(error);
        gallery.textContent = "Something bad happened. I don't know why.";
    });

// display

function displayPhotos(photos) {

    observer.unobserve(sentinel);

    visiblePhotos = photos;
    renderedCount = 0;

    gallery.replaceChildren();

    if (photos.length === 0) {

        gallery.textContent = "nothing at all!";
        count.textContent = "0 photographs found";
        sentinel.hidden = true;

        return;
    }

    // search?
    const isSearching =
        search.value.trim() !== "" ||
        activeTag !== null;

    if (isSearching) {

        // display every matching photograph
        appendPhotos(photos.length);

    } else {

        // display  first batch
        appendPhotos(BATCH_SIZE);
    }
}


function appendPhotos(amount) {

    const batch = visiblePhotos.slice(
        renderedCount,
        renderedCount + amount
    );

    for (const photo of batch) {

        const img = document.createElement("img");

        img.src = "thumbnails/" +
            encodeURIComponent(photo.filename);

        img.alt = [
            ...photo.people,
            ...photo.location,
            ...photo.things
        ].join(", ") || "Archive photograph";

        img.loading = "lazy";
        img.decoding = "async";

        img.addEventListener("click", () => {

            browsingPhotos = visiblePhotos;

            openPhoto(photo);
        });

        gallery.appendChild(img);
    }

    renderedCount += batch.length;

    count.textContent =
        visiblePhotos.length + " pics here";

    if (renderedCount < visiblePhotos.length) {

        count.textContent +=
            " - showing " + renderedCount;
    }

    // is there anything left to display?
    sentinel.hidden =
        renderedCount >= visiblePhotos.length;

    observer.unobserve(sentinel);

    if (!sentinel.hidden) {
        observer.observe(sentinel);
    }
}

// search
function searchPhotos() {

    const query = search.value.toLowerCase().trim();
    const words = query.split(/\s+/);

    const results = allPhotos.filter(photo => {
        if (activeTag !== null) {

             return (photo[activeTag.category] ?? []).some(tag =>
             tag.toLowerCase() === activeTag.value.toLowerCase()
         );
}
        
        const tags = [
            ...photo.people,
            ...photo.location,
            ...photo.things,
            ...(photo.color ?? []),
            ...(photo.type ?? []),
            photo.date || ""
        ].join(" ").toLowerCase();

        return words.every(word => tags.includes(word));
    });
    // display the results!
    if (sort.value === "newest") {

    results.sort((a, b) =>
        (b.date || "").localeCompare(a.date || "")
    );

} else if (sort.value === "oldest") {

    results.sort((a, b) =>
        (a.date || "9999").localeCompare(b.date || "9999")
    );

} else if (sort.value === "random") {

    for (let i = results.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [results[i], results[j]] = [results[j], results[i]];
    }
}

displayPhotos(results);
}

// ears
search.addEventListener("input", () => {

    activeTag = null;

    searchPhotos();
});
//light boxxxx

const lightbox = document.getElementById("photo-lightbox");
const expandedPhoto = document.getElementById("expanded-photo");
const caption = document.getElementById("photo-caption");
const photoDate = document.getElementById("photo-date");
const closeButton = document.getElementById("close-lightbox");

// open
function openPhoto(photo) {

    currentIndex = browsingPhotos.indexOf(photo);

    document.getElementById("photo-position").textContent =
    (currentIndex + 1) + " / " + browsingPhotos.length;

    expandedPhoto.src = "gallery/" + encodeURIComponent(photo.filename);
    expandedPhoto.alt = [...photo.people, ...photo.location, ...photo.things].join(", ") || "Archive photograph";

    generateCaption(photo);
    generateClassifications(photo);
    photoDate.textContent = photo.date || "";

    if (!lightbox.open) {
        lightbox.showModal();
    }
}

// close litebox
closeButton.addEventListener("click", () => {
    lightbox.close();
});

// close when clcikcckin
lightbox.addEventListener("click", event => {
    if (event.target === lightbox) {
        lightbox.close();
    }
});

// sentences


// tagz
function appendTags(tags, category) {

    const formatter = new Intl.ListFormat("en", {
        style: "long",
        type: "conjunction"
    });

    const parts = formatter.formatToParts(tags);

    for (const part of parts) {

        if (part.type === "element") {

            const link = document.createElement("button");

            link.type = "button";
            link.textContent = part.value;
            link.className = "metadata-tag";

            link.addEventListener("click", () => {
                searchByTag(part.value, category);
            });

            caption.appendChild(link);

        } else {

            caption.append(part.value);
        }
    }
}


// Setence talk
function generateCaption(photo) {

    caption.replaceChildren();

    if (photo.people.length > 0) {

        appendTags(photo.people, "people");

        if (photo.people.length === 1) {
            caption.append(" is");
        } else {
            caption.append(" are");
        }

    } else {

        caption.append("A photograph");
    }

    if (photo.location.length > 0) {

        caption.append(" at ");
        appendTags(photo.location, "location");
    }

    if (photo.things.length > 0) {

        caption.append(" with ");
        appendTags(photo.things, "things");
    }

    if (
        photo.people.length > 0 &&
        photo.location.length === 0 &&
        photo.things.length === 0
    ) {
        caption.append(" pictured");
    }

    caption.append(".");
}


// feelin lucky!
const luckyButton = document.getElementById("lucky-button");

luckyButton.addEventListener("click", () => {

    if (allPhotos.length === 0) {
        return;
    }

    const randomIndex = Math.floor(
        Math.random() * allPhotos.length
    );

    browsingPhotos = allPhotos;
    openPhoto(allPhotos[randomIndex]);
});

sort.addEventListener("change", searchPhotos);

function navigatePhoto(direction) {

    if (browsingPhotos.length === 0) {
        return;
    }

    currentIndex = (
        currentIndex + direction + browsingPhotos.length
    ) % browsingPhotos.length;

    openPhoto(browsingPhotos[currentIndex]);
}

document.getElementById("previous-photo")
    .addEventListener("click", () => {
        navigatePhoto(-1);
    });

document.getElementById("next-photo")
    .addEventListener("click", () => {
        navigatePhoto(1);
    });

// nav
document.addEventListener("keydown", event => {

    if (!lightbox.open) {
        return;
    }

    if (event.key === "ArrowLeft") {
        event.preventDefault();
        navigatePhoto(-1);
    }

    if (event.key === "ArrowRight") {
        event.preventDefault();
        navigatePhoto(1);
    }
});

function searchByTag(tag, category) {

    activeTag = {
        value: tag,
        category: category
    };

    search.value = tag;

    lightbox.close();

    searchPhotos();
}


const observer = new IntersectionObserver(entries => {

    for (const entry of entries) {

        if (
            entry.isIntersecting &&
            !sentinel.hidden &&
            renderedCount < visiblePhotos.length
        ) {

            appendPhotos(BATCH_SIZE);
        }
    }

}, {
    root: null,
    rootMargin: "400px",
    threshold: 0
});


function generateClassifications(photo) {

    const container = document.getElementById(
        "photo-classifications"
    );

    container.replaceChildren();

    for (const category of ["color", "type"]) {

        const tags = photo[category] ?? [];

        if (tags.length === 0) continue;

        const group = document.createElement("div");
        group.className = "classification-group";

        const label = document.createElement("span");
        label.className = "classification-label";

        label.textContent =
            category === "color" ? "Color:" : "Type:";

        group.appendChild(label);

        for (const tag of tags) {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "classification-tag";

            // Add a little colored circle
            if (
                category === "color" &&
                CSS.supports("color", tag)
            ) {
                const swatch = document.createElement("span");

                swatch.className = "color-swatch";
                swatch.style.backgroundColor = tag;

                button.appendChild(swatch);
            }

            button.append(tag);

            button.addEventListener("click", () => {
                searchByTag(tag, category);
            });

            group.appendChild(button);
        }

        container.appendChild(group);
    }
}
