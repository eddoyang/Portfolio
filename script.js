/* --------- Contact Form --------- */
const form = document.querySelector('.contact-form')

if (form) {
    const submitBtn = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = new FormData(form);

        const originalText = submitBtn.textContent;

        submitBtn.textContent = "Sending...";
        submitBtn.disabled = true;

        try {
            const response = await fetch("https://api.web3forms.com/submit", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (response.ok) {
                alert("Success! Your message has been sent.");
                form.reset();
            } else {
                alert("Error: " + data.message);
            }

        } catch (error) {
            alert("Something went wrong. Please try again.");
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    });
}

/* --------- Scroll Reveal --------- */
const items = document.querySelectorAll(".reveal");

const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
    });
}, {
    threshold: 0,   // trigger on the top edge so cards in a row start together, whatever their height
    rootMargin: "200px 0px -100px 0px"
});

items.forEach((item) => observer.observe(item));

/* --------- Old page links: land on the moon, then glide to the section --------- */
const to = new URLSearchParams(location.search).get("to");
const dest = to && document.getElementById(to);

if (dest) {
    history.replaceState(null, "", "/#" + to);
    window.scrollTo(0, 0);
    setTimeout(() => dest.scrollIntoView({ behavior: "smooth" }), 600);
}

/* --------- Resume popup --------- */
const resumeDialog = document.querySelector(".resume-dialog");

if (resumeDialog) {
    // the link still opens the image on its own if JavaScript is off
    document.querySelectorAll(".resume-link").forEach((link) => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            resumeDialog.showModal();
        });
    });

    resumeDialog.querySelector(".resume-close").addEventListener("click", () => resumeDialog.close());

    // clicking the dark backdrop closes it; Esc closes it natively
    resumeDialog.addEventListener("click", (e) => {
        if (e.target === resumeDialog) resumeDialog.close();
    });
}

/* --------- Project popups --------- */
document.querySelectorAll("[data-dialog]").forEach((button) => {
    const dialog = document.getElementById(button.dataset.dialog);
    if (!dialog) return;

    button.addEventListener("click", () => {
        dialog.showModal();
        dialog.scrollTop = 0;    // always open at the top, even if it was scrolled last time
    });

    dialog.querySelector(".resume-close").addEventListener("click", () => dialog.close());

    // clicking the dark backdrop closes it; Esc closes it natively
    dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
    });
});

// closing a popup stops its video, however it was closed
document.querySelectorAll(".project-dialog video").forEach((video) => {
    video.closest("dialog").addEventListener("close", () => video.pause());
});

/* --------- Card preview videos --------- */
const AUTOPLAY_PREVIEWS = false;   // true = start by itself when scrolled into view (never for reduced motion)

// Once playing, it pauses off screen and picks up again when scrolled back
document.querySelectorAll(".card-video").forEach((card) => {
    const video = card.querySelector("video");
    const toggle = card.querySelector(".video-toggle");
    const name = card.closest(".project-card").querySelector("h3").textContent;
    let wanted = AUTOPLAY_PREVIEWS && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const play = () => video.play().catch(() => {});   // some browsers block autoplay; the button still works

    const update = () => {
        toggle.classList.toggle("is-playing", !video.paused);
        toggle.setAttribute("aria-label", (video.paused ? "Play " : "Pause ") + name + " preview");
    };
    video.addEventListener("play", update);
    video.addEventListener("pause", update);

    toggle.addEventListener("click", () => {
        wanted = video.paused;
        if (wanted) play(); else video.pause();
    });

    new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && wanted) play();
        else video.pause();
    }, { threshold: 0.25 }).observe(card);
});

/* --------- Dotted moon with phases --------- */
const moon = document.querySelector(".moon");
const moonCanvas = document.querySelector(".moon-dots");

if (moon && moonCanvas) {
    // Phases: 0 = new, 0.25 = half, 0.5 = full, 0.75 = other half.
    // Each orbit link sets its own with data-phase in index.html.
    const REST_PHASE = 0.19;     // the crescent shown when nothing is hovered
    const GLIDE = 180;           // ms: higher = slower sweep between phases
    const SPIN_SPEED = 0.00012;  // radians per ms: higher = faster rotation
    const DOT_COUNT = 1700;

    const ctx = moonCanvas.getContext("2d");
    const homeHero = document.querySelector(".hero-home");
    const orbitLinks = document.querySelectorAll(".orbit-nav a[data-phase]");
    const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const noHover = window.matchMedia("(hover: none)");

    let phase = REST_PHASE;      // where the light is now
    let goal = REST_PHASE;       // where it is heading
    let spin = 0;
    let size = 0;                // canvas size in real pixels
    let onScreen = true;
    let frameId = 0;
    let lastFrame = 0;

    // Darker "seas" (x, y, z, radius), so the full moon still looks like a moon
    const seas = [
        [0.35, -0.4, 0.85, 0.42], [-0.45, -0.3, 0.84, 0.5], [-0.2, 0.35, 0.9, 0.36], [0.62, 0.3, 0.72, 0.3],
        [-0.8, 0.3, -0.5, 0.5], [0.3, -0.2, -0.93, 0.55], [0.9, -0.2, -0.4, 0.4], [-0.2, 0.6, -0.77, 0.4]
    ];

    // Spread the dots evenly over a sphere (a Fibonacci spiral)
    const turn = Math.PI * (3 - Math.sqrt(5));
    const dots = Array.from({ length: DOT_COUNT }, (_, i) => {
        const y = 1 - 2 * (i + 0.5) / DOT_COUNT;
        const ring = Math.sqrt(1 - y * y);
        const x = ring * Math.cos(turn * i);
        const z = ring * Math.sin(turn * i);

        let tone = 1;
        for (const [sx, sy, sz, radius] of seas) {
            const d = Math.hypot(x - sx, y - sy, z - sz) / radius;
            if (d < 1) tone = Math.min(tone, 0.42 + 0.58 * d ** 3);
        }
        return { x, y, z, tone };
    });

    function drawMoon() {
        const unit = size / 760;                 // the moon was designed on a 760px canvas
        const centre = size / 2;
        const radius = 326 * unit;
        const sin = Math.sin(spin);
        const cos = Math.cos(spin);

        // direction the light comes from, tilted 45 degrees
        const side = Math.sin(2 * Math.PI * phase) * Math.SQRT1_2;
        const front = -Math.cos(2 * Math.PI * phase);

        ctx.clearRect(0, 0, size, size);
        for (const dot of dots) {
            const x = dot.x * cos + dot.z * sin;
            const z = dot.z * cos - dot.x * sin;
            if (z < -0.03) continue;             // on the far side

            const light = Math.min(1, Math.max(0, (x + dot.y) * side + z * front) * 2.1);
            const r = 2 + 6.4 * light * dot.tone * (0.5 + 0.5 * Math.max(z, 0));

            ctx.globalAlpha = 0.45 + 0.55 * light;
            ctx.fillStyle = light > 0.04 ? "#F6F1D5" : "#8fb3c2";
            ctx.beginPath();
            ctx.arc(centre + x * radius, centre + dot.y * radius, r * unit, 0, 2 * Math.PI);
            ctx.fill();
        }

        moon.style.setProperty("--moon-glow", (0.4 + 0.3 * (1 + front)).toFixed(3));
    }

    function animateMoon(now) {
        const dt = Math.min(50, now - lastFrame);
        lastFrame = now;
        spin += dt * SPIN_SPEED;
        phase += (goal - phase) * (1 - Math.exp(-dt / GLIDE));
        drawMoon();
        frameId = requestAnimationFrame(animateMoon);
    }

    // Runs only while the moon is visible; holds still for people who prefer less motion
    function updateMoonLoop() {
        cancelAnimationFrame(frameId);
        if (lessMotion.matches) {
            phase = goal;
            drawMoon();
        } else if (onScreen) {
            lastFrame = performance.now();
            frameId = requestAnimationFrame(animateMoon);
        }
    }

    function setPhase(next) {
        if (next === goal) return;
        goal = next;
        if (lessMotion.matches) {
            phase = goal;
            drawMoon();
        }
    }

    // Phones can't hover, so there the moon fills up as you scroll down
    function restPhase() {
        if (!noHover.matches) return REST_PHASE;
        const progress = Math.min(Math.max(window.scrollY / (homeHero.offsetHeight * 0.6), 0), 1);
        return REST_PHASE + (0.5 - REST_PHASE) * progress;
    }

    // SVG outline of the lit part, for the small icons
    function phasePath(p, r) {
        const k = Math.cos(2 * Math.PI * p);
        const waxing = p <= 0.5;
        const limb = waxing ? 1 : 0;
        const edge = (k > 0) === waxing ? 0 : 1;
        const rx = Math.max(0.01, r * Math.abs(k));
        return `M0 ${-r}A${r} ${r} 0 0 ${limb} 0 ${r}A${rx} ${r} 0 0 ${edge} 0 ${-r}Z`;
    }

    orbitLinks.forEach((link) => {
        const linkPhase = Number(link.dataset.phase);

        link.insertAdjacentHTML("afterbegin",
            `<svg class="phase-icon" viewBox="-10 -10 20 20" aria-hidden="true">
                <circle r="8.6" fill="none" stroke="currentColor" stroke-opacity="0.5" />
                <path d="${phasePath(linkPhase, 8.6)}" fill="currentColor" />
            </svg>`);

        link.addEventListener("pointerenter", (e) => {
            if (e.pointerType === "mouse") setPhase(linkPhase);
        });
        link.addEventListener("pointerleave", () => setPhase(restPhase()));

        // same effect when tabbing through the links with a keyboard
        link.addEventListener("focus", () => {
            if (link.matches(":focus-visible")) setPhase(linkPhase);
        });
        link.addEventListener("blur", () => setPhase(restPhase()));
    });

    window.addEventListener("scroll", () => {
        if (noHover.matches) setPhase(restPhase());
    }, { passive: true });

    lessMotion.addEventListener("change", updateMoonLoop);

    new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        updateMoonLoop();
    }).observe(homeHero);

    // Keep the dots sharp at any screen size
    new ResizeObserver(() => {
        const next = Math.round(moonCanvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
        if (!next || next === size) return;
        size = moonCanvas.width = moonCanvas.height = next;
        drawMoon();
    }).observe(moonCanvas);

    moon.classList.add("has-dots");
    goal = phase = restPhase();
}
