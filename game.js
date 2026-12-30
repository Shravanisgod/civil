const WEEKLY_LIMIT = 7;
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
let week = { done: [], used: 0 };
try {
    const saved = JSON.parse(localStorage.getItem("codeplay"));
    if (saved && Array.isArray(saved.done)) week = saved;
} catch {}

function save() {
    try { localStorage.setItem("codeplay", JSON.stringify(week)); } catch {}
}

function toast(text) {
    const box = document.getElementById("toast");
    box.textContent = text;
    box.classList.add("show");
    clearTimeout(box.timer);
    box.timer = setTimeout(() => box.classList.remove("show"), 2500);
}

function toggleDay(day) {
    const index = week.done.indexOf(day);
    if (index === -1) {
        week.done.push(day);
        toast("Nice work! 1 gaming hour earned 🎉");
    } else if (week.done.length > week.used) {
        week.done.splice(index, 1);
    } else {
        toast("That hour has already been used.");
    }
    updateTracker();
}

function useTime(hours) {
    if (week.done.length - week.used < hours) {
        toast("No hours yet. Tick a coding day first.");
        return;
    }
    week.used += hours;
    updateTracker();
}

function resetTime() {
    week = { done: [], used: 0 };
    updateTracker();
}

function updateTracker() {
    const left = week.done.length - week.used;
    const unit = left === 1 ? " hour" : " hours";
    document.getElementById("balance").textContent = left + unit;
    document.getElementById("progress").style.width = (left / WEEKLY_LIMIT * 100) + "%";
    document.getElementById("balanceText").textContent =
        `${week.done.length} earned, ${week.used} used this week.`;
    document.getElementById("weekText").innerHTML =
        `<strong>${week.done.length * 2} of 14</strong> coding hours logged this week`;
    buildSchedule();
    save();
}

function buildSchedule() {
    document.getElementById("schedule").innerHTML = DAYS.map(day => {
        const done = week.done.includes(day);
        return `<div class="schedule-row ${done ? "done" : ""}">
            <button class="day" onclick="toggleDay('${day}')" aria-pressed="${done}">${done ? "✅" : "⬜"} ${day}</button>
            <span class="schedule-tag">Coding: <strong>2 hours</strong></span>
            <span class="schedule-tag">Gaming: <strong>${done ? "1 hour earned!" : "1 hour"}</strong></span>
        </div>`;
    }).join("");
}

function copyProposal() {
    const agreement = `GAMING AND CODING AGREEMENT

Coding: 2 hours daily (14 hours weekly).
Gaming: 1 hour earned daily (7 hours weekly maximum).

Unused gaming hours can be saved for another day within the same week.

Schoolwork will ALWAYS come first. Gaming is never a priority, only a privilege, and I will RESPECT that.

We will try this arrangement for 30 days and review the results together.

The goal is to balance learning, responsibility and recreation.`;
    const message = document.getElementById("copyMessage");
    navigator.clipboard.writeText(agreement)
        .then(() => message.textContent = "Agreement copied successfully.")
        .catch(() => message.textContent = "Copy was unavailable. Please select and copy the agreement manually.");
}

// Scroll progress bar
addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    document.getElementById("scrollbar").style.width = (max > 0 ? scrollY / max * 100 : 0) + "%";
}, { passive: true });

// Fade cards in as they scroll into view, and count up the big numbers
function setupAnimations() {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
        const number = entry.target.querySelector("[data-count]");
        if (number) countUp(number);
    }), { threshold: 0.1 });

    document.querySelectorAll(".card, .section-heading").forEach((el, i) => {
        el.classList.add("reveal");
        el.style.transitionDelay = (i % 3) * 0.1 + "s";
        observer.observe(el);
    });
}

function countUp(el) {
    const target = Number(el.dataset.count);
    const unit = el.textContent.split(" ")[1];
    let start;
    requestAnimationFrame(function step(time) {
        start ??= time;
        const progress = Math.min((time - start) / 900, 1);
        el.textContent = Math.round(target * progress) + " " + unit;
        if (progress < 1) requestAnimationFrame(step);
    });
}

const themeButton = document.getElementById("theme");
function setTheme(dark) {
    document.body.classList.toggle("dark", dark);
    themeButton.textContent = dark ? "☀️" : "🌙";
}
themeButton.onclick = () => setTheme(!document.body.classList.contains("dark"));
setTheme(matchMedia("(prefers-color-scheme: dark)").matches);

updateTracker();
setupAnimations();
