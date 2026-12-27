const ARTISTS_API =
    "https://api.github.com/repos/Edieey/velnora/contents/content/artists";

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function cleanValue(value = "") {
    return value.replace(/^["']|["']$/g, "").trim();
}

function safeURL(value, allowRelative = false) {
    if (!value) return "";

    try {
        const url = new URL(value, window.location.href);

        if (!["http:", "https:"].includes(url.protocol)) return "";

        if (!allowRelative && url.origin === window.location.origin) {
            return "";
        }

        return url.href;
    } catch {
        return "";
    }
}

// Read artist information from CMS Markdown files
function parseArtist(text, filename) {
    const match = text.match(/^---\s*[\r\n]+([\s\S]*?)\r?\n---/);

    if (!match) return null;

    const lines = match[1].split(/\r?\n/);

    const artist = {
        title: "",
        image: "",
        genre: [],
        instagram: "",
        website: "",
        short_bio: "",
        full_bio: "",
        soundcloud: "",
        mixcloud: "",
        spotify: "",
        youtube: "",
        booking_email: "",
        order: 999,
        slug: filename.replace(/\.md$/i, "")
    };

    let currentList = "";

    for (const line of lines) {
        const listItem = line.match(/^\s+-\s+(.+)$/);

        if (listItem && currentList === "genre") {
            artist.genre.push(cleanValue(listItem[1]));
            continue;
        }

        const field = line.match(/^([a-zA-Z_]+):\s*(.*)$/);

        if (!field) continue;

        const key = field[1];
        const value = field[2].trim();

        currentList = "";

        if (key === "genre" && !value) {
            currentList = "genre";
        } else if (key === "genre") {
            artist.genre = [cleanValue(value)];
        } else if (key in artist) {
            artist[key] = cleanValue(value);
        }
    }

    return artist;
}

// Load all artists from GitHub
async function getArtists() {
    const response = await fetch(ARTISTS_API);

    if (!response.ok) {
        throw new Error("Unable to load artists from GitHub.");
    }

    const files = await response.json();

    if (!Array.isArray(files)) {
        throw new Error("Invalid artist data.");
    }

    const artists = [];

    for (const file of files) {
        if (!file.name.endsWith(".md")) continue;

        const fileResponse = await fetch(file.download_url);

        if (!fileResponse.ok) continue;

        const text = await fileResponse.text();
        const artist = parseArtist(text, file.name);

        if (artist && artist.title) {
            artists.push(artist);
        }
    }

    artists.sort((a, b) => Number(a.order || 999) - Number(b.order || 999));

    return artists;
}

// Display cinematic artist grid
function displayArtistGrid(artists) {
    const container = document.getElementById("artistsContainer");

    if (!container) return;

    if (!artists.length) {
        container.innerHTML =
            '<p class="artists-empty">No artists available yet.</p>';
        return;
    }

    container.innerHTML = artists.map(artist => {
        const name = escapeHTML(artist.title);
        const image = safeURL(artist.image, true);

        const genres = (Array.isArray(artist.genre) ? artist.genre : [])
            .map(genre => escapeHTML(genre))
            .join(" · ");

        const instagram = safeURL(artist.instagram);
        const website = safeURL(artist.website);

        return `
            <article class="artist-card">

                <a class="artist-card-link"
                   href="artist.html?artist=${encodeURIComponent(artist.slug)}"
                   aria-label="View ${name}'s profile">

                    <img
                        class="artist-card-image"
                        src="${escapeHTML(image)}"
                        alt="${name}"
                        loading="lazy"
                    >

                    <div class="artist-card-overlay">

                        <div class="artist-card-info">
                            <h3>${name}</h3>
                            <p>${genres}</p>
                        </div>

                        <span class="artist-card-arrow">↗</span>

                    </div>

                </a>

                <div class="artist-card-socials">
                    ${instagram ? `<a href="${escapeHTML(instagram)}" target="_blank" rel="noopener noreferrer">Instagram</a>` : ""}
                    ${website ? `<a href="${escapeHTML(website)}" target="_blank" rel="noopener noreferrer">Website</a>` : ""}
                </div>

            </article>
        `;
    }).join("");
}

// Display an individual artist profile
function displayArtistProfile(artist) {
    const gridSection = document.getElementById("artistsSection");
    const profileSection = document.getElementById("artistProfile");
    const profileContent = document.getElementById("artistProfileContent");

    if (!gridSection || !profileSection || !profileContent) return;

    const name = escapeHTML(artist.title);
    const image = safeURL(artist.image, true);

    const genres = (Array.isArray(artist.genre) ? artist.genre : [])
        .map(genre => `<span>${escapeHTML(genre)}</span>`)
        .join("");

    const biography = escapeHTML(artist.full_bio || artist.short_bio || "");

    const socialLinks = [
        ["Instagram", artist.instagram],
        ["Website", artist.website],
        ["Spotify", artist.spotify],
        ["SoundCloud", artist.soundcloud],
        ["Mixcloud", artist.mixcloud],
        ["YouTube", artist.youtube]
    ];

    const linksHTML = socialLinks
        .map(([label, value]) => {
            const url = safeURL(value);

            return url
                ? `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
                : "";
        })
        .join("");

    const bookingEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(artist.booking_email)
        ? artist.booking_email
        : "";

    profileContent.innerHTML = `
        <div class="artist-profile-container">

            <div>
                <img
                    class="artist-profile-image"
                    src="${escapeHTML(image)}"
                    alt="${name}"
                >
            </div>

            <div class="artist-profile-info">

                <h1>${name}</h1>

                <div class="artist-profile-genres">
                    ${genres}
                </div>

                <div class="artist-profile-bio">
                    ${biography.replace(/\r?\n/g, "<br>")}
                </div>

                <div class="artist-profile-links">
                    ${linksHTML}
                </div>

                ${bookingEmail ? `
                    <a class="artist-booking-button"
                       href="mailto:${encodeURIComponent(bookingEmail)}?subject=${encodeURIComponent("Booking enquiry - " + artist.title)}">
                        BOOK ${name}
                    </a>
                ` : ""}

                <br>

                <a href="artist.html" class="artist-back-button">
                    ← BACK TO ALL ARTISTS
                </a>

            </div>

        </div>
    `;

    gridSection.style.display = "none";
    profileSection.style.display = "block";

    document.title = `${artist.title} | VELNORA`;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// Main function
async function loadArtists() {
    const container = document.getElementById("artistsContainer");

    if (container) {
        container.innerHTML =
            '<p class="artists-loading">Loading artists...</p>';
    }

    try {
        const artists = await getArtists();

        const selectedArtist = new URLSearchParams(window.location.search)
            .get("artist");

        if (selectedArtist) {
            const artist = artists.find(
                item => item.slug === selectedArtist
            );

            if (artist) {
                displayArtistProfile(artist);
            } else {
                document.getElementById("artistsSection").style.display = "none";

                const profile = document.getElementById("artistProfile");
                const content = document.getElementById("artistProfileContent");

                profile.style.display = "block";

                content.innerHTML = `
                    <div class="artist-profile-error">
                        <h2>Artist Not Found</h2>
                        <p>Sorry, this artist profile is unavailable.</p>
                        <a href="artist.html" class="artist-back-button">
                            BACK TO ARTISTS
                        </a>
                    </div>
                `;
            }

        } else {
            displayArtistGrid(artists);
        }

    } catch (error) {
        console.error("Artists loading error:", error);

        if (container) {
            container.innerHTML = `
                <p class="artists-error">
                    Unable to load artists. Please try again later.
                </p>
            `;
        }
    }
}

loadArtists();